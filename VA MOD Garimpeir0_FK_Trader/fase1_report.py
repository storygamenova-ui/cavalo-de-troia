"""
VAMOD - Relatorio de Qualidade do Feed (Fase 1 do Roadmap)
===========================================================
Criterio de conclusao: relatorio com amostra minima de 1.000 ticks,
timestamps validos, latencia medida e qualidade documentada.

Uso:
    python fase1_report.py
    python fase1_report.py data/cryptoidx_ticks.jsonl
    python fase1_report.py data/cryptoidx_ticks.jsonl --pair Z-CRY/IDX
"""
import json
import math
import os
import sys
from collections import defaultdict
from datetime import datetime

DEFAULT_LOG = os.path.join(os.path.dirname(__file__), "data", "cryptoidx_ticks.jsonl")
DEFAULT_PAIR = "Z-CRY/IDX"
GAP_THRESHOLD_S = 2.0
MIN_SAMPLE = 1000


def parse_time(value):
    if not value:
        return None
    try:
        return datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        return None


def pct(values, frac):
    if not values:
        return None
    s = sorted(values)
    pos = (len(s) - 1) * frac
    lo, hi = math.floor(pos), math.ceil(pos)
    if lo == hi:
        return s[lo]
    return s[lo] * (1 - (pos - lo)) + s[hi] * (pos - lo)


def mean(values):
    return sum(values) / len(values) if values else None


def load_ticks(path, pair_filter):
    ticks = []
    skipped = 0
    with open(path, encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line:
                continue
            try:
                t = json.loads(line)
            except json.JSONDecodeError:
                skipped += 1
                continue
            if not isinstance(t.get("rate"), (int, float)):
                skipped += 1
                continue
            if pair_filter and t.get("pair") != pair_filter:
                continue
            ticks.append(t)
    return ticks, skipped


def analyze(ticks):
    lat_prov_recv = []
    lat_prov_creat = []
    lat_creat_recv = []
    for t in ticks:
        prov = parse_time(t.get("provider_time"))
        creat = parse_time(t.get("created_at"))
        recv = parse_time(t.get("received_at"))
        if prov and recv:
            lat_prov_recv.append((recv - prov).total_seconds() * 1000)
        if prov and creat:
            lat_prov_creat.append((creat - prov).total_seconds() * 1000)
        if creat and recv:
            lat_creat_recv.append((recv - creat).total_seconds() * 1000)

    intervals = []
    gaps = []
    sessions = 1
    recv_times = [parse_time(t.get("received_at")) for t in ticks]
    recv_times = [v for v in recv_times if v is not None]
    for prev, curr in zip(recv_times, recv_times[1:]):
        delta_s = (curr - prev).total_seconds()
        if delta_s >= 0:
            intervals.append(delta_s * 1000)
            if delta_s >= GAP_THRESHOLD_S:
                gaps.append({"at": curr.isoformat(), "gap_s": round(delta_s, 3)})
                sessions += 1

    repeat_count = sum(1 for t in ticks if t.get("repeat") == 1)
    rates = [float(t["rate"]) for t in ticks]
    flat_count = sum(1 for a, b in zip(rates, rates[1:]) if a == b)

    directions = []
    for a, b in zip(rates, rates[1:]):
        if b > a:
            directions.append(1)
        elif b < a:
            directions.append(-1)
        else:
            directions.append(0)

    W = 20
    tick_pressure_series = []
    for i in range(W - 1, len(directions)):
        window = directions[i - W + 1: i + 1]
        tick_pressure_series.append(sum(window) / W)

    tp_pos = sum(1 for v in tick_pressure_series if v > 0.3)
    tp_neg = sum(1 for v in tick_pressure_series if v < -0.3)
    tp_neu = len(tick_pressure_series) - tp_pos - tp_neg

    hourly = defaultdict(int)
    hourly_dirs = defaultdict(list)
    for i, t in enumerate(ticks):
        recv = parse_time(t.get("received_at"))
        if recv:
            h = recv.hour
            hourly[h] += 1
            if i < len(directions):
                hourly_dirs[h].append(directions[i])

    hourly_stats = {}
    for h in sorted(hourly.keys()):
        dirs = hourly_dirs[h]
        up = sum(1 for d in dirs if d == 1)
        dn = sum(1 for d in dirs if d == -1)
        total_dir = up + dn
        hourly_stats["{:02d}h".format(h)] = {
            "ticks": hourly[h],
            "up_ratio": round(up / total_dir, 4) if total_dir else None,
        }

    spreads = []
    for t in ticks:
        bid = t.get("bid")
        ask = t.get("ask")
        rate = float(t["rate"])
        if isinstance(bid, (int, float)) and isinstance(ask, (int, float)) and rate:
            spreads.append((float(ask) - float(bid)) / rate)

    first = ticks[0].get("received_at") if ticks else None
    last = ticks[-1].get("received_at") if ticks else None
    duration_h = None
    if first and last:
        t0 = parse_time(first)
        t1 = parse_time(last)
        if t0 and t1:
            duration_h = round((t1 - t0).total_seconds() / 3600, 2)

    r = lambda v: round(v, 2) if v is not None else None

    return {
        "fase1_status": "CONCLUIDA" if len(ticks) >= MIN_SAMPLE else "INSUFICIENTE",
        "sample": {
            "tick_count": len(ticks),
            "first_received_at": first,
            "last_received_at": last,
            "duration_hours": duration_h,
            "sessions_detected": sessions,
            "gaps_detected": len(gaps),
            "gaps_sample": gaps[:10],
        },
        "latency_ms": {
            "provider_to_received_p50": r(pct(lat_prov_recv, 0.50)),
            "provider_to_received_p95": r(pct(lat_prov_recv, 0.95)),
            "provider_to_received_mean": r(mean(lat_prov_recv)),
            "provider_to_created_p50": r(pct(lat_prov_creat, 0.50)),
            "created_to_received_p50": r(pct(lat_creat_recv, 0.50)),
            "note": "provider->received=latencia total | provider->created=atraso Binomo | created->received=rede+proxy",
        },
        "quality": {
            "interval_ms_p50": r(pct(intervals, 0.50)),
            "interval_ms_p95": r(pct(intervals, 0.95)),
            "repeat_flag_count": repeat_count,
            "flat_price_count": flat_count,
            "flat_price_rate": round(flat_count / len(directions), 4) if directions else None,
            "spread_relative_p50": round(pct(spreads, 0.50), 12) if spreads else None,
            "synthetic_confirmed": (pct(spreads, 0.50) or 1) < 1e-8,
        },
        "tick_pressure": {
            "definition": "TP(n)=soma(dir_i, W=20)/W | dir: +1 alta / -1 baixa / 0 flat | unidade: [-1,+1]",
            "window_W": W,
            "series_length": len(tick_pressure_series),
            "p50": round(pct(tick_pressure_series, 0.50), 4) if tick_pressure_series else None,
            "p5": round(pct(tick_pressure_series, 0.05), 4) if tick_pressure_series else None,
            "p95": round(pct(tick_pressure_series, 0.95), 4) if tick_pressure_series else None,
            "regimes": {
                "bullish_pct": round(tp_pos / len(tick_pressure_series) * 100, 2) if tick_pressure_series else None,
                "bearish_pct": round(tp_neg / len(tick_pressure_series) * 100, 2) if tick_pressure_series else None,
                "neutral_pct": round(tp_neu / len(tick_pressure_series) * 100, 2) if tick_pressure_series else None,
            },
        },
        "hourly": hourly_stats,
        "interpretation": {
            "warning": "Tick nao e volume negociado. Bid/ask nao e Level 2. Nao inferir intencao institucional.",
            "net_directional_pressure": round(
                (sum(1 for d in directions if d == 1) - sum(1 for d in directions if d == -1)) / len(directions), 4
            ) if directions else None,
        },
    }


def main():
    path = DEFAULT_LOG
    pair = DEFAULT_PAIR
    args = sys.argv[1:]
    if args and not args[0].startswith("--"):
        path = args[0]
    if "--pair" in args:
        idx = args.index("--pair")
        if idx + 1 < len(args):
            pair = args[idx + 1]
    if "--all-pairs" in args:
        pair = None

    if not os.path.exists(path):
        print("[ERRO] Log nao encontrado: {}".format(path))
        return 1

    print("[*] Carregando {} (par: {})...".format(path, pair or "todos"))
    ticks, skipped = load_ticks(path, pair)
    print("[*] {} ticks carregados ({} linhas ignoradas)\n".format(len(ticks), skipped))

    if not ticks:
        print("[ERRO] Nenhum tick encontrado para o par '{}'.".format(pair))
        return 1

    result = analyze(ticks)

    out_path = os.path.join(os.path.dirname(os.path.abspath(path)), "fase1_quality_report.json")
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(result, f, indent=2, ensure_ascii=True)

    s = result["sample"]
    lat = result["latency_ms"]
    q = result["quality"]
    tp = result["tick_pressure"]
    interp = result["interpretation"]

    print("=" * 62)
    print("  FASE 1 - STATUS: {}".format(result["fase1_status"]))
    print("=" * 62)
    print("  Ticks:          {:,}".format(s["tick_count"]))
    print("  Inicio:         {}".format((s["first_received_at"] or "")[:19]))
    print("  Fim:            {}".format((s["last_received_at"] or "")[:19]))
    print("  Duracao:        {} horas".format(s["duration_hours"]))
    print("  Sessoes:        {} (gaps >= {}s: {})".format(s["sessions_detected"], GAP_THRESHOLD_S, s["gaps_detected"]))
    print()
    print("  -- Latencia --")
    print("  provider->received  p50: {} ms | p95: {} ms | media: {} ms".format(
        lat["provider_to_received_p50"], lat["provider_to_received_p95"], lat["provider_to_received_mean"]))
    print("  provider->created   p50: {} ms  (atraso no servidor Binomo)".format(lat["provider_to_created_p50"]))
    print("  created->received   p50: {} ms  (rede + proxy local)".format(lat["created_to_received_p50"]))
    print()
    print("  -- Qualidade --")
    print("  Intervalo p50:  {} ms".format(q["interval_ms_p50"]))
    print("  Intervalo p95:  {} ms".format(q["interval_ms_p95"]))
    print("  Flat price:     {}%".format(round((q["flat_price_rate"] or 0) * 100, 1)))
    print("  Sintetico:      {}".format("SIM (spread ~zero)" if q["synthetic_confirmed"] else "NAO"))
    print()
    print("  -- Tick Pressure (W={}) --".format(tp["window_W"]))
    print("  Mediana: {} | p5: {} | p95: {}".format(tp["p50"], tp["p5"], tp["p95"]))
    print("  Bullish (>+0.3): {}%  |  Bearish (<-0.3): {}%  |  Neutro: {}%".format(
        tp["regimes"]["bullish_pct"], tp["regimes"]["bearish_pct"], tp["regimes"]["neutral_pct"]))
    print("  Pressao liquida total: {}".format(interp["net_directional_pressure"]))
    print()
    print("  Relatorio completo: {}".format(out_path))
    print("=" * 62)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())