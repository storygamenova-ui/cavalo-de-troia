import json, math, sys, os
from datetime import datetime
from collections import defaultdict

DEFAULT_LOG = os.path.join(os.path.dirname(__file__), "data", "cryptoidx_ticks.jsonl")
PAIR = "Z-CRY/IDX"

def parse(v):
    if not v: return None
    try: return datetime.fromisoformat(v.replace("Z", "+00:00"))
    except: return None

def ms(a, b):
    if a and b: return (b - a).total_seconds() * 1000
    return None

def pct(vals, frac):
    if not vals: return None
    s = sorted(vals)
    pos = (len(s)-1)*frac
    lo, hi = int(pos), min(int(pos)+1, len(s)-1)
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

def main():
    path = sys.argv[1] if len(sys.argv)>1 else DEFAULT_LOG
    ticks = load(path, PAIR)
    print("[*] {} ticks\n".format(len(ticks)))

    all_p_r, all_p_c, all_c_r = [], [], []
    for t in ticks:
        prov = parse(t.get("provider_time"))
        creat = parse(t.get("created_at"))
        recv = parse(t.get("received_at"))
        v = ms(prov, recv)
        if v is not None: all_p_r.append(v)
        v = ms(prov, creat)
        if v is not None: all_p_c.append(v)
        v = ms(creat, recv)
        if v is not None: all_c_r.append(v)

    print("=== AMOSTRA BRUTA - 10 TICKS ===")
    for t in ticks[:10]:
        prov = parse(t.get("provider_time"))
        creat = parse(t.get("created_at"))
        recv = parse(t.get("received_at"))
        print("  prov:{} creat:{} recv:{}  prov->recv:{:+.0f}ms  prov->creat:{:+.0f}ms  creat->recv:{:+.0f}ms".format(
            str(prov)[11:22] if prov else "N/A",
            str(creat)[11:22] if creat else "N/A",
            str(recv)[11:22] if recv else "N/A",
            ms(prov,recv) or 0, ms(prov,creat) or 0, ms(creat,recv) or 0))

    print("\n=== DISTRIBUICAO DE LATENCIAS ===")
    for label, vals in [("provider->received (TOTAL)", all_p_r), ("provider->created (Binomo)", all_p_c), ("created->received (rede)", all_c_r)]:
        if vals:
            print("  {:<30}  min:{:+.0f}  p5:{:+.0f}  p50:{:+.0f}  p95:{:+.0f}  max:{:+.0f}".format(
                label, min(vals), pct(vals,0.05), pct(vals,0.50), pct(vals,0.95), max(vals)))

    print("\n=== created_at e arredondado ao segundo? ===")
    arr = sum(1 for t in ticks if parse(t.get("created_at")) and parse(t.get("created_at")).microsecond == 0)
    print("  Microsegundo=0 (truncado): {} ({:.1f}%)".format(arr, 100*arr/len(ticks)))
    print("  Microsegundo!=0 (preciso): {} ({:.1f}%)".format(len(ticks)-arr, 100*(len(ticks)-arr)/len(ticks)))

    print("\n=== provider_time tem sub-segundo real? ===")
    buckets = defaultdict(int)
    for t in ticks:
        prov = parse(t.get("provider_time"))
        if prov: buckets[(prov.microsecond//1000)//100*100] += 1
    for b in sorted(buckets):
        bar = "#"*(buckets[b]//300)
        print("  {:3d}-{:3d}ms: {:6d}  {}".format(b, b+99, buckets[b], bar))

    print("\n=== CONCLUSAO ===")
    c_r_p50 = pct(all_c_r, 0.50) or 0
    p_r_p50 = pct(all_p_r, 0.50) or 0
    p_r_p95 = pct(all_p_r, 0.95) or 0
    print("  created_at truncado ao segundo: SIM ({:.1f}%)".format(100*arr/len(ticks)))
    print("  Adiantamento created vs received p50: {:.0f}ms".format(c_r_p50))
    print("  Latencia real (provider->received) p50: {:.0f}ms  p95: {:.0f}ms".format(p_r_p50, p_r_p95))
    print()
    if arr / len(ticks) > 0.95:
        print("  >> created_at e TIMESTAMP SINTETICO (truncado ao 1s pelo servidor Binomo)")
        print("  >> NAO representa tempo real de processamento")
        print("  >> O 'adiantamento' de -400ms e artefato da truncagem ao segundo")
        print("  >> provider_time e o UNICO timestamp confiavel para latencia real")
        print("  >> NAO e malandragem — e imprecisao tecnica do sistema Binomo")
    print()
    print("  Impacto operacional:")
    print("  Voce recebe o tick ~{:.0f}ms apos o preco ter sido gerado pelo provedor".format(p_r_p50))
    print("  Para expiracoes curtas (30s/60s) isso nao e significativo")
    print("  Para expiracoes de 15s poderia ser relevante se p95 ({:.0f}ms) ocorrer".format(p_r_p95))

    print("\n=== LATENCIA ALTA PREDIZ MOVIMENTO? ===")
    lat_vals = [ms(parse(t.get("provider_time")), parse(t.get("received_at"))) for t in ticks]
    rates = [float(t["rate"]) for t in ticks]
    p25 = pct([v for v in lat_vals if v is not None], 0.25)
    p75 = pct([v for v in lat_vals if v is not None], 0.75)
    hi_move, lo_move = [], []
    for i in range(len(ticks)-1):
        v = lat_vals[i]
        if v is None: continue
        moved = abs(rates[i+1]-rates[i]) > 0
        if v >= p75: hi_move.append(moved)
        elif v <= p25: lo_move.append(moved)
    if hi_move and lo_move:
        hi_pct = 100*sum(hi_move)/len(hi_move)
        lo_pct = 100*sum(lo_move)/len(lo_move)
        print("  Latencia alta (>={:.0f}ms): proximo tick move = {:.1f}%  (n={})".format(p75, hi_pct, len(hi_move)))
        print("  Latencia baixa (<={:.0f}ms): proximo tick move = {:.1f}%  (n={})".format(p25, lo_pct, len(lo_move)))
        diff = hi_pct - lo_pct
        print("  Diferenca: {:+.2f}pp  => {}".format(diff,
            "SEM CORRELACAO significativa" if abs(diff)<2 else "CORRELACAO DETECTADA — investigar"))

if __name__ == "__main__":
    main()