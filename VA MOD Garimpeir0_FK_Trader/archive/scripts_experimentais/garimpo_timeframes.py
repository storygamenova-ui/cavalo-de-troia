"""
VAMOD - Comparativo de Sinais de POC por Timeframe
===================================================
Roda as mesmas hipoteses para candles de 30s, 60s (M1) e 120s (M2).
Compara qual timeframe tem sinais mais fortes e amostra suficiente.
"""
import json, math, sys, os
from datetime import datetime
from collections import defaultdict

DEFAULT_LOG = os.path.join(os.path.dirname(__file__), "data", "cryptoidx_ticks.jsonl")
PAIR = "Z-CRY/IDX"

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

def build_candles(ticks, cs):
    candles = []; current = None
    for t in ticks:
        prov = parse(t.get("provider_time"))
        if not prov: continue
        cid = int(prov.timestamp()) // cs
        r = float(t["rate"])
        if current is None or cid != current["id"]:
            if current and len(current["ticks"]) >= 3: candles.append(current)
            current = {"id":cid,"open":r,"close":r,"high":r,"low":r,"ticks":[t]}
        else:
            current["close"]=r; current["high"]=max(current["high"],r)
            current["low"]=min(current["low"],r); current["ticks"].append(t)
    if current and len(current["ticks"]) >= 3: candles.append(current)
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
        last5 = [float(t["rate"]) for t in c["ticks"][-5:]]
        press5 = sum(1 if b>a else -1 if b<a else 0 for a,b in zip(last5,last5[1:]))
        out.append({**c,
            "poc_price": poc_price, "poc_vol": poc_vol,
            "total_vol": total_vol, "n_levels": n_levels,
            "poc_pos": poc_pos,
            "poc_vs_close": poc_price - c["close"],
            "poc_concentration": poc_vol/total_vol if total_vol else 0,
            "direction": direction, "rng": rng, "press5": press5,
        })
    return out

def zone(pos):
    if pos < 0.25: return "FUNDO"
    if pos < 0.40: return "BAIXO"
    if pos < 0.60: return "MEIO"
    if pos < 0.75: return "ALTO"
    return "TOPO"

def bias_str(up, dn):
    n = up+dn
    if n == 0: return None, 0
    b = 100*(up/n - 0.5)
    mk = "*** SINAL" if abs(b)>=4.35 else ("* fraco" if abs(b)>=2 else "ruido")
    return mk, b

def analyze(candles, label):
    n = len(candles)
    print("\n" + "="*66)
    print("TIMEFRAME: {}  ({} candles)".format(label, n))
    print("="*66)

    # ── H1: Zona do POC ───────────────────────────────────────────────────
    print("\n  [H1] Zona do POC -> proximo candle")
    print("  {:<8} {:>6} {:>8} {:>8} {:>10} {:>12}".format(
        "Zona","n","UP%","DN%","vies","status"))
    zr = defaultdict(lambda:[0,0])
    for i in range(n-1):
        nxt = candles[i+1]
        if nxt["direction"]==0: continue
        z = zone(candles[i]["poc_pos"])
        if nxt["direction"]==1: zr[z][0]+=1
        else: zr[z][1]+=1
    for z in ["FUNDO","BAIXO","MEIO","ALTO","TOPO"]:
        up,dn = zr[z]; tot=up+dn
        if tot<5: continue
        mk,b = bias_str(up,dn)
        print("  {:<8} {:>6} {:>7.1f}% {:>7.1f}% {:>+9.1f}pp {:>12}".format(
            z,tot,100*up/tot,100*dn/tot,b,mk))

    # ── H3: Deslocamento do POC ───────────────────────────────────────────
    print("\n  [H3] Deslocamento do POC vs anterior -> proximo candle")
    print("  {:<12} {:>6} {:>8} {:>8} {:>10} {:>12}".format(
        "Movimento","n","UP%","DN%","vies","status"))
    dr = defaultdict(lambda:[0,0])
    for i in range(1,n-1):
        disp = candles[i]["poc_price"] - candles[i-1]["poc_price"]
        nxt = candles[i+1]
        if nxt["direction"]==0: continue
        k = "POC_SUBIU" if disp>0 else ("POC_DESCEU" if disp<0 else "POC_IGUAL")
        if nxt["direction"]==1: dr[k][0]+=1
        else: dr[k][1]+=1
    for k in ["POC_SUBIU","POC_IGUAL","POC_DESCEU"]:
        up,dn = dr[k]; tot=up+dn
        if tot<5: continue
        mk,b = bias_str(up,dn)
        print("  {:<12} {:>6} {:>7.1f}% {:>7.1f}% {:>+9.1f}pp {:>12}".format(
            k,tot,100*up/tot,100*dn/tot,b,mk))

    # ── H2: POC vs Close ─────────────────────────────────────────────────
    print("\n  [H2] POC vs Close -> proximo candle")
    print("  {:<20} {:>6} {:>8} {:>8} {:>10} {:>12}".format(
        "Situacao","n","UP%","DN%","vies","status"))
    pcr = defaultdict(lambda:[0,0])
    for i in range(n-1):
        c=candles[i]; nxt=candles[i+1]
        if nxt["direction"]==0: continue
        tol = c["rng"]*0.05 if c["rng"]>0 else 1e-10
        k = "POC_ACIMA" if c["poc_vs_close"]>tol else ("POC_ABAIXO" if c["poc_vs_close"]<-tol else "POC_NO_CLOSE")
        if nxt["direction"]==1: pcr[k][0]+=1
        else: pcr[k][1]+=1
    for k in ["POC_ACIMA","POC_NO_CLOSE","POC_ABAIXO"]:
        up,dn = pcr[k]; tot=up+dn
        if tot<5: continue
        mk,b = bias_str(up,dn)
        print("  {:<20} {:>6} {:>7.1f}% {:>7.1f}% {:>+9.1f}pp {:>12}".format(
            k,tot,100*up/tot,100*dn/tot,b,mk))

    # ── H4: Concentracao do POC ───────────────────────────────────────────
    concs = [c["poc_concentration"] for c in candles]
    cp75 = pct(concs,0.75); cp25 = pct(concs,0.25)
    print("\n  [H4] Concentracao do POC (p25={:.1f}%, p75={:.1f}%)".format(100*cp25,100*cp75))
    cr = {"alta":[0,0],"media":[0,0],"baixa":[0,0]}
    for i in range(n-1):
        c=candles[i]; nxt=candles[i+1]
        if nxt["direction"]==0: continue
        k = "alta" if c["poc_concentration"]>=cp75 else ("baixa" if c["poc_concentration"]<=cp25 else "media")
        if nxt["direction"]==1: cr[k][0]+=1
        else: cr[k][1]+=1
    for k in ["alta","media","baixa"]:
        up,dn=cr[k]; tot=up+dn
        if tot<5: continue
        mk,b = bias_str(up,dn)
        print("  {:<8} {:>6} {:>7.1f}% {:>7.1f}% {:>+9.1f}pp {:>12}".format(
            k,tot,100*up/tot,100*dn/tot,b,mk))

    # ── H6: Naked POC ─────────────────────────────────────────────────────
    touched_next=0; total=n-1; dist_list=[]
    for i in range(n-1):
        poc = candles[i]["poc_price"]
        for j in range(i+1, min(i+11,n)):
            c=candles[j]
            if c["low"]<=poc<=c["high"]:
                if j==i+1: touched_next+=1
                dist_list.append(j-i)
                break
    print("\n  [H6] Naked POC:")
    print("    Testado no prox candle:    {}/{} ({:.1f}%)".format(
        touched_next,total,100*touched_next/total if total else 0))
    print("    Testado em ate 10 candles: {}/{} ({:.1f}%)".format(
        len(dist_list),total,100*len(dist_list)/total if total else 0))
    if dist_list:
        print("    Distancia p50={:.0f}  p75={:.0f}  p90={:.0f} candles".format(
            pct(dist_list,.50),pct(dist_list,.75),pct(dist_list,.90)))

    # ── Momentum de candles ───────────────────────────────────────────────
    print("\n  [MOMENTUM] N candles consecutivos -> continua?")
    cdirs = [c["direction"] for c in candles]
    for window in [2,3,4]:
        cont=rev=0
        for i in range(window,len(cdirs)):
            prev_w=cdirs[i-window:i]; curr=cdirs[i]
            if curr==0 or 0 in prev_w or len(set(prev_w))!=1: continue
            d=prev_w[0]
            if curr==d: cont+=1
            else: rev+=1
        tot=cont+rev
        if tot<5: continue
        mk,b = bias_str(cont,rev)  # perspectiva de continuar
        print("  {}_candles_iguais: n={:4d}  continua={:.1f}%  reverte={:.1f}%  vies_cont={:+.1f}pp  {}".format(
            window,tot,100*cont/tot,100*rev/tot,b,mk))

    # ── Melhor sinal resumido ─────────────────────────────────────────────
    print()

def main():
    path = sys.argv[1] if len(sys.argv)>1 else DEFAULT_LOG
    ticks = load(path, PAIR)
    print("[*] {} ticks carregados".format(len(ticks)))
    print("[*] Break-even payout 84%: 54.35%  |  Vies minimo: +4.35pp")

    for cs, label in [(30,"30s"), (60,"M1 (60s)"), (120,"M2 (120s)")]:
        raw = build_candles(ticks, cs)
        candles = enrich(raw)
        analyze(candles, label)

    print("=" * 66)
    print("COMPARATIVO FINAL")
    print("=" * 66)
    summary = []
    for cs, label in [(30,"30s"), (60,"M1"), (120,"M2")]:
        raw = build_candles(ticks, cs)
        candles = enrich(raw)
        n = len(candles)

        # POC SUBIU
        up=dn=0
        for i in range(1,n-1):
            disp = candles[i]["poc_price"]-candles[i-1]["poc_price"]
            nxt=candles[i+1]
            if nxt["direction"]==0: continue
            if disp>0:
                if nxt["direction"]==1: up+=1
                else: dn+=1
        tot=up+dn
        b_poc = 100*(up/tot-0.5) if tot else 0

        # POC FUNDO
        up2=dn2=0
        for i in range(n-1):
            nxt=candles[i+1]
            if nxt["direction"]==0: continue
            if candles[i]["poc_pos"]<0.25:
                if nxt["direction"]==1: up2+=1
                else: dn2+=1
        tot2=up2+dn2
        b_fundo = 100*(up2/tot2-0.5) if tot2 else 0

        # Momentum 4
        cont=rev=0
        cdirs=[c["direction"] for c in candles]
        for i in range(4,len(cdirs)):
            prev_w=cdirs[i-4:i]; curr=cdirs[i]
            if curr==0 or 0 in prev_w or len(set(prev_w))!=1: continue
            if curr==prev_w[0]: cont+=1
            else: rev+=1
        tot3=cont+rev
        b_mom = 100*(cont/tot3-0.5) if tot3 else 0

        summary.append((label, n, b_poc, tot, b_fundo, tot2, b_mom, tot3))

    print("\n  {:<6} {:>7} {:>22} {:>22} {:>22}".format(
        "TF","Candles","POC_SUBIU (vies,n)","POC_FUNDO (vies,n)","MOMENTUM_4 (vies,n)"))
    print("  " + "-"*77)
    for label,n,b_poc,tp,b_fundo,tf,b_mom,tm in summary:
        def fmt(b,n): return "{:+.1f}pp (n={})".format(b,n)
        print("  {:<6} {:>7} {:>22} {:>22} {:>22}".format(
            label, n, fmt(b_poc,tp), fmt(b_fundo,tf), fmt(b_mom,tm)))

    print()
    print("  LEGENDA: vies >= +4.35pp = SINAL (acima do break-even)")
    print("  TODOS os resultados sao IN-SAMPLE")

if __name__ == "__main__":
    main()