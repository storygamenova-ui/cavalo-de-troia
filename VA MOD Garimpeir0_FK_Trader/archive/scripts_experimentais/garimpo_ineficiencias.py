"""
VAMOD - Garimpagem de Ineficiencias no Z-CRY/IDX
=================================================
Hipoteses testadas:
1. Primeiro tick de cada candle tem vies direcional vs fechamento anterior
2. Ultimo segundo de cada candle tem comportamento diferente
3. Posicao do tick dentro do candle prediz direcao
4. Abertura do candle vs POC da vela anterior (usando ticks)
5. Desequilibrio acumulado nos ultimos N ticks prediz direcao do candle
"""
import json, math, sys, os
from datetime import datetime, timezone
from collections import defaultdict

DEFAULT_LOG = os.path.join(os.path.dirname(__file__), "data", "cryptoidx_ticks.jsonl")
PAIR = "Z-CRY/IDX"
CANDLE_SIZE_S = 60  # velas de 60 segundos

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
    """Agrupa ticks em candles de candle_size_s segundos usando provider_time."""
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
            current = {
                "id": candle_id,
                "open": rate,
                "close": rate,
                "high": rate,
                "low": rate,
                "ticks": [t],
                "start_s": candle_id * candle_size_s,
            }
        else:
            current["close"] = rate
            current["high"] = max(current["high"], rate)
            current["low"] = min(current["low"], rate)
            current["ticks"].append(t)
    if current and len(current["ticks"]) >= 3:
        candles.append(current)
    return candles

def main():
    path = sys.argv[1] if len(sys.argv) > 1 else DEFAULT_LOG
    ticks = load(path, PAIR)
    print("[*] {} ticks carregados".format(len(ticks)))
    candles = build_candles(ticks, CANDLE_SIZE_S)
    print("[*] {} candles de {}s construidos\n".format(len(candles), CANDLE_SIZE_S))

    # ── HIPOTESE 1 ────────────────────────────────────────────────────────
    # O primeiro tick de cada candle tem vies direcional vs fechamento anterior?
    # Se close_anterior > open_atual => gap de baixa => proximo candle tende a cair?
    print("=" * 62)
    print("HIPOTESE 1: Gap de abertura prediz direcao do candle?")
    print("  (close_anterior vs open_atual -> direcao do candle)")
    print("=" * 62)

    h1_results = {"gap_up": [0,0], "gap_dn": [0,0], "no_gap": [0,0]}
    for i in range(1, len(candles)):
        prev = candles[i-1]
        curr = candles[i]
        gap = curr["open"] - prev["close"]
        candle_dir = 1 if curr["close"] > curr["open"] else (-1 if curr["close"] < curr["open"] else 0)
        if candle_dir == 0: continue
        if gap > 0:
            key = "gap_up"
        elif gap < 0:
            key = "gap_dn"
        else:
            key = "no_gap"
        if candle_dir == 1:
            h1_results[key][0] += 1
        else:
            h1_results[key][1] += 1

    for key, (up, dn) in h1_results.items():
        n = up + dn
        if n == 0: continue
        print("  {:<10}: n={:5d}  candle_UP={:.1f}%  candle_DN={:.1f}%  vies={:+.1f}pp".format(
            key, n, 100*up/n, 100*dn/n, 100*(up/n - 0.5)))

    # ── HIPOTESE 2 ────────────────────────────────────────────────────────
    # Os ultimos N ticks antes do fechamento predizem a direcao do PROXIMO candle?
    print()
    print("=" * 62)
    print("HIPOTESE 2: Pressao dos ultimos N ticks prediz proximo candle?")
    print("=" * 62)

    for window in [3, 5, 10, 20]:
        results = {"bullish": [0,0], "bearish": [0,0], "neutral": [0,0]}
        for i in range(len(candles)-1):
            curr = candles[i]
            nxt = candles[i+1]
            if len(curr["ticks"]) < window: continue
            last_ticks = curr["ticks"][-window:]
            last_rates = [float(t["rate"]) for t in last_ticks]
            pressure = sum(1 if b>a else -1 if b<a else 0
                          for a,b in zip(last_rates, last_rates[1:]))
            next_dir = 1 if nxt["close"] > nxt["open"] else (-1 if nxt["close"] < nxt["open"] else 0)
            if next_dir == 0: continue
            if pressure > 0: key = "bullish"
            elif pressure < 0: key = "bearish"
            else: key = "neutral"
            if next_dir == 1: results[key][0] += 1
            else: results[key][1] += 1

        print("  Janela W={}: ".format(window))
        for key, (up, dn) in results.items():
            n = up + dn
            if n < 10: continue
            print("    pressao {:>8}: n={:5d}  next_UP={:.1f}%  next_DN={:.1f}%  vies={:+.1f}pp".format(
                key, n, 100*up/n, 100*dn/n, 100*(up/n - 0.5)))

    # ── HIPOTESE 3 ────────────────────────────────────────────────────────
    # Posicao relativa do preco dentro do candle (quartil) prediz direcao?
    # Se o close esta no quartil superior -> proximo candle tende a cair (reversao)?
    print()
    print("=" * 62)
    print("HIPOTESE 3: Posicao do close no range do candle prediz proximo?")
    print("  (close no topo/fundo do candle -> mean-reversion?)")
    print("=" * 62)

    quartil_results = {1:[0,0], 2:[0,0], 3:[0,0], 4:[0,0]}
    for i in range(len(candles)-1):
        curr = candles[i]
        nxt = candles[i+1]
        rng = curr["high"] - curr["low"]
        if rng == 0: continue
        pos = (curr["close"] - curr["low"]) / rng  # 0=fundo, 1=topo
        quartil = min(4, int(pos * 4) + 1)
        next_dir = 1 if nxt["close"] > nxt["open"] else (-1 if nxt["close"] < nxt["open"] else 0)
        if next_dir == 0: continue
        if next_dir == 1: quartil_results[quartil][0] += 1
        else: quartil_results[quartil][1] += 1

    labels = {1:"Q1 fundo (0-25%)", 2:"Q2 baixo (25-50%)", 3:"Q3 alto  (50-75%)", 4:"Q4 topo  (75-100%)"}
    for q, (up, dn) in quartil_results.items():
        n = up + dn
        if n == 0: continue
        print("  {}: n={:5d}  next_UP={:.1f}%  next_DN={:.1f}%  vies={:+.1f}pp".format(
            labels[q], n, 100*up/n, 100*dn/n, 100*(up/n - 0.5)))

    # ── HIPOTESE 4 ────────────────────────────────────────────────────────
    # Candles com muitos ticks (alta atividade) tem mais direcionalidade?
    print()
    print("=" * 62)
    print("HIPOTESE 4: Volume de ticks do candle prediz amplitude/direcao?")
    print("=" * 62)

    tick_counts = [len(c["ticks"]) for c in candles]
    q25 = pct(tick_counts, 0.25)
    q75 = pct(tick_counts, 0.75)
    print("  Distribuicao de ticks/candle: p25={:.0f}  p50={:.0f}  p75={:.0f}  max={}".format(
        q25, pct(tick_counts, 0.50), q75, max(tick_counts)))

    for label, filt in [("baixa atividade (<p25)", lambda n: n <= q25),
                         ("media atividade", lambda n: q25 < n < q75),
                         ("alta atividade (>p75)", lambda n: n >= q75)]:
        subset = [c for c in candles if filt(len(c["ticks"]))]
        if not subset: continue
        moves = [abs(c["close"]-c["open"]) for c in subset]
        dirs_up = sum(1 for c in subset if c["close"] > c["open"])
        dirs_dn = sum(1 for c in subset if c["close"] < c["open"])
        n_dir = dirs_up + dirs_dn
        print("  {}: n={:4d}  amplitude_media={:.8f}  UP={:.1f}%  DN={:.1f}%".format(
            label, len(subset),
            sum(moves)/len(moves) if moves else 0,
            100*dirs_up/n_dir if n_dir else 0,
            100*dirs_dn/n_dir if n_dir else 0))

    # ── HIPOTESE 5 ────────────────────────────────────────────────────────
    # O delta acumulado de 2 candles consecutivos na mesma direcao
    # prediz reversao no 3o candle?
    print()
    print("=" * 62)
    print("HIPOTESE 5: 2 candles consecutivos -> 3o reverte?")
    print("  (analogia ao Delta Decay visual)")
    print("=" * 62)

    candle_dirs = []
    for c in candles:
        if c["close"] > c["open"]: candle_dirs.append(1)
        elif c["close"] < c["open"]: candle_dirs.append(-1)
        else: candle_dirs.append(0)

    results_2 = {"continua":[0,0], "reverte":[0,0]}
    results_3 = {"continua":[0,0], "reverte":[0,0]}
    results_4 = {"continua":[0,0], "reverte":[0,0]}

    for i in range(2, len(candle_dirs)):
        prev2 = candle_dirs[i-2]
        prev1 = candle_dirs[i-1]
        curr_d = candle_dirs[i]
        if prev2 == 0 or prev1 == 0 or curr_d == 0: continue
        if prev2 == prev1:  # 2 iguais -> o que o 3o faz?
            if curr_d == prev1: results_2["continua"][0 if prev1==1 else 1] += 1
            else: results_2["reverte"][0 if curr_d==1 else 1] += 1

    for i in range(3, len(candle_dirs)):
        d = candle_dirs[i-3:i+1]
        if 0 in d: continue
        if d[0]==d[1]==d[2]:  # 3 iguais
            if d[3]==d[2]: results_3["continua"][0 if d[2]==1 else 1] += 1
            else: results_3["reverte"][0 if d[3]==1 else 1] += 1

    for i in range(4, len(candle_dirs)):
        d = candle_dirs[i-4:i+1]
        if 0 in d: continue
        if d[0]==d[1]==d[2]==d[3]:  # 4 iguais
            if d[4]==d[3]: results_4["continua"][0 if d[3]==1 else 1] += 1
            else: results_4["reverte"][0 if d[4]==1 else 1] += 1

    for label, res in [("Apos 2 candles iguais", results_2),
                        ("Apos 3 candles iguais", results_3),
                        ("Apos 4 candles iguais", results_4)]:
        cont = sum(res["continua"])
        rev = sum(res["reverte"])
        n = cont + rev
        if n < 5: continue
        print("  {}: n={:4d}  continua={:.1f}%  reverte={:.1f}%  vies_reversao={:+.1f}pp".format(
            label, n, 100*cont/n, 100*rev/n, 100*(rev/n - 0.5)))

    # ── HIPOTESE 6 (bonus) ────────────────────────────────────────────────
    # Amplitude do candle anterior prediz amplitude do proximo?
    # Candles grandes -> proximo tende a ser menor (mean-reversion de volatilidade)?
    print()
    print("=" * 62)
    print("HIPOTESE 6: Candle grande -> proximo candle menor? (vol clustering)")
    print("=" * 62)

    amplitudes = [abs(c["close"]-c["open"]) for c in candles]
    amp_median = pct(amplitudes, 0.50)
    amp_p75 = pct(amplitudes, 0.75)

    big_next = []
    small_next = []
    for i in range(len(candles)-1):
        curr_amp = amplitudes[i]
        next_amp = amplitudes[i+1]
        if curr_amp >= amp_p75:
            big_next.append(next_amp)
        elif curr_amp <= pct(amplitudes, 0.25):
            small_next.append(next_amp)

    if big_next and small_next:
        print("  Apos candle GRANDE (>p75):  proximo amplitude media = {:.8f}  (n={})".format(
            sum(big_next)/len(big_next), len(big_next)))
        print("  Apos candle PEQUENO (<p25): proximo amplitude media = {:.8f}  (n={})".format(
            sum(small_next)/len(small_next), len(small_next)))
        ratio = (sum(big_next)/len(big_next)) / (sum(small_next)/len(small_next)) if sum(small_next) else 0
        print("  Ratio big/small = {:.2f}x  {}".format(
            ratio, "-> clustering de volatilidade detectado" if ratio > 1.3 else "-> sem clustering significativo"))

    print()
    print("=" * 62)
    print("RESUMO: Hipoteses com vies > 2pp (potencialmente exploravel)")
    print("=" * 62)
    print("  (veja resultados acima e anote os que mostram > +/-2pp de vies)")
    print("  Break-even com payout 84%: 54.35% de acerto necessario")
    print("  Vies minimo necesario sobre 50%: +4.35pp")

if __name__ == "__main__":
    main()