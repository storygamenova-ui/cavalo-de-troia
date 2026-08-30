"""
VAMOD - Aprofundamento dos sinais mais fortes encontrados
=========================================================
Sinais identificados no garimpo inicial para aprofundar:

A) H2-bearish: pressao vendedora nos ultimos 3-5 ticks -> proximo candle SOBE (60-62%)
   -> CONTRA-INTUITIVO: mean-reversion forte no nivel de candle
   
B) H5: 4 candles consecutivos -> 5o CONTINUA (57.3%) -> NAO ha reversao, ha momentum!
   -> CONTRADIZ H2: em escala de candle, momentum vence; em escala de tick, reversao vence
   
C) H3-Q2: close no quartil baixo (25-50%) -> proximo sobe (58.8%)
   -> Close nao no extremo, mas na zona de acumulacao

D) H4: baixa atividade de ticks -> mais bullish (56.5%)
   -> Candles com menos ticks tendem a subir mais
   
Vamos cruzar esses sinais para encontrar confluencias.
"""
import json, math, sys, os
from datetime import datetime
from collections import defaultdict

DEFAULT_LOG = os.path.join(os.path.dirname(__file__), "data", "cryptoidx_ticks.jsonl")
PAIR = "Z-CRY/IDX"
CANDLE_SIZE_S = 60

def parse(v):
    if not v: return None
    try: return datetime.fromisoformat(v.replace("Z", "+00:00"))
    except: return None

def pct(vals, frac):
    if not vals: return None
    s = sorted(vals)
    pos = (len(s)-1)*frac
    lo = int(pos); hi = min(lo+1, len(s)-1)
    return s[lo]*(1-(pos-lo)) + s[hi]*(pos-lo)

def load(path, pair):
    ticks = []
    with open(path, encoding="utf-8") as f:
        for line in f:
            try:
                t = json.loads(line.strip())
                if t.get("pair")==pair and isinstance(t.get("rate"),(int,float)):
                    ticks.append(t)
            except: pass
    return ticks

def build_candles(ticks, candle_size_s=60):
    candles = []
    current = None
    for t in ticks:
        prov = parse(t.get("provider_time"))
        if not prov: continue
        candle_id = int(prov.timestamp()) // candle_size_s
        rate = float(t["rate"])
        if current is None or candle_id != current["id"]:
            if current and len(current["ticks"]) >= 3:
                candles.append(current)
            current = {"id": candle_id, "open": rate, "close": rate,
                       "high": rate, "low": rate, "ticks": [t]}
        else:
            current["close"] = rate
            current["high"] = max(current["high"], rate)
            current["low"] = min(current["low"], rate)
            current["ticks"].append(t)
    if current and len(current["ticks"]) >= 3:
        candles.append(current)
    return candles

def candle_features(c, prev=None):
    """Extrai features de um candle."""
    rates = [float(t["rate"]) for t in c["ticks"]]
    n = len(rates)
    rng = c["high"] - c["low"]

    # Pressao dos ultimos 5 ticks
    last5 = rates[-5:]
    press5 = sum(1 if b>a else -1 if b<a else 0 for a,b in zip(last5, last5[1:]))

    # Posicao do close no range
    close_pos = (c["close"] - c["low"]) / rng if rng > 0 else 0.5

    # Direcao do candle
    direction = 1 if c["close"] > c["open"] else (-1 if c["close"] < c["open"] else 0)

    # Gap em relacao ao anterior
    gap = 0
    if prev:
        gap = c["open"] - prev["close"]

    return {
        "n_ticks": n,
        "direction": direction,
        "press5": press5,
        "close_pos": close_pos,
        "gap": gap,
        "amplitude": abs(c["close"] - c["open"]),
        "rng": rng,
    }

def main():
    path = sys.argv[1] if len(sys.argv) > 1 else DEFAULT_LOG
    ticks = load(path, PAIR)
    candles = build_candles(ticks, CANDLE_SIZE_S)
    print("[*] {} candles\n".format(len(candles)))

    # Extrai features de todos os candles
    features = []
    for i, c in enumerate(candles):
        prev = candles[i-1] if i > 0 else None
        f = candle_features(c, prev)
        features.append(f)

    # ── SINAL A: Mean-reversion de pressao de tick ────────────────────────
    # Pressao bearish nos ultimos 5 ticks -> proximo candle SOBE
    print("=" * 64)
    print("SINAL A: Pressao bearish (W=5) -> proximo candle sobe")
    print("  Hipotese: vendedores esgotam no final do candle -> reversao")
    print("=" * 64)

    # Cruzamento com posicao do close
    matrix = defaultdict(lambda: [0, 0])
    for i in range(len(features)-1):
        f = features[i]
        nxt = features[i+1]
        if nxt["direction"] == 0: continue
        press_label = "bearish" if f["press5"] < 0 else ("bullish" if f["press5"] > 0 else "neutral")
        pos_label = "Q1" if f["close_pos"] < 0.25 else ("Q2" if f["close_pos"] < 0.50 else ("Q3" if f["close_pos"] < 0.75 else "Q4"))
        key = "{}_{}".format(press_label, pos_label)
        if nxt["direction"] == 1: matrix[key][0] += 1
        else: matrix[key][1] += 1

    print("  {:<20} {:>6} {:>10} {:>10} {:>10}".format("Combinacao", "n", "next_UP%", "next_DN%", "vies"))
    for key in sorted(matrix.keys()):
        up, dn = matrix[key]
        n = up + dn
        if n < 10: continue
        bias = 100*(up/n - 0.5)
        marker = " *** SINAL" if abs(bias) >= 4.35 else (" * fraco" if abs(bias) >= 2 else "")
        print("  {:<20} {:>6} {:>9.1f}% {:>9.1f}% {:>+9.1f}pp{}".format(
            key, n, 100*up/n, 100*dn/n, bias, marker))

    # ── SINAL B: Momentum de candle (4 consecutivos) ──────────────────────
    print()
    print("=" * 64)
    print("SINAL B: Momentum de candle - 4 consecutivos CONTINUAM (57%)")
    print("  Verificando com janelas de 2, 3, 4, 5 candles")
    print("=" * 64)

    candle_dirs = [f["direction"] for f in features]
    for window in [2, 3, 4, 5]:
        cont_total = [0, 0]  # [continua, reverte]
        for i in range(window, len(candle_dirs)):
            prev_w = candle_dirs[i-window:i]
            curr = candle_dirs[i]
            if curr == 0 or 0 in prev_w: continue
            if len(set(prev_w)) == 1:  # todos iguais
                d = prev_w[0]
                if curr == d: cont_total[0] += 1
                else: cont_total[1] += 1
        n = sum(cont_total)
        if n == 0: continue
        cont_pct = 100*cont_total[0]/n
        rev_pct = 100*cont_total[1]/n
        bias_cont = cont_pct - 50
        print("  {} candles iguais -> n={:4d}  continua={:.1f}%  reverte={:.1f}%  vies_cont={:+.1f}pp {}".format(
            window, n, cont_pct, rev_pct, bias_cont,
            "*** SINAL MOMENTUM" if bias_cont >= 4.35 else ("* fraco" if bias_cont >= 2 else "")))

    # ── SINAL C: Confluencia A+B ──────────────────────────────────────────
    print()
    print("=" * 64)
    print("SINAL C: CONFLUENCIA - Momentum 4 candles + pressao bearish final")
    print("  Se 4 candles de alta E pressao bearish no 4o -> 5o continua?")
    print("  (momentum institucional absorvendo vendedores no final)")
    print("=" * 64)

    results_conf = defaultdict(lambda: [0, 0])
    for i in range(4, len(features)-1):
        prev4_dirs = [features[j]["direction"] for j in range(i-4, i)]
        if 0 in prev4_dirs or len(set(prev4_dirs)) != 1: continue
        trend_dir = prev4_dirs[0]
        curr_f = features[i]
        nxt_f = features[i+1]
        if nxt_f["direction"] == 0: continue

        press_agrees = (trend_dir == 1 and curr_f["press5"] > 0) or (trend_dir == -1 and curr_f["press5"] < 0)
        press_contra = (trend_dir == 1 and curr_f["press5"] < 0) or (trend_dir == -1 and curr_f["press5"] > 0)

        trend_label = "ALTA" if trend_dir == 1 else "BAIXA"
        if press_contra:
            key = "trend_{}_press_CONTRA".format(trend_label)
        elif press_agrees:
            key = "trend_{}_press_FAVOR".format(trend_label)
        else:
            key = "trend_{}_press_NEUTRA".format(trend_label)

        # "continua" = proximo candle na mesma direcao do trend
        if nxt_f["direction"] == trend_dir:
            results_conf[key][0] += 1
        else:
            results_conf[key][1] += 1

    print("  {:<35} {:>6} {:>12} {:>12} {:>10}".format("Combinacao", "n", "continua%", "reverte%", "vies"))
    for key in sorted(results_conf.keys()):
        cont, rev = results_conf[key]
        n = cont + rev
        if n < 5: continue
        bias = 100*(cont/n - 0.5)
        marker = " *** SINAL" if abs(bias) >= 4.35 else (" * fraco" if abs(bias) >= 2 else "")
        print("  {:<35} {:>6} {:>11.1f}% {:>11.1f}% {:>+9.1f}pp{}".format(
            key, n, 100*cont/n, 100*rev/n, bias, marker))

    # ── SINAL D: Hora + Pressao ───────────────────────────────────────────
    print()
    print("=" * 64)
    print("SINAL D: Hora do dia com pressao bearish -> proximo candle sobe?")
    print("  (algumas horas podem ter mean-reversion mais forte)")
    print("=" * 64)

    hour_press = defaultdict(lambda: [0, 0])
    for i in range(len(features)-1):
        f = features[i]
        nxt = features[i+1]
        if nxt["direction"] == 0: continue
        c = candles[i]
        prov = parse(c["ticks"][0].get("provider_time"))
        if not prov: continue
        h = prov.hour
        if f["press5"] < 0:  # pressao bearish -> esperamos que suba
            key = "{:02d}h_bearish".format(h)
            if nxt["direction"] == 1: hour_press[key][0] += 1
            else: hour_press[key][1] += 1

    print("  {:<15} {:>6} {:>10} {:>10}".format("Hora_pressao", "n", "next_UP%", "vies"))
    for key in sorted(hour_press.keys()):
        up, dn = hour_press[key]
        n = up + dn
        if n < 8: continue
        bias = 100*(up/n - 0.5)
        marker = " *** SINAL" if bias >= 4.35 else (" * fraco" if bias >= 2 else "")
        print("  {:<15} {:>6} {:>9.1f}% {:>+9.1f}pp{}".format(key, n, 100*up/n, bias, marker))

    # ── ESTATISTICA FINAL ─────────────────────────────────────────────────
    print()
    print("=" * 64)
    print("RESUMO EXECUTIVO - Sinais acima do break-even (54.35%)")
    print("=" * 64)
    print()
    print("  Break-even com payout 84%: 54.35% de acerto")
    print("  Amostras pequenas (n<50) tem alta variancia — tratar com cautela")
    print()
    print("  IMPORTANTE: Todos os resultados acima sao IN-SAMPLE.")
    print("  Um sinal so e valido apos teste OUT-OF-SAMPLE com regra congelada.")
    print("  Alta taxa de acerto in-sample pode ser overfitting.")

if __name__ == "__main__":
    main()