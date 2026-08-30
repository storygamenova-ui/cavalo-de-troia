"""
VAMOD - Garimpo Correto para Opcoes Binarias
=============================================
LOGICA CORRETA:
  - Entrada = preco de abertura do candle seguinte (primeiro tick)
  - Resultado = fechamento do candle > entrada? -> CALL ganhou
                fechamento do candle < entrada? -> PUT ganhou
                fechamento = entrada? -> empate (tie, raro)

  NAO interessa a amplitude. Interessa APENAS:
  close_candle > open_candle_entrada -> CALL IN THE MONEY
  close_candle < open_candle_entrada -> PUT IN THE MONEY

Hipoteses testadas com esta logica:
  1. POC do candle anterior prediz o resultado binario?
  2. Deslocamento do POC prediz o resultado binario?
  3. Momentum de candles prediz o resultado binario?
  4. Confluencia dos sinais melhores
  5. Comparativo por timeframe (30s, M1, M2)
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
    if not freq: return None,0,0
    poc = max(freq, key=freq.get)
    return poc, freq[poc], sum(freq.values())

def enrich(candles):
    out = []
    for c in candles:
        poc_price, poc_vol, total_vol = calc_poc(c)
        rng = c["high"] - c["low"]
        poc_pos = (poc_price - c["low"]) / rng if rng > 0 else 0.5
        # direcao do candle (para features de momentum)
        c_dir = 1 if c["close"]>c["open"] else (-1 if c["close"]<c["open"] else 0)
        # pressao final (ultimos 5 ticks)
        last5 = [float(t["rate"]) for t in c["ticks"][-5:]]
        press5 = sum(1 if b>a else -1 if b<a else 0 for a,b in zip(last5,last5[1:]))
        out.append({**c,
            "poc_price": poc_price, "poc_vol": poc_vol, "total_vol": total_vol,
            "poc_pos": poc_pos,
            "poc_vs_close": poc_price - c["close"],
            "poc_concentration": poc_vol/total_vol if total_vol else 0,
            "c_dir": c_dir, "rng": rng, "press5": press5,
        })
    return out

def binary_result(entry_price, close_price):
    """
    Retorna o resultado binario da operacao.
    entry = preco de abertura do candle (primeiro tick)
    close = preco de fechamento do candle (ultimo tick)
    CALL ganha se close > entry
    PUT  ganha se close < entry
    """
    if close_price > entry_price: return "CALL"
    if close_price < entry_price: return "PUT"
    return "TIE"

def zone(pos):
    if pos < 0.25: return "FUNDO"
    if pos < 0.40: return "BAIXO"
    if pos < 0.60: return "MEIO"
    if pos < 0.75: return "ALTO"
    return "TOPO"

def report(label, results, break_even=54.35):
    """Imprime resultados de um sinal binario."""
    call_wins = results.get("CALL", 0)
    put_wins  = results.get("PUT",  0)
    ties      = results.get("TIE",  0)
    n_total   = call_wins + put_wins + ties
    n_dir     = call_wins + put_wins  # excluindo empates (ties nao pagam)
    if n_dir == 0: return
    call_pct = 100 * call_wins / n_dir
    put_pct  = 100 * put_wins  / n_dir
    best_pct = max(call_pct, put_pct)
    best_dir = "CALL" if call_pct >= put_pct else "PUT"
    bias     = best_pct - 50
    marker   = " *** SINAL" if best_pct >= break_even else (" * fraco" if bias >= 2 else "")
    print("  {:<32} n={:4d} tie={:2d}  CALL={:5.1f}%  PUT={:5.1f}%  melhor={} {:+.1f}pp{}".format(
        label, n_dir, ties, call_pct, put_pct, best_dir, bias, marker))

def analyze_tf(candles, label, break_even=54.35):
    n = len(candles)
    print("\n" + "="*72)
    print("TIMEFRAME: {}  ({} candles)  — logica binaria correta".format(label, n))
    print("  entry = open do candle | resultado = close > entry?")
    print("="*72)

    # Pre-calcula resultado binario de cada candle
    # entry_price = open do candle (primeiro tick)
    # close_price = close do candle (ultimo tick)
    for c in candles:
        c["binary"] = binary_result(c["open"], c["close"])

    # Distribuicao geral
    total_call = sum(1 for c in candles if c["binary"]=="CALL")
    total_put  = sum(1 for c in candles if c["binary"]=="PUT")
    total_tie  = sum(1 for c in candles if c["binary"]=="TIE")
    n_dir = total_call + total_put
    print("\n  Base: CALL={} ({:.1f}%)  PUT={} ({:.1f}%)  TIE={}".format(
        total_call, 100*total_call/n_dir if n_dir else 0,
        total_put,  100*total_put/n_dir  if n_dir else 0,
        total_tie))
    print("  (sem sinal: base CALL={:.1f}% — referencia para comparar)".format(
        100*total_call/n_dir if n_dir else 0))

    # ── H1: POC do candle ANTERIOR prediz resultado BINARIO do proximo ───
    print("\n  [H1] Zona do POC do candle anterior -> resultado binario do proximo")
    print("  " + "-"*68)
    for z in ["FUNDO","BAIXO","MEIO","ALTO","TOPO"]:
        r = defaultdict(int)
        for i in range(n-1):
            if zone(candles[i]["poc_pos"]) == z:
                r[candles[i+1]["binary"]] += 1
        report("POC_" + z, r, break_even)

    # ── H2: Deslocamento do POC ───────────────────────────────────────────
    print("\n  [H2] Deslocamento do POC -> resultado binario do proximo candle")
    print("  " + "-"*68)
    for k in ["POC_SUBIU","POC_IGUAL","POC_DESCEU"]:
        r = defaultdict(int)
        for i in range(1, n-1):
            disp = candles[i]["poc_price"] - candles[i-1]["poc_price"]
            label_k = "POC_SUBIU" if disp>0 else ("POC_DESCEU" if disp<0 else "POC_IGUAL")
            if label_k == k:
                r[candles[i+1]["binary"]] += 1
        report(k, r, break_even)

    # ── H3: POC vs Close ──────────────────────────────────────────────────
    print("\n  [H3] POC vs Close do candle anterior -> resultado binario do proximo")
    print("  " + "-"*68)
    for k in ["POC_ACIMA","POC_NO_CLOSE","POC_ABAIXO"]:
        r = defaultdict(int)
        for i in range(n-1):
            c = candles[i]
            tol = c["rng"]*0.05 if c["rng"]>0 else 1e-10
            lbl = "POC_ACIMA" if c["poc_vs_close"]>tol else ("POC_ABAIXO" if c["poc_vs_close"]<-tol else "POC_NO_CLOSE")
            if lbl == k:
                r[candles[i+1]["binary"]] += 1
        report(k, r, break_even)

    # ── H4: Momentum de candles (resultado binario) ────────────────────────
    print("\n  [H4] Momentum de candles -> resultado binario do proximo candle")
    print("  (N candles CALL consecutivos -> proximo e CALL ou PUT?)")
    print("  " + "-"*68)
    for window in [2, 3, 4, 5]:
        # Sequencia de CALLs -> proximo e CALL?
        for seq_type in ["CALL", "PUT"]:
            r = defaultdict(int)
            binaries = [c["binary"] for c in candles]
            for i in range(window, n):
                prev_w = binaries[i-window:i]
                if all(b == seq_type for b in prev_w):
                    r[candles[i]["binary"]] += 1
            if sum(r.values()) >= 10:
                report("{}x{}_->".format(window, seq_type), r, break_even)

    # ── H5: Pressao final + POC ───────────────────────────────────────────
    print("\n  [H5] Pressao bearish final + Zona POC -> resultado binario")
    print("  (Vendedores no final da vela = reversao ou continuacao?)")
    print("  " + "-"*68)
    for press_lbl, press_cond in [
        ("press_VENDA", lambda f: f["press5"] < 0),
        ("press_COMPRA", lambda f: f["press5"] > 0),
        ("press_NEUTRA", lambda f: f["press5"] == 0),
    ]:
        for z in ["FUNDO","TOPO"]:
            r = defaultdict(int)
            for i in range(n-1):
                if press_cond(candles[i]) and zone(candles[i]["poc_pos"]) == z:
                    r[candles[i+1]["binary"]] += 1
            if sum(r.values()) >= 8:
                report("{}_POC_{}".format(press_lbl, z), r, break_even)

    # ── H6: Confluencia POC SUBIU + Alta concentracao ────────────────────
    print("\n  [H6] Confluencia: POC_SUBIU + Alta concentracao -> resultado")
    print("  " + "-"*68)
    concs = [c["poc_concentration"] for c in candles]
    cp75 = pct(concs, 0.75)
    for disp_lbl, disp_cond in [
        ("POC_SUBIU_alta_conc", lambda i: candles[i]["poc_price"]>candles[i-1]["poc_price"] and candles[i]["poc_concentration"]>=cp75),
        ("POC_SUBIU_baixa_conc", lambda i: candles[i]["poc_price"]>candles[i-1]["poc_price"] and candles[i]["poc_concentration"]<cp75),
        ("POC_DESCEU_alta_conc", lambda i: candles[i]["poc_price"]<candles[i-1]["poc_price"] and candles[i]["poc_concentration"]>=cp75),
    ]:
        r = defaultdict(int)
        for i in range(1, n-1):
            if disp_cond(i):
                r[candles[i+1]["binary"]] += 1
        if sum(r.values()) >= 8:
            report(disp_lbl, r, break_even)

    # ── RESUMO DO TIMEFRAME ───────────────────────────────────────────────
    print()

def main():
    path = sys.argv[1] if len(sys.argv)>1 else DEFAULT_LOG
    ticks = load(path, PAIR)
    print("[*] {} ticks | break-even payout 84% = 54.35%".format(len(ticks)))
    print("[*] LOGICA BINARIA: entry=open do candle | resultado=close>entry?")

    results_summary = []

    for cs, label in [(30,"30s"), (60,"M1"), (120,"M2")]:
        raw = build_candles(ticks, cs)
        candles = enrich(raw)
        analyze_tf(candles, label)

        # Coleta os 3 melhores sinais para o resumo final
        n = len(candles)
        for c in candles:
            c["binary"] = binary_result(c["open"], c["close"])

        # POC SUBIU
        r = defaultdict(int)
        for i in range(1,n-1):
            if candles[i]["poc_price"]>candles[i-1]["poc_price"]:
                r[candles[i+1]["binary"]] += 1
        n_dir = r["CALL"]+r["PUT"]
        b1 = (100*max(r["CALL"],r["PUT"])/n_dir - 50) if n_dir else 0
        d1 = "CALL" if r["CALL"]>=r["PUT"] else "PUT"

        # Momentum 3x CALL
        r2 = defaultdict(int)
        bins = [c["binary"] for c in candles]
        for i in range(3,n):
            if all(b=="CALL" for b in bins[i-3:i]):
                r2[candles[i]["binary"]] += 1
        n_dir2 = r2["CALL"]+r2["PUT"]
        b2 = (100*max(r2["CALL"],r2["PUT"])/n_dir2 - 50) if n_dir2 else 0
        d2 = "CALL" if r2["CALL"]>=r2["PUT"] else "PUT"

        results_summary.append((label, n, b1, n_dir, d1, b2, n_dir2, d2))

    print("=" * 72)
    print("COMPARATIVO FINAL - LOGICA BINARIA CORRETA")
    print("=" * 72)
    print("\n  {:<6} {:>7}  {:<28}  {:<28}".format(
        "TF", "Candles", "POC_SUBIU -> melhor aposta", "3xCALL -> melhor aposta"))
    print("  " + "-"*68)
    for label,n,b1,nd1,d1,b2,nd2,d2 in results_summary:
        def fmt(b,nd,d): return "{} {:+.1f}pp (n={}) {}".format(
            d, b, nd, "***" if b>=4.35 else ("*" if b>=2 else ""))
        print("  {:<6} {:>7}  {:<28}  {:<28}".format(
            label, n, fmt(b1,nd1,d1), fmt(b2,nd2,d2)))

    print()
    print("  Break-even: 54.35% (+4.35pp acima de 50%)")
    print("  TODOS os resultados sao IN-SAMPLE — validar out-of-sample antes de usar")
    print("  TIE (empate exato) excluido do calculo de taxa de acerto")

if __name__ == "__main__":
    main()