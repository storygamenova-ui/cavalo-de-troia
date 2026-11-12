"""
VAMOD - Logger de Sinais Hipoteticos (Fase 3 do Roadmap)
=========================================================
Le o cryptoidx_ticks.jsonl em modo "tail" (monitora novos ticks em tempo real
ou processa o arquivo historico) e emite sinais das 3 regras validadas OOS:

  R2 [M1]  5xCALL consecutivos  -> CALL  (OOS=70.0%, n=20)
  R3 [M2]  POC_SUBIU            -> CALL  (OOS=59.3%, n=54)
  R6 [30s] POC_FUNDO            -> CALL  (OOS=59.4%, n=64)

Para cada sinal detectado registra em data/sinais_hipoteticos.jsonl:
  - timestamp do sinal (provider_time do ultimo tick do candle de gatilho)
  - regra disparada
  - direcao hipotetica (CALL ou PUT)
  - timeframe e expiracao em segundos
  - preco de entrada (open do proximo candle)
  - resultado observado (CALL ganhou / PUT ganhou / TIE / PENDENTE)
  - gain/loss hipotetico considerando payout 84%

Modo de uso:
  python signal_logger.py             # processa historico + fica em tail
  python signal_logger.py --history   # so processa historico e sai
  python signal_logger.py --report    # mostra resumo do arquivo de sinais

IMPORTANTE:
  - Nenhuma ordem real e enviada.
  - Os sinais sao hipoteticos para fins de estudo (Fase 3 do Roadmap).
  - Valide os resultados OOS antes de qualquer uso em paper trading.
"""


import json
import os
import sys
import time
import argparse
import tempfile
from datetime import datetime, timezone
from collections import defaultdict, deque
from pathlib import Path


BASE_DIR   = os.path.dirname(os.path.abspath(__file__))
TICK_LOG   = Path(os.getenv(
    "VAMOD_TICK_LOG",
    os.path.join(BASE_DIR, "data", "cryptoidx_ticks.jsonl")
))
SIGNAL_LOG = Path(os.path.join(BASE_DIR, "data", "sinais_hipoteticos.jsonl"))
PAIR       = "Z-CRY/IDX"
PAYOUT     = 0.84   # 84% -> break-even 54.35%


# Timeframes das regras validadas (segundos)
TF_30S = 30
TF_M1  = 60
TF_M2  = 120


# ============================================================
# UTILITARIOS
# ============================================================
def parse_dt(v):
    if not v:
        return None

    try:
        return datetime.fromisoformat(v.replace("Z", "+00:00"))
    except (ValueError, TypeError):
        return None


def now_utc():
    return datetime.now(timezone.utc).isoformat()


def zone(pos):
    if pos < 0.25:
        return "FUNDO"
    if pos < 0.40:
        return "BAIXO"
    if pos < 0.60:
        return "MEIO"
    if pos < 0.75:
        return "ALTO"
    return "TOPO"


def calc_poc(ticks_rates):
    """Calcula POC de uma lista de rates (float)."""
    freq = defaultdict(int)

    for r in ticks_rates:
        freq[round(float(r), 8)] += 1

    if not freq:
        return None

    return max(freq, key=freq.get)


def binary_result(entry, close):
    if close > entry:
        return "CALL"
    if close < entry:
        return "PUT"
    return "TIE"


def atomic_write_jsonl(path, lines):
    """
    Grava o arquivo JSONL de forma atomica.
    Evita corrupcao caso o processo seja interrompido durante a escrita.
    """
    path.parent.mkdir(parents=True, exist_ok=True)

    fd, tmp_path = tempfile.mkstemp(
        dir=str(path.parent),
        prefix=path.name + ".",
        suffix=".tmp"
    )

    try:
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            for line in lines:
                f.write(line.rstrip("\n") + "\n")

        os.replace(tmp_path, path)

    except Exception:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)
        raise


# ============================================================
# ESTADO DE CANDLES ROLLING
# ============================================================
class CandleBuffer:
    """
    Mantem os ultimos N candles fechados de um timeframe.
    Atualiza a cada tick recebido.
    """

    def __init__(self, cs, history=8):
        self.cs      = cs                     # candle size em segundos
        self.history = history                # quantos candles fechados manter
        self.candles = deque(maxlen=history)  # candles fechados
        self.current = None                   # candle atual (aberto)

    def feed(self, provider_time_dt, rate):
        """
        Alimenta um tick.
        Retorna o candle fechado, se houve fechamento; caso contrario, None.
        """
        cid = int(provider_time_dt.timestamp()) // self.cs
        r   = float(rate)

        if self.current is None:
            self.current = {
                "id": cid,
                "open": r,
                "close": r,
                "high": r,
                "low": r,
                "rates": [r]
            }
            return None

        if cid != self.current["id"]:
            closed = None

            # Candle fechou — so aceita se tiver pelo menos 3 ticks
            if len(self.current["rates"]) >= 3:
                closed = dict(self.current)
                closed.pop("rates", None)

                closed["poc"] = calc_poc(self.current["rates"])

                rng = closed["high"] - closed["low"]

                closed["poc_pos"] = (
                    (closed["poc"] - closed["low"]) / rng
                    if rng > 0 else 0.5
                )

                self.candles.append(closed)

            self.current = {
                "id": cid,
                "open": r,
                "close": r,
                "high": r,
                "low": r,
                "rates": [r]
            }

            return closed

        # Mesmo candle — atualiza
        self.current["close"] = r
        self.current["high"]  = max(self.current["high"], r)
        self.current["low"]   = min(self.current["low"], r)
        self.current["rates"].append(r)

        return None

    def last_n(self, n):
        """Retorna os ultimos n candles fechados (mais recente = ultimo)."""
        return list(self.candles)[-n:]


# ============================================================
# DETECTOR DE SINAIS
# ============================================================
class SignalDetector:
    """
    Detecta sinais das 3 regras validadas OOS.
    Mantem sinais PENDENTES aguardando o fechamento do candle seguinte.
    """

    def __init__(self):
        self.buf_30s = CandleBuffer(TF_30S)
        self.buf_m1  = CandleBuffer(TF_M1)
        self.buf_m2  = CandleBuffer(TF_M2)

        # pending: { "cs:cid_do_candle_de_resultado": [sinais] }
        self.pending = {}

        self.total_signals  = 0
        self.total_resolved = 0

    def feed(self, tick):
        """
        Processa um tick.
        Retorna lista de tuplas: (evento, sinal)
        Eventos possiveis: "signal" e "resolved".
        """
        prov = parse_dt(tick.get("provider_time"))

        if not prov:
            return []

        rate = float(tick["rate"])
        events = []

        buffers = [
            (self.buf_30s, TF_30S, "30s"),
            (self.buf_m1,  TF_M1,  "M1"),
            (self.buf_m2,  TF_M2,  "M2"),
        ]

        for buf, cs, tf_label in buffers:
            closed = buf.feed(prov, rate)

            # ------------------------------------------------------------
            # 1) Define entrada no primeiro tick do candle de resultado
            # ------------------------------------------------------------
            current_cid = int(prov.timestamp()) // cs
            current_key = f"{cs}:{current_cid}"

            if current_key in self.pending:
                for sig in self.pending[current_key]:
                    if sig["entry_price"] is None:
                        sig["entry_price"] = rate

            # ------------------------------------------------------------
            # 2) Resolve sinais apenas quando o candle de resultado FECHA
            # ------------------------------------------------------------
            if closed is not None:
                result_key = f"{cs}:{closed['id']}"

                if result_key in self.pending:
                    signals_to_resolve = self.pending.pop(result_key)

                    for sig in signals_to_resolve:
                        # Se por algum motivo a entrada nao foi definida,
                        # usa o open oficial do candle de resultado.
                        if sig["entry_price"] is None:
                            sig["entry_price"] = closed["open"]

                        sig["observed_close"] = closed["close"]
                        sig["result"] = binary_result(
                            sig["entry_price"],
                            closed["close"]
                        )
                        sig["resolved_at"] = prov.isoformat()

                        if sig["result"] == sig["direction"]:
                            sig["pnl"] = PAYOUT
                        elif sig["result"] == "TIE":
                            sig["pnl"] = 0.0
                        else:
                            sig["pnl"] = -1.0

                        events.append(("resolved", sig))
                        self.total_resolved += 1

            # ------------------------------------------------------------
            # 3) Detecta novos sinais com base no candle recem-fechado
            # ------------------------------------------------------------
            if closed is None:
                continue

            candles = buf.last_n(6)
            nc = len(candles)

            if nc < 2:
                continue

            # O candle de resultado sera o PROXIMO candle
            next_cid = closed["id"] + 1
            result_key = f"{cs}:{next_cid}"

            # ── R6 [30s] POC_FUNDO -> CALL ──────────────────────
            if cs == TF_30S:
                if zone(closed["poc_pos"]) == "FUNDO":
                    sig = self._make_signal(
                        rule="R6",
                        tf=tf_label,
                        cs=TF_30S,
                        direction="CALL",
                        trigger_candle=closed,
                        signal_time=prov,
                        is_pct=58.0,
                        oos_pct=59.4
                    )

                    self._register_pending(result_key, sig)
                    events.append(("signal", sig))
                    self.total_signals += 1

            # ── R2 [M1] 5xCALL -> CALL ───────────────────────────
            if cs == TF_M1 and nc >= 5:
                last5_binaries = [
                    binary_result(c["open"], c["close"])
                    for c in candles[-5:]
                ]

                if all(b == "CALL" for b in last5_binaries):
                    sig = self._make_signal(
                        rule="R2",
                        tf=tf_label,
                        cs=TF_M1,
                        direction="CALL",
                        trigger_candle=closed,
                        signal_time=prov,
                        is_pct=63.3,
                        oos_pct=70.0
                    )

                    self._register_pending(result_key, sig)
                    events.append(("signal", sig))
                    self.total_signals += 1

            # ── R3 [M2] POC_SUBIU -> CALL ────────────────────────
            if cs == TF_M2 and nc >= 2:
                prev = candles[-2]
                curr = candles[-1]

                if curr["poc"] is not None and prev["poc"] is not None:
                    if curr["poc"] > prev["poc"]:
                        sig = self._make_signal(
                            rule="R3",
                            tf=tf_label,
                            cs=TF_M2,
                            direction="CALL",
                            trigger_candle=closed,
                            signal_time=prov,
                            is_pct=60.4,
                            oos_pct=59.3
                        )

                        self._register_pending(result_key, sig)
                        events.append(("signal", sig))
                        self.total_signals += 1

        return events

    def _make_signal(
        self,
        rule,
        tf,
        cs,
        direction,
        trigger_candle,
        signal_time,
        is_pct,
        oos_pct
    ):
        return {
            "signal_id": f"{rule}_{tf}_{int(trigger_candle['id'])}",
            "signal_at": signal_time.isoformat(),
            "rule": rule,
            "tf": tf,
            "expiry_sec": cs,
            "direction": direction,
            "trigger_open": trigger_candle["open"],
            "trigger_close": trigger_candle["close"],
            "trigger_poc": trigger_candle["poc"],
            "trigger_poc_zone": zone(trigger_candle["poc_pos"]),
            "is_pct": is_pct,
            "oos_pct": oos_pct,
            "entry_price": None,
            "observed_close": None,
            "result": "PENDENTE",
            "pnl": None,
            "resolved_at": None
        }

    def _register_pending(self, key, sig):
        if key not in self.pending:
            self.pending[key] = []

        self.pending[key].append(sig)

    def load_pending_from_log(self):
        """
        Recarrega sinais PENDENTES do log ao reiniciar o processo.
        Evita perder sinais que ainda nao foram resolvidos.
        """
        if not SIGNAL_LOG.exists():
            return

        loaded = 0

        with SIGNAL_LOG.open(encoding="utf-8") as f:
            for line in f:
                try:
                    sig = json.loads(line.strip())
                except (json.JSONDecodeError, ValueError):
                    continue

                if sig.get("result") != "PENDENTE":
                    continue

                cs = sig.get("expiry_sec")
                signal_at = parse_dt(sig.get("signal_at"))

                if not cs or not signal_at:
                    continue

                trigger_cid = int(signal_at.timestamp()) // cs
                next_cid = trigger_cid + 1
                key = f"{cs}:{next_cid}"

                self._register_pending(key, sig)
                loaded += 1

        if loaded:
            print(f"[*] Sinais pendentes recarregados do log: {loaded}")


# ============================================================
# PERSISTENCIA
# ============================================================
def save_signal(sig):
    SIGNAL_LOG.parent.mkdir(parents=True, exist_ok=True)

    with SIGNAL_LOG.open("a", encoding="utf-8") as f:
        f.write(json.dumps(sig, ensure_ascii=True, default=str) + "\n")


def update_signal(sig):
    """
    Atualiza a linha correspondente ao signal_id de forma atomica.
    Se nao encontrar, adiciona como nova linha.
    """
    if not SIGNAL_LOG.exists():
        save_signal(sig)
        return

    lines = SIGNAL_LOG.read_text(encoding="utf-8").splitlines()
    found = False
    output = []

    for line in lines:
        try:
            existing = json.loads(line)
        except (json.JSONDecodeError, ValueError):
            output.append(line)
            continue

        if existing.get("signal_id") == sig["signal_id"]:
            output.append(
                json.dumps(sig, ensure_ascii=True, default=str)
            )
            found = True
        else:
            output.append(line)

    if not found:
        output.append(json.dumps(sig, ensure_ascii=True, default=str))

    atomic_write_jsonl(SIGNAL_LOG, output)


# ============================================================
# MODO REPORT
# ============================================================
def report():
    if not SIGNAL_LOG.exists():
        print(f"Arquivo nao encontrado: {SIGNAL_LOG}")
        return

    sinais = []

    with SIGNAL_LOG.open(encoding="utf-8") as f:
        for line in f:
            try:
                sinais.append(json.loads(line.strip()))
            except (json.JSONDecodeError, ValueError):
                continue

    if not sinais:
        print("Nenhum sinal registrado ainda.")
        return

    total      = len(sinais)
    pendentes  = [s for s in sinais if s.get("result") == "PENDENTE"]
    resolvidos = [
        s for s in sinais
        if s.get("result") not in (None, "PENDENTE")
    ]

    print()
    print("=" * 68)
    print("  RELATORIO DE SINAIS HIPOTETICOS — VAMOD Fase 3")
    print("=" * 68)
    print(f"  Arquivo    : {SIGNAL_LOG}")
    print(f"  Total      : {total}")
    print(f"  Resolvidos : {len(resolvidos)}")
    print(f"  Pendentes  : {len(pendentes)}")
    print(f"  Break-even : 54.35% (payout 84%)")

    if not resolvidos:
        print()
        print("  Nenhum sinal resolvido ainda.")
        print()
        return

    print()
    header = (
        f"  {'Regra':<6} "
        f"{'n':>4}  "
        f"{'Acerto':>7}  "
        f"{'PnL/op':>7}  "
        f"{'IS%':>6}  "
        f"{'OOS%':>6}  "
        f"Direcao"
    )
    print(header)
    print(f"  {'-' * 60}")

    by_rule = defaultdict(list)

    for s in resolvidos:
        by_rule[s["rule"]].append(s)

    total_pnl   = 0.0
    total_ops   = 0
    total_wins  = 0
    total_ties  = 0

    for rule, sigs in sorted(by_rule.items()):
        n     = len(sigs)
        wins  = sum(1 for s in sigs if s.get("pnl", -1) > 0)
        ties  = sum(1 for s in sigs if s.get("pnl") == 0.0)
        pnl   = sum(s.get("pnl", 0) for s in sigs)

        decisivos = n - ties
        acerto = (
            100 * wins / decisivos
            if decisivos > 0 else 0
        )

        is_pct   = sigs[0]["is_pct"]
        oos_pct  = sigs[0]["oos_pct"]
        direcao  = sigs[0]["direction"]
        tf       = sigs[0]["tf"]
        pnl_op   = pnl / n if n else 0

        marker = " >" if acerto >= 54.35 else " <"

        print(
            f"  {rule:<6} n={n:4d}  "
            f"{acerto:6.1f}%{marker}  "
            f"{pnl_op:+.3f}  "
            f"{is_pct:5.1f}%  "
            f"{oos_pct:5.1f}%  "
            f"{direcao} [{tf}]"
        )

        total_pnl  += pnl
        total_ops  += n
        total_wins += wins
        total_ties += ties

    if total_ops > 0:
        total_decisivos = total_ops - total_ties

        total_acerto = (
            100 * total_wins / total_decisivos
            if total_decisivos > 0 else 0
        )

        total_pnl_op = total_pnl / total_ops

        print(
            f"  {'TOTAL':<6} n={total_ops:4d}  "
            f"{total_acerto:6.1f}%   "
            f"{total_pnl_op:+.3f}  "
            f"{'':6}  "
            f"{'':6}"
        )

        print()
        print(
            f"  PnL acumulado (unidades de aposta): {total_pnl:+.2f}"
        )
        print(
            f"  Expectativa por operacao:           {total_pnl_op:+.4f}"
        )

        if total_pnl_op > 0:
            print("  Status: POSITIVO — continuar coletando dados.")
        else:
            print(
                "  Status: NEGATIVO — nao usar sem nova validacao OOS."
            )

    print()
    print(
        f"  Ultimos {min(10, len(resolvidos))} sinais resolvidos:"
    )

    print(
        f"  {'Data':>12}  "
        f"{'Regra':>4}  "
        f"{'TF':>3}  "
        f"{'Dir':>4}  "
        f"{'Res':>4}  "
        f"{'PnL':>5}  "
        f"{'Entry':>14}  "
        f"{'Close':>14}"
    )
    print(f"  {'-' * 72}")

    for s in resolvidos[-10:]:
        dt_str = s["signal_at"][:10] if s.get("signal_at") else "?"

        entry = (
            f"{s['entry_price']:.8f}"
            if s.get("entry_price") is not None else "N/A"
        )

        close = (
            f"{s['observed_close']:.8f}"
            if s.get("observed_close") is not None else "N/A"
        )

        pnl_s = (
            f"{s['pnl']:+.2f}"
            if s.get("pnl") is not None else "N/A"
        )

        print(
            f"  {dt_str:>12}  "
            f"{s['rule']:>4}  "
            f"{s['tf']:>3}  "
            f"{s['direction']:>4}  "
            f"{s['result']:>4}  "
            f"{pnl_s:>5}  "
            f"{entry:>14}  "
            f"{close:>14}"
        )

    print()


# ============================================================
# PROCESSADOR DE ARQUIVO (historico + tail)
# ============================================================
def run(history_only=False):
    detector = SignalDetector()

    file_pos   = 0
    new_signals = 0
    resolved    = 0
    errors      = 0

    print()
    print("[*] VAMOD Signal Logger — Fase 3")
    print(f"[*] Tick log  : {TICK_LOG}")
    print(f"[*] Signal log: {SIGNAL_LOG}")
    print(
        "[*] Regras ativas: "
        "R2 [M1 5xCALL], R3 [M2 POC_SUBIU], R6 [30s POC_FUNDO]"
    )
    print(f"[*] Payout: {PAYOUT * 100:.0f}%  Break-even: 54.35%")

    if not TICK_LOG.exists():
        print(f"[!] Arquivo de ticks nao encontrado: {TICK_LOG}")
        return

    detector.load_pending_from_log()

    mode = (
        "historico"
        if history_only
        else "historico + tail (Ctrl+C para parar)"
    )

    print(f"[*] Modo: {mode}")
    print()

    try:
        while True:
            with TICK_LOG.open(encoding="utf-8") as f:
                f.seek(file_pos)

                for raw_line in f:
                    raw_line = raw_line.strip()

                    if not raw_line:
                        continue

                    try:
                        tick = json.loads(raw_line)
                    except (json.JSONDecodeError, ValueError):
                        errors += 1
                        continue

                    if tick.get("pair") != PAIR:
                        continue

                    if not isinstance(tick.get("rate"), (int, float)):
                        continue

                    events = detector.feed(tick)

                    for etype, sig in events:
                        if etype == "signal":
                            new_signals += 1
                            save_signal(sig)

                            ts = sig["signal_at"][:19]

                            print(
                                f"  [SINAL] {ts}  "
                                f"{sig['rule']} [{sig['tf']}]  "
                                f"{sig['direction']}  "
                                f"poc_zone={sig['trigger_poc_zone']}  "
                                f"OOS={sig['oos_pct']}%"
                            )

                        elif etype == "resolved":
                            resolved += 1
                            update_signal(sig)

                            ts = sig.get("resolved_at", "")[:19]

                            if sig["pnl"] is None:
                                marker = "????"
                            elif sig["pnl"] > 0:
                                marker = "WIN "
                            elif sig["pnl"] < 0:
                                marker = "LOSS"
                            else:
                                marker = "TIE "

                            entry = (
                                f"{sig['entry_price']:.8f}"
                                if sig["entry_price"] is not None
                                else "N/A"
                            )

                            close = (
                                f"{sig['observed_close']:.8f}"
                                if sig["observed_close"] is not None
                                else "N/A"
                            )

                            pnl = (
                                f"{sig['pnl']:+.2f}"
                                if sig["pnl"] is not None else "?"
                            )

                            print(
                                f"  [{marker}] {ts}  "
                                f"{sig['rule']} [{sig['tf']}]  "
                                f"{sig['direction']} -> {sig['result']}  "
                                f"entry={entry}  "
                                f"close={close}  "
                                f"pnl={pnl}"
                            )

                file_pos = f.tell()

            if history_only:
                break

            time.sleep(0.5)

    except KeyboardInterrupt:
        pass

    print()
    print(f"[*] Sinais emitidos  : {new_signals}")
    print(f"[*] Sinais resolvidos: {resolved}")
    print(f"[*] Erros de parse   : {errors}")
    print(f"[*] Pendentes        : {len(detector.pending)}")
    print()
    print(
        "[*] Use  python signal_logger.py --report  "
        "para ver o resumo."
    )
    print()


# ============================================================
# ENTRY POINT
# ============================================================
def main():
    parser = argparse.ArgumentParser(
        description="VAMOD Signal Logger — Fase 3"
    )

    parser.add_argument(
        "--history",
        action="store_true",
        help="Processa apenas o historico e sai (sem tail)"
    )

    parser.add_argument(
        "--report",
        action="store_true",
        help="Mostra resumo dos sinais registrados e sai"
    )

    args = parser.parse_args()

    if args.report:
        report()
    else:
        run(history_only=args.history)


if __name__ == "__main__":
    main()