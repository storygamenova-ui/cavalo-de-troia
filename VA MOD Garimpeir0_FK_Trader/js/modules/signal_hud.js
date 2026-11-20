/**
 * VA MOD Garimpeiro FK Trader - Módulo Signal HUD (Cyber Sniper 2026)
 * Responsável por:
 * 1. Processamento e Confluência dos 3 Setups Institucionais de Order Flow:
 *    - Setup 1: Absorção com Iceberg / Stacking (Reversão)
 *    - Setup 2: Desequilíbrio & Vácuo no Tug-of-War (Rompimento)
 *    - Setup 3: Alinhamento de Tendência Micro-VWAP + Delta da Vela
 * 2. Cálculo do Score de Confluência (0% a 100%)
 * 3. Validação da Janela de Timing Ótima (:35s a :52s)
 * 4. Painel Visual HUD Flutuante no Canvas
 * 5. Alerta Sonoro Sintetizado via Web Audio API (sem dependências externas)
 */

let _audioCtx = null;
let _lastSoundCandleId = null;
let _lastDispatchedCandleId = null;
let _isAutoSniperOn = localStorage.getItem('vamod_auto_sniper') === '1';
let _sniperMode = localStorage.getItem('vamod_sniper_mode') || 'DEMO';

// Atalhos de teclado para controle instantâneo (A = Auto ON/OFF, M = Demo/Real, ESC = Trava de Pânico)
if (typeof window !== 'undefined' && !window._sniperKeysRegistered) {
    window._sniperKeysRegistered = true;
    window.addEventListener('keydown', (e) => {
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
        if (e.key === 'a' || e.key === 'A') {
            _isAutoSniperOn = !_isAutoSniperOn;
            localStorage.setItem('vamod_auto_sniper', _isAutoSniperOn ? '1' : '0');
            console.log(`[SNIPER HUD] Auto-Sniper: ${_isAutoSniperOn ? 'LIGADO' : 'DESLIGADO'}`);
        } else if (e.key === 'm' || e.key === 'M') {
            _sniperMode = (_sniperMode === 'DEMO') ? 'REAL' : 'DEMO';
            localStorage.setItem('vamod_sniper_mode', _sniperMode);
            console.log(`[SNIPER HUD] Modo de Operação: ${_sniperMode}`);
        } else if (e.key === 'Escape') {
            _isAutoSniperOn = false;
            localStorage.setItem('vamod_auto_sniper', '0');
            console.warn('[SNIPER HUD] KILL SWITCH! Auto-Sniper DESLIGADO imediatamente.');
        }
    });
}

function getAudioContext() {
    if (!_audioCtx && (window.AudioContext || window.webkitAudioContext)) {
        const AudioCtor = window.AudioContext || window.webkitAudioContext;
        _audioCtx = new AudioCtor();
    }
    if (_audioCtx && _audioCtx.state === 'suspended') {
        _audioCtx.resume().catch(() => {});
    }
    return _audioCtx;
}

/**
 * Toca um bip cibernético de confluência (uma vez por vela)
 */
function playSignalChime(direction) {
    try {
        const ctx = getAudioContext();
        if (!ctx) return;

        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.connect(gain);
        gain.connect(ctx.destination);

        if (direction === 'CALL') {
            // Tom ascendente cristalino (880Hz -> 1320Hz)
            osc.frequency.setValueAtTime(880, now);
            osc.frequency.exponentialRampToValueAtTime(1320, now + 0.18);
        } else {
            // Tom descendente firme (660Hz -> 440Hz)
            osc.frequency.setValueAtTime(660, now);
            osc.frequency.exponentialRampToValueAtTime(440, now + 0.18);
        }

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.12, now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

        osc.start(now);
        osc.stop(now + 0.30);
    } catch (e) {
        // Silencioso se o áudio do navegador estiver bloqueado
    }
}

/**
 * Renderiza o painel HUD de Sinais no Canvas
 */
function renderSignalHUD(ctx, canvas, data, candlesdata, odList, all_cd_info, domPanelX) {
    if (!data || !data[0] || !data[0].tick || data[0].tick.length === 0) return;

    try {
        const currentClose = +data[0].tick[0].close;
        const currentOpen  = +data[0].open || currentClose;

        // 1. Cronômetro da Vela Atual (Opção 1: Entrada aos :50s-:57s para próxima vela)
        const now = new Date();
        const currentSec = now.getSeconds();
        const isEntryWindow = (currentSec >= 50 && currentSec <= 57);
        const isEarlyStage  = (currentSec < 50);
        const candleId = data[0].time || (now.getMinutes() + '_' + now.getHours());

        // 2. Análise dos Indicadores do DOM (odList)
        let buyVolTotal = 0;
        let sellVolTotal = 0;
        let hasIcebergBuy = false;
        let hasIcebergSell = false;
        let hasStackBuy = false;
        let hasStackSell = false;

        if (odList && odList.length > 0) {
            for (const item of odList) {
                const b = Math.abs(item.buyVal || 0);
                const s = Math.abs(item.sellVal || 0);
                buyVolTotal += b;
                sellVolTotal += s;

                const lvPrice = parseFloat(item.price);
                if (item.isIceberg) {
                    if (lvPrice <= currentClose) hasIcebergBuy = true;
                    else hasIcebergSell = true;
                }
                if (item.deltaStack && item.deltaStack !== 0) {
                    if (item.deltaStack > 0 && lvPrice <= currentClose) hasStackBuy = true;
                    if (item.deltaStack < 0 && lvPrice >= currentClose) hasStackSell = true;
                }
            }
        }

        const totalVol = buyVolTotal + sellVolTotal;
        const buyPct = totalVol > 0 ? Math.round((buyVolTotal / totalVol) * 100) : 50;
        const sellPct = 100 - buyPct;

        // 3. Micro-VWAP da vela atual
        let vwapSumP = 0;
        let vwapSumV = 0;
        const ticks0 = data[0].tick;
        for (let t = 0; t < ticks0.length; t++) {
            const p = +ticks0[t].close;
            vwapSumP += p;
            vwapSumV += 1;
        }
        const microVWAP = vwapSumV > 0 ? (vwapSumP / vwapSumV) : currentClose;

        // 4. Delta da barra atual (CD)
        let candleDelta = 0;
        if (all_cd_info && all_cd_info.length > 0) {
            candleDelta = all_cd_info[0].delta || 0;
        } else {
            candleDelta = buyVolTotal - sellVolTotal;
        }

        // 5. CÁLCULO DE SCORE DE CONFLUÊNCIA
        let callScore = 0;
        let putScore = 0;
        let callReasons = [];
        let putReasons = [];

        // Confluência A: Tug-of-War Imbalance
        if (buyPct >= 65) {
            const pts = buyPct >= 75 ? 35 : 25;
            callScore += pts;
            callReasons.push(`Tug-of-War ${buyPct}% Compra`);
        } else if (sellPct >= 65) {
            const pts = sellPct >= 75 ? 35 : 25;
            putScore += pts;
            putReasons.push(`Tug-of-War ${sellPct}% Venda`);
        }

        // Confluência B: Micro-VWAP e Posicionamento Institucional
        if (currentClose > microVWAP) {
            callScore += 20;
            callReasons.push('Preço > Micro-VWAP');
        } else if (currentClose < microVWAP) {
            putScore += 20;
            putReasons.push('Preço < Micro-VWAP');
        }

        // Confluência C: Delta da Vela
        if (candleDelta > 5) {
            callScore += 20;
            callReasons.push(`Delta (+${candleDelta})`);
        } else if (candleDelta < -5) {
            putScore += 20;
            putReasons.push(`Delta (${candleDelta})`);
        }

        // Confluência D: Absorção com Iceberg / Stacking
        if (hasIcebergBuy || hasStackBuy) {
            callScore += 25;
            callReasons.push(hasIcebergBuy ? '⚡ Absorção Iceberg' : '▲ Stacking Comprador');
        }
        if (hasIcebergSell || hasStackSell) {
            putScore += 25;
            putReasons.push(hasIcebergSell ? '⚡ Absorção Iceberg' : '▼ Stacking Vendedor');
        }

        // Determinação do Sinal
        let signalDirection = 'NEUTRAL';
        let signalScore = 0;
        let activeReasons = [];

        if (callScore >= 70 && callScore > putScore) {
            signalDirection = 'CALL';
            signalScore = Math.min(99, callScore);
            activeReasons = callReasons;
        } else if (putScore >= 70 && putScore > callScore) {
            signalDirection = 'PUT';
            signalScore = Math.min(99, putScore);
            activeReasons = putReasons;
        } else {
            signalScore = Math.max(callScore, putScore);
            activeReasons = ['Aguardando confluência tripla...'];
        }

        // Disparo sonoro (apenas se sinal forte e dentro da janela :51 - :56s)
        if (currentSec >= 51 && currentSec <= 56 && signalDirection !== 'NEUTRAL' && signalScore >= 70) {
            if (_lastSoundCandleId !== candleId) {
                _lastSoundCandleId = candleId;
                playSignalChime(signalDirection);
            }
        }

        // Disparo e Simulação Contínua para o Servidor Local (Janela de Entrada Opção 1: :52s a :56s)
        if (currentSec >= 52 && currentSec <= 56 && signalDirection !== 'NEUTRAL' && signalScore >= 70) {
            if (_lastDispatchedCandleId !== candleId) {
                _lastDispatchedCandleId = candleId;
                fetch('/api/signal', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        direction: signalDirection,
                        score: signalScore,
                        mode: _sniperMode,
                        candleTime: candleId,
                        entryPrice: currentClose,
                        reasons: activeReasons,
                        buyPct: buyPct,
                        delta: candleDelta,
                        microVWAP: microVWAP,
                        auto_execute: _isAutoSniperOn
                    })
                }).then(r => r.json()).then(res => {
                    const tag = _isAutoSniperOn ? '[SNIPER DISPARO]' : '[SIMULADOR LIVE]';
                    console.log(`${tag} Sinal despachado para o servidor:`, res);
                }).catch(err => {
                    console.warn('[SNIPER/SIMULADOR] Falha ao despachar sinal:', err);
                });
            }
        }

        // =========================================================================
        // RENDERIZAÇÃO VISUAL DO HUD NO CANVAS
        // =========================================================================
        const HUD_W = 286;
        const HUD_H = 138;
        const defaultDomX = canvas.width - 354 - 14;
        const refDomX = (typeof domPanelX === 'number' && domPanelX > 0) ? domPanelX : defaultDomX;
        const hudX = Math.max(10, refDomX - HUD_W - 12);
        const hudY = 46;

        ctx.save();

        // 1. Fundo Glassmorphism com Glow Sutil
        ctx.shadowColor = signalDirection === 'CALL'
            ? 'rgba(58,253,96,0.35)'
            : signalDirection === 'PUT'
                ? 'rgba(245,67,67,0.35)'
                : 'rgba(56,189,248,0.20)';
        ctx.shadowBlur = 16;
        ctx.fillStyle = 'rgba(6,10,24,0.92)';
        ctx.beginPath();
        ctx.roundRect(hudX, hudY, HUD_W, HUD_H, 8);
        ctx.fill();
        ctx.shadowBlur = 0;

        // 2. Borda Neon Reativa à Direção
        let strokeColor = 'rgba(56,189,248,0.50)';
        if (signalDirection === 'CALL') strokeColor = isEntryWindow ? '#3afd60' : 'rgba(58,253,96,0.60)';
        if (signalDirection === 'PUT')  strokeColor = isEntryWindow ? '#f54343' : 'rgba(245,67,67,0.60)';

        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = isEntryWindow && signalDirection !== 'NEUTRAL' ? 2 : 1.2;
        ctx.beginPath();
        ctx.roundRect(hudX, hudY, HUD_W, HUD_H, 8);
        ctx.stroke();

        // 3. Barra Superior: Título & Badges Interativos (Auto & Modo)
        ctx.font = 'bold 9px "Segoe UI", Arial';
        ctx.fillStyle = '#94a3b8';
        ctx.textAlign = 'left';
        ctx.fillText('SNIPER OF', hudX + 8, hudY + 16);

        // Badge Auto (A)
        const autoText = _isAutoSniperOn ? 'AUTO: ON (A)' : 'AUTO: OFF (A)';
        const autoColor = _isAutoSniperOn ? '#3afd60' : '#64748b';
        ctx.fillStyle = _isAutoSniperOn ? 'rgba(58,253,96,0.18)' : 'rgba(255,255,255,0.06)';
        ctx.beginPath();
        ctx.roundRect(hudX + 66, hudY + 6, 68, 14, 3);
        ctx.fill();
        ctx.fillStyle = autoColor;
        ctx.textAlign = 'center';
        ctx.fillText(autoText, hudX + 100, hudY + 16);

        // Badge Modo (M)
        const modeText = _sniperMode === 'REAL' ? 'REAL (M)' : 'DEMO (M)';
        const modeColor = _sniperMode === 'REAL' ? '#f59e0b' : '#38bdf8';
        ctx.fillStyle = _sniperMode === 'REAL' ? 'rgba(245,158,11,0.18)' : 'rgba(56,189,248,0.12)';
        ctx.beginPath();
        ctx.roundRect(hudX + 138, hudY + 6, 52, 14, 3);
        ctx.fill();
        ctx.fillStyle = modeColor;
        ctx.fillText(modeText, hudX + 164, hudY + 16);

        // Timer badge
        const timerText = `${String(currentSec).padStart(2, '0')}s / 60s`;
        ctx.textAlign = 'right';
        ctx.fillStyle = isEntryWindow ? '#38bdf8' : '#94a3b8';
        ctx.fillText(timerText, hudX + HUD_W - 8, hudY + 16);
        ctx.textAlign = 'left';

        // Linha divisória fina
        ctx.strokeStyle = 'rgba(255,255,255,0.08)';
        ctx.beginPath();
        ctx.moveTo(hudX + 6, hudY + 24);
        ctx.lineTo(hudX + HUD_W - 6, hudY + 24);
        ctx.stroke();

        // 4. Bloco Central: Direção Grande com Destaque
        let badgeBg = 'rgba(255,255,255,0.04)';
        let badgeTextColor = '#94a3b8';
        let badgeText = '⚪ NEUTRO (OBSERVE)';

        if (signalDirection === 'CALL') {
            badgeBg = isEntryWindow ? 'rgba(58,253,96,0.22)' : 'rgba(58,253,96,0.12)';
            badgeTextColor = '#3afd60';
            badgeText = isEntryWindow ? '🟢 ENTRAR: CALL ▲' : '🟢 SINAL: CALL ▲';
        } else if (signalDirection === 'PUT') {
            badgeBg = isEntryWindow ? 'rgba(245,67,67,0.22)' : 'rgba(245,67,67,0.12)';
            badgeTextColor = '#f54343';
            badgeText = isEntryWindow ? '🔴 ENTRAR: PUT ▼' : '🔴 SINAL: PUT ▼';
        }

        ctx.fillStyle = badgeBg;
        ctx.beginPath();
        ctx.roundRect(hudX + 8, hudY + 30, HUD_W - 16, 32, 5);
        ctx.fill();

        ctx.font = 'bolder 15px monospace';
        ctx.fillStyle = badgeTextColor;
        ctx.fillText(badgeText, hudX + 16, hudY + 52);

        // Score % no canto do badge
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'right';
        ctx.fillStyle = badgeTextColor;
        ctx.fillText(`${signalScore}%`, hudX + HUD_W - 16, hudY + 51);
        ctx.textAlign = 'left';

        // 5. Barra de Confluência Proporcional
        const barX = hudX + 8;
        const barY = hudY + 68;
        const barW = HUD_W - 16;
        const barH = 5;

        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.beginPath();
        ctx.roundRect(barX, barY, barW, barH, 2);
        ctx.fill();

        const fillW = Math.round((barW * signalScore) / 100);
        if (fillW > 0) {
            ctx.fillStyle = signalDirection === 'CALL'
                ? '#3afd60'
                : signalDirection === 'PUT'
                    ? '#f54343'
                    : '#38bdf8';
            ctx.beginPath();
            ctx.roundRect(barX, barY, fillW, barH, 2);
            ctx.fill();
        }

        // 6. Linha de Motivo / Gatilho Identificado
        ctx.font = 'bold 9px "Segoe UI", Arial';
        ctx.fillStyle = '#cbd5e1';
        const reasonText = activeReasons.slice(0, 2).join(' • ');
        ctx.fillText(reasonText, hudX + 10, hudY + 90);

        // 7. Rodapé de Status do Timing
        let timingMsg = '';
        let timingColor = '#64748b';

        if (isEntryWindow) {
            if (signalDirection !== 'NEUTRAL') {
                timingMsg = `⚡ ENTRADA PRÓX. VELA (${60 - currentSec}s) — CLIQUE!`;
                timingColor = '#facc15';
            } else {
                timingMsg = `⏱️ Janela aberta (${60 - currentSec}s) — Sem confluência`;
                timingColor = '#94a3b8';
            }
        } else if (isEarlyStage) {
            timingMsg = `⏳ Acumulando fluxo... (${50 - currentSec}s p/ disparo)`;
            timingColor = '#64748b';
        } else {
            timingMsg = '⌛ Ordem enviada — Aguarde abertura';
            timingColor = '#38bdf8';
        }

        ctx.font = 'bold 10px "Segoe UI", Arial';
        ctx.fillStyle = timingColor;
        ctx.fillText(timingMsg, hudX + 10, hudY + 115);

        ctx.restore();
    } catch (err) {
        console.warn('[Signal HUD Error]', err);
    }
}

window.renderSignalHUD = renderSignalHUD;
