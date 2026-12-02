/**
 * Synthetic Flow DOM — Flow Panel (Fase 2)
 * Consome o snapshot do TickEngine e renderiza métricas de fluxo sintético.
 * Não altera execução de ordens. Somente leitura/visualização.
 */
(function () {
    'use strict';

    var PANEL_ID = 'synthetic-flow-panel';

    function ensurePanel() {
        var el = document.getElementById(PANEL_ID);
        if (el) return el;
        el = document.createElement('div');
        el.id = PANEL_ID;
        el.style.cssText = [
            'position:fixed', 'top:52px', 'right:12px', 'z-index:99998',
            'background:rgba(10,18,28,0.92)', 'color:#e0f0ff',
            'border:1px solid rgba(99,179,237,0.35)', 'border-radius:6px',
            'padding:8px 10px', 'font-family:monospace', 'font-size:11px',
            'line-height:1.5', 'min-width:190px', 'pointer-events:none',
            'box-shadow:0 2px 10px rgba(0,0,0,0.4)'
        ].join(';');
        document.body.appendChild(el);
        return el;
    }

    function fmt(v, d) {
        return (typeof v === 'number' && isFinite(v)) ? v.toFixed(d || 1) : '—';
    }

    function colorFor(v) {
        if (typeof v !== 'number' || !isFinite(v)) return '#94a3b8';
        if (v > 0.6) return '#3afd60';
        if (v < -0.6) return '#f54343';
        return '#ddff00';
    }

    function pick(obj, keys) {
        for (var i = 0; i < keys.length; i++) {
            if (obj && obj[keys[i]] !== undefined) return obj[keys[i]];
        }
        return null;
    }

    function render() {
        var engine = window.syntheticFlowTickEngine;
        if (!engine || typeof engine.snapshot !== 'function') return;
        var s = engine.snapshot();
        if (!s) return;

        var el = ensurePanel();
        var pressure = pick(s, ['pressure', 'pressao', 'pressureNormalized']);
        var dir = pick(s, ['direction', 'direcao']) || '—';
        var run = pick(s, ['run', 'runLength']);
        var v1 = pick(s, ['velocity1', 'vel1', 'velocity_1s']);
        var v5 = pick(s, ['velocity5', 'vel5', 'velocity_5s']);
        var v15 = pick(s, ['velocity15', 'vel15', 'velocity_15s']);
        var accel = pick(s, ['acceleration', 'aceleracao', 'accel']);
        var exhaust = pick(s, ['exhaustion', 'exaustao']);
        var regime = pick(s, ['regime', 'regimeVolatilidade', 'volatilityRegime']) || '—';

        el.innerHTML =
            '<div style="font-weight:bold;color:#38bdf8;margin-bottom:4px">SYNTHETIC FLOW</div>' +
            '<div>Pressão: <span style="color:' + colorFor(pressure) + '">' + fmt(pressure, 2) + '</span></div>' +
            '<div>Direção: <span style="color:' + colorFor(pressure) + '">' + dir + (run !== null && run !== undefined ? ' (' + run + ')' : '') + '</span></div>' +
            '<div>Vel 1s/5s/15s: ' + fmt(v1, 1) + ' / ' + fmt(v5, 1) + ' / ' + fmt(v15, 1) + '</div>' +
            '<div>Aceleração: <span style="color:' + colorFor(accel) + '">' + fmt(accel, 2) + '</span></div>' +
            '<div>Exaustão: ' + fmt(exhaust, 2) + '</div>' +
            '<div>Regime: ' + regime + '</div>';
    }

    function loop() {
        try { render(); } catch (e) { /* silencioso — não interrompe o render */ }
        requestAnimationFrame(loop);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', loop);
    } else {
        loop();
    }
})();
