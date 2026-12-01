/**
 * Synthetic Flow DOM — TickEngine
 * ======================================================================
 * Módulo isolado para análise de comportamento observável do preço.
 *
 * Este motor NÃO infere book real, liquidez real, volume negociado,
 * tamanho de ordem ou lado agressor real.
 *
 * Ele mede apenas:
 * - direção;
 * - runs;
 * - velocidade;
 * - aceleração;
 * - exaustão;
 * - regime de volatilidade;
 * - pressão normalizada.
 *
 * Prioridade de timestamp:
 * provider_time > created_at > Date.now()
 *
 * Este módulo não executa ordens e não automatiza entradas.
 * ======================================================================
 */

(function (global) {
  'use strict';

  const DEFAULT_CONFIG = {
    windows: [1000, 5000, 15000],
    maxTicks: 500,
    dedupWindowMs: 700,
    volatilityWindowMs: 30000,
    minTicksForRegime: 10
  };

  function nowMs() {
    return Date.now();
  }

  function toNumber(value, fallback) {
    const n = Number(value);
    return Number.isFinite(n) ? n : (fallback === undefined ? 0 : fallback);
  }

  function resolveTimestamp(tick) {
    if (!tick) return nowMs();

    const provider = tick.provider_time;
    const created = tick.created_at;

    if (provider !== undefined && provider !== null && provider !== '') {
      const p = Number(provider);
      if (Number.isFinite(p)) {
        return p < 1e12 ? p * 1000 : p;
      }
    }

    if (created !== undefined && created !== null && created !== '') {
      const c = Number(created);
      if (Number.isFinite(c)) {
        return c < 1e12 ? c * 1000 : c;
      }
    }

    return nowMs();
  }

  function createTickEngine(userConfig) {
    const config = Object.assign({}, DEFAULT_CONFIG, userConfig || {});

    const ticks = [];
    const seen = new Map();

    function pruneSeen(now) {
      if (seen.size <= 256) return;
      for (const [key, ts] of seen.entries()) {
        if (now - ts > config.dedupWindowMs) {
          seen.delete(key);
        }
      }
    }

    function pruneTicks(now) {
      const cutoff = now - Math.max(...config.windows, config.volatilityWindowMs) - 1000;
      while (ticks.length && ticks[0].timestamp < cutoff) {
        ticks.shift();
      }
      while (ticks.length > config.maxTicks) {
        ticks.shift();
      }
    }

    function normalizeTick(rawTick) {
      const tick = rawTick || {};
      const price = toNumber(
        tick.close !== undefined ? tick.close : tick.rate,
        NaN
      );

      if (!Number.isFinite(price) || price <= 0) {
        return null;
      }

      const timestamp = resolveTimestamp(tick);
      const repeat = toNumber(tick.repeat, 0);
      const direction = tick.direction || null;

      return {
        price,
        timestamp,
        repeat,
        direction,
        raw: tick
      };
    }

    function isDuplicate(tick) {
      const key = tick.timestamp + '|' + tick.price + '|' + (tick.direction || '');
      const lastSeen = seen.get(key);

      if (lastSeen !== undefined && tick.timestamp - lastSeen < config.dedupWindowMs) {
        return true;
      }

      seen.set(key, tick.timestamp);
      return false;
    }

    function computeDirection() {
      if (ticks.length < 2) return 0;

      const last = ticks[ticks.length - 1];
      const prev = ticks[ticks.length - 2];

      if (last.price > prev.price) return 1;
      if (last.price < prev.price) return -1;
      return 0;
    }

    function computeRun() {
      if (ticks.length < 2) return 0;

      const direction = computeDirection();
      if (direction === 0) return 0;

      let run = 0;
      for (let i = ticks.length - 1; i > 0; i--) {
        const current = ticks[i];
        const previous = ticks[i - 1];

        const localDirection =
          current.price > previous.price ? 1 :
          current.price < previous.price ? -1 : 0;

        if (localDirection !== direction) break;
        run++;
      }

      return direction * run;
    }

    function computeVelocity(windowMs) {
      if (!ticks.length) return 0;

      const last = ticks[ticks.length - 1];
      const cutoff = last.timestamp - windowMs;

      let reference = null;
      for (let i = ticks.length - 1; i >= 0; i--) {
        if (ticks[i].timestamp <= cutoff) {
          reference = ticks[i];
          break;
        }
      }

      if (!reference) reference = ticks[0];

      const deltaPrice = last.price - reference.price;
      const deltaTime = Math.max(1, last.timestamp - reference.timestamp);

      return deltaPrice / (deltaTime / 1000);
    }

    function computeAcceleration() {
      const v1 = computeVelocity(config.windows[0]);
      const v5 = computeVelocity(config.windows[1]);
      return v1 - v5;
    }

    function computeVolatility() {
      if (ticks.length < config.minTicksForRegime) return 0;

      const last = ticks[ticks.length - 1];
      const cutoff = last.timestamp - config.volatilityWindowMs;

      let sum = 0;
      let count = 0;
      let reference = null;

      for (let i = 0; i < ticks.length; i++) {
        const tick = ticks[i];
        if (tick.timestamp < cutoff) continue;

        if (reference !== null) {
          const move = Math.abs(tick.price - reference.price);
          sum += move;
          count++;
        }

        reference = tick;
      }

      return count > 0 ? sum / count : 0;
    }

    function computeRegime() {
      const volatility = computeVolatility();

      if (volatility <= 0) return 'unknown';
      if (volatility < 0.00005) return 'low';
      if (volatility < 0.00015) return 'normal';
      return 'high';
    }

    function computeExhaustion() {
      const run = computeRun();
      const absRun = Math.abs(run);

      if (absRun < 3) return 0;
      if (absRun < 5) return 0.4;
      if (absRun < 7) return 0.7;
      return 1;
    }

    function computeNormalizedPressure() {
      const velocity = computeVelocity(config.windows[1]);
      const volatility = computeVolatility();

      if (volatility <= 0) return 0;

      const normalized = velocity / volatility;

      if (normalized > 1) return 1;
      if (normalized < -1) return -1;
      return normalized;
    }

    function ingest(rawTick) {
      const tick = normalizeTick(rawTick);

      if (!tick) {
        return getSnapshot();
      }

      if (isDuplicate(tick)) {
        return getSnapshot();
      }

      ticks.push(tick);
      pruneSeen(tick.timestamp);
      pruneTicks(tick.timestamp);

      return getSnapshot();
    }

    function ingestBatch(rawTicks) {
      if (!Array.isArray(rawTicks)) return getSnapshot();

      for (const raw of rawTicks) {
        ingest(raw);
      }

      return getSnapshot();
    }

    function getSnapshot() {
      if (!ticks.length) {
        return {
          ready: false,
          direction: 0,
          run_length: 0,
          velocity_1s: 0,
          velocity_5s: 0,
          velocity_15s: 0,
          acceleration: 0,
          exhaustion: 0,
          regime: 'unknown',
          normalized_pressure: 0,
          tick_count: 0,
          last_price: null,
          last_timestamp: null
        };
      }

      const last = ticks[ticks.length - 1];

      return {
        ready: true,
        direction: computeDirection(),
        run_length: computeRun(),
        velocity_1s: computeVelocity(config.windows[0]),
        velocity_5s: computeVelocity(config.windows[1]),
        velocity_15s: computeVelocity(config.windows[2]),
        acceleration: computeAcceleration(),
        exhaustion: computeExhaustion(),
        regime: computeRegime(),
        normalized_pressure: computeNormalizedPressure(),
        tick_count: ticks.length,
        last_price: last.price,
        last_timestamp: last.timestamp
      };
    }

    function reset() {
      ticks.length = 0;
      seen.clear();
    }

    return {
      ingest,
      ingestBatch,
      getSnapshot,
      reset,
      config
    };
  }

  global.SyntheticFlowDOM = global.SyntheticFlowDOM || {};
  global.SyntheticFlowDOM.TickEngine = createTickEngine;

})(typeof window !== 'undefined' ? window : globalThis);
