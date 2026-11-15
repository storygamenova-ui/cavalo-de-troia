"""
Teste IS/OOS -- R9 (Alta Atividade de Ticks, lag+2)
=====================================================
Hipotese: vela com ticks > percentil X seguida de continuacao
na mesma direcao 2 velas depois tem edge estatistico.

Metodologia identica ao garimpo_out_of_sample.py:
  - Divisao CRONOLOGICA: treino = primeiros 66%, teste = ultimos 34%
  - Regra definida e congelada ANTES de ver o conjunto de teste
  - Teste rodado UMA UNICA VEZ

Uso:
  python teste_r9.py
"""

import json, math, os
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path

BASE_DIR   = Path(os.path.dirname(os.path.abspath(__file__)))
TICK_LOG   = BASE_DIR / "data" / "cryptoidx_ticks.jsonl"
PAIR       = "Z-CRY/IDX"
CS         = 60
TRAIN_FRAC = 0.66
BREAK_EVEN = 54.35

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
    pct = 100*wins/n if n else 0
    return pct, wilson_ci(wins, n)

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
for c in candles:
    c["ret"]  = (c["close"]-c["open"])/c["open"] if c["open"] != 0 else 0
    c["bull"] = 1 if c["ret"] > 0 else -1 if c["ret"] < 0 else 0
    dt = datetime.fromtimestamp(c["ts"], tz=timezone.utc)
    c["hour"] = dt.hour

print("  %d velas M1" % N)

# ---------------------------------------------------------------------------
split = int(N * TRAIN_FRAC)
train = candles[:split]
test  = candles[split:]
print("\n  Treino=%d  Teste=%d  (%.0f/%.0f%%)" % (len(train), len(test), TRAIN_FRAC*100, (1-TRAIN_FRAC)*100))

# ---------------------------------------------------------------------------
print("\n" + "="*60)
print("[1] TREINO -- encontrando threshold otimo")
print("="*60)
print("\n  Perc  threshold  n     acerto_IS  IC_lower")
print("  " + "-"*48)

tick_vals = sorted(c["n"] for c in train)
best_thr = None
best_pct = 0
best_perc = 0
candidates = []

for perc in [70, 75, 80, 85, 90, 92, 95]:
    idx = int(len(tick_vals) * perc / 100)
    thr = tick_vals[min(idx, len(tick_vals)-1)]
    w = l = 0
    for i in range(len(train) - 2):
        if train[i]["n"] > thr and train[i]["bull"] != 0:
            td = train[i]["bull"]
            fb = train[i+2]["bull"]
            if fb == td:   w += 1
            elif fb == -td: l += 1
    n = w + l
    if n < 10: continue
    pct, ci = stats(w, n)
    candidates.append((perc, thr, n, pct, ci))
    flag = " <-- candidato" if ci[0] > BREAK_EVEN else ""
    print("  P%2d%%  %-8d  %-4d  %.1f%%       %.1f%%%s" % (perc, thr, n, pct, ci[0], flag))
    if pct > best_pct and n >= 20:
        best_pct, best_thr, best_perc = pct, thr, perc

if best_thr is None:
    print("\n  Nenhum candidato viavel. R9 nao validada.")
    exit()

print("\n  ** Threshold: P%d%% = %d ticks (%.1f%% IS) **" % (best_perc, best_thr, best_pct))
print("  REGRA CONGELADA: n_ticks > %d -> lag+2 -> continua direcao" % best_thr)

# ---------------------------------------------------------------------------
print("\n" + "="*60)
print("[2] TESTE OOS -- uma unica vez")
print("="*60)

w_oos = l_oos = 0
sinais = []
for i in range(len(test) - 2):
    if test[i]["n"] > best_thr and test[i]["bull"] != 0:
        td  = test[i]["bull"]
        fb  = test[i+2]["bull"]
        dir = "CALL" if td > 0 else "PUT"
        res = "WIN" if fb == td else ("LOSS" if fb == -td else "TIE")
        sinais.append({"ts": test[i]["ts"], "dir": dir, "res": res, "h": test[i]["hour"]})
        if res == "WIN":  w_oos += 1
        elif res == "LOSS": l_oos += 1

n_oos = w_oos + l_oos
pct_oos, ci_oos = stats(w_oos, n_oos)
delta = pct_oos - best_pct

print("\n  Sinais OOS : %d" % len(sinais))
print("  Wins       : %d" % w_oos)
print("  Losses     : %d" % l_oos)
print("  Ties       : %d" % (len(sinais) - n_oos))
print("  Acerto OOS : %.1f%%  IC95=[%.1f%%,%.1f%%]" % (pct_oos, ci_oos[0], ci_oos[1]))
print("  Break-even : %.2f%%" % BREAK_EVEN)
print("  Delta IS->OOS: %+.1f pp" % delta)
print()

if ci_oos[0] > BREAK_EVEN:
    print("  VEREDICTO: [V] VALIDA -- IC lower %.1f%% > %.2f%%" % (ci_oos[0], BREAK_EVEN))
    if delta < -10:
        print("  ATENCAO: queda >10pp pode indicar overfitting. Monitorar.")
elif n_oos < 20:
    print("  VEREDICTO: [?] n=%d insuficiente -- coletar mais dados" % n_oos)
else:
    print("  VEREDICTO: [X] NAO VALIDA -- IC lower %.1f%% < %.2f%%" % (ci_oos[0], BREAK_EVEN))

# ---------------------------------------------------------------------------
print("\n  Por hora (OOS):")
by_h = defaultdict(lambda: {"w":0,"l":0})
for s in sinais:
    if s["res"] == "WIN":  by_h[s["h"]]["w"] += 1
    elif s["res"] == "LOSS": by_h[s["h"]]["l"] += 1

for h in sorted(by_h.keys()):
    w = by_h[h]["w"]; l = by_h[h]["l"]; n = w+l
    if n < 3: continue
    pct, ci = stats(w, n)
    flag = " *" if ci[0] > BREAK_EVEN else ""
    print("  %02dh: %.1f%% IC=[%.1f%%,%.1f%%] n=%d%s" % (h, pct, ci[0], ci[1], n, flag))

print("\n  Resumo:")
print("  R9: ticks > %d -> lag+2 -> continua direcao" % best_thr)
n_is = next((c[2] for c in candidates if c[1]==best_thr), 0)
print("  IS : %.1f%% (n=%d)" % (best_pct, n_is))
print("  OOS: %.1f%% IC=[%.1f%%,%.1f%%] (n=%d)" % (pct_oos, ci_oos[0], ci_oos[1], n_oos))
