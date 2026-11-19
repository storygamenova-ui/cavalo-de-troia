/**
 * VA MOD Garimpeiro FK Trader - Módulo DOM Panel (Cyber Terminal 2026)
 * Responsável pela renderização do Ladder DOM 3 colunas, barra Tug-of-War,
 * auto-centering, pulling & stacking, e detecção de Icebergs.
 */

function renderDOMPanel(ctx, canvas, tickszero, zeroticksell, candlesdata, data, obrez, candleHeightPct) {
    let odList = [];
    try {
        // 1. Tentar coletar níveis coincidentes históricos (tickszero)
        for (let z = 0; z < tickszero.length; z++) {
            if (!tickszero[z]) continue;
            let buyVal  = zeroticksell[z].b;
            let sellVal = zeroticksell[z].s;
            let delta_  = buyVal + sellVal;
            let count_  = tickszero[z][4] || 1;
            let lastS_  = tickszero[z][5] || 0;

            // Filtro: delta mínimo (se ativo)
            if (window.odinak_min_delta_on === 1 && Math.abs(delta_) < window.odinak_min_delta) continue;
            // Filtro: nível ativo nas últimas N velas (se ativo)
            if (window.odinak_active_on === 1 && lastS_ > window.odinak_active_candles) continue;

            if (zeroticksell[z].total > 0) {
                odList.push({
                    price: tickszero[z][0],
                    buyVal,
                    sellVal,
                    totalVol: zeroticksell[z].total,
                    delta: delta_,
                    count: count_,
                    lastSeen: lastS_,
                    isCoincident: tickszero[z][2] > 0
                });
            }
        }

        // 2. Fallback dinâmico: se houver poucos níveis, completa com os níveis da vela atual (candle 0)
        if (odList.length < 8 && candlesdata[0] && candlesdata[0].length > 0) {
            const activeClose = (data[0] && data[0].tick && data[0].tick[0]) ? +data[0].tick[0].close : 0;
            for (let c = 0; c < candlesdata[0].length; c++) {
                const cPrice = candlesdata[0][c][0];
                const cVol   = candlesdata[0][c][1];
                if (!odList.some(e => e.price === cPrice)) {
                    const isBuy = Number(cPrice) <= activeClose;
                    const bVal = isBuy ? cVol : 0;
                    const sVal = isBuy ? 0 : -cVol;
                    odList.push({
                        price: cPrice,
                        buyVal: bVal,
                        sellVal: sVal,
                        totalVol: cVol,
                        delta: bVal + sVal,
                        count: 1,
                        lastSeen: 0,
                        isCoincident: false
                    });
                    if (odList.length >= 10) break;
                }
            }
        }

        // 3. Ordenação & Auto-Centering (10 níveis centralizados no preço atual)
        if (window.odinak_sort_delta === 1) {
            odList.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
            if (odList.length > 10) odList.length = 10;
        } else {
            odList.sort((a, b) => Number(b.price) - Number(a.price));
            if (odList.length > 10) {
                let activePrice = (data[0] && data[0].tick && data[0].tick[0]) ? +data[0].tick[0].close : 0;
                let bestIdx = 0;
                let minDiff = Infinity;
                for (let k = 0; k < odList.length; k++) {
                    let diff = Math.abs(Number(odList[k].price) - activePrice);
                    if (diff < minDiff) {
                        minDiff = diff;
                        bestIdx = k;
                    }
                }
                let startIdx = Math.max(0, bestIdx - 5);
                if (startIdx + 10 > odList.length) {
                    startIdx = Math.max(0, odList.length - 10);
                }
                odList = odList.slice(startIdx, startIdx + 10);
            }
        }

        // 4. Pulling & Stacking History Tracker
        if (!window._vamod_dom_hist) window._vamod_dom_hist = {};
        for (let e of odList) {
            let prev = window._vamod_dom_hist[e.price];
            if (prev !== undefined) {
                e.deltaStack = e.totalVol - prev.vol;
            } else {
                e.deltaStack = 0;
            }
            window._vamod_dom_hist[e.price] = { vol: e.totalVol, time: Date.now() };
        }

        // 5. Iceberg / Extreme Absorption Detection
        let totalDomVol = 0;
        for (let e of odList) totalDomVol += e.totalVol;
        let avgLvlVol = odList.length > 0 ? (totalDomVol / odList.length) : 0;
        for (let e of odList) {
            e.isIceberg = (e.totalVol >= 12 && e.totalVol >= avgLvlVol * 2.0);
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
            const ROW_H   = 19;
            const COL_ROW = 14;
            const TUG_BAR_H = 14;
            const PAD_X   = 10;
            const PAD_TOP = 8;
            const HEADER  = 22;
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

            let maxBuyW = ctx.measureText('00').width;
            for (const e of odList) {
                const w = ctx.measureText(String(Math.abs(e.buyVal || 0))).width;
                if (w > maxBuyW) maxBuyW = w;
            }
            let maxPriceW = 20;
            for (const e of odList) {
                const w = ctx.measureText(e.price.slice(obrez)).width;
                if (w > maxPriceW) maxPriceW = w;
            }
            let maxSellW = ctx.measureText('00').width;
            for (const e of odList) {
                const w = ctx.measureText(String(Math.abs(e.sellVal || 0))).width;
                if (w > maxSellW) maxSellW = w;
            }
            let maxDeltaW = ctx.measureText('+00').width;
            for (const e of odList) {
                const dStr = (e.delta > 0 ? '+' : '') + e.delta;
                const w = ctx.measureText(dStr).width;
                if (w > maxDeltaW) maxDeltaW = w;
            }
            ctx.restore();

            const GAP = 6;
            const COL_BID_W   = Math.max(maxBuyW + 6, 28);
            const COL_PRICE_W = maxPriceW + 8;
            const COL_ASK_W   = Math.max(maxSellW + 6, 28);
            const COL_DELTA_W = maxDeltaW + 10;
            const COL_TAGS_W  = 48;

            const COL_BID_X   = 0;
            const COL_PRICE_X = COL_BID_X + COL_BID_W + GAP;
            const COL_ASK_X   = COL_PRICE_X + COL_PRICE_W + GAP;
            const COL_DELTA_X = COL_ASK_X + COL_ASK_W + GAP;
            const COL_TAGS_X  = COL_DELTA_X + COL_DELTA_W + GAP;

            const PANEL_W = PAD_X * 2 + COL_TAGS_X + COL_TAGS_W;
            const panelX  = Math.max(4, canvas.width - 120 - PANEL_W - 4);
            const panelY0 = 48;
            const panelH  = PAD_TOP + HEADER + TUG_BAR_H + 6 + COL_ROW + odList.length * ROW_H + 8;

            ctx.save();
            ctx.shadowColor = 'rgba(99,179,237,0.22)';
            ctx.shadowBlur  = 18;
            ctx.fillStyle   = 'rgba(6,10,24,0.88)';
            ctx.beginPath();
            ctx.roundRect(panelX, panelY0, PANEL_W, panelH, 8);
            ctx.fill();
            ctx.shadowBlur = 0;

            const grad = ctx.createLinearGradient(panelX, panelY0, panelX + PANEL_W, panelY0);
            grad.addColorStop(0,   'rgba(56,189,248,0.8)');
            grad.addColorStop(0.5, 'rgba(168,85,247,0.8)');
            grad.addColorStop(1,   'rgba(56,189,248,0.8)');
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

            const hdrY = panelY0 + PAD_TOP;
            ctx.fillStyle = '#3afd60';
            ctx.beginPath();
            ctx.arc(panelX + PAD_X + 4, hdrY + 6, 3.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'rgba(58,253,96,0.25)';
            ctx.beginPath();
            ctx.arc(panelX + PAD_X + 4, hdrY + 6, 6.5, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#a0c4ff';
            ctx.font = 'bold 10px "Segoe UI", Arial';
            ctx.fillText('DOM  •  ORDER FLOW LADDER', panelX + PAD_X + 15, hdrY + 10);

            const cumDelta = odList.reduce((acc, e) => acc + e.delta, 0);
            const trendStr = (cumDelta > 0 ? '▲ +' : '▼ ') + cumDelta;
            const trendColor = cumDelta > 0 ? '#3afd60' : '#f54343';
            ctx.font = 'bold 9px "Segoe UI", Arial';
            ctx.fillStyle = trendColor;
            ctx.fillText(trendStr, panelX + PANEL_W - PAD_X - 55, hdrY + 10);

            const tugY = hdrY + HEADER - 4;
            const tugBarW = PANEL_W - PAD_X * 2;
            const tugBuyW = Math.round((tugBarW * buyPct) / 100);
            const tugSellW = tugBarW - tugBuyW;

            ctx.fillStyle = 'rgba(255,255,255,0.06)';
            ctx.beginPath();
            ctx.roundRect(panelX + PAD_X, tugY, tugBarW, TUG_BAR_H, 3);
            ctx.fill();

            if (tugBuyW > 0) {
                ctx.fillStyle = 'rgba(58,253,96,0.65)';
                ctx.fillRect(panelX + PAD_X, tugY, tugBuyW, TUG_BAR_H);
            }
            if (tugSellW > 0) {
                ctx.fillStyle = 'rgba(245,67,67,0.65)';
                ctx.fillRect(panelX + PAD_X + tugBuyW, tugY, tugSellW, TUG_BAR_H);
            }

            ctx.font = 'bold 9px "Segoe UI", Arial';
            ctx.fillStyle = '#ffffff';
            ctx.fillText(`${buyPct}% COMPRA`, panelX + PAD_X + 4, tugY + TUG_BAR_H - 3);
            const sellText = `${sellPct}% VENDA`;
            const sellTextW = ctx.measureText(sellText).width;
            ctx.fillText(sellText, panelX + PAD_X + tugBarW - sellTextW - 4, tugY + TUG_BAR_H - 3);

            const sepY = tugY + TUG_BAR_H + 4;
            ctx.strokeStyle = 'rgba(99,179,237,0.22)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(panelX + 4, sepY);
            ctx.lineTo(panelX + PANEL_W - 4, sepY);
            ctx.stroke();

            ctx.fillStyle = 'rgba(99,179,237,0.06)';
            ctx.fillRect(panelX + 2, sepY + 2, PANEL_W - 4, COL_ROW);

            ctx.fillStyle = 'rgba(148,163,184,0.85)';
            ctx.font = 'bold 8px "Segoe UI", Arial';
            const colLabelY = sepY + COL_ROW - 3;
            ctx.fillText('BID (BUY)', panelX + PAD_X + COL_BID_X, colLabelY);
            ctx.fillText('PREÇO',    panelX + PAD_X + COL_PRICE_X + 6, colLabelY);
            ctx.fillText('ASK (SELL)',panelX + PAD_X + COL_ASK_X, colLabelY);
            ctx.fillText('DELTA',     panelX + PAD_X + COL_DELTA_X, colLabelY);
            ctx.fillText('FLOW/ICE',  panelX + PAD_X + COL_TAGS_X, colLabelY);

            ctx.strokeStyle = 'rgba(99,179,237,0.18)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(panelX + 4, sepY + COL_ROW + 2);
            ctx.lineTo(panelX + PANEL_W - 4, sepY + COL_ROW + 2);
            ctx.stroke();

            const dataY0 = sepY + COL_ROW + 6;
            const currentCloseLive = (data[0] && data[0].tick && data[0].tick[0]) ? +data[0].tick[0].close : 0;

            for (let idx = 0; idx < odList.length; idx++) {
                const e  = odList[idx];
                const ry = dataY0 + idx * ROW_H;
                const lvPrice = parseFloat(e.price);
                const isNear = currentCloseLive > 0 && Math.abs(currentCloseLive - lvPrice) / (lvPrice || 1) < 0.0005;

                if (idx % 2 === 0) {
                    ctx.fillStyle = 'rgba(255,255,255,0.025)';
                    ctx.fillRect(panelX + 2, ry - ROW_H + 5, PANEL_W - 4, ROW_H);
                }

                if (isNear) {
                    ctx.fillStyle = 'rgba(56,189,248,0.16)';
                    ctx.fillRect(panelX + 2, ry - ROW_H + 5, PANEL_W - 4, ROW_H);
                    ctx.strokeStyle = '#38bdf8';
                    ctx.lineWidth = 1;
                    ctx.strokeRect(panelX + 2, ry - ROW_H + 5, PANEL_W - 4, ROW_H);
                    ctx.fillStyle = '#38bdf8';
                    ctx.font = 'bold 10px monospace';
                    ctx.fillText('►', panelX + 3, ry - 4);
                }

                if (e.isIceberg) {
                    ctx.fillStyle = 'rgba(245,158,11,0.18)';
                    ctx.fillRect(panelX + 2, ry - ROW_H + 5, PANEL_W - 4, ROW_H);
                    ctx.strokeStyle = 'rgba(245,158,11,0.9)';
                    ctx.lineWidth = 1;
                    ctx.strokeRect(panelX + 2, ry - ROW_H + 5, PANEL_W - 4, ROW_H);
                }

                const textY = ry - 4;

                // 1. BID (BUY)
                const bVal = Math.abs(e.buyVal || 0);
                ctx.font = isNear ? 'bold 11px monospace' : DATA_FONT;
                if (bVal > 0) {
                    ctx.fillStyle = '#3afd60';
                    ctx.fillText(String(bVal), panelX + PAD_X + COL_BID_X + 6, textY);
                } else {
                    ctx.fillStyle = 'rgba(148,163,184,0.3)';
                    ctx.fillText('-', panelX + PAD_X + COL_BID_X + 8, textY);
                }

                // 2. PREÇO
                ctx.fillStyle = isNear ? '#38bdf8' : '#e2e8f0';
                ctx.font = isNear ? 'bold 11px monospace' : DATA_FONT;
                ctx.fillText(e.price.slice(obrez), panelX + PAD_X + COL_PRICE_X + 4, textY);

                // 3. ASK (SELL)
                const sVal = Math.abs(e.sellVal || 0);
                ctx.font = isNear ? 'bold 11px monospace' : DATA_FONT;
                if (sVal > 0) {
                    ctx.fillStyle = '#f54343';
                    ctx.fillText(String(sVal), panelX + PAD_X + COL_ASK_X + 6, textY);
                } else {
                    ctx.fillStyle = 'rgba(148,163,184,0.3)';
                    ctx.fillText('-', panelX + PAD_X + COL_ASK_X + 8, textY);
                }

                // 4. DELTA
                const isBear = e.delta < 0;
                const dStr = (e.delta > 0 ? '+' : '') + e.delta;
                ctx.font = 'bold 10px monospace';
                const dMeasW = ctx.measureText(dStr).width + 8;
                ctx.fillStyle = isBear ? 'rgba(245,67,67,0.25)' : 'rgba(58,253,96,0.25)';
                ctx.beginPath();
                ctx.roundRect(panelX + PAD_X + COL_DELTA_X - 2, ry - ROW_H + 5, dMeasW, ROW_H - 2, 3);
                ctx.fill();
                ctx.fillStyle = isBear ? '#f54343' : '#3afd60';
                ctx.fillText(dStr, panelX + PAD_X + COL_DELTA_X + 2, textY);

                // 5. FLOW / TAGS (Stack + ICE)
                let tagX = panelX + PAD_X + COL_TAGS_X;
                if (e.isIceberg) {
                    ctx.fillStyle = 'rgba(245,158,11,0.25)';
                    ctx.beginPath();
                    ctx.roundRect(tagX, ry - ROW_H + 5, 34, ROW_H - 2, 3);
                    ctx.fill();
                    ctx.fillStyle = '#fbbf24';
                    ctx.font = 'bold 8px "Segoe UI", Arial';
                    ctx.fillText('⚡ICE', tagX + 3, textY);
                    tagX += 37;
                }

                if (e.deltaStack && e.deltaStack !== 0) {
                    const isStack = e.deltaStack > 0;
                    const stackStr = (isStack ? '▲+' : '▼') + e.deltaStack;
                    ctx.fillStyle = isStack ? '#3afd60' : '#f54343';
                    ctx.font = 'bold 9px monospace';
                    ctx.fillText(stackStr, tagX, textY);
                } else if (!e.isIceberg) {
                    if (window.odinak_show_last === 1) {
                        ctx.fillStyle = '#64748b';
                        ctx.font = '9px monospace';
                        ctx.fillText(e.lastSeen + 'v', tagX, textY);
                    }
                }
            }

            // Preço atual linha de referência
            const currentClose2 = data[0]?.tick?.[0]?.close;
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
