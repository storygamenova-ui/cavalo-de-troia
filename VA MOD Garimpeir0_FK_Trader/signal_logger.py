"""
VAMOD - Logger de Sinais Hipoteticos (Fase 3 do Roadmap)
=========================================================
Regras ativas (OOS validadas + candidatas em coleta):

  VALIDADAS OOS:
    R2 [M1]  5xCALL consecutivos      -> CALL  (OOS=70.0%, n=20)
    R3 [M2]  POC_SUBIU                -> CALL  (OOS=59.3%, n=54)
    R6 [30s] POC_FUNDO                -> CALL  (OOS=59.4%, n=64)

  CANDIDATAS (IS validado, coletando OOS):
    R4 [M2]  3xCALL consecutivos      -> CALL  (IS=63.5%, n=52)
    R5 [M2]  3xPUT consecutivos       -> PUT   (IS=64.3%, n=28)
    R7 [M1]  press_NEUTRA+POC_FUNDO   -> CALL  (IS=63.9%, n=61)

Mecanismo anti-autocorrelacao (cooldown):
  Cada regra tem um cooldown em candles. Apos disparar, a regra
  fica bloqueada por N candles do mesmo timeframe para evitar
  sinais dependentes em sequencias consecutivas.
  - R2: cooldown 5 candles M1 (tamanho da janela de entrada)
  - R3: cooldown 2 candles M2
  - R4: cooldown 3 candles M2
  - R5: cooldown 3 candles M2
  - R6: cooldown 2 candles 30s
  - R7: cooldown 2 candles M1

Modo de uso:
  python signal_logger.py             # processa historico + fica em tail
  python signal_logger.py --history   # so processa historico e sai
  python signal_logger.py --report    # mostra resumo do arquivo de sinais

IMPORTANTE:
  - Nenhuma ordem real e enviada.
  - Os sinais sao hipoteticos para fins de estudo (Fase 3 do Roadmap).
  - R4, R5, R7 ainda nao foram validadas OOS -- sao candidatas em coleta.
"""

import json
import os
import sys
import time
import argparse
import hashlib
import tempfile
from datetime import datetime, timezone
from collections import defaultdict, deque
from math import sqrt
from pathlib import Path


BASE_DIR   = os.path.dirname(os.path.abspath(__file__))
TICK_LOG   = Path(os.getenv(
    "VAMOD_TICK_LOG",
    os.path.join(BASE_DIR, "data", "cryptoidx_ticks.jsonl")
))
SIGNAL_LOG = Path(os.path.join(BASE_DIR, "data", "sinais_hipoteticos.jsonl"))
PAIR       = "Z-CRY/IDX"
PAYOUT     = 0.84   # 84% -> break-even 54.35%
BREAK_EVEN = 54.35

# Timeframes (segundos)
TF_30S = 30
TF_M1  = 60
TF_M2  = 120

# Cooldown por regra (em numero de candles do mesmo TF apos o sinal)
# Evita sinais autocorrelacionados em sequencias de candles adjacentes
COOLDOWN = {
    "R2": 5,   # janela de 5 M1 -- bloqueia ate condicao mudar
    "R3": 2,   # POC subiu 2x seguidas sao eventos distintos, mas dependentes
    # R4 descartada -- 53.4% IC=[47.4%,59.3%] n=266, IC lower abaixo break-even
    # R5 descartada -- 41.0% IC=[27.1%,56.6%] n=39, edge negativo confirmado
    "R6": 2,   # POC_FUNDO consecutivos sao dependentes
    "R7": 2,   # press_NEUTRA pode persistir varios candles
    # R8 descartada -- 47.7% IC=[45.3%,50.0%] n=1728, edge negativo com n alto
    "R9": 3,   # alta atividade -- lag+2 = aguarda 3 candles antes de reutilizar
}

# Filtro de horário -- só emite sinais nas janelas com edge confirmado
# Baseado em análise de 2.672 sinais: horários bons = 57.3% (n=1.621), ruins = 46.7% (n=875)
# HOUR_FILTER_ON = False desliga o filtro sem apagar a configuracao
# Horários em UTC (provider_time da Binomo é UTC)
ALLOWED_HOURS  = {0, 1, 2, 16, 17, 18, 22}  # 57.3% de acerto confirmado
HOUR_FILTER_ON = True

# R9: threshold de n_ticks definido no teste IS (P90% do treino = 149 ticks)
# IS=54.9% (n=133) OOS=65.4% IC=[51.8%,76.8%] n=52 -- candidata, n insuficiente
R9_TICK_THRESHOLD = 149

# Filtros por regra que nao estao em COOLDOWN/ALLOWED_HOURS.
# Extraidos para constantes para entrarem no hash de RULES_VERSION.
R3_REQUIRED_REGIME = "NORMAL"   # 59.5% em NORMAL vs 52.4% em UNKNOWN
R7_BLOCKED_HOURS   = {16}       # 0% as 16h UTC (n=8), abertura europeia desordenada


# ============================================================
# VERSAO DA CONFIGURACAO DE REGRAS
# ============================================================
# Hash curto de tudo que altera QUAIS sinais sao emitidos. Gravado em cada
# sinal novo (campo rules_version) para separar, no --report, o que foi
# coletado sob a config atual (evidencia forward) do que foi coletado sob
# configs antigas (in-sample, inflado por filtros escolhidos a posteriori).
# Qualquer mudanca em COOLDOWN, ALLOWED_HOURS, HOUR_FILTER_ON,
# R9_TICK_THRESHOLD ou nos filtros por regra muda o hash e abre uma nova
# janela forward -- as amostras antigas deixam de contar como evidencia.
def _compute_rules_version():
    payload = "|".join([
        "cooldown=" + ",".join(f"{k}:{v}" for k, v in sorted(COOLDOWN.items())),
        "hours=" + ",".join(str(h) for h in sorted(ALLOWED_HOURS)),
        f"hour_filter={'on' if HOUR_FILTER_ON else 'off'}",
        f"r9_thr={R9_TICK_THRESHOLD}",
        f"r3_regime={R3_REQUIRED_REGIME}",
        "r7_blocked=" + ",".join(str(h) for h in sorted(R7_BLOCKED_HOURS)),
        f"payout={PAYOUT}",
        f"breakeven={BREAK_EVEN}",
    ])
    return hashlib.sha1(payload.encode("utf-8")).hexdigest()[:8]


RULES_VERSION = _compute_rules_version()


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


def calc_press5(rates):
    """Pressao final: direcao dos ultimos 5 ticks (-4 a +4)."""
    last5 = rates[-5:] if len(rates) >= 5 else rates
    return sum(
        1 if b > a else -1 if b < a else 0
        for a, b in zip(last5, last5[1:])
    )


def binary_result(entry, close):
    if close > entry:
        return "CALL"
    if close < entry:
        return "PUT"
    return "TIE"


def wilson_ci(wins, n, z=1.96):
    """Intervalo de Wilson 95% para proporcao. Retorna (lo, hi) em %."""
    if n == 0:
        return (0.0, 100.0)
    p = wins / n
    denom = 1 + z * z / n
    center = (p + z * z / (2 * n)) / denom
    spread = (z * sqrt(p * (1 - p) / n + z * z / (4 * n * n))) / denom
    return (max(0, (center - spread) * 100), min(100, (center + spread) * 100))


def classify_regime(candles):
    """
    Classifica o regime atual com base na amplitude das ultimas velas.
    Retorna: 'TRENDING' | 'RANGING' | 'VOLATILE' | 'DEAD' | 'NORMAL' | 'UNKNOWN'

    Logica (ratio = amplitude_atual / media_amplitude_ultimas_velas):
      DEAD     : ratio < 0.1  -- mercado parado, sem participantes
      RANGING  : ratio < 0.5  -- oscilacao estreita
      TRENDING : ratio > 2.0  E pressao consistente (todos up ou todos down)
      VOLATILE : ratio > 2.0  E pressao mista (sem direcao definida)
      NORMAL   : demais casos (0.5 <= ratio <= 2.0)
    """
    if len(candles) < 5:
        return 'UNKNOWN'
    amplitudes = [c['high'] - c['low'] for c in candles if c['high'] > c['low']]
    if not amplitudes:
        return 'UNKNOWN'
    avg_amp = sum(amplitudes) / len(amplitudes)
    if avg_amp == 0:
        return 'DEAD'
    curr_amp = candles[-1]['high'] - candles[-1]['low']
    ratio = curr_amp / avg_amp
    if ratio < 0.1:
        return 'DEAD'
    if ratio < 0.5:
        return 'RANGING'
    if ratio > 2.0:
        presses = [c.get('press5', 0) for c in candles[-5:]]
        all_bull = all(p > 0 for p in presses)
        all_bear = all(p < 0 for p in presses)
        return 'TRENDING' if (all_bull or all_bear) else 'VOLATILE'
    return 'NORMAL'


def atomic_write_jsonl(path, lines):
    """Grava o arquivo JSONL de forma atomica."""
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

    def __init__(self, cs, history=10):
        self.cs      = cs
        self.history = history
        self.candles = deque(maxlen=history)
        self.current = None

    def feed(self, provider_time_dt, rate):
        """
        Alimenta um tick.
        Retorna (candle_fechado, press5) se houve fechamento; (None, 0) caso contrario.
        """
        cid = int(provider_time_dt.timestamp()) // self.cs
        r   = float(rate)

        if self.current is None:
            self.current = {
                "id": cid, "open": r, "close": r,
                "high": r, "low": r, "rates": [r],
                "buy_ticks": 0, "sell_ticks": 0
            }
            return None, 0

        if cid != self.current["id"]:
            closed = None
            press5 = 0

            if len(self.current["rates"]) >= 3:
                press5 = calc_press5(self.current["rates"])
                delta  = self.current["buy_ticks"] - self.current["sell_ticks"]
                closed = {
                    "id":        self.current["id"],
                    "open":      self.current["open"],
                    "close":     self.current["close"],
                    "high":      self.current["high"],
                    "low":       self.current["low"],
                    "press5":    press5,
                    "delta":     delta,
                    "n_ticks":   len(self.current["rates"]),  # R9: contagem de ticks da vela
                    "buy_ticks": self.current["buy_ticks"],
                    "sell_ticks":self.current["sell_ticks"],
                }
                closed["poc"] = calc_poc(self.current["rates"])
                rng = closed["high"] - closed["low"]
                closed["poc_pos"] = (
                    (closed["poc"] - closed["low"]) / rng
                    if rng > 0 else 0.5
                )
                self.candles.append(closed)

            self.current = {
                "id": cid, "open": r, "close": r,
                "high": r, "low": r, "rates": [r],
                "buy_ticks": 0, "sell_ticks": 0
            }
            return closed, press5

        # Classifica o tick como buy ou sell pela variacao do rate
        prev_rate = self.current["rates"][-1]
        if r > prev_rate:
            self.current["buy_ticks"] += 1
        elif r < prev_rate:
            self.current["sell_ticks"] += 1

        self.current["close"] = r
        self.current["high"]  = max(self.current["high"], r)
        self.current["low"]   = min(self.current["low"], r)
        self.current["rates"].append(r)
        return None, 0

    def last_n(self, n):
        return list(self.candles)[-n:]


# ============================================================
# DETECTOR DE SINAIS
# ============================================================
class SignalDetector:
    """
    Detecta sinais das 6 regras (3 validadas OOS + 3 candidatas).
    Implementa cooldown por regra para evitar autocorrelacao.
    """

    def __init__(self):
        self.buf_30s = CandleBuffer(TF_30S)
        self.buf_m1  = CandleBuffer(TF_M1)
        self.buf_m2  = CandleBuffer(TF_M2)

        # pending: { "cs:cid_do_candle_de_resultado": [sinais] }
        self.pending = {}

        # cooldown: { "RULE_tf": ultimo_cid_que_disparou }
        self.last_signal_cid = {}

        self.total_signals  = 0
        self.total_resolved = 0

    def _in_cooldown(self, rule, cs, current_cid):
        """Retorna True se a regra ainda esta em cooldown."""
        key = f"{rule}_{cs}"
        last = self.last_signal_cid.get(key)
        if last is None:
            return False
        return (current_cid - last) < COOLDOWN.get(rule, 1)

    def _set_cooldown(self, rule, cs, cid):
        self.last_signal_cid[f"{rule}_{cs}"] = cid

    def feed(self, tick):
        """
        Processa um tick.
        Retorna lista de tuplas: (evento, sinal)
        Eventos possiveis: "signal" e "resolved".
        """
        prov = parse_dt(tick.get("provider_time"))
        if not prov:
            return []

        rate   = float(tick["rate"])
        events = []

        buffers = [
            (self.buf_30s, TF_30S, "30s"),
            (self.buf_m1,  TF_M1,  "M1"),
            (self.buf_m2,  TF_M2,  "M2"),
        ]

        for buf, cs, tf_label in buffers:
            closed, press5 = buf.feed(prov, rate)

            # --------------------------------------------------------
            # 1) Define entrada no primeiro tick do candle de resultado
            # --------------------------------------------------------
            current_cid = int(prov.timestamp()) // cs
            current_key = f"{cs}:{current_cid}"

            if current_key in self.pending:
                for sig in self.pending[current_key]:
                    if sig["entry_price"] is None:
                        sig["entry_price"] = rate

            # --------------------------------------------------------
            # 2) Resolve sinais quando o candle de resultado FECHA
            # --------------------------------------------------------
            if closed is not None:
                result_key = f"{cs}:{closed['id']}"

                if result_key in self.pending:
                    signals_to_resolve = self.pending.pop(result_key)

                    for sig in signals_to_resolve:
                        # TTL: descartar sinais pendentes por mais de 3x o expiry_sec
                        # Evita resolucao com preco errado quando servidor fica offline
                        signal_dt = parse_dt(sig.get("signal_at"))
                        if signal_dt:
                            elapsed = (prov - signal_dt).total_seconds()
                            if elapsed > sig.get("expiry_sec", 60) * 3:
                                sig["result"]      = "EXPIRADO"
                                sig["resolved_at"] = prov.isoformat()
                                sig["pnl"]         = None
                                events.append(("resolved", sig))
                                self.total_resolved += 1
                                continue

                        if sig["entry_price"] is None:
                            sig["entry_price"] = closed["open"]

                        sig["observed_close"] = closed["close"]
                        sig["result"] = binary_result(
                            sig["entry_price"], closed["close"]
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

            # --------------------------------------------------------
            # 3) Detecta novos sinais no candle recem-fechado
            # --------------------------------------------------------
            if closed is None:
                continue

            # Filtro de horário -- ignora candles fora da janela operacional
            # Os buffers continuam acumulando histórico normalmente
            if HOUR_FILTER_ON and prov.hour not in ALLOWED_HOURS:
                continue

            candles = buf.last_n(8)
            nc      = len(candles)

            if nc < 2:
                continue

            # Classificar regime antes de emitir qualquer sinal desta vela
            regime = classify_regime(candles)

            # Candle de resultado = proximo candle
            next_cid   = closed["id"] + 1
            result_key = f"{cs}:{next_cid}"

            # -- R6 [30s] POC_FUNDO -> CALL --------------------------
            if cs == TF_30S:
                if (zone(closed["poc_pos"]) == "FUNDO"
                        and not self._in_cooldown("R6", cs, closed["id"])):
                    sig = self._make_signal(
                        rule="R6", tf=tf_label, cs=TF_30S,
                        direction="CALL", trigger_candle=closed,
                        signal_time=prov, is_pct=58.0, oos_pct=59.4,
                        validated_oos=True, regime=regime
                    )
                    self._register_pending(result_key, sig)
                    self._set_cooldown("R6", cs, closed["id"])
                    events.append(("signal", sig))
                    self.total_signals += 1

            # -- R2 [M1] 5xCALL -> CALL ------------------------------
            if cs == TF_M1 and nc >= 5:
                last5_bin = [
                    binary_result(c["open"], c["close"])
                    for c in candles[-5:]
                ]
                if (all(b == "CALL" for b in last5_bin)
                        and not self._in_cooldown("R2", cs, closed["id"])):
                    sig = self._make_signal(
                        rule="R2", tf=tf_label, cs=TF_M1,
                        direction="CALL", trigger_candle=closed,
                        signal_time=prov, is_pct=63.3, oos_pct=70.0,
                        validated_oos=True, regime=regime
                    )
                    self._register_pending(result_key, sig)
                    self._set_cooldown("R2", cs, closed["id"])
                    events.append(("signal", sig))
                    self.total_signals += 1

            # -- R7 [M1] press_NEUTRA + POC_FUNDO -> CALL ------------
            if cs == TF_M1:
                if (closed["press5"] == 0
                        and zone(closed["poc_pos"]) == "FUNDO"
                        and prov.hour not in R7_BLOCKED_HOURS   # 0% as 16h UTC (n=8), abertura europeia desordenada
                        and not self._in_cooldown("R7", cs, closed["id"])):
                    sig = self._make_signal(
                        rule="R7", tf=tf_label, cs=TF_M1,
                        direction="CALL", trigger_candle=closed,
                        signal_time=prov, is_pct=63.9, oos_pct=71.6,
                        validated_oos=True, regime=regime
                    )
                    self._register_pending(result_key, sig)
                    self._set_cooldown("R7", cs, closed["id"])
                    events.append(("signal", sig))
                    self.total_signals += 1

            # -- R8 [M1] DESCARTADA (47.7% IC=[45.3%,50.0%] n=1728) --
            # Edge negativo confirmado com n alto. Nao emite novos sinais.
            # Dados historicos preservados no JSONL para referencia.

            # -- R9 [M1] Alta atividade de ticks -> continuacao lag+2 -
            # Vela com n_ticks > R9_TICK_THRESHOLD -> operar na mesma
            # direcao 2 velas depois (lag+2).
            # IS=54.9% (n=133) OOS=65.4% IC=[51.8%,76.8%] n=52
            # Candidata -- n_oos insuficiente para validar formalmente.
            if cs == TF_M1:
                n_tks = closed.get("n_ticks", 0)
                bull  = closed["close"] > closed["open"]
                bear  = closed["close"] < closed["open"]
                if (n_tks > R9_TICK_THRESHOLD
                        and (bull or bear)
                        and not self._in_cooldown("R9", cs, closed["id"])):
                    direction = "CALL" if bull else "PUT"
                    result_key_r9 = f"{cs}:{closed['id'] + 2}"  # lag+2
                    sig = self._make_signal(
                        rule="R9", tf=tf_label, cs=TF_M1,
                        direction=direction, trigger_candle=closed,
                        signal_time=prov, is_pct=54.9, oos_pct=66.7,
                        validated_oos=True, regime=regime
                    )
                    self._register_pending(result_key_r9, sig)
                    self._set_cooldown("R9", cs, closed["id"])
                    events.append(("signal", sig))
                    self.total_signals += 1

            # -- R3 [M2] POC_SUBIU -> CALL ---------------------------
            if cs == TF_M2 and nc >= 2:
                prev = candles[-2]
                curr = candles[-1]
                if (curr["poc"] is not None and prev["poc"] is not None
                        and curr["poc"] > prev["poc"]
                        and regime == R3_REQUIRED_REGIME  # 59.5% IC=[55.5%,63.3%] em NORMAL vs 52.4% em UNKNOWN
                        and not self._in_cooldown("R3", cs, closed["id"])):
                    sig = self._make_signal(
                        rule="R3", tf=tf_label, cs=TF_M2,
                        direction="CALL", trigger_candle=closed,
                        signal_time=prov, is_pct=60.4, oos_pct=59.3,
                        validated_oos=True, regime=regime
                    )
                    self._register_pending(result_key, sig)
                    self._set_cooldown("R3", cs, closed["id"])
                    events.append(("signal", sig))
                    self.total_signals += 1

            # -- R4 [M2] DESCARTADA (53.4% IC=[47.4%,59.3%] n=266) ---
            # IC lower abaixo do break-even com n suficiente. Descartada.
            # Dados historicos preservados no JSONL para referencia.

            # -- R5 [M2] DESCARTADA (41.4%, IC=[25.5%,59.3%], n=29) --
            # Evidencia clara de edge negativo. Nao emite novos sinais.
            # Dados historicos preservados no JSONL para referencia.

        return events

    def _make_signal(self, rule, tf, cs, direction, trigger_candle,
                     signal_time, is_pct, oos_pct, validated_oos, regime='UNKNOWN'):
        return {
            "signal_id":        f"{rule}_{tf}_{int(trigger_candle['id'])}",
            "signal_at":        signal_time.isoformat(),
            "rule":             rule,
            "tf":               tf,
            "expiry_sec":       cs,
            "direction":        direction,
            "trigger_open":     trigger_candle["open"],
            "trigger_close":    trigger_candle["close"],
            "trigger_poc":      trigger_candle["poc"],
            "trigger_poc_zone": zone(trigger_candle["poc_pos"]),
            "trigger_press5":   trigger_candle.get("press5", None),
            "regime":           regime,
            "concurrent_rules": [],   # regras que dispararam na mesma janela de resultado
            "is_pct":           is_pct,
            "oos_pct":          oos_pct,
            "validated_oos":    validated_oos,
            "entry_price":      None,
            "observed_close":   None,
            "result":           "PENDENTE",
            "pnl":              None,
            "resolved_at":      None,
            "rules_version":    RULES_VERSION,
        }

    def _register_pending(self, key, sig):
        if key not in self.pending:
            self.pending[key] = []
        # Registra regras ja pendentes nessa janela como concorrentes
        existing_rules = [s["rule"] for s in self.pending[key]]
        if existing_rules:
            # dict.fromkeys preserva ordem e remove duplicatas
            sig["concurrent_rules"] = list(dict.fromkeys(existing_rules))
            # Atualiza os sinais ja pendentes — evita adicionar a mesma regra duas vezes
            for s in self.pending[key]:
                if sig["rule"] not in s.get("concurrent_rules", []):
                    s.setdefault("concurrent_rules", []).append(sig["rule"])
        self.pending[key].append(sig)

    def load_pending_from_log(self):
        """Recarrega sinais PENDENTES do log ao reiniciar."""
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
                cs       = sig.get("expiry_sec")
                signal_at = parse_dt(sig.get("signal_at"))
                if not cs or not signal_at:
                    continue
                trigger_cid = int(signal_at.timestamp()) // cs
                next_cid    = trigger_cid + 1
                key         = f"{cs}:{next_cid}"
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
    """Atualiza a linha correspondente ao signal_id de forma atomica."""
    if not SIGNAL_LOG.exists():
        save_signal(sig)
        return
    lines  = SIGNAL_LOG.read_text(encoding="utf-8").splitlines()
    found  = False
    output = []
    for line in lines:
        try:
            existing = json.loads(line)
        except (json.JSONDecodeError, ValueError):
            output.append(line)
            continue
        if existing.get("signal_id") == sig["signal_id"]:
            output.append(json.dumps(sig, ensure_ascii=True, default=str))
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
    expirados  = [s for s in sinais if s.get("result") == "EXPIRADO"]
    resolvidos = [s for s in sinais if s.get("result") not in (None, "PENDENTE", "EXPIRADO")]

    print()
    print("=" * 72)
    print("  RELATORIO DE SINAIS HIPOTETICOS -- VAMOD Fase 3")
    print("=" * 72)
    print(f"  Arquivo    : {SIGNAL_LOG}")
    print(f"  Total      : {total}")
    print(f"  Resolvidos : {len(resolvidos)}")
    print(f"  Expirados  : {len(expirados)}  (servidor offline -- excluidos dos calculos)")
    print(f"  Pendentes  : {len(pendentes)}")
    print(f"  Break-even : {BREAK_EVEN}% (payout 84%)")
    print(f"  Versao cfg : {RULES_VERSION}  (muda quando qualquer filtro/cooldown muda)")
    print(f"  [V]=OOS validada  [C]=candidata em coleta")

    if not resolvidos:
        print("\n  Nenhum sinal resolvido ainda.\n")
        return

    # -- Por regra, separado pela versao da config ----------------------------
    # Sinais cujo rules_version != RULES_VERSION foram emitidos sob filtros
    # diferentes dos atuais. Contam como in-sample: os filtros de hoje foram
    # escolhidos olhando esses mesmos sinais, entao o acerto deles esta
    # inflado e NAO e evidencia out-of-sample.
    resolvidos_forward = [s for s in resolvidos
                          if s.get("rules_version") == RULES_VERSION]
    resolvidos_legado  = [s for s in resolvidos
                          if s.get("rules_version") != RULES_VERSION]

    def _print_rule_table(rows):
        if not rows:
            print("  (nenhum sinal resolvido neste conjunto)")
            return

        print(f"  {'Regra':<6} {'n':>4}  {'Acerto':>7}  {'IC95%':>18}  "
              f"{'PnL/op':>7}  {'IS%':>6}  {'OOS%':>6}  {'Status':<12}  Dir [TF]")
        print(f"  {'-' * 90}")

        by_rule    = defaultdict(list)
        total_pnl  = 0.0
        total_ops  = 0
        total_wins = 0
        total_ties = 0

        for s in rows:
            by_rule[s["rule"]].append(s)

        for rule, sigs in sorted(by_rule.items()):
            n         = len(sigs)
            wins      = sum(1 for s in sigs if s.get("pnl", -1) > 0)
            ties      = sum(1 for s in sigs if s.get("pnl") == 0.0)
            pnl       = sum(s.get("pnl", 0) for s in sigs)
            decisivos = n - ties
            acerto    = 100 * wins / decisivos if decisivos > 0 else 0
            pnl_op    = pnl / n if n else 0

            ci_lo, ci_hi = wilson_ci(wins, decisivos)
            ci_str       = f"[{ci_lo:.1f}%, {ci_hi:.1f}%]"

            is_pct  = sigs[0].get("is_pct", 0)
            oos_pct = sigs[0].get("oos_pct")
            val     = sigs[0].get("validated_oos", False)
            marker  = "[V]" if val else "[C]"
            oos_str = f"{oos_pct:.1f}%" if oos_pct is not None else "coleta"
            beat    = ">" if acerto >= BREAK_EVEN else "<"
            direcao = sigs[0]["direction"]
            tf      = sigs[0]["tf"]

            is_pct_str = f"{is_pct:5.1f}%" if is_pct is not None else "  N/A "
            print(
                f"  {rule:<6} n={n:4d}  "
                f"{acerto:6.1f}%{beat}  "
                f"{ci_str:>18}  "
                f"{pnl_op:+.3f}  "
                f"{is_pct_str}  "
                f"{oos_str:>6}  "
                f"{marker:<12}  "
                f"{direcao} [{tf}]"
            )

            total_pnl  += pnl
            total_ops  += n
            total_wins += wins
            total_ties += ties

        if total_ops > 0:
            total_dec    = total_ops - total_ties
            total_acerto = 100 * total_wins / total_dec if total_dec > 0 else 0
            total_pnl_op = total_pnl / total_ops
            ci_lo, ci_hi = wilson_ci(total_wins, total_dec)

            print(
                f"  {'TOTAL':<6} n={total_ops:4d}  "
                f"{total_acerto:6.1f}%   "
                f"[{ci_lo:.1f}%, {ci_hi:.1f}%]  "
                f"{total_pnl_op:+.3f}"
            )
            print()
            print(f"  PnL acumulado (unidades): {total_pnl:+.2f}")
            print(f"  Expectativa por op:       {total_pnl_op:+.4f}")
            status = "POSITIVO -- continuar coletando." if total_pnl_op > 0 else "NEGATIVO -- revisar regras."
            print(f"  Status: {status}")

    print()
    print("  " + "=" * 88)
    print(f"  FORWARD -- config atual (rules_version={RULES_VERSION}, n={len(resolvidos_forward)})")
    print("  Unica evidencia valida: sinais emitidos com os filtros de hoje.")
    print("  " + "=" * 88)
    _print_rule_table(resolvidos_forward)

    print()
    print("  " + "=" * 88)
    print(f"  PRE-FILTRO / IN-SAMPLE -- config anterior (n={len(resolvidos_legado)})")
    print("  NAO usar como resultado: filtros escolhidos a posteriori sobre estes dados.")
    print("  " + "=" * 88)
    _print_rule_table(resolvidos_legado)

    # Secoes descritivas: usam FORWARD quando existir; senao, caem no legado.
    if resolvidos_forward:
        escopo       = resolvidos_forward
        escopo_label = f"FORWARD (rules_version={RULES_VERSION})"
    else:
        escopo       = resolvidos_legado
        escopo_label = "PRE-FILTRO (nenhum sinal forward ainda -- numeros in-sample)"
    print()
    print(f"  Secoes abaixo calculadas sobre: {escopo_label}")

    # -- Por hora do dia ---------------------------------------------------
    print()
    print(f"  {'-' * 50}")
    print(f"  DESEMPENHO POR HORA DO DIA (todas as regras)")
    print(f"  {'-' * 50}")
    print(f"  {'Hora':>5}  {'n':>4}  {'Acerto':>7}  {'PnL/op':>7}")

    by_hour = defaultdict(list)
    for s in escopo:
        sat = s.get("signal_at", "")
        try:
            dt   = datetime.fromisoformat(sat.replace("Z", "+00:00"))
            hora = dt.hour
        except (ValueError, AttributeError):
            continue
        by_hour[hora].append(s)

    for hora in sorted(by_hour.keys()):
        sigs      = by_hour[hora]
        n         = len(sigs)
        wins      = sum(1 for s in sigs if s.get("pnl", -1) > 0)
        ties      = sum(1 for s in sigs if s.get("pnl") == 0.0)
        pnl       = sum(s.get("pnl", 0) for s in sigs)
        decisivos = n - ties
        acerto    = 100 * wins / decisivos if decisivos > 0 else 0
        pnl_op    = pnl / n if n else 0
        beat      = ">" if acerto >= BREAK_EVEN else "<"
        flag      = " *" if acerto >= 60 and n >= 5 else ""
        print(f"  {hora:02d}h    n={n:4d}  {acerto:6.1f}%{beat}  {pnl_op:+.3f}{flag}")

    # -- Por confluencia ------------------------------------------
    print()
    print(f"  {'-'*50}")
    print(f"  DESEMPENHO POR CONFLUENCIA")
    print(f"  {'-'*50}")
    solo = [s for s in escopo if not s.get('concurrent_rules')]
    conf = [s for s in escopo if s.get('concurrent_rules')]
    for label, lst in [('Solo (sem confluencia)', solo), ('Com confluencia (2+ regras)', conf)]:
        n = len(lst)
        if not n:
            continue
        wins  = sum(1 for s in lst if s.get('pnl', -1) > 0)
        ties  = sum(1 for s in lst if s.get('pnl') == 0.0)
        pnl   = sum(s.get('pnl', 0) for s in lst)
        dec   = n - ties
        ac    = 100 * wins / dec if dec > 0 else 0
        pnl_op = pnl / n
        beat  = '>' if ac >= BREAK_EVEN else '<'
        flag  = ' *' if ac >= 60 and n >= 10 else ''
        print(f"  {label:<30}  n={n:4d}  {ac:6.1f}%{beat}  {pnl_op:+.3f}{flag}")

    # -- Por regime -------------------------------------------------------
    print()
    print(f"  {'-' * 50}")
    print(f"  DESEMPENHO POR REGIME (campo coletado a partir desta versao)")
    print(f"  {'-' * 50}")
    print(f"  {'Regime':<10}  {'n':>4}  {'Acerto':>7}  {'PnL/op':>7}")

    by_regime = defaultdict(list)
    for s in escopo:
        by_regime[s.get('regime', 'UNKNOWN')].append(s)

    for reg in sorted(by_regime.keys()):
        sigs      = by_regime[reg]
        n         = len(sigs)
        wins      = sum(1 for s in sigs if s.get('pnl', -1) > 0)
        ties      = sum(1 for s in sigs if s.get('pnl') == 0.0)
        pnl       = sum(s.get('pnl', 0) for s in sigs)
        decisivos = n - ties
        acerto    = 100 * wins / decisivos if decisivos > 0 else 0
        pnl_op    = pnl / n if n else 0
        beat      = ">" if acerto >= BREAK_EVEN else "<"
        flag      = " *" if acerto >= 60 and n >= 10 else ""
        print(f"  {reg:<10}  n={n:4d}  {acerto:6.1f}%{beat}  {pnl_op:+.3f}{flag}")

    # -- Ultimos sinais ----------------------------------------------------
    print()
    print(f"  Ultimos {min(10, len(escopo))} sinais resolvidos:")
    print(f"  {'Data':>12}  {'Regra':>4}  {'TF':>3}  {'Dir':>4}  "
          f"{'Res':>4}  {'PnL':>5}  {'Entry':>14}  {'Close':>14}")
    print(f"  {'-' * 72}")

    for s in escopo[-10:]:
        dt_str = s["signal_at"][:10] if s.get("signal_at") else "?"
        entry  = f"{s['entry_price']:.8f}"  if s.get("entry_price")     is not None else "N/A"
        close  = f"{s['observed_close']:.8f}" if s.get("observed_close") is not None else "N/A"
        pnl_s  = f"{s['pnl']:+.2f}"          if s.get("pnl")            is not None else "N/A"
        print(
            f"  {dt_str:>12}  {s['rule']:>4}  {s['tf']:>3}  "
            f"{s['direction']:>4}  {s['result']:>4}  {pnl_s:>5}  "
            f"{entry:>14}  {close:>14}"
        )
    print()


# ============================================================
# PROCESSADOR DE ARQUIVO (historico + tail)
# ============================================================
def run(history_only=False):
    detector = SignalDetector()

    file_pos    = 0
    new_signals = 0
    resolved    = 0
    errors      = 0

    print()
    print("[*] VAMOD Signal Logger -- Fase 3")
    print(f"[*] Tick log  : {TICK_LOG}")
    print(f"[*] Signal log: {SIGNAL_LOG}")
    print("[*] Regras ativas: R2 R3 R6 (OOS validadas) + R4 R5 R7 (candidatas)")
    print(f"[*] Payout: {PAYOUT * 100:.0f}%  Break-even: {BREAK_EVEN}%")
    print("[*] Anti-autocorrelacao: cooldown ativo por regra")
    if HOUR_FILTER_ON:
        print(f"[*] Filtro de horario: ATIVO -- operando em {sorted(ALLOWED_HOURS)}h UTC")
    else:
        print("[*] Filtro de horario: DESLIGADO -- coletando todos os horarios")

    if not TICK_LOG.exists():
        print(f"[!] Arquivo de ticks nao encontrado: {TICK_LOG}")
        return

    detector.load_pending_from_log()

    mode = "historico" if history_only else "historico + tail (Ctrl+C para parar)"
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
                            ts    = sig["signal_at"][:19]
                            vmark = "[V]" if sig.get("validated_oos") else "[C]"
                            conf  = sig.get("concurrent_rules", [])
                            cmark = f"  *** CONFLUENCIA {conf} ***" if conf else ""
                            print(
                                f"  [SINAL]{vmark} {ts}  "
                                f"{sig['rule']} [{sig['tf']}]  "
                                f"{sig['direction']}  "
                                f"zone={sig['trigger_poc_zone']}  "
                                f"press5={sig.get('trigger_press5', '?')}  "
                                f"OOS={sig['oos_pct'] or 'coleta'}"
                                f"{cmark}"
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
                            entry = (f"{sig['entry_price']:.8f}"
                                     if sig["entry_price"] is not None else "N/A")
                            close = (f"{sig['observed_close']:.8f}"
                                     if sig["observed_close"] is not None else "N/A")
                            pnl   = (f"{sig['pnl']:+.2f}"
                                     if sig["pnl"] is not None else "?")
                            print(
                                f"  [{marker}] {ts}  "
                                f"{sig['rule']} [{sig['tf']}]  "
                                f"{sig['direction']} -> {sig['result']}  "
                                f"entry={entry}  close={close}  pnl={pnl}"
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
    print("[*] Use  python signal_logger.py --report  para ver o resumo.")
    print()


# ============================================================
# ENTRY POINT
# ============================================================
def main():
    parser = argparse.ArgumentParser(description="VAMOD Signal Logger -- Fase 3")
    parser.add_argument("--history", action="store_true",
                        help="Processa apenas o historico e sai")
    parser.add_argument("--report",  action="store_true",
                        help="Mostra resumo dos sinais registrados e sai")
    args = parser.parse_args()

    if args.report:
        report()
    else:
        run(history_only=args.history)


if __name__ == "__main__":
    main()

