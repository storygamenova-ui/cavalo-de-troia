"""
VAMOD - Garimpo: POC do Candle como Sinal
==========================================
H1: Posicao do POC no range do candle prediz proximo candle
H2: POC acima/abaixo/no close (suporte/resistencia)
H3: Deslocamento do POC entre candles (Tendencia de POC)
H4: Concentracao do POC (forca no nivel)
H5: Confluencia posicao + deslocamento
H6: Naked POC - preco retorna ao nivel do POC anterior?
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
    s = sorted(vals); pos = (len(s)-1)*frac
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

def build_candles(ticks, cs=60):
    candles = []; current = None
    for t in ticks:
        prov = parse(t.get("provider_time"))
        if not prov: continue
        cid = int(prov.timestamp()) // cs
        r = float(t["rate"])
        if current is None or cid != current["id"]:
            if current and len(current["ticks"]) >= 5: candles.append(current)
            current = {"id":cid,"open":r,"close":r,"high":r,"low":r,"ticks":[t]}
        else:
            current["close"]=r; current["high"]=max(current["high"],r); current["low"]=min(current["low"],r)
            current["ticks"].append(t)
    if current and len(current["ticks"]) >= 5: candles.append(current)
    return candles

def calc_poc(c):
    freq = defaultdict(int)
    for t in c["ticks"]: freq[round(float(t["rate"]),8)] += 1
    if not freq: return None,0,0,0
    poc = max(freq, key=freq.get)
    return poc, freq[poc], sum(freq.values()), len(freq)

def enrich(candles):
    out = []
    for c in candles:
        poc_price, poc_vol, total_vol, n_levels = calc_poc(c)
        rng = c["high"] - c["low"]
        poc_pos = (poc_price - c["low"]) / rng if rng > 0 else 0.5
        direction = 1 if c["close"]>c["open"] else (-1 if c["close"]<c["open"] else 0)
        out.append({**c,
            "poc_price": poc_price, "poc_vol": poc_vol,
            "total_vol": total_vol, "n_levels": n_levels,
            "poc_pos": poc_pos,
            "poc_vs_close": poc_price - c["close"],
            "poc_concentration": poc_vol/total_vol if total_vol else 0,
            "direction": direction, "rng": rng,
        })
    return out

def zone(pos):
    if pos < 0.25: return "FUNDO (0-25%)"
    if pos < 0.40: return "BAIXO (25-40%)"
    if pos < 0.60: return "MEIO  (40-60%)"
    if pos < 0.75: return "ALTO  (60-75%)"
    return "TOPO  (75-100%)"

def row(label, up, dn):
    n = up+dn
    if n == 0: return
    bias = 100*(up/n - 0.5)
    mk = " *** SINAL" if abs(bias)>=4.35 else (" * fraco" if abs(bias)>=2 else "")
    print("  {:<28} n={:4d}  UP={:5.1f}%  DN={:5.1f}%  vies={:+5.1f}pp{}".format(
        label, n, 100*up/n, 100*dn/n, bias, mk))

def main():
    path = sys.argv[1] if len(sys.argv)>1 else DEFAULT_LOG
    ticks = load(path, PAIR)
    candles = enrich(build_candles(ticks, CANDLE_SIZE_S))
    n = len(candles)
    print("[*] {} candles com POC calculado\n".format(n))

    # ── DESCRITIVO ────────────────────────────────────────────────────────
    positions = [c["poc_pos"] for c in candles]
    concentrations = [c["poc_concentration"] for c in candles]
    print("=" * 66)
    print("DESCRITIVO DO POC")
    print("=" * 66)
    print("  Posicao no range  p10={:.2f} p25={:.2f} p50={:.2f} p75={:.2f} p90={:.2f}".format(
        pct(positions,.10),pct(positions,.25),pct(positions,.50),pct(positions,.75),pct(positions,.90)))
    zcounts = defaultdict(int)
    for c in candles: zcounts[zone(c["poc_pos"])] += 1
    for z in ["FUNDO (0-25%)","BAIXO (25-40%)","MEIO  (40-60%)","ALTO  (60-75%)","TOPO  (75-100%)"]:
        print("    {}: {:3d} ({:.1f}%)  {}".format(z, zcounts[z], 100*zcounts[z]/n, "#"*(zcounts[z]//4)))
    print("  Concentracao POC  p50={:.1f}%  p75={:.1f}%  p90={:.1f}%  max={:.1f}%".format(
        100*pct(concentrations,.50),100*pct(concentrations,.75),
        100*pct(concentrations,.90),100*max(concentrations)))

    # ── H1: ZONA DO POC ───────────────────────────────────────────────────
    print()
    print("=" * 66)
    print("H1: Zona do POC -> direcao do PROXIMO candle")
    print("=" * 66)
    zr = defaultdict(lambda:[0,0])
    for i in range(n-1):
        nxt = candles[i+1]
        if nxt["direction"]==0: continue
        z = zone(candles[i]["poc_pos"])
        if nxt["direction"]==1: zr[z][0]+=1
        else: zr[z][1]+=1
    for z in ["FUNDO (0-25%)","BAIXO (25-40%)","MEIO  (40-60%)","ALTO  (60-75%)","TOPO  (75-100%)"]:
        row(z, *zr[z])

    # ── H2: POC vs CLOSE ──────────────────────────────────────────────────
    print()
    print("=" * 66)
    print("H2: POC acima/abaixo/no close -> direcao do proximo candle")
    print("  POC acima close = resistencia | POC abaixo = suporte confirmado")
    print("=" * 66)
    pcr = defaultdict(lambda:[0,0])
    for i in range(n-1):
        c = candles[i]; nxt = candles[i+1]
        if nxt["direction"]==0: continue
        tol = c["rng"]*0.05 if c["rng"]>0 else 1e-10
        k = "POC ACIMA close" if c["poc_vs_close"]>tol else ("POC ABAIXO close" if c["poc_vs_close"]<-tol else "POC NO close")
        if nxt["direction"]==1: pcr[k][0]+=1
        else: pcr[k][1]+=1
    for k in ["POC ACIMA close","POC NO close","POC ABAIXO close"]: row(k, *pcr[k])

    # ── H3: DESLOCAMENTO DO POC ───────────────────────────────────────────
    print()
    print("=" * 66)
    print("H3: POC subiu/igual/desceu vs candle anterior -> proximo candle")
    print("  (base da Seta 1 - Tendencia de POC do Garimpeiro)")
    print("=" * 66)
    dr = defaultdict(lambda:[0,0])
    for i in range(1, n-1):
        disp = candles[i]["poc_price"] - candles[i-1]["poc_price"]
        nxt = candles[i+1]
        if nxt["direction"]==0: continue
        k = "POC SUBIU" if disp>0 else ("POC DESCEU" if disp<0 else "POC IGUAL")
        if nxt["direction"]==1: dr[k][0]+=1
        else: dr[k][1]+=1
    for k in ["POC SUBIU","POC IGUAL","POC DESCEU"]: row(k, *dr[k])

    # ── H3b: 2 deslocamentos consecutivos (tendencia de POC) ──────────────
    print()
    print("H3b: 2 deslocamentos de POC na mesma direcao -> proximo candle")
    print("  (POC subiu 2x seguidas = tendencia de POC confirmada)")
    dr2 = defaultdict(lambda:[0,0])
    for i in range(2, n-1):
        d1 = candles[i-1]["poc_price"] - candles[i-2]["poc_price"]
        d2 = candles[i]["poc_price"] - candles[i-1]["poc_price"]
        nxt = candles[i+1]
        if nxt["direction"]==0: continue
        if d1>0 and d2>0: k="POC++"
        elif d1<0 and d2<0: k="POC--"
        elif d1>0 and d2<0: k="POC+-"
        elif d1<0 and d2>0: k="POC-+"
        else: k="POC_MIXED"
        if nxt["direction"]==1: dr2[k][0]+=1
        else: dr2[k][1]+=1
    for k in ["POC++","POC--","POC+-","POC-+","POC_MIXED"]:
        if sum(dr2[k])>=10: row(k, *dr2[k])

    # ── H4: CONCENTRACAO ──────────────────────────────────────────────────
    print()
    print("=" * 66)
    print("H4: Concentracao do POC (% ticks no nivel) -> sinal mais forte?")
    print("=" * 66)
    cp75 = pct(concentrations, 0.75)
    cp25 = pct(concentrations, 0.25)
    cr = {"alta":[0,0],"media":[0,0],"baixa":[0,0]}
    for i in range(n-1):
        c = candles[i]; nxt = candles[i+1]
        if nxt["direction"]==0: continue
        if c["poc_concentration"]>=cp75: k="alta"
        elif c["poc_concentration"]<=cp25: k="baixa"
        else: k="media"
        if nxt["direction"]==1: cr[k][0]+=1
        else: cr[k][1]+=1
    row("Alta concentracao (>p75={:.1f}%)".format(100*cp75), *cr["alta"])
    row("Media concentracao", *cr["media"])
    row("Baixa concentracao (<p25={:.1f}%)".format(100*cp25), *cr["baixa"])

    # ── H5: CONFLUENCIA zona + deslocamento ───────────────────────────────
    print()
    print("=" * 66)
    print("H5: CONFLUENCIA - Zona do POC + Deslocamento do POC")
    print("=" * 66)
    conf = defaultdict(lambda:[0,0])
    for i in range(1, n-1):
        disp = candles[i]["poc_price"] - candles[i-1]["poc_price"]
        dl = "POC+" if disp>0 else ("POC-" if disp<0 else "POC=")
        zl = "TOP" if candles[i]["poc_pos"]>=0.6 else ("BOT" if candles[i]["poc_pos"]<=0.4 else "MID")
        k = "{}_{}".format(dl, zl)
        nxt = candles[i+1]
        if nxt["direction"]==0: continue
        if nxt["direction"]==1: conf[k][0]+=1
        else: conf[k][1]+=1
    for k in sorted(conf.keys()):
        if sum(conf[k])>=10: row(k, *conf[k])

    # ── H5b: CONFLUENCIA zona + deslocamento + direcao do candle atual ────
    print()
    print("H5b: CONFLUENCIA tripla - Zona + Deslocamento + Direcao candle atual")
    conf3 = defaultdict(lambda:[0,0])
    for i in range(1, n-1):
        disp = candles[i]["poc_price"] - candles[i-1]["poc_price"]
        dl = "POC+" if disp>0 else ("POC-" if disp<0 else "POC=")
        zl = "TOP" if candles[i]["poc_pos"]>=0.6 else ("BOT" if candles[i]["poc_pos"]<=0.4 else "MID")
        dl2 = "C+" if candles[i]["direction"]==1 else ("C-" if candles[i]["direction"]==-1 else "C=")
        k = "{}_{}_{}".format(dl, zl, dl2)
        nxt = candles[i+1]
        if nxt["direction"]==0: continue
        if nxt["direction"]==1: conf3[k][0]+=1
        else: conf3[k][1]+=1
    for k in sorted(conf3.keys()):
        if sum(conf3[k])>=8: row(k, *conf3[k])

    # ── H6: NAKED POC ─────────────────────────────────────────────────────
    print()
    print("=" * 66)
    print("H6: Naked POC - Com que frequencia o preco retorna ao POC anterior?")
    print("=" * 66)
    touched_next = 0
    total_naked = 0
    dist_list = []
    touch_dir = [0,0]

    for i in range(n-1):
        poc = candles[i]["poc_price"]
        total_naked += 1
        # Verifica nos proximos 10 candles
        for j in range(i+1, min(i+11, n)):
            c = candles[j]
            if c["low"] <= poc <= c["high"]:
                if j == i+1: touched_next += 1
                dist_list.append(j-i)
                if c["direction"]==1: touch_dir[0]+=1
                elif c["direction"]==-1: touch_dir[1]+=1
                break

    touched_any = len(dist_list)
    print("  Testado no candle seguinte:   {}/{} ({:.1f}%)".format(
        touched_next, total_naked, 100*touched_next/total_naked))
    print("  Testado em ate 10 candles:    {}/{} ({:.1f}%)".format(
        touched_any, total_naked, 100*touched_any/total_naked))
    if dist_list:
        print("  Candles ate testar: p25={:.0f}  p50={:.0f}  p75={:.0f}  p90={:.0f}".format(
            pct(dist_list,.25),pct(dist_list,.50),pct(dist_list,.75),pct(dist_list,.90)))
    n_td = sum(touch_dir)
    if n_td > 0:
        bias_touch = 100*(touch_dir[0]/n_td - 0.5)
        mk = " *** SINAL" if abs(bias_touch)>=4.35 else (" * fraco" if abs(bias_touch)>=2 else "")
        print("  Direcao do candle que testa o Naked POC:")
        print("    UP={:.1f}%  DN={:.1f}%  vies={:+.1f}pp{}".format(
            100*touch_dir[0]/n_td, 100*touch_dir[1]/n_td, bias_touch, mk))

    print()
    print("=" * 66)
    print("RESUMO - Sinais de POC encontrados")
    print("=" * 66)
    print("  Break-even payout 84%: 54.35% | Vies minimo necessario: +4.35pp")
    print("  TODOS os resultados sao IN-SAMPLE (n=541 candles)")
    print("  Regras com n<30 tem variancia muito alta - nao confiar isoladamente")

if __name__ == "__main__":
    main()