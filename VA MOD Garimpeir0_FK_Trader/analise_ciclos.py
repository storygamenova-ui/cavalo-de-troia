"""
Analise de Ineficiencias -- Z-CRY/IDX
=======================================
Foco: encontrar padroes exploraveis no gerador do Z-CRYPTO IDX.

Hipoteses testadas:
  H1. Ciclos de N minutos: operar na fase ascendente tem edge?
  H2. Minutagem dentro da hora: minutos 0-14 vs 15-29 vs 30-44 vs 45-59
  H3. Apos consolidacao (amplitude pequena), direcao e previsivel?
  H4. Sequencias bearish/bullish longas: reversao ou continuacao?
  H5. Velas com mais ticks tem direcao previsivel no proximo candle?
  H6. Grade hora x banda de minuto (24 x 4 = 96 combinacoes)

Uso:
  python analise_ciclos.py
"""

import json, math, os
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path

BASE_DIR    = Path(os.path.dirname(os.path.abspath(__file__)))
TICK_LOG    = BASE_DIR / "data" / "cryptoidx_ticks.jsonl"
REPORT_PATH = BASE_DIR / "data" / "analise_ciclos_report.md"
PAIR        = "Z-CRY/IDX"
CS          = 60
BREAK_EVEN  = 54.35

def parse_dt(v):
    if not v: return None
    try: return datetime.fromisoformat(v.replace("Z", "+00:00"))
    except: return None

def wilson_ci(wins, n, z=1.96):
    if n == 0: return 0.0, 100.0
    p = wins/n
    denom  = 1 + z*z/n
    center = (p + z*z/(2*n)) / denom
    spread = (z * math.sqrt(p*(1-p)/n + z*z/(4*n*n))) / denom
    return max(0,(center-spread)*100), min(100,(center+spread)*100)

def stats(wins, n):
    if n == 0: return 0.0, (0.0, 100.0)
    return 100*wins/n, wilson_ci(wins, n)

# ---------------------------------------------------------------------------
print("[0] Carregando ticks...")
ticks_raw = []
with TICK_LOG.open(encoding="utf-8") as f:
    for line in f:
        try:
            t = json.loads(line.strip())
            if t.get("pair") == PAIR and isinstance(t.get("rate"), (int,float)):
                ticks_raw.append(t)
        except: pass
print("  %d ticks | %s -> %s" % (len(ticks_raw), ticks_raw[0]["provider_time"][:10], ticks_raw[-1]["provider_time"][:10]))

# Construir velas M1
cs_map = {}
for t in ticks_raw:
    dt = parse_dt(t.get("provider_time"))
    if not dt: continue
    cid = int(dt.timestamp()) // CS
    r   = float(t["rate"])
    if cid not in cs_map:
        cs_map[cid] = {"ts": cid*CS, "open": r, "high": r, "low": r, "close": r, "n": 1}
    else:
        c = cs_map[cid]
        c["high"]  = max(c["high"], r)
        c["low"]   = min(c["low"],  r)
        c["close"] = r
        c["n"]    += 1

candles = sorted(cs_map.values(), key=lambda c: c["ts"])
N = len(candles)
print("  %d velas M1" % N)

for c in candles:
    c["ret"]  = (c["close"]-c["open"])/c["open"] if c["open"] != 0 else 0
    c["amp"]  = (c["high"]-c["low"])/c["open"]   if c["open"] != 0 else 0
    c["bull"] = 1 if c["ret"] > 0 else -1 if c["ret"] < 0 else 0
    dt = datetime.fromtimestamp(c["ts"], tz=timezone.utc)
    c["hour"] = dt.hour
    c["min"]  = dt.minute
    c["mband"]= dt.minute // 15

amps = sorted(c["amp"] for c in candles if c["amp"] > 0)
amp_q25  = amps[int(len(amps)*0.25)]
amp_q50  = amps[len(amps)//2]

tq75 = sorted(c["n"] for c in candles)[int(N*0.75)]
tq90 = sorted(c["n"] for c in candles)[int(N*0.90)]

print("\n" + "="*70)
print("ANALISE DE INEFICIENCIAS -- Z-CRY/IDX")
print("="*70)

report = []
report.append("# Analise de Ineficiencias -- Z-CRY/IDX\n\n")
report.append("Periodo: %s -> %s | Velas M1: %d\n\n" % (
    ticks_raw[0]["provider_time"][:10], ticks_raw[-1]["provider_time"][:10], N))

all_edges = []

# ---------------------------------------------------------------------------
# H1. CICLOS
# ---------------------------------------------------------------------------
print("\n[H1] Ciclos de N minutos (N=10 a 59)")
best_h1 = []
for period in range(10, 60):
    wu = wd = nu = nd = 0
    for c in candles:
        phase = c["min"] % period
        half  = period // 2
        if phase < half:
            nu += 1
            if c["bull"] > 0: wu += 1
        else:
            nd += 1
            if c["bull"] < 0: wd += 1
    cw = wu + wd
    cn = nu + nd
    pct, ci = stats(cw, cn)
    if ci[0] > BREAK_EVEN:
        best_h1.append((period, pct, ci, cn, 100*wu/nu if nu else 0, 100*wd/nd if nd else 0))

report.append("## H1 Ciclos\n\n")
if best_h1:
    print("  ** INEFICIENCIAS **")
    for period, pct, ci, n, pu, pd in sorted(best_h1, key=lambda x: -x[2][0]):
        line = "  Ciclo=%2dmin  %.1f%%  IC=[%.1f%%,%.1f%%]  n=%d  up=%.1f%%  dn=%.1f%%" % (period, pct, ci[0], ci[1], n, pu, pd)
        print(line)
        report.append(line.strip() + "\n")
        all_edges.append(("H1 ciclo %dmin" % period, pct, ci, n, "fase"))
else:
    print("  Nenhum ciclo com IC > %.2f%%" % BREAK_EVEN)
    report.append("Nenhum.\n")
report.append("\n")

# ---------------------------------------------------------------------------
# H2. MINUTAGEM
# ---------------------------------------------------------------------------
print("\n[H2] Minutagem dentro da hora")
report.append("## H2 Minutagem\n\n")

# Bandas de 15min
for band in range(4):
    bl = ["00-14","15-29","30-44","45-59"][band]
    sub = [c for c in candles if c["mband"] == band]
    wc = sum(1 for c in sub if c["bull"] > 0)
    wp = sum(1 for c in sub if c["bull"] < 0)
    n  = len(sub)
    bw = max(wc, wp); bd = "CALL" if wc >= wp else "PUT"
    pct, ci = stats(bw, n)
    flag = " ** PASSA **" if ci[0] > BREAK_EVEN else ""
    print("  Min %s: %.1f%% IC=[%.1f%%,%.1f%%] n=%d %s%s" % (bl, pct, ci[0], ci[1], n, bd, flag))
    report.append("- Min %s: %.1f%% IC=[%.1f%%,%.1f%%] n=%d %s%s\n" % (bl, pct, ci[0], ci[1], n, bd, flag.strip()))
    if ci[0] > BREAK_EVEN:
        all_edges.append(("H2 band %s" % bl, pct, ci, n, bd))

# Minutos individuais
print("\n  Top minutos individuais:")
report.append("\n### Minutos individuais\n\n")
mdata = defaultdict(lambda: {"n":0,"wc":0,"wp":0})
for c in candles:
    mdata[c["min"]]["n"] += 1
    if c["bull"] > 0: mdata[c["min"]]["wc"] += 1
    elif c["bull"] < 0: mdata[c["min"]]["wp"] += 1

medges = []
for m in range(60):
    d = mdata[m]
    if d["n"] < 20: continue
    bw = max(d["wc"], d["wp"]); bd = "CALL" if d["wc"] >= d["wp"] else "PUT"
    pct, ci = stats(bw, d["n"])
    medges.append((m, pct, ci, d["n"], bd))

medges.sort(key=lambda x: -x[2][0])
for m, pct, ci, n, d in medges[:15]:
    flag = " ** PASSA **" if ci[0] > BREAK_EVEN else ""
    print("  Min %02d: %.1f%% IC=[%.1f%%,%.1f%%] n=%d %s%s" % (m, pct, ci[0], ci[1], n, d, flag))
    report.append("- Min %02d: %.1f%% IC=[%.1f%%,%.1f%%] n=%d %s%s\n" % (m, pct, ci[0], ci[1], n, d, flag.strip()))
    if ci[0] > BREAK_EVEN:
        all_edges.append(("H2 min %02d" % m, pct, ci, n, d))
report.append("\n")

# ---------------------------------------------------------------------------
# H3. CONSOLIDACAO
# ---------------------------------------------------------------------------
print("\n[H3] Apos consolidacao -> breakout previsivel?")
report.append("## H3 Apos Consolidacao\n\n")
for tlabel, thr in [("amp<Q25", amp_q25), ("amp<Q50", amp_q50)]:
    for nc in [1, 2, 3]:
        wc = wp = count = 0
        for i in range(nc, N):
            if all(candles[i-k-1]["amp"] < thr for k in range(nc)):
                count += 1
                if candles[i]["bull"] > 0: wc += 1
                elif candles[i]["bull"] < 0: wp += 1
        if count < 10: continue
        bw = max(wc, wp); bd = "CALL" if wc >= wp else "PUT"
        pct, ci = stats(bw, count)
        flag = " ** PASSA **" if ci[0] > BREAK_EVEN else ""
        print("  %s x%d: %.1f%% IC=[%.1f%%,%.1f%%] n=%d %s%s" % (tlabel, nc, pct, ci[0], ci[1], count, bd, flag))
        report.append("- %s x%d: %.1f%% IC=[%.1f%%,%.1f%%] n=%d %s%s\n" % (tlabel, nc, pct, ci[0], ci[1], count, bd, flag.strip()))
        if ci[0] > BREAK_EVEN:
            all_edges.append(("H3 %s x%d" % (tlabel, nc), pct, ci, count, bd))
report.append("\n")

# ---------------------------------------------------------------------------
# H4. SEQUENCIAS
# ---------------------------------------------------------------------------
print("\n[H4] Sequencias longas -> reversao ou continuacao?")
report.append("## H4 Sequencias\n\n")
for sl in range(2, 8):
    for sd in ["CALL", "PUT"]:
        sv = 1 if sd == "CALL" else -1
        wrev = wcont = count = 0
        for i in range(sl, N):
            if all(candles[i-k-1]["bull"] == sv for k in range(sl)):
                count += 1
                nxt = candles[i]["bull"]
                if nxt == sv: wcont += 1
                elif nxt == -sv: wrev += 1
        if count < 10: continue
        pc, cic = stats(wcont, count)
        pr, cir = stats(wrev,  count)
        bpct = pc if pc > pr else pr
        bci  = cic if pc > pr else cir
        bd   = sd if pc > pr else ("PUT" if sd=="CALL" else "CALL")
        flag = " ** PASSA **" if bci[0] > BREAK_EVEN else ""
        print("  %dx%s cont=%.1f%% rev=%.1f%% | %s %.1f%% IC=[%.1f%%,%.1f%%] n=%d%s" % (sl, sd, pc, pr, bd, bpct, bci[0], bci[1], count, flag))
        report.append("- %dx%s cont=%.1f%% rev=%.1f%% melhor=%s %.1f%% IC=[%.1f%%,%.1f%%] n=%d%s\n" % (sl, sd, pc, pr, bd, bpct, bci[0], bci[1], count, flag.strip()))
        if bci[0] > BREAK_EVEN:
            all_edges.append(("H4 %dx%s" % (sl, sd), bpct, bci, count, bd))
report.append("\n")

# ---------------------------------------------------------------------------
# H5. ALTA ATIVIDADE DE TICKS
# ---------------------------------------------------------------------------
print("\n[H5] Alta atividade de ticks -> continuacao?")
report.append("## H5 Alta Atividade\n\n")
for label, thr in [("Q75", tq75), ("Q90", tq90)]:
    for la in [1, 2]:
        wc = wp = count = 0
        for i in range(N - la):
            if candles[i]["n"] > thr and candles[i]["bull"] != 0:
                count += 1
                td = candles[i]["bull"]
                nxt = candles[i+la]["bull"]
                if nxt == td: wc += 1
                elif nxt == -td: wp += 1
        if count < 10: continue
        pct, ci = stats(wc, count)
        flag = " ** PASSA **" if ci[0] > BREAK_EVEN else ""
        print("  ticks>%s lag+%d: cont=%.1f%% IC=[%.1f%%,%.1f%%] n=%d%s" % (label, la, pct, ci[0], ci[1], count, flag))
        report.append("- ticks>%s lag+%d: %.1f%% IC=[%.1f%%,%.1f%%] n=%d%s\n" % (label, la, pct, ci[0], ci[1], count, flag.strip()))
        if ci[0] > BREAK_EVEN:
            all_edges.append(("H5 ticks>%s lag+%d" % (label, la), pct, ci, count, "cont"))
report.append("\n")

# ---------------------------------------------------------------------------
# H6. GRADE HORA x BANDA
# ---------------------------------------------------------------------------
print("\n[H6] Grade hora x banda de minuto")
report.append("## H6 Grade Hora x Minuto\n\n")
grid = []
for h in range(24):
    for band in range(4):
        bl = ["00-14","15-29","30-44","45-59"][band]
        sub = [c for c in candles if c["hour"]==h and c["mband"]==band]
        if len(sub) < 15: continue
        wc = sum(1 for c in sub if c["bull"] > 0)
        wp = sum(1 for c in sub if c["bull"] < 0)
        n  = len(sub)
        bw = max(wc, wp); bd = "CALL" if wc >= wp else "PUT"
        pct, ci = stats(bw, n)
        if ci[0] > BREAK_EVEN:
            grid.append((h, bl, pct, ci, n, bd))

grid.sort(key=lambda x: -x[3][0])
if grid:
    print("  ** COMBINACOES COM EDGE **")
    report.append("| Hora | Min | Acerto | IC | n | Dir |\n|------|-----|--------|----|---|-----|\n")
    for h, bl, pct, ci, n, d in grid:
        print("  %02dh min%s: %.1f%% IC=[%.1f%%,%.1f%%] n=%d %s" % (h, bl, pct, ci[0], ci[1], n, d))
        report.append("| %02dh | %s | %.1f%% | [%.1f%%,%.1f%%] | %d | %s |\n" % (h, bl, pct, ci[0], ci[1], n, d))
        all_edges.append(("H6 %02dh-%s" % (h, bl), pct, ci, n, d))
else:
    print("  Nenhuma combinacao com IC > %.2f%%" % BREAK_EVEN)
    report.append("Nenhuma.\n")
report.append("\n")

# ---------------------------------------------------------------------------
# RESUMO
# ---------------------------------------------------------------------------
print("\n" + "="*70)
print("RESUMO -- INEFICIENCIAS IC lower > %.2f%%" % BREAK_EVEN)
print("="*70)
all_edges.sort(key=lambda x: -x[2][0])

report.append("## RESUMO -- Ineficiencias Confirmadas\n\n")
if all_edges:
    report.append("| Hipotese | Acerto | IC lower | n | Direcao |\n|----------|--------|----------|---|--------|\n")
    for label, pct, ci, n, d in all_edges:
        print("  %-45s %.1f%%  IC lower=%.1f%%  n=%d  %s" % (label, pct, ci[0], n, d))
        report.append("| %s | %.1f%% | %.1f%% | %d | %s |\n" % (label, pct, ci[0], n, d))
else:
    print("  Nenhuma ineficiencia confirmada.")
    report.append("Nenhuma ineficiencia com IC lower > %.2f%%.\n" % BREAK_EVEN)

REPORT_PATH.write_text("".join(report), encoding="utf-8")
print("\n  Relatorio: %s" % REPORT_PATH)
print("Concluido.")
