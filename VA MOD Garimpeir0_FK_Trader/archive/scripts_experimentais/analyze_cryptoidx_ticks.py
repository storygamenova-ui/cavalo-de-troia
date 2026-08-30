"""Analise offline e descritiva do log de ticks do CryptoIDX.

Uso:
    python analyze_cryptoidx_ticks.py
    python analyze_cryptoidx_ticks.py data/cryptoidx_ticks.jsonl
"""
import json
import math
import os
import sys
from datetime import datetime


DEFAULT_LOG = os.path.join(os.path.dirname(__file__), "data", "cryptoidx_ticks.jsonl")


def parse_time(value):
    if not value:
        return None
    try:
        return datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        return None


def percentile(values, fraction):
    if not values:
        return None
    ordered = sorted(values)
    position = (len(ordered) - 1) * fraction
    lower = math.floor(position)
    upper = math.ceil(position)
    if lower == upper:
        return ordered[lower]
    weight = position - lower
    return ordered[lower] * (1 - weight) + ordered[upper] * weight


def load_ticks(path):
    ticks = []
    with open(path, encoding="utf-8") as log_file:
        for line in log_file:
            try:
                tick = json.loads(line)
            except json.JSONDecodeError:
                continue
            if isinstance(tick.get("rate"), (int, float)):
                ticks.append(tick)
    return ticks


def analyze(ticks):
    rates = [float(tick["rate"]) for tick in ticks]
    intervals = []
    returns = []
    directions = []
    spreads = []
    received_times = [parse_time(tick.get("received_at")) for tick in ticks]
    received_times = [value for value in received_times if value]

    for previous, current in zip(ticks, ticks[1:]):
        previous_rate = float(previous["rate"])
        current_rate = float(current["rate"])
        delta = current_rate - previous_rate
        if delta > 0:
            directions.append(1)
        elif delta < 0:
            directions.append(-1)
        else:
            directions.append(0)
        if previous_rate:
            returns.append(delta / previous_rate)
        previous_time = parse_time(previous.get("received_at"))
        current_time = parse_time(current.get("received_at"))
        if previous_time and current_time:
            intervals.append((current_time - previous_time).total_seconds())

    for tick in ticks:
        bid = tick.get("bid")
        ask = tick.get("ask")
        rate = float(tick["rate"])
        if isinstance(bid, (int, float)) and isinstance(ask, (int, float)):
            spread = float(ask) - float(bid)
            spreads.append({"absolute": spread, "relative": spread / rate if rate else None})

    up = sum(direction == 1 for direction in directions)
    down = sum(direction == -1 for direction in directions)
    flat = sum(direction == 0 for direction in directions)
    directional = up + down
    total_range = max(rates) - min(rates) if rates else 0
    mean_return = sum(returns) / len(returns) if returns else None
    realized_volatility = math.sqrt(sum(value * value for value in returns)) if returns else None

    return {
        "sample": {
            "tick_count": len(ticks),
            "first_received_at": ticks[0].get("received_at") if ticks else None,
            "last_received_at": ticks[-1].get("received_at") if ticks else None,
            "pair_values": sorted({tick.get("pair") for tick in ticks if tick.get("pair")}),
        },
        "quality": {
            "interval_ms_p50": percentile(intervals, 0.5) * 1000 if intervals else None,
            "interval_ms_p95": percentile(intervals, 0.95) * 1000 if intervals else None,
            "duplicate_rate": flat / len(directions) if directions else None,
            "missing_received_timestamps": len(ticks) - len(received_times),
        },
        "tick_flow": {
            "up_ticks": up,
            "down_ticks": down,
            "flat_ticks": flat,
            "directional_pressure": (up - down) / directional if directional else None,
            "up_ratio": up / directional if directional else None,
            "down_ratio": down / directional if directional else None,
        },
        "price": {
            "first_rate": rates[0] if rates else None,
            "last_rate": rates[-1] if rates else None,
            "range": total_range,
            "mean_return": mean_return,
            "realized_tick_volatility": realized_volatility,
        },
        "quote": {
            "spread_absolute_p50": percentile([item["absolute"] for item in spreads], 0.5),
            "spread_relative_p50": percentile([item["relative"] for item in spreads if item["relative"] is not None], 0.5),
            "observed_bid_ask_ticks": len(spreads),
        },
        "interpretation": {
            "status": "insufficient_sample" if len(ticks) < 1000 else "descriptive_only",
            "warning": "Tick metrics do not represent real traded volume or institutional order flow.",
        },
    }


def main():
    path = sys.argv[1] if len(sys.argv) > 1 else DEFAULT_LOG
    if not os.path.exists(path):
        print(f"Log nao encontrado: {path}")
        return 1
    result = analyze(load_ticks(path))
    print(json.dumps(result, indent=2, ensure_ascii=True))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
