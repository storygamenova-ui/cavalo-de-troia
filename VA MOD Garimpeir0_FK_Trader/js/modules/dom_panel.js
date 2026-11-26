/**
 * VA MOD Garimpeiro FK Trader - Módulo DOM Panel (Cyber Terminal 2026)
 * Responsável pela renderização do Ladder DOM 3 colunas, barra Tug-of-War,
 * Snap-to-Grid estável, Tape 15s, Depth Bars, POC e Configurações in-DOM.
 */

function _getDomConfig() {
    if (window._vamod_dom_cfg) return window._vamod_dom_cfg;
    const defaults = {
        levels: 50,
        decay: 0.55,
        icebergMin: 12,
        showDepthBars: true,
        showTape15s: true,
        showPocMarker: true
    };
    try {
        const saved = JSON.parse(localStorage.getItem('vamod_dom_config') || 'null');
        window._vamod_dom_cfg = Object.assign({}, defaults, saved || {});
    } catch (e) {
        window._vamod_dom_cfg = defaults;
    }
    return window._vamod_dom_cfg;
}

function _saveDomConfig(cfg) {
    window._vamod_dom_cfg = cfg;
    try {
        localStorage.setItem('vamod_dom_config', JSON.stringify(cfg));
    } catch (e) {}
}

function _toggleDomSettingsModal(anchorX, anchorY) {
    let modal = document.getElementById('vamod-dom-settings-modal');
    if (modal) {
        modal.remove();
        return;
    }
    const cfg = _getDomConfig();
    modal = document.createElement('div');
    modal.id = 'vamod-dom-settings-modal';
    modal.style.cssText = `
        position: fixed;
        right: 22px;
        top: ${Math.max(50, Math.min(window.innerHeight - 320, (anchorY || 70) + 12))}px;
        width: 265px;
        background: rgba(6, 10, 24, 0.97);
        border: 1px solid #38bdf8;
        border-radius: 8px;
        padding: 12px 14px;
        color: #e2e8f0;
        font-family: "Segoe UI", Arial, sans-serif;
        font-size: 12px;
        z-index: 99999;
        box-shadow: 0 0 22px rgba(56, 189, 248, 0.35);
    `;
    modal.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;border-bottom:1px solid rgba(56,189,248,0.25);padding-bottom:6px">
            <strong style="color:#38bdf8;font-size:12px">⚙️ CONFIGURAÇÃO DO DOM</strong>
            <span id="vdom-cfg-close" style="cursor:pointer;color:#94a3b8;font-weight:bold;padding:0 4px">✕</span>
        </div>
        <div style="margin-bottom:8px;display:flex;justify-content:space-between;align-items:center">
            <label>Níveis do Ladder:</label>
            <select id="vdom-cfg-levels" style="background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:4px;padding:2px 6px">
                <option value="25" ${cfg.levels == 25 ? 'selected' : ''}>25</option>
                <option value="35" ${cfg.levels == 35 ? 'selected' : ''}>35</option>
                <option value="50" ${cfg.levels == 50 ? 'selected' : ''}>50</option>
            </select>
        </div>
        <div style="margin-bottom:8px;display:flex;justify-content:space-between;align-items:center">
            <label>Decaimento/Vela:</label>
            <select id="vdom-cfg-decay" style="background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:4px;padding:2px 6px">
                <option value="0" ${cfg.decay == 0 ? 'selected' : ''}>0.00 (Só Vela Atual)</option>
                <option value="0.35" ${cfg.decay == 0.35 ? 'selected' : ''}>0.35 (Rápido)</option>
                <option value="0.55" ${cfg.decay == 0.55 ? 'selected' : ''}>0.55 (Padrão)</option>
                <option value="0.8" ${cfg.decay == 0.8 ? 'selected' : ''}>0.80 (Lento)</option>
            </select>
        </div>
        <div style="margin-bottom:10px;display:flex;justify-content:space-between;align-items:center">
            <label>Mín. Iceberg:</label>
            <select id="vdom-cfg-ice" style="background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:4px;padding:2px 6px">
                <option value="8" ${cfg.icebergMin == 8 ? 'selected' : ''}>8 ctrs</option>
                <option value="12" ${cfg.icebergMin == 12 ? 'selected' : ''}>12 ctrs</option>
                <option value="20" ${cfg.icebergMin == 20 ? 'selected' : ''}>20 ctrs</option>
            </select>
        </div>
        <div style="display:flex;flex-direction:column;gap:6px;margin-bottom:10px;font-size:11px">
            <label style="cursor:pointer;display:flex;align-items:center;gap:6px">
                <input type="checkbox" id="vdom-cfg-bars" ${cfg.showDepthBars ? 'checked' : ''}> Barras de Liquidez BID/ASK
            </label>
            <label style="cursor:pointer;display:flex;align-items:center;gap:6px">
                <input type="checkbox" id="vdom-cfg-tape" ${cfg.showTape15s ? 'checked' : ''}> Barra Tape 15s (Velocidade/Delta)
            </label>
            <label style="cursor:pointer;display:flex;align-items:center;gap:6px">
                <input type="checkbox" id="vdom-cfg-poc" ${cfg.showPocMarker ? 'checked' : ''}> Destacar POC da Vela no DOM
            </label>
        </div>
        <button id="vdom-cfg-reset" style="width:100%;padding:6px;background:rgba(239,68,68,0.18);border:1px solid #ef4444;color:#f87171;border-radius:4px;cursor:pointer;font-weight:bold;font-size:11px">
            🗑️ ZERAR ACUMULADO DO DOM
        </button>
    `;
    document.body.appendChild(modal);

    const sync = () => {
        const next = {
            levels: Number(document.getElementById('vdom-cfg-levels').value) || 50,
            decay: Number(document.getElementById('vdom-cfg-decay').value),
            icebergMin: Number(document.getElementById('vdom-cfg-ice').value) || 12,
            showDepthBars: document.getElementById('vdom-cfg-bars').checked,
            showTape15s: document.getElementById('vdom-cfg-tape').checked,
            showPocMarker: document.getElementById('vdom-cfg-poc').checked
        };
        _saveDomConfig(next);
    };
    ['vdom-cfg-levels', 'vdom-cfg-decay', 'vdom-cfg-ice', 'vdom-cfg-bars', 'vdom-cfg-tape', 'vdom-cfg-poc'].forEach(id => {
        document.getElementById(id).addEventListener('change', sync);
    });
    document.getElementById('vdom-cfg-close').addEventListener('click', () => modal.remove());
    document.getElementById('vdom-cfg-reset').addEventListener('click', () => {
        if (window._vamod_dom_accum) window._vamod_dom_accum.clear();
        if (window._vamod_dom_current_snapshot) window._vamod_dom_current_snapshot.clear();
        window._vamod_dom_hist = {};
        window._vamod_dom_step = null;
        modal.remove();
    });
}

function renderDOMPanel(ctx, canvas, tickszero, zeroticksell, candlesdata, data, obrez, candleHeightPct) {
    let odList = [];
    const domCfg = _getDomConfig();
    if (canvas && !canvas._vamodDomClickBound) {
        canvas._vamodDomClickBound = true;
        canvas.addEventListener('click', (ev) => {
            const box = window._vamod_dom_gear_box;
            if (!box) return;
            const rect = canvas.getBoundingClientRect();
            const scaleX = canvas.width / (rect.width || 1);
            const scaleY = canvas.height / (rect.height || 1);
            const cx = (ev.clientX - rect.left) * scaleX;
            const cy = (ev.clientY - rect.top) * scaleY;
            if (cx >= box.x && cx <= box.x + box.w && cy >= box.y && cy <= box.y + box.h) {
                _toggleDomSettingsModal(ev.clientX, ev.clientY);
            }
        });
    }
    try {
        // =========================================================================
        // MOTOR PRIMÁRIO DO DOM: TAPE & ORDER FLOW DA BARRA ATUAL (data[0].tick)
        // Processa cada tick em tempo real com algoritmo de Agressão (Lee-Ready)
        // =========================================================================
        let liveLevelsMap = new Map();

        if (data && data[0] && data[0].tick && data[0].tick.length > 0) {
            const ticks0 = data[0].tick; // [0] = mais recente, [len-1] = mais antigo
            let ticksToProcess = [];

            // Adiciona ticks do candle 0 em ordem cronológica (antigo -> novo)
            for (let i = ticks0.length - 1; i >= 0; i--) {
                ticksToProcess.push({ tick: ticks0[i], isCurrent: true });
            }

            // Se o candle atual acabou de abrir (< 15 ticks), completa com os ticks finais do candle 1
            if (ticks0.length < 15 && data[1] && data[1].tick && data[1].tick.length > 0) {
                const ticks1 = data[1].tick;
                const takeFrom1 = Math.min(30, ticks1.length);
                const prepend = [];
                for (let i = takeFrom1 - 1; i >= 0; i--) {
                    prepend.push({ tick: ticks1[i], isCurrent: false });
                }
                ticksToProcess = prepend.concat(ticksToProcess);
            }

            // Algoritmo de Tick Rule (Agressão Compradora vs Vendedora)
            let barOpen = (+data[0].open) || (+ticksToProcess[0].tick.close);
            let lastDir = +ticksToProcess[0].tick.close >= barOpen ? 'B' : 'S';

            for (let k = 0; k < ticksToProcess.length; k++) {
                const item = ticksToProcess[k];
                const currP = +item.tick.close;

                if (k > 0) {
                    const prevP = +ticksToProcess[k - 1].tick.close;
                    if (currP > prevP) {
                        lastDir = 'B';
                    } else if (currP < prevP) {
                        lastDir = 'S';
                    }
                }

                // Vincula o tick ao nível correspondente no gráfico (candlesdata[0]) se houver
                let pKey = '';
                if (candlesdata && candlesdata[0] && candlesdata[0].length > 0) {
                    let minDiff = Infinity;
                    for (let c = 0; c < candlesdata[0].length; c++) {
                        const diff = Math.abs(Number(candlesdata[0][c][0]) - currP);
                        if (diff < minDiff) {
                            minDiff = diff;
                            pKey = candlesdata[0][c][0];
                        }
                    }
                }
                if (!pKey) {
                    pKey = window.fmtPrice ? window.fmtPrice(currP) : String(currP);
                }

                let lvl = liveLevelsMap.get(pKey);
                if (!lvl) {
                    lvl = {
                        price: pKey,
                        buyVal: 0,
                        sellVal: 0,
                        totalVol: 0,
                        delta: 0,
                        count: 1,
                        lastSeen: item.isCurrent ? 0 : 1,
                        isCoincident: false
                    };
                    liveLevelsMap.set(pKey, lvl);
                }

                if (lastDir === 'B') {
                    lvl.buyVal += 1;
                } else {
                    lvl.sellVal -= 1; // mantendo convenção negativa para sell
                }
                lvl.totalVol += 1;
                lvl.delta = lvl.buyVal + lvl.sellVal;
            }
        }

        // Garante que todos os níveis de candlesdata[0] estejam no map
        if (candlesdata && candlesdata[0]) {
            const activeClose = (data[0] && data[0].tick && data[0].tick[0]) ? +data[0].tick[0].close : 0;
            for (let c = 0; c < candlesdata[0].length; c++) {
                const pKey = candlesdata[0][c][0];
                if (!liveLevelsMap.has(pKey)) {
                    const cVol = candlesdata[0][c][1];
                    const isBuy = Number(pKey) <= activeClose;
                    liveLevelsMap.set(pKey, {
                        price: pKey,
                        buyVal: isBuy ? cVol : 0,
                        sellVal: isBuy ? 0 : -cVol,
                        totalVol: cVol,
                        delta: isBuy ? cVol : -cVol,
                        count: 1,
                        lastSeen: 0,
                        isCoincident: false
                    });
                }
            }
        }

        // Mescla histórico de níveis coincidentes de tickszero se disponível
        if (tickszero && tickszero.length > 0) {
            for (let z = 0; z < tickszero.length; z++) {
                if (!tickszero[z]) continue;
                const tzPrice = tickszero[z][0];
                const tzLvl = liveLevelsMap.get(tzPrice);
                if (tzLvl) {
                    tzLvl.isCoincident = tickszero[z][2] > 0;
                    if (tickszero[z][4]) tzLvl.count = Math.max(tzLvl.count, tickszero[z][4]);
                } else if (zeroticksell && zeroticksell[z] && zeroticksell[z].total > 0) {
                    liveLevelsMap.set(tzPrice, {
                        price: tzPrice,
                        buyVal: zeroticksell[z].b,
                        sellVal: zeroticksell[z].s,
                        totalVol: zeroticksell[z].total,
                        delta: zeroticksell[z].b + zeroticksell[z].s,
                        count: tickszero[z][4] || 1,
                        lastSeen: tickszero[z][5] || 0,
                        isCoincident: tickszero[z][2] > 0
                    });
                }
            }
        }

        // =========================================================================
        // FASE 1: DOM independente da vela — ladder contínuo de 50 níveis
        // Acumula por preço ao longo dos candles (uma vez por vela nova) e gera
        // 50 níveis de preço centrados no preço atual, mesmo com volume 0.
        // =========================================================================
        if (!window._vamod_dom_accum) window._vamod_dom_accum = new Map();

        // Identifica a vela pelo seu tempo de abertura (muda só quando a vela vira),
        // evitando dupla contagem a cada tick/frame.
        const candleKey = (data && data[0] && data[0].time !== undefined)
            ? String(data[0].time)
            : ((data && data[0] && data[0].tick && data[0].tick[0])
                ? (data[0].tick[0].provider_time || data[0].tick[0].created_at || null)
                : null);

        // Acumula por preço de forma incremental (sem dupla contagem):
        // armazena snapshot do candle atual e adiciona apenas o delta de cada frame.
        if (!window._vamod_dom_current_snapshot) window._vamod_dom_current_snapshot = new Map();
        const snap = window._vamod_dom_current_snapshot;

        if (candleKey && candleKey !== window._vamod_dom_last_candle_key) {
            // Nova vela: aplica Rolling Decay configurado (inteiro, sem decimais quebrados)
            const decayF = (typeof domCfg.decay === 'number' && !isNaN(domCfg.decay)) ? domCfg.decay : 0.55;
            if (decayF <= 0) {
                window._vamod_dom_accum.clear();
            } else {
                for (const [k, acc] of window._vamod_dom_accum) {
                    acc.buyVal = Math.round(acc.buyVal * decayF);
                    acc.sellVal = Math.round(acc.sellVal * decayF);
                    acc.totalVol = Math.abs(acc.buyVal) + Math.abs(acc.sellVal);
                    acc.delta = acc.buyVal + acc.sellVal;
                    if (acc.totalVol < 1) {
                        window._vamod_dom_accum.delete(k);
                    }
                }
            }
            snap.clear();
            window._vamod_dom_last_candle_key = candleKey;
        }

        // =========================================================================
        // TAPE REAL-TIME 15s: Velocidade da Fita, Delta Recente e Amplitude da Vela
        // =========================================================================
        let tapeBuy15 = 0, tapeSell15 = 0, tapeCount15 = 0;
        if (data && data[0] && data[0].tick && data[0].tick.length > 1) {
            const ticks0 = data[0].tick;
            const latestMs = Date.parse(ticks0[0].provider_time || ticks0[0].created_at || '') || Date.now();
            const cutoffMs = latestMs - 15000;
            const chrono15 = [];
            for (let i = 0; i < ticks0.length; i++) {
                const tMs = Date.parse(ticks0[i].provider_time || ticks0[i].created_at || '');
                if (tMs && tMs < cutoffMs) break;
                chrono15.push(+ticks0[i].close);
            }
            chrono15.reverse();
            let dir15 = chrono15.length > 1 && chrono15[1] < chrono15[0] ? 'S' : 'B';
            for (let i = 1; i < chrono15.length; i++) {
                if (chrono15[i] > chrono15[i - 1]) dir15 = 'B';
                else if (chrono15[i] < chrono15[i - 1]) dir15 = 'S';
                if (dir15 === 'B') tapeBuy15++;
                else tapeSell15++;
                tapeCount15++;
            }
        }
        const tapeTotal15 = tapeBuy15 + tapeSell15;
        const cHighNow = (data && data[0]) ? Number(data[0].high || data[0].max || 0) : 0;
        const cLowNow = (data && data[0]) ? Number(data[0].low || data[0].min || 0) : 0;
        window._vamod_dom_tape = {
            delta15s: tapeBuy15 - tapeSell15,
            buyPct15s: tapeTotal15 > 0 ? Math.round((tapeBuy15 / tapeTotal15) * 100) : 50,
            tapeSpeed: Number((tapeCount15 / 15).toFixed(2)),
            ticks15s: tapeCount15,
            candleRange: Math.max(0, cHighNow - cLowNow)
        };

        for (const [pKey, lvl] of liveLevelsMap) {
            const prev = snap.get(pKey) || { buyVal: 0, sellVal: 0, totalVol: 0, count: 0, lastSeen: 0, isCoincident: false };
            const dB = (lvl.buyVal || 0) - (prev.buyVal || 0);
            const dS = (lvl.sellVal || 0) - (prev.sellVal || 0);
            const dT = (lvl.totalVol || 0) - (prev.totalVol || 0);
            if (dB !== 0 || dS !== 0 || dT !== 0) {
                const acc = window._vamod_dom_accum.get(pKey) || {
                    price: pKey, buyVal: 0, sellVal: 0, totalVol: 0, delta: 0,
                    count: 0, lastSeen: (lvl.lastSeen !== undefined ? lvl.lastSeen : 0), isCoincident: false
                };
                acc.buyVal += dB;
                acc.sellVal += dS;
                acc.totalVol += dT;
                acc.delta = acc.buyVal + acc.sellVal;
                acc.count = Math.max(acc.count || 0, lvl.count || 1);
                if (lvl.lastSeen !== undefined) acc.lastSeen = lvl.lastSeen;
                acc.isCoincident = acc.isCoincident || !!lvl.isCoincident;
                window._vamod_dom_accum.set(pKey, acc);
            }
            snap.set(pKey, {
                buyVal: (lvl.buyVal || 0),
                sellVal: (lvl.sellVal || 0),
                totalVol: (lvl.totalVol || 0),
                count: (lvl.count || 1),
                lastSeen: (lvl.lastSeen !== undefined ? lvl.lastSeen : 0),
                isCoincident: !!lvl.isCoincident
            });
        }

        let currentCloseLive = 0;
        if (data && data[0]) {
            if (data[0].tick && data[0].tick[0] && data[0].tick[0].close !== undefined) currentCloseLive = +data[0].tick[0].close;
            else if (data[0].close !== undefined) currentCloseLive = +data[0].close;
            else if (data[0].open !== undefined) currentCloseLive = +data[0].open;
        }
        if (currentCloseLive > 0) window._vamod_dom_last_close = currentCloseLive;
        else if (window._vamod_dom_last_close) currentCloseLive = window._vamod_dom_last_close;

        // Poda entradas muito distantes do preço atual (mantém mapa enxuto)
        if (currentCloseLive > 0 && window._vamod_dom_accum.size > 0) {
            let stepGuess = currentCloseLive * 0.0001;
            if (candlesdata && candlesdata[0] && candlesdata[0].length > 1) {
                const ps = candlesdata[0].map(r => +r[0]).sort((a, b) => a - b);
                const ds = [];
                for (let i = 1; i < ps.length; i++) if (ps[i] - ps[i - 1] > 0) ds.push(ps[i] - ps[i - 1]);
                ds.sort((a, b) => a - b);
                if (ds.length) stepGuess = ds[Math.floor(ds.length / 2)] || stepGuess;
            }
            const maxDist = Math.max(stepGuess * 250, currentCloseLive * 0.05);
            for (const [k] of window._vamod_dom_accum) {
                if (Math.abs(+k - currentCloseLive) > maxDist) window._vamod_dom_accum.delete(k);
            }
        }

        // Passo de preço estável (evita pisca-pisca de mudança de escala a cada tick)
        let rawStep = currentCloseLive > 0 ? currentCloseLive * 0.0001 : 1;
        if (candlesdata && candlesdata[0] && candlesdata[0].length > 1) {
            const ps = candlesdata[0].map(r => +r[0]).sort((a, b) => a - b);
            const ds = [];
            for (let i = 1; i < ps.length; i++) if (ps[i] - ps[i - 1] > 0) ds.push(ps[i] - ps[i - 1]);
            ds.sort((a, b) => a - b);
            if (ds.length) rawStep = ds[Math.floor(ds.length / 2)] || rawStep;
        } else if (window._vamod_dom_accum.size > 1) {
            const ps = Array.from(window._vamod_dom_accum.keys()).map(Number).sort((a, b) => a - b);
            const ds = [];
            for (let i = 1; i < ps.length; i++) if (ps[i] - ps[i - 1] > 0) ds.push(ps[i] - ps[i - 1]);
            ds.sort((a, b) => a - b);
            if (ds.length) rawStep = ds[Math.floor(ds.length / 2)] || rawStep;
        }
        if (!rawStep || rawStep <= 0) rawStep = currentCloseLive > 0 ? currentCloseLive * 0.0001 : 1;

        // Trava o domStep na sessão do ativo (só recalcula se trocar de ativo ou variar >35%)
        if (!window._vamod_dom_step || Math.abs(rawStep - window._vamod_dom_step) / window._vamod_dom_step > 0.35) {
            window._vamod_dom_step = rawStep;
        }
        const domStep = window._vamod_dom_step;

        const fmt = window.fmtPrice ? window.fmtPrice : (v => String(v));
        const TARGET_LEVELS = domCfg.levels || 50;

        // Snap-to-Grid fixo: preços permanecem imóveis na escada enquanto o ponteiro ► desliza
        let rawCenter = currentCloseLive > 0
            ? currentCloseLive
            : (window._vamod_dom_accum.size > 0
                ? (Array.from(window._vamod_dom_accum.keys()).map(Number).reduce((a, b) => a + b, 0) / window._vamod_dom_accum.size)
                : 0);
        let centerPrice = Math.round(rawCenter / domStep) * domStep;
        let startPrice = centerPrice - Math.floor(TARGET_LEVELS / 2) * domStep;
        const generatedKeys = [];
        const seenKeys = new Set();
        let guard = 0;
        while (generatedKeys.length < TARGET_LEVELS && guard < TARGET_LEVELS * 10) {
            guard++;
            const p = startPrice + generatedKeys.length * domStep;
            const key = fmt(p);
            if (!seenKeys.has(key)) {
                seenKeys.add(key);
                generatedKeys.push(key);
            } else {
                startPrice += domStep * 0.5;
            }
        }

        // Mapeia acumulado ao grid fixo por proximidade (<= 0.55 * domStep) para nunca perder volume ao dar snap
        const gridAccum = [];
        for (const [ak, av] of window._vamod_dom_accum) {
            gridAccum.push({ num: Number(ak), acc: av });
        }

        odList = [];
        for (const key of generatedKeys) {
            const exact = window._vamod_dom_accum.get(key);
            if (exact) {
                odList.push({
                    price: key,
                    buyVal: exact.buyVal,
                    sellVal: exact.sellVal,
                    totalVol: exact.totalVol,
                    delta: exact.delta,
                    count: exact.count || 1,
                    lastSeen: (exact.lastSeen !== undefined ? exact.lastSeen : 0),
                    isCoincident: !!exact.isCoincident
                });
            } else {
                const kNum = Number(key);
                let bSum = 0, sSum = 0, tSum = 0, cMax = 0, lMin = 99, coinc = false;
                for (let g = 0; g < gridAccum.length; g++) {
                    if (Math.abs(gridAccum[g].num - kNum) <= domStep * 0.52) {
                        bSum += gridAccum[g].acc.buyVal || 0;
                        sSum += gridAccum[g].acc.sellVal || 0;
                        tSum += gridAccum[g].acc.totalVol || 0;
                        cMax = Math.max(cMax, gridAccum[g].acc.count || 1);
                        lMin = Math.min(lMin, gridAccum[g].acc.lastSeen || 0);
                        coinc = coinc || !!gridAccum[g].acc.isCoincident;
                    }
                }
                odList.push({
                    price: key,
                    buyVal: Math.round(bSum),
                    sellVal: Math.round(sSum),
                    totalVol: Math.round(tSum),
                    delta: Math.round(bSum + sSum),
                    count: cMax,
                    lastSeen: tSum > 0 ? lMin : 99,
                    isCoincident: coinc
                });
            }
        }

        // Mantém ordenação por preço (maior -> menor) para render/auto-centering
        odList.sort((a, b) => Number(b.price) - Number(a.price));

        // 4. Pulling & Stacking History Tracker com TTL de 2 segundos (elimina pisca-pisca de 1 frame)
        if (!window._vamod_dom_hist) window._vamod_dom_hist = {};
        const nowStackMs = Date.now();
        for (let e of odList) {
            let prev = window._vamod_dom_hist[e.price];
            if (prev !== undefined) {
                const diffVol = Math.round(e.totalVol - prev.vol);
                if (Math.abs(diffVol) >= 2) {
                    e.deltaStack = diffVol;
                    window._vamod_dom_hist[e.price] = { vol: e.totalVol, time: nowStackMs, holdVal: diffVol, holdUntil: nowStackMs + 2000 };
                } else if (prev.holdUntil && nowStackMs < prev.holdUntil) {
                    e.deltaStack = prev.holdVal || 0;
                    window._vamod_dom_hist[e.price].vol = e.totalVol;
                } else {
                    e.deltaStack = 0;
                    window._vamod_dom_hist[e.price] = { vol: e.totalVol, time: nowStackMs, holdVal: 0, holdUntil: 0 };
                }
            } else {
                e.deltaStack = 0;
                window._vamod_dom_hist[e.price] = { vol: e.totalVol, time: nowStackMs, holdVal: 0, holdUntil: 0 };
            }
        }

        // 5. Iceberg / Extreme Absorption Detection & Thin Book Shield (Item 2)
        let totalDomVol = 0;
        let activeLevels = 0;
        let maxSideVol = 1;
        let pocDomPrice = null;
        let pocDomMaxVol = 0;
        for (let e of odList) {
            totalDomVol += e.totalVol;
            if (e.totalVol > 0) activeLevels++;
            maxSideVol = Math.max(maxSideVol, Math.abs(e.buyVal || 0), Math.abs(e.sellVal || 0));
            if (e.totalVol > pocDomMaxVol) {
                pocDomMaxVol = e.totalVol;
                pocDomPrice = e.price;
            }
        }
        let avgLvlVol = activeLevels > 0 ? (totalDomVol / activeLevels) : 0;
        const isThinBook = totalDomVol < 15;
        window._vamod_dom_liquidity = {
            totalVol: totalDomVol,
            isThin: isThinBook,
            status: isThinBook ? 'THIN' : 'HEALTHY'
        };

        const minIce = domCfg.icebergMin || 12;
        for (let e of odList) {
            const tv = e.totalVol || 0;
            const dv = Math.abs(e.delta || 0);
            const ratio = tv > 0 ? dv / tv : 0;
            e.isIceberg = (tv >= minIce && tv >= avgLvlVol * 2.0 && ratio < 0.45);
            e.isPoc = (domCfg.showPocMarker && pocDomPrice !== null && e.price === pocDomPrice && tv > 0);
            if (e.isIceberg) {
                e.tag = 'MANIP';
            } else if (tv >= Math.max(8, avgLvlVol * 1.5) && ratio < 0.35) {
                e.tag = 'ACUM';
            } else if (tv >= Math.max(6, avgLvlVol * 0.8) && ratio >= 0.6) {
                e.tag = 'PROT';
            } else {
                e.tag = null;
            }
        }

        // Destaque de linhas no footprint (odinak_highlight_line)
        if (window.odinak_highlight_line === 1 && candlesdata[0] && candlesdata[0].length > 0) {
            const c0RowH = (canvas.height * (candleHeightPct / 100)) / candlesdata[0].length;
            for (let e of odList) {
                if (Math.abs(e.delta) < 3) continue;
                for (let lv = 0; lv < candlesdata[0].length; lv++) {
                    if (candlesdata[0][lv][0] === e.price) {
                        let lineY = canvas.height - (c0RowH * (candlesdata[0].length - lv));
                        ctx.beginPath();
                        ctx.strokeStyle = e.delta < 0 ? 'rgba(245,67,67,0.45)' : 'rgba(58,253,96,0.45)';
                        ctx.lineWidth = 1;
                        ctx.setLineDash([3, 4]);
                        ctx.moveTo(0, lineY);
                        ctx.lineTo(canvas.width - 120, lineY);
                        ctx.stroke();
                        ctx.setLineDash([]);
                        break;
                    }
                }
            }
        }

        // Alerta de confluência
        if (window.odinak_alert_confluence === 1 && odList.length > 0 && data[0] && data[0].tick && data[0].tick[0]) {
            let currentClose = +data[0].tick[0].close;
            for (let e of odList) {
                let lvPrice = parseFloat(e.price);
                let dist = Math.abs(currentClose - lvPrice) / (lvPrice || 1);
                if (dist < 0.0005 && Math.abs(e.delta) >= 3) {
                    ctx.font = 'bolder 12px Verdana';
                    ctx.fillStyle = e.delta < 0 ? '#f54343' : '#3afd60';
                    ctx.fillText('⚠ Confluência ' + e.price.slice(obrez), canvas.width - 290, 22);
                    break;
                }
            }
        }

        // --- Renderização Visual do Painel DOM Permanente ---
        if (odList.length > 0) {
            const ROW_H     = 16;
            const COL_ROW   = 18;
            const TUG_BAR_H = 14;
            const PAD_X     = 12;
            const PAD_TOP   = 8;
            const HEADER    = 22;
            const DATA_FONT = '11px monospace';

            let domTotalBuy = 0;
            let domTotalSell = 0;
            for (const e of odList) {
                domTotalBuy  += Math.abs(e.buyVal || 0);
                domTotalSell += Math.abs(e.sellVal || 0);
            }
            const domTotalFlow = domTotalBuy + domTotalSell;
            const buyPct  = domTotalFlow > 0 ? Math.round((domTotalBuy / domTotalFlow) * 100) : 50;
            const sellPct = 100 - buyPct;

            ctx.save();
            ctx.font = DATA_FONT;
            let maxPriceW = 30;
            for (const e of odList) {
                const w = ctx.measureText(e.price.slice(obrez)).width;
                if (w > maxPriceW) maxPriceW = w;
            }
            ctx.restore();

            const GAP         = 8;
            const COL_BID_W   = 56;
            const COL_PRICE_W = Math.max(maxPriceW + 14, 72);
            const COL_ASK_W   = 56;
            const COL_DELTA_W = 52;
            const COL_TAGS_W  = 64;

            const COL_BID_X   = 0;
            const COL_PRICE_X = COL_BID_X + COL_BID_W + GAP;
            const COL_ASK_X   = COL_PRICE_X + COL_PRICE_W + GAP;
            const COL_DELTA_X = COL_ASK_X + COL_ASK_W + GAP;
            const COL_TAGS_X  = COL_DELTA_X + COL_DELTA_W + GAP;

            const PANEL_W = PAD_X * 2 + COL_TAGS_X + COL_TAGS_W;
            const panelX  = Math.max(8, canvas.width - PANEL_W - 14);
            window._vamod_dom_panel_x = panelX;
            const panelY0 = 46;

            const hdrY = panelY0 + PAD_TOP;
            const tugY = hdrY + HEADER;
            const tapeBarH = domCfg.showTape15s ? 16 : 0;
            const tapeY = tugY + TUG_BAR_H + 4;
            const sepY = tugY + TUG_BAR_H + 6 + tapeBarH;
            const headerBottomY = sepY + COL_ROW + 2;
            const dataY0 = headerBottomY + 3;
            const panelH = (dataY0 + odList.length * ROW_H + 8) - panelY0;

            ctx.save();
            ctx.shadowColor = 'rgba(99,179,237,0.22)';
            ctx.shadowBlur  = 18;
            ctx.fillStyle   = 'rgba(6,10,24,0.92)';
            ctx.beginPath();
            ctx.roundRect(panelX, panelY0, PANEL_W, panelH, 8);
            ctx.fill();
            ctx.shadowBlur = 0;

            const grad = ctx.createLinearGradient(panelX, panelY0, panelX + PANEL_W, panelY0);
            grad.addColorStop(0,   'rgba(56,189,248,0.85)');
            grad.addColorStop(0.5, 'rgba(168,85,247,0.85)');
            grad.addColorStop(1,   'rgba(56,189,248,0.85)');
            ctx.strokeStyle = grad;
            ctx.lineWidth   = 1.5;
            ctx.beginPath();
            ctx.roundRect(panelX, panelY0, PANEL_W, panelH, 8);
            ctx.stroke();

            ctx.strokeStyle = 'rgba(56,189,248,0.95)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(panelX + 8, panelY0 + 1);
            ctx.lineTo(panelX + PANEL_W - 8, panelY0 + 1);
            ctx.stroke();

            ctx.fillStyle = '#3afd60';
            ctx.beginPath();
            ctx.arc(panelX + PAD_X + 4, hdrY + 7, 3.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'rgba(58,253,96,0.25)';
            ctx.beginPath();
            ctx.arc(panelX + PAD_X + 4, hdrY + 7, 6.5, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#a0c4ff';
            ctx.font = 'bold 11px "Segoe UI", Arial';
            ctx.textAlign = 'left';
            ctx.fillText('DOM  •  ORDER FLOW LADDER', panelX + PAD_X + 16, hdrY + 11);

            const cumDelta = Math.round(odList.reduce((acc, e) => acc + e.delta, 0));
            const trendStr = (cumDelta > 0 ? '▲ +' : '▼ ') + cumDelta;
            const trendColor = cumDelta > 0 ? '#3afd60' : '#f54343';

            // Botão ⚙️ de Configuração dentro do cabeçalho do DOM
            const gearX = panelX + PANEL_W - PAD_X - 16;
            const gearY = hdrY + 1;
            window._vamod_dom_gear_box = { x: gearX - 4, y: gearY - 2, w: 22, h: 18 };
            ctx.fillStyle = 'rgba(56,189,248,0.14)';
            ctx.beginPath();
            ctx.roundRect(gearX - 2, gearY, 18, 14, 3);
            ctx.fill();
            ctx.strokeStyle = 'rgba(56,189,248,0.5)';
            ctx.lineWidth = 1;
            ctx.stroke();
            ctx.font = '10px "Segoe UI", Arial';
            ctx.fillStyle = '#38bdf8';
            ctx.textAlign = 'center';
            ctx.fillText('⚙', gearX + 7, hdrY + 11);

            ctx.font = 'bold 10px monospace';
            ctx.fillStyle = trendColor;
            ctx.textAlign = 'right';
            ctx.fillText(trendStr, gearX - 8, hdrY + 11);

            // Indicador Thin Book Shield (💧 Vácuo / 🌊 Líquido)
            if (isThinBook) {
                ctx.font = 'bold 8.5px "Segoe UI", Arial';
                ctx.fillStyle = '#f59e0b';
                ctx.fillText(`💧 ${Math.round(totalDomVol)} ctrs`, gearX - 52, hdrY + 11);
            }
            ctx.textAlign = 'left';

            const tugBarW = PANEL_W - PAD_X * 2;
            const tugBuyW = Math.round((tugBarW * buyPct) / 100);
            const tugSellW = tugBarW - tugBuyW;

            ctx.fillStyle = 'rgba(255,255,255,0.06)';
            ctx.beginPath();
            ctx.roundRect(panelX + PAD_X, tugY, tugBarW, TUG_BAR_H, 3);
            ctx.fill();

            if (tugBuyW > 0) {
                ctx.fillStyle = 'rgba(58,253,96,0.70)';
                ctx.fillRect(panelX + PAD_X, tugY, tugBuyW, TUG_BAR_H);
            }
            if (tugSellW > 0) {
                ctx.fillStyle = 'rgba(245,67,67,0.70)';
                ctx.fillRect(panelX + PAD_X + tugBuyW, tugY, tugSellW, TUG_BAR_H);
            }

            ctx.font = 'bold 10px "Segoe UI", Arial';
            ctx.fillStyle = '#ffffff';
            ctx.textAlign = 'left';
            ctx.fillText(`${buyPct}% COMPRA`, panelX + PAD_X + 6, tugY + TUG_BAR_H - 3);
            const sellText = `${sellPct}% VENDA`;
            ctx.textAlign = 'right';
            ctx.fillText(sellText, panelX + PAD_X + tugBarW - 6, tugY + TUG_BAR_H - 3);
            ctx.textAlign = 'left';

            // Barra TAPE 15s (Velocidade da Fita + Delta Recente)
            if (domCfg.showTape15s && window._vamod_dom_tape) {
                const tp = window._vamod_dom_tape;
                const tpBull = tp.delta15s >= 0;
                ctx.fillStyle = 'rgba(15,23,42,0.85)';
                ctx.beginPath();
                ctx.roundRect(panelX + PAD_X, tapeY, tugBarW, 13, 3);
                ctx.fill();
                ctx.strokeStyle = tpBull ? 'rgba(58,253,96,0.35)' : 'rgba(245,67,67,0.35)';
                ctx.lineWidth = 1;
                ctx.stroke();

                ctx.font = 'bold 9px monospace';
                ctx.fillStyle = tpBull ? '#3afd60' : '#f54343';
                ctx.textAlign = 'left';
                const d15Str = (tp.delta15s > 0 ? '+' : '') + tp.delta15s;
                ctx.fillText(`TAPE 15s: ${tp.buyPct15s}% (${d15Str})`, panelX + PAD_X + 6, tapeY + 10);

                ctx.fillStyle = '#38bdf8';
                ctx.textAlign = 'right';
                ctx.fillText(`⚡ ${tp.tapeSpeed.toFixed(1)} t/s`, panelX + PAD_X + tugBarW - 6, tapeY + 10);
                ctx.textAlign = 'left';
            }

            ctx.strokeStyle = 'rgba(99,179,237,0.22)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(panelX + 4, sepY);
            ctx.lineTo(panelX + PANEL_W - 4, sepY);
            ctx.stroke();

            ctx.fillStyle = 'rgba(99,179,237,0.08)';
            ctx.fillRect(panelX + 2, sepY + 1, PANEL_W - 4, COL_ROW);

            ctx.fillStyle = 'rgba(148,163,184,0.90)';
            ctx.font = 'bold 9px "Segoe UI", Arial';
            const colLabelY = sepY + COL_ROW - 4;
            ctx.textAlign = 'center';
            ctx.fillText('BID (BUY)', panelX + PAD_X + COL_BID_X + COL_BID_W / 2, colLabelY);
            ctx.fillText('PREÇO',    panelX + PAD_X + COL_PRICE_X + COL_PRICE_W / 2, colLabelY);
            ctx.fillText('ASK (SELL)',panelX + PAD_X + COL_ASK_X + COL_ASK_W / 2, colLabelY);
            ctx.fillText('DELTA',     panelX + PAD_X + COL_DELTA_X + COL_DELTA_W / 2, colLabelY);
            ctx.fillText('FLUXO/ICE', panelX + PAD_X + COL_TAGS_X + COL_TAGS_W / 2, colLabelY);
            ctx.textAlign = 'left';

            ctx.strokeStyle = 'rgba(99,179,237,0.22)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(panelX + 4, headerBottomY);
            ctx.lineTo(panelX + PANEL_W - 4, headerBottomY);
            ctx.stroke();

            const currentCloseLive = (data[0] && data[0].tick && data[0].tick[0]) ? +data[0].tick[0].close : 0;

            // Encontrar exatamente o único nível mais próximo do preço atual (Auto-centering highlight)
            let closestIdx = -1;
            let minPriceDiff = Infinity;
            if (currentCloseLive > 0) {
                for (let i = 0; i < odList.length; i++) {
                    const diff = Math.abs(parseFloat(odList[i].price) - currentCloseLive);
                    if (diff < minPriceDiff) {
                        minPriceDiff = diff;
                        closestIdx = i;
                    }
                }
            }

            for (let idx = 0; idx < odList.length; idx++) {
                const e  = odList[idx];
                const rowTop = dataY0 + idx * ROW_H;
                const textY  = rowTop + ROW_H - 5;
                const isCurrentLevel = (idx === closestIdx);

                if (idx % 2 === 0 && !isCurrentLevel && !e.isIceberg) {
                    ctx.fillStyle = 'rgba(255,255,255,0.025)';
                    ctx.fillRect(panelX + 2, rowTop, PANEL_W - 4, ROW_H);
                }

                if (isCurrentLevel) {
                    ctx.fillStyle = 'rgba(56,189,248,0.18)';
                    ctx.fillRect(panelX + 2, rowTop, PANEL_W - 4, ROW_H);
                    ctx.strokeStyle = '#38bdf8';
                    ctx.lineWidth = 1.2;
                    ctx.strokeRect(panelX + 2, rowTop, PANEL_W - 4, ROW_H);
                    ctx.fillStyle = '#38bdf8';
                    ctx.font = 'bold 11px monospace';
                    ctx.fillText('►', panelX + 3, textY);
                }

                if (e.isIceberg && !isCurrentLevel) {
                    ctx.fillStyle = 'rgba(245,158,11,0.18)';
                    ctx.fillRect(panelX + 2, rowTop, PANEL_W - 4, ROW_H);
                    ctx.strokeStyle = 'rgba(245,158,11,0.9)';
                    ctx.lineWidth = 1;
                    ctx.strokeRect(panelX + 2, rowTop, PANEL_W - 4, ROW_H);
                }

                if (e.isPoc && !isCurrentLevel) {
                    ctx.strokeStyle = 'rgba(168,85,247,0.9)';
                    ctx.lineWidth = 1;
                    ctx.strokeRect(panelX + 2, rowTop, PANEL_W - 4, ROW_H);
                }

                // 1. BID (BUY) - barra horizontal de liquidez + número inteiro alinhado à direita
                const bVal = Math.round(Math.abs(e.buyVal || 0));
                if (domCfg.showDepthBars && bVal > 0) {
                    const bBarW = Math.min(COL_BID_W - 4, Math.max(3, Math.round((bVal / maxSideVol) * (COL_BID_W - 4))));
                    ctx.fillStyle = 'rgba(58,253,96,0.16)';
                    ctx.fillRect(panelX + PAD_X + COL_BID_X + COL_BID_W - bBarW - 2, rowTop + 2, bBarW, ROW_H - 4);
                }
                ctx.font = isCurrentLevel ? 'bold 11px monospace' : DATA_FONT;
                if (bVal > 0) {
                    ctx.fillStyle = '#3afd60';
                    ctx.textAlign = 'right';
                    ctx.fillText(String(bVal), panelX + PAD_X + COL_BID_X + COL_BID_W - 8, textY);
                } else {
                    ctx.fillStyle = 'rgba(148,163,184,0.3)';
                    ctx.textAlign = 'center';
                    ctx.fillText('-', panelX + PAD_X + COL_BID_X + COL_BID_W / 2, textY);
                }

                // 2. PREÇO - centralizado (destaque roxo se for POC)
                ctx.textAlign = 'center';
                ctx.fillStyle = isCurrentLevel ? '#38bdf8' : (e.isPoc ? '#c084fc' : '#e2e8f0');
                ctx.font = (isCurrentLevel || e.isPoc) ? 'bold 11px monospace' : DATA_FONT;
                ctx.fillText(e.price.slice(obrez), panelX + PAD_X + COL_PRICE_X + COL_PRICE_W / 2, textY);

                // 3. ASK (SELL) - barra horizontal de liquidez + número inteiro alinhado à esquerda
                const sVal = Math.round(Math.abs(e.sellVal || 0));
                if (domCfg.showDepthBars && sVal > 0) {
                    const sBarW = Math.min(COL_ASK_W - 4, Math.max(3, Math.round((sVal / maxSideVol) * (COL_ASK_W - 4))));
                    ctx.fillStyle = 'rgba(245,67,67,0.16)';
                    ctx.fillRect(panelX + PAD_X + COL_ASK_X + 2, rowTop + 2, sBarW, ROW_H - 4);
                }
                ctx.font = isCurrentLevel ? 'bold 11px monospace' : DATA_FONT;
                if (sVal > 0) {
                    ctx.fillStyle = '#f54343';
                    ctx.textAlign = 'left';
                    ctx.fillText(String(sVal), panelX + PAD_X + COL_ASK_X + 8, textY);
                } else {
                    ctx.fillStyle = 'rgba(148,163,184,0.3)';
                    ctx.textAlign = 'center';
                    ctx.fillText('-', panelX + PAD_X + COL_ASK_X + COL_ASK_W / 2, textY);
                }

                // 4. DELTA - pill badge centralizado (sempre inteiro)
                const dInt = Math.round(e.delta || 0);
                const isBear = dInt < 0;
                const dStr = (dInt > 0 ? '+' : '') + dInt;
                ctx.font = 'bold 10px monospace';
                const dMeasW = ctx.measureText(dStr).width + 10;
                const pillW = Math.max(dMeasW, 36);
                const pillX = panelX + PAD_X + COL_DELTA_X + (COL_DELTA_W - pillW) / 2;
                ctx.fillStyle = isBear ? 'rgba(245,67,67,0.25)' : 'rgba(58,253,96,0.25)';
                ctx.beginPath();
                ctx.roundRect(pillX, rowTop + 2, pillW, ROW_H - 4, 3);
                ctx.fill();
                ctx.textAlign = 'center';
                ctx.fillStyle = isBear ? '#f54343' : '#3afd60';
                ctx.fillText(dStr, pillX + pillW / 2, textY);

                // 5. FLOW / TAGS (Stack + ICE + badges MANIP/ACUM/PROT) - centralizado
                ctx.textAlign = 'center';
                const tagCenterX = panelX + PAD_X + COL_TAGS_X + COL_TAGS_W / 2;
                const badgeColor = e.tag === 'MANIP' ? { bg: 'rgba(249,115,22,0.25)', fg: '#fb923c' }
                                 : e.tag === 'ACUM'  ? { bg: 'rgba(56,189,248,0.25)', fg: '#38bdf8' }
                                 : e.tag === 'PROT'  ? { bg: 'rgba(58,253,96,0.25)', fg: '#3afd60' }
                                 : null;
                if (badgeColor) {
                    ctx.fillStyle = badgeColor.bg;
                    ctx.beginPath();
                    ctx.roundRect(tagCenterX - 22, rowTop + 2, 44, ROW_H - 4, 3);
                    ctx.fill();
                    ctx.fillStyle = badgeColor.fg;
                    ctx.font = 'bold 8px "Segoe UI", Arial';
                    ctx.fillText(e.tag, tagCenterX, textY);
                } else if (e.isIceberg) {
                    ctx.fillStyle = 'rgba(245,158,11,0.25)';
                    ctx.beginPath();
                    ctx.roundRect(tagCenterX - 18, rowTop + 2, 36, ROW_H - 4, 3);
                    ctx.fill();
                    ctx.fillStyle = '#fbbf24';
                    ctx.font = 'bold 8px "Segoe UI", Arial';
                    ctx.fillText('⚡ICE', tagCenterX, textY);
                } else if (e.deltaStack && e.deltaStack !== 0) {
                    const isStack = e.deltaStack > 0;
                    const stackStr = (isStack ? '▲+' : '▼') + e.deltaStack;
                    ctx.fillStyle = isStack ? '#3afd60' : '#f54343';
                    ctx.font = 'bold 10px monospace';
                    ctx.fillText(stackStr, tagCenterX, textY);
                } else if (window.odinak_show_last === 1) {
                    ctx.fillStyle = '#64748b';
                    ctx.font = '9px monospace';
                    ctx.fillText(e.lastSeen + 'v', tagCenterX, textY);
                }
                ctx.textAlign = 'left';
            }

            // Preço atual linha de referência
            const currentClose2 = (data && data[0] && data[0].tick && data[0].tick[0] && data[0].tick[0].close !== undefined)
                ? data[0].tick[0].close
                : ((data && data[0] && data[0].close !== undefined) ? data[0].close : window._vamod_dom_last_close);
            if (currentClose2 && odList.length >= 2) {
                const topPrice    = parseFloat(odList[0].price);
                const bottomPrice = parseFloat(odList[odList.length - 1].price);
                const priceRange  = topPrice - bottomPrice;
                if (priceRange > 0) {
                    const ratio  = (topPrice - currentClose2) / priceRange;
                    const clampR = Math.max(0, Math.min(1, ratio));
                    const lineY  = dataY0 + clampR * (odList.length * ROW_H);
                    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
                    ctx.lineWidth   = 1;
                    ctx.setLineDash([2, 3]);
                    ctx.beginPath();
                    ctx.moveTo(panelX + 4,           lineY);
                    ctx.lineTo(panelX + PANEL_W - 4, lineY);
                    ctx.stroke();
                    ctx.setLineDash([]);
                    ctx.fillStyle = 'rgba(255,255,255,0.75)';
                    ctx.beginPath();
                    ctx.moveTo(panelX + 4,  lineY - 4);
                    ctx.lineTo(panelX + 4,  lineY + 4);
                    ctx.lineTo(panelX + 11, lineY);
                    ctx.closePath();
                    ctx.fill();
                }
            }

            ctx.strokeStyle = 'rgba(99,179,237,0.15)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(panelX + 8, panelY0 + panelH - 1);
            ctx.lineTo(panelX + PANEL_W - 8, panelY0 + panelH - 1);
            ctx.stroke();

            ctx.restore();
        }
    } catch(domErr) { console.warn('[DOM Panel Error]', domErr); }
    return odList;
}

window.renderDOMPanel = renderDOMPanel;
