"""
Engenharia Reversa -- Z-CRY/IDX (Binomo)
========================================
Objetivo: descobrir ineficiencias no gerador do Z-CRYPTO IDX que possam
ser exploradas para operacoes vencedoras.

Analises:
  A. Correlacao com BTC/ETH/BNB (Binance API publica)
  B. Autocorrelacao dos retornos em multiplos lags
  C. Reversao a media forcada por magnitude do movimento
  D. FFT para detectar ciclos periodicos
  E. Assimetria de retornos por horario UTC
  F. Runs test (aleatoriedade das sequencias)

Uso:
  python engenharia_reversa.py
  python engenharia_reversa.py --skip-download   # reusar cache de cripto
"""

import json, math, os, sys, time, urllib.request
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path
from statistics import mean, stdev

BASE_DIR    = Path(os.path.dirname(os.path.abspath(__file__)))
TICK_LOG    = BASE_DIR / "data" / "cryptoidx_ticks.jsonl"
CACHE_DIR   = BASE_DIR / "data" / "er_cache"
REPORT_PATH = BASE_DIR / "data" / "engenharia_reversa_report.md"
PAIR        = "Z-CRY/IDX"
CS          = 60   # candle size M1 em segundos
SKIP_DL     = "--skip-download" in sys.argv
CACHE_DIR.mkdir(parents=True, exist_ok=True)

# ---------------------------------------------------------------------------
# UTILIDADES
# ---------------------------------------------------------------------------
def parse_dt(v):
    if not v: return None
    try: return datetime.fromisoformat(v.replace("Z", "+00:00"))
    except: return None

def pearson(x, y):
    n = len(x)
    if n < 3: return 0.0
    mx, my = mean(x), mean(y)
    num = sum((x[i]-mx)*(y[i]-my) for i in range(n))
    dx = sum((v-mx)**2 for v in x)**0.5
    dy = sum((v-my)**2 for v in y)**0.5
    return num/(dx*dy) if dx*dy > 0 else 0.0

def spearman(x, y):
    n = len(x)
    rx = sorted(range(n), key=lambda i: x[i])
    ry = sorted(range(n), key=lambda i: y[i])
    rank_x = [0]*n; rank_y = [0]*n
    for r, i in enumerate(rx): rank_x[i] = r
    for r, i in enumerate(ry): rank_y[i] = r
    return pearson(rank_x, rank_y)

def autocorr(series, lag):
    n = len(series)
    if n <= lag + 2: return 0.0
    return pearson(series[:n-lag], series[lag:])

def wilson_ci(wins, n, z=1.96):
    if n == 0: return 0.0, 100.0
    p = wins/n
    denom  = 1 + z*z/n
    center = (p + z*z/(2*n)) / denom
    spread = (z * math.sqrt(p*(1-p)/n + z*z/(4*n*n))) / denom
    return max(0,(center-spread)*100), min(100,(center+spread)*100)

# ---------------------------------------------------------------------------
# FASE 0 -- Carregar ticks e construir velas M1
# ---------------------------------------------------------------------------
print("\n[1/6] Carregando ticks Z-CRY/IDX...")
ticks_raw = []
with TICK_LOG.open(encoding="utf-8") as f:
    for line in f:
        try:
            t = json.loads(line.strip())
            if t.get("pair") == PAIR and isinstance(t.get("rate"), (int,float)):
                ticks_raw.append(t)
        except: pass

print("  %d ticks | %s -> %s" % (len(ticks_raw), ticks_raw[0]["provider_time"][:10], ticks_raw[-1]["provider_time"][:10]))

def build_candles(ticks):
    cs = {}
    for t in ticks:
        dt = parse_dt(t.get("provider_time"))
        if not dt: continue
        cid = int(dt.timestamp()) // CS
        r   = float(t["rate"])
        if cid not in cs:
            cs[cid] = {"ts": cid*CS, "open": r, "high": r, "low": r, "close": r, "n": 1}
        else:
            c = cs[cid]
            c["high"]  = max(c["high"], r)
            c["low"]   = min(c["low"],  r)
            c["close"] = r
            c["n"]    += 1
    return sorted(cs.values(), key=lambda c: c["ts"])

candles_idx = build_candles(ticks_raw)
print("  %d velas M1 construidas" % len(candles_idx))

rets   = [(c["close"]-c["open"])/c["open"] for c in candles_idx if c["open"] != 0]
dirs   = [1 if r > 0 else -1 if r < 0 else 0 for r in rets]

# ---------------------------------------------------------------------------
# FASE A -- Download Binance
# ---------------------------------------------------------------------------
def binance_klines(symbol, start_ms, end_ms):
    all_k = []
    url_b = "https://api.binance.com/api/v3/klines"
    cur   = start_ms
    while cur < end_ms:
        url = "%s?symbol=%s&interval=1m&startTime=%d&endTime=%d&limit=1000" % (url_b, symbol, cur, end_ms)
        try:
            with urllib.request.urlopen(url, timeout=20) as r:
                data = json.loads(r.read())
                if not data: break
                all_k.extend(data)
                cur = data[-1][0] + 60000
                time.sleep(0.3)
        except Exception as e:
            print("    Erro %s: %s" % (symbol, e)); break
    return all_k

start_dt = parse_dt(ticks_raw[0]["provider_time"])
end_dt   = parse_dt(ticks_raw[-1]["provider_time"])
start_ms = int(start_dt.timestamp() * 1000)
end_ms   = int(end_dt.timestamp()   * 1000)

crypto = {}
for sym in ["BTCUSDT", "ETHUSDT", "BNBUSDT"]:
    cf = CACHE_DIR / ("%s_m1.json" % sym)
    if SKIP_DL and cf.exists():
        with cf.open() as f: crypto[sym] = json.load(f)
        print("  %s: %d velas (cache)" % (sym, len(crypto[sym])))
    else:
        print("\n[2/6] Baixando %s da Binance..." % sym)
        kl = binance_klines(sym, start_ms, end_ms)
        candles = [{"ts": int(k[0])//1000, "open": float(k[1]), "close": float(k[4])} for k in kl]
        crypto[sym] = candles
        with cf.open("w") as f: json.dump(candles, f)
        print("  %s: %d velas salvas" % (sym, len(candles)))

# ---------------------------------------------------------------------------
# FASE A -- Correlacao
# ---------------------------------------------------------------------------
print("\n[3/6] Correlacoes Z-CRY/IDX vs criptos...")

def align(ca, cb):
    mb = {c["ts"]: c for c in cb}
    ra, rb = [], []
    for c in ca:
        x = mb.get(c["ts"])
        if x and c["open"] != 0 and x["open"] != 0:
            ra.append((c["close"]-c["open"])/c["open"])
            rb.append((x["close"]-x["open"])/x["open"])
    return ra, rb

corr_results = {}
for sym, candles in crypto.items():
    ra, rb = align(candles_idx, candles)
    if len(ra) < 100: continue
    p  = pearson(ra, rb)
    sp = spearman(ra, rb)
    corr_results[sym] = {"pearson": p, "spearman": sp, "n": len(ra)}
    print("  %s: Pearson=%+.4f  Spearman=%+.4f  n=%d" % (sym, p, sp, len(ra)))

print("\n  Correlacao com lag (IDX segue cripto com delay?):")
lag_results = {}
for sym, candles in crypto.items():
    ra, rb = align(candles_idx, candles)
    if len(ra) < 200: continue
    best_lag, best_c = 0, 0
    row = {}
    for lag in [1, 2, 3, 5, 10]:
        if lag >= len(ra): continue
        c = pearson(ra[lag:], rb[:-lag])
        row[lag] = c
        if abs(c) > abs(best_c): best_c, best_lag = c, lag
    lag_results[sym] = row
    print("  %s: melhor lag=%dmin corr=%+.4f | %s" % (
        sym, best_lag, best_c,
        "  ".join("lag%d=%+.3f" % (k,v) for k,v in row.items())))

# ---------------------------------------------------------------------------
# FASE B -- Autocorrelacao
# ---------------------------------------------------------------------------
print("\n[4/6] Autocorrelacao dos retornos M1...")
ac_results = {}
for lag in range(1, 11):
    ac = autocorr(rets, lag)
    ac_results[lag] = ac
    flag = " <-- INEFICIENCIA" if abs(ac) > 0.05 else ""
    print("  Lag %2d: %+.4f%s" % (lag, ac, flag))

# ---------------------------------------------------------------------------
# FASE C -- Reversao a media por magnitude
# ---------------------------------------------------------------------------
print("\n[5/6] Reversao a media vs momentum...")
abs_rets = sorted(abs(r) for r in rets if r != 0)
q75 = abs_rets[int(len(abs_rets)*0.75)]
q90 = abs_rets[int(len(abs_rets)*0.90)]
print("  Q75=%.2e  Q90=%.2e" % (q75, q90))

groups = {
    "pequeno (0-75th)": [(r, rets[i+1]) for i,r in enumerate(rets[:-1]) if abs(r) <= q75],
    "medio (75-90th)":  [(r, rets[i+1]) for i,r in enumerate(rets[:-1]) if q75 < abs(r) <= q90],
    "grande (>90th)":   [(r, rets[i+1]) for i,r in enumerate(rets[:-1]) if abs(r) > q90],
}
rev_results = {}
for label, pairs in groups.items():
    if not pairs: continue
    up   = [(r,n) for r,n in pairs if r > 0]
    down = [(r,n) for r,n in pairs if r < 0]
    ru = sum(1 for r,n in up   if n < 0)
    rd = sum(1 for r,n in down if n > 0)
    nu, nd = len(up), len(down)
    pru = 100*ru/nu if nu else 0
    prd = 100*rd/nd if nd else 0
    ci_u = wilson_ci(ru, nu)
    ci_d = wilson_ci(rd, nd)
    rev_results[label] = {"pru": pru, "ci_u": ci_u, "nu": nu, "prd": prd, "ci_d": ci_d, "nd": nd}
    print("  %s:" % label)
    print("    Apos subida->cai: %.1f%% IC=[%.1f%%,%.1f%%] n=%d" % (pru, ci_u[0], ci_u[1], nu))
    print("    Apos queda->sobe: %.1f%% IC=[%.1f%%,%.1f%%] n=%d" % (prd, ci_d[0], ci_d[1], nd))

# ---------------------------------------------------------------------------
# FASE D -- FFT ciclos periodicos
# ---------------------------------------------------------------------------
print("\n  FFT -- ciclos periodicos (pode demorar ~30s)...")
step = 5
sub  = dirs[::step]
n    = len(sub)
top  = []
for k in range(1, min(n//2, 500)):
    re = sum(sub[j]*math.cos(2*math.pi*k*j/n) for j in range(n))
    im = sum(sub[j]*math.sin(2*math.pi*k*j/n) for j in range(n))
    mag = math.sqrt(re**2 + im**2) / n
    top.append((n/k * step, mag))
top.sort(key=lambda x: -x[1])
fft_top = top[:10]
print("  Top 10 ciclos (minutos):")
for pmin, mag in fft_top:
    flag = " <-- CICLO FORTE" if mag > 0.05 else ""
    print("  Periodo=%7.1fmin (%.1fh)  mag=%.4f%s" % (pmin, pmin/60, mag, flag))

# ---------------------------------------------------------------------------
# FASE E -- Assimetria por hora
# ---------------------------------------------------------------------------
print("\n  Assimetria por hora UTC:")
by_h = defaultdict(list)
for c in candles_idx:
    dt = datetime.fromtimestamp(c["ts"], tz=timezone.utc)
    r  = (c["close"]-c["open"])/c["open"] if c["open"] != 0 else 0
    by_h[dt.hour].append(r)

hour_results = {}
for h in sorted(by_h.keys()):
    rs = by_h[h]
    n  = len(rs)
    if n < 20: continue
    pos = sum(1 for r in rs if r > 0)
    pct = 100*pos/n
    ci  = wilson_ci(pos, n)
    std = stdev(rs) if n > 1 else 0
    hour_results[h] = {"n": n, "pct": pct, "ci": ci, "std": std}
    flag = " *" if ci[0] > 55 or ci[1] < 45 else ""
    print("  %02dh n=%4d  bull=%.1f%%  IC=[%.1f%%,%.1f%%]  std=%.2e%s" % (h, n, pct, ci[0], ci[1], std, flag))

# ---------------------------------------------------------------------------
# FASE F -- Runs test
# ---------------------------------------------------------------------------
print("\n  Runs test:")
runs = 1
for i in range(1, len(dirs)):
    if dirs[i] != 0 and dirs[i-1] != 0 and dirs[i] != dirs[i-1]:
        runs += 1
n_tot  = sum(1 for d in dirs if d != 0)
n_up   = sum(1 for d in dirs if d > 0)
n_down = sum(1 for d in dirs if d < 0)
mu_r   = (2*n_up*n_down / n_tot) + 1
var_r  = (2*n_up*n_down*(2*n_up*n_down-n_tot)) / (n_tot**2*(n_tot-1))
z_r    = (runs - mu_r) / math.sqrt(var_r) if var_r > 0 else 0
print("  Runs=%d  Esperado=%.0f  Z=%.3f" % (runs, mu_r, z_r))
if abs(z_r) > 1.96:
    print("  RESULTADO: %s (p<5%%)" % ("REVERSAO A MEDIA" if z_r < 0 else "TENDENCIA"))
else:
    print("  RESULTADO: aleatorio (p>5%%)")

# ---------------------------------------------------------------------------
# RELATORIO
# ---------------------------------------------------------------------------
print("\n  Salvando relatorio...")
out = []
out.append("# Engenharia Reversa -- Z-CRY/IDX\n\n")
out.append("Data: %s\n" % datetime.now().strftime("%Y-%m-%d %H:%M"))
out.append("Periodo: %s -> %s | Ticks: %d | Velas M1: %d\n\n" % (
    ticks_raw[0]["provider_time"][:10], ticks_raw[-1]["provider_time"][:10],
    len(ticks_raw), len(candles_idx)))

out.append("## A. Correlacao com Criptos\n\n")
for sym, v in corr_results.items():
    out.append("- %s: Pearson=%+.4f  Spearman=%+.4f  n=%d\n" % (sym, v["pearson"], v["spearman"], v["n"]))
out.append("\n### Correlacao com Lag\n\n")
for sym, row in lag_results.items():
    out.append("- %s: %s\n" % (sym, "  ".join("lag%d=%+.3f"%(k,v) for k,v in row.items())))

out.append("\n## B. Autocorrelacao dos Retornos M1\n\n")
for lag, ac in ac_results.items():
    flag = " **INEFICIENCIA**" if abs(ac) > 0.05 else ""
    out.append("- Lag %2d: %+.4f%s\n" % (lag, ac, flag))

out.append("\n## C. Reversao a Media\n\n")
for label, v in rev_results.items():
    out.append("### %s\n" % label)
    out.append("- Apos subida->cai: %.1f%% IC=[%.1f%%,%.1f%%] n=%d\n" % (v["pru"], v["ci_u"][0], v["ci_u"][1], v["nu"]))
    out.append("- Apos queda->sobe: %.1f%% IC=[%.1f%%,%.1f%%] n=%d\n\n" % (v["prd"], v["ci_d"][0], v["ci_d"][1], v["nd"]))

out.append("## D. Ciclos Periodicos (FFT)\n\n")
for pmin, mag in fft_top:
    flag = " **CICLO FORTE**" if mag > 0.05 else ""
    out.append("- %.0fmin (%.1fh)  mag=%.4f%s\n" % (pmin, pmin/60, mag, flag))

out.append("\n## E. Assimetria por Hora UTC\n\n")
out.append("| Hora | n | Bull%% | IC95 | Std |\n|------|---|-------|------|-----|\n")
for h, v in hour_results.items():
    flag = " *" if v["ci"][0] > 55 or v["ci"][1] < 45 else ""
    out.append("| %02dh | %d | %.1f%%%s | [%.1f%%,%.1f%%] | %.2e |\n" % (
        h, v["n"], v["pct"], flag, v["ci"][0], v["ci"][1], v["std"]))

out.append("\n## F. Runs Test\n\n")
out.append("- Runs=%d  Esperado=%.0f  Z=%.3f\n" % (runs, mu_r, z_r))
result_str = ("REVERSAO A MEDIA (p<5%%)" if z_r < 0 else "TENDENCIA (p<5%%)") if abs(z_r) > 1.96 else "aleatorio (p>5%%)"
out.append("- Resultado: **%s**\n" % result_str)

out.append("\n## Conclusoes\n\n*(preencher apos analise)*\n")

REPORT_PATH.write_text("".join(out), encoding="utf-8")
print("  Relatorio salvo: %s" % REPORT_PATH)
print("\nEngenharia reversa concluida.")
