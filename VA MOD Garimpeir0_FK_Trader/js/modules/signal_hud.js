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

// =========================================================================
// // VAMOD TELEMETRIA & AUDITORIA VWAP V2 (ORDENS DE SERVIÇO #001 & #002)
// Instrumentação não-intrusiva: zero impacto operacional, visual ou em scores
// =========================================================================
if (!window._vwapAuditStats) {
    window._vwapAuditStats = {
        totalCandles: 0,
        stretchCallCount: 0,
        stretchPutCount: 0,
        crossAboveCount: 0,
        crossBelowCount: 0,
        avgDistance: 0,
        maxDistance: 0
    };
}
if (!window._vwapSignalLog) {
    window._vwapSignalLog = [];
}
if (!window._vwapPerformance) {
    window._vwapPerformance = {
        totalSignals: 0,
        wins: 0,
        losses: 0,
        draws: 0,
        winRate: '0.0%'
    };
}
if (!window._vwapStretchStats) {
    window._vwapStretchStats = {
        stretchCalls: 0,
        stretchCallWins: 0,
        stretchCallWR: '0.0%',
        stretchPuts: 0,
        stretchPutWins: 0,
        stretchPutWR: '0.0%'
    };
}
if (!window._vwapDistanceStats) {
    window._vwapDistanceStats = {
        '0-2 pips': { total: 0, wins: 0, losses: 0, draws: 0, winRate: '0.0%' },
        '2-4 pips': { total: 0, wins: 0, losses: 0, draws: 0, winRate: '0.0%' },
        '4-6 pips': { total: 0, wins: 0, losses: 0, draws: 0, winRate: '0.0%' },
        '6+ pips':  { total: 0, wins: 0, losses: 0, draws: 0, winRate: '0.0%' }
    };
}

// =========================================================================
// // ORDEM DE SERVIÇO #003: TELEMETRIA E AUDITORIA DO MOTOR ICEBERG
// =========================================================================
if (!window._icebergAudit) {
    window._icebergAudit = {
        totalIcebergs: 0,
        icebergWins: 0,
        icebergLosses: 0,
        icebergDraws: 0,
        icebergWR: '0.0%',
        icebergBuyTotal: 0,
        icebergBuyWins: 0,
        icebergBuyWR: '0.0%',
        icebergSellTotal: 0,
        icebergSellWins: 0,
        icebergSellWR: '0.0%'
    };
}
if (!window._icebergSignalLog) {
    window._icebergSignalLog = [];
}
if (!window._icebergClassStats) {
    window._icebergClassStats = {
        FRACO: { total: 0, wins: 0, losses: 0, draws: 0, winRate: '0.0%' },
        MEDIO: { total: 0, wins: 0, losses: 0, draws: 0, winRate: '0.0%' },
        FORTE: { total: 0, wins: 0, losses: 0, draws: 0, winRate: '0.0%' }
    };
}
if (!window._icebergStackStats) {
    window._icebergStackStats = {
        withStack: { total: 0, wins: 0, losses: 0, draws: 0, winRate: '0.0%' },
        withoutStack: { total: 0, wins: 0, losses: 0, draws: 0, winRate: '0.0%' },
        deltaStackPositive: { total: 0, wins: 0, losses: 0, draws: 0, winRate: '0.0%' },
        deltaStackNegative: { total: 0, wins: 0, losses: 0, draws: 0, winRate: '0.0%' }
    };
}
if (!window._icebergPocStats) {
    window._icebergPocStats = {
        TOPO: { total: 0, wins: 0, losses: 0, draws: 0, winRate: '0.0%' },
        MEIO: { total: 0, wins: 0, losses: 0, draws: 0, winRate: '0.0%' },
        FUNDO: { total: 0, wins: 0, losses: 0, draws: 0, winRate: '0.0%' }
    };
}

// =========================================================================
// // ORDEM DE SERVIÇO #004: SISTEMA DE EFICIÊNCIA REAL DAS CONFLUÊNCIAS
// =========================================================================
if (!window._factorAuditLog) {
    window._factorAuditLog = [];
}
if (!window._factorStats) {
    window._factorStats = {};
}
if (!window._confluenceRanking) {
    window._confluenceRanking = [];
}
if (!window._comboStats) {
    window._comboStats = {};
}
if (!window._weightAudit) {
    window._weightAudit = [];
}

let _factorLastLoggedSignalCandleId = null;
let _icebergPersistenceMap = {};

let _vwapLastCandleId = null;
let _vwapLastCloseRelation = null;
let _vwapLastLoggedSignalCandleId = null;
let _vwapDistanceSum = 0;

// Função de recálculo consolidado de performance (OS #002)
function _recalcVwapPerformance() {
    let total = 0, wins = 0, losses = 0, draws = 0;
    let sCalls = 0, sCallWins = 0;
    let sPuts = 0, sPutWins = 0;

    const distRanges = {
        '0-2 pips': { total: 0, wins: 0, losses: 0, draws: 0, winRate: '0.0%' },
        '2-4 pips': { total: 0, wins: 0, losses: 0, draws: 0, winRate: '0.0%' },
        '4-6 pips': { total: 0, wins: 0, losses: 0, draws: 0, winRate: '0.0%' },
        '6+ pips':  { total: 0, wins: 0, losses: 0, draws: 0, winRate: '0.0%' }
    };

    for (let i = 0; i < window._vwapSignalLog.length; i++) {
        const item = window._vwapSignalLog[i];
        if (!item || !item.result) continue; // Apenas sinais finalizados

        total++;
        if (item.result === 'WIN') wins++;
        else if (item.result === 'LOSS') losses++;
        else if (item.result === 'DRAW') draws++;

        // ETAPA 4: Análise por Stretch
        if (item.isStretchCall) {
            sCalls++;
            if (item.result === 'WIN') sCallWins++;
        }
        if (item.isStretchPut) {
            sPuts++;
            if (item.result === 'WIN') sPutWins++;
        }

        // ETAPA 5: Análise por Distância VWAP em pips
        const absPips = Math.abs(item.vwapDiffPips || 0);
        let rangeKey = '0-2 pips';
        if (absPips >= 6) rangeKey = '6+ pips';
        else if (absPips >= 4) rangeKey = '4-6 pips';
        else if (absPips >= 2) rangeKey = '2-4 pips';

        distRanges[rangeKey].total++;
        if (item.result === 'WIN') distRanges[rangeKey].wins++;
        else if (item.result === 'LOSS') distRanges[rangeKey].losses++;
        else if (item.result === 'DRAW') distRanges[rangeKey].draws++;
    }

    const calcWR = (w, t) => t > 0 ? ((w / t) * 100).toFixed(1) + '%' : '0.0%';

    window._vwapPerformance = {
        totalSignals: total,
        wins: wins,
        losses: losses,
        draws: draws,
        winRate: calcWR(wins, total)
    };

    window._vwapStretchStats = {
        stretchCalls: sCalls,
        stretchCallWins: sCallWins,
        stretchCallWR: calcWR(sCallWins, sCalls),
        stretchPuts: sPuts,
        stretchPutWins: sPutWins,
        stretchPutWR: calcWR(sPutWins, sPuts)
    };

    for (const k in distRanges) {
        distRanges[k].winRate = calcWR(distRanges[k].wins, distRanges[k].total);
    }
    window._vwapDistanceStats = distRanges;
}

// Avaliação automática de WIN / LOSS / DRAW na próxima vela (OS #002 - ETAPA 2)
function _evaluatePendingVwapSignals(data) {
    if (!window._vwapSignalLog || window._vwapSignalLog.length === 0 || !data || data.length < 2) return;
    let hasUpdates = false;

    for (let s = 0; s < window._vwapSignalLog.length; s++) {
        const item = window._vwapSignalLog[s];
        if (!item || item.result !== null) continue; // Já avaliado

        const signalTime = item.signalCandleTime;
        if (!signalTime) continue;

        // Procura em data[] a vela fechada que é imediatamente posterior ao sinal
        for (let i = 1; i < data.length; i++) {
            const cd = data[i];
            if (!cd || cd.time == null || cd.close == null) continue;

            if (cd.time > signalTime) {
                const closeNext = Number(cd.close);
                const entryPrice = item.currentClose;
                let outcome = 'DRAW';

                if (item.signalDirection === 'CALL') {
                    if (closeNext > entryPrice) outcome = 'WIN';
                    else if (closeNext < entryPrice) outcome = 'LOSS';
                    else outcome = 'DRAW';
                } else if (item.signalDirection === 'PUT') {
                    if (closeNext < entryPrice) outcome = 'WIN';
                    else if (closeNext > entryPrice) outcome = 'LOSS';
                    else outcome = 'DRAW';
                }

                item.result = outcome;
                item.closeNext = closeNext;
                hasUpdates = true;
                break;
            }
        }
    }

    if (hasUpdates) {
        _recalcVwapPerformance();
    }
}

// ETAPA 6: Exportadores globais
window.exportVwapAudit = function() {
    const auditData = {
        stats: window._vwapAuditStats,
        signals: window._vwapSignalLog
    };
    console.log(JSON.stringify(auditData, null, 2));
    return auditData;
};

window.exportVwapPerformance = function() {
    _recalcVwapPerformance();
    const result = {
        performance: window._vwapPerformance,
        stretchStats: window._vwapStretchStats,
        distanceStats: window._vwapDistanceStats,
        lastSignals: window._vwapSignalLog.slice(-50)
    };
    console.log(JSON.stringify(result, null, 2));
    return result;
};

// =========================================================================
// // OS #003: Funções de Recálculo, Avaliação e Exportação de Iceberg
// =========================================================================
function _recalcIcebergAudit() {
    let total = 0, wins = 0, losses = 0, draws = 0;
    let buyTotal = 0, buyWins = 0;
    let sellTotal = 0, sellWins = 0;

    const classStats = {
        FRACO: { total: 0, wins: 0, losses: 0, draws: 0, winRate: '0.0%' },
        MEDIO: { total: 0, wins: 0, losses: 0, draws: 0, winRate: '0.0%' },
        FORTE: { total: 0, wins: 0, losses: 0, draws: 0, winRate: '0.0%' }
    };

    const stackStats = {
        withStack: { total: 0, wins: 0, losses: 0, draws: 0, winRate: '0.0%' },
        withoutStack: { total: 0, wins: 0, losses: 0, draws: 0, winRate: '0.0%' },
        deltaStackPositive: { total: 0, wins: 0, losses: 0, draws: 0, winRate: '0.0%' },
        deltaStackNegative: { total: 0, wins: 0, losses: 0, draws: 0, winRate: '0.0%' }
    };

    const pocStats = {
        TOPO: { total: 0, wins: 0, losses: 0, draws: 0, winRate: '0.0%' },
        MEIO: { total: 0, wins: 0, losses: 0, draws: 0, winRate: '0.0%' },
        FUNDO: { total: 0, wins: 0, losses: 0, draws: 0, winRate: '0.0%' }
    };

    const calcWR = (w, t) => t > 0 ? ((w / t) * 100).toFixed(1) + '%' : '0.0%';

    for (let i = 0; i < window._icebergSignalLog.length; i++) {
        const item = window._icebergSignalLog[i];
        if (!item || !item.result) continue; // Somente avaliados

        total++;
        if (item.result === 'WIN') wins++;
        else if (item.result === 'LOSS') losses++;
        else if (item.result === 'DRAW') draws++;

        // Direção Buy vs Sell
        if (item.direction === 'BUY') {
            buyTotal++;
            if (item.result === 'WIN') buyWins++;
        } else if (item.direction === 'SELL') {
            sellTotal++;
            if (item.result === 'WIN') sellWins++;
        }

        // ETAPA 5: Eficiência por Classe
        const cls = item.icebergClass || 'FRACO';
        const targetCls = cls.replace('ICEBERG_', '');
        if (classStats[targetCls]) {
            classStats[targetCls].total++;
            if (item.result === 'WIN') classStats[targetCls].wins++;
            else if (item.result === 'LOSS') classStats[targetCls].losses++;
            else if (item.result === 'DRAW') classStats[targetCls].draws++;
        }

        // ETAPA 6: Auditoria de DeltaStack
        const hasStack = item.deltaStack && item.deltaStack !== 0;
        if (hasStack) {
            stackStats.withStack.total++;
            if (item.result === 'WIN') stackStats.withStack.wins++;
            else if (item.result === 'LOSS') stackStats.withStack.losses++;
            else if (item.result === 'DRAW') stackStats.withStack.draws++;

            if (item.deltaStack > 0) {
                stackStats.deltaStackPositive.total++;
                if (item.result === 'WIN') stackStats.deltaStackPositive.wins++;
                else if (item.result === 'LOSS') stackStats.deltaStackPositive.losses++;
                else if (item.result === 'DRAW') stackStats.deltaStackPositive.draws++;
            } else if (item.deltaStack < 0) {
                stackStats.deltaStackNegative.total++;
                if (item.result === 'WIN') stackStats.deltaStackNegative.wins++;
                else if (item.result === 'LOSS') stackStats.deltaStackNegative.losses++;
                else if (item.result === 'DRAW') stackStats.deltaStackNegative.draws++;
            }
        } else {
            stackStats.withoutStack.total++;
            if (item.result === 'WIN') stackStats.withoutStack.wins++;
            else if (item.result === 'LOSS') stackStats.withoutStack.losses++;
            else if (item.result === 'DRAW') stackStats.withoutStack.draws++;
        }

        // ETAPA 7: Auditoria de POC
        const pZone = item.pocZone || 'MEIO';
        if (pocStats[pZone]) {
            pocStats[pZone].total++;
            if (item.result === 'WIN') pocStats[pZone].wins++;
            else if (item.result === 'LOSS') pocStats[pZone].losses++;
            else if (item.result === 'DRAW') pocStats[pZone].draws++;
        }
    }

    window._icebergAudit = {
        totalIcebergs: total,
        icebergWins: wins,
        icebergLosses: losses,
        icebergDraws: draws,
        icebergWR: calcWR(wins, total),
        icebergBuyTotal: buyTotal,
        icebergBuyWins: buyWins,
        icebergBuyWR: calcWR(buyWins, buyTotal),
        icebergSellTotal: sellTotal,
        icebergSellWins: sellWins,
        icebergSellWR: calcWR(sellWins, sellTotal)
    };

    for (const c in classStats) {
        classStats[c].winRate = calcWR(classStats[c].wins, classStats[c].total);
    }
    window._icebergClassStats = classStats;

    for (const s in stackStats) {
        stackStats[s].winRate = calcWR(stackStats[s].wins, stackStats[s].total);
    }
    window._icebergStackStats = stackStats;

    for (const p in pocStats) {
        pocStats[p].winRate = calcWR(pocStats[p].wins, pocStats[p].total);
    }
    window._icebergPocStats = pocStats;
}

// Avaliação automática de Icebergs na próxima vela (OS #003 - ETAPA 8)
function _evaluatePendingIcebergSignals(data) {
    if (!window._icebergSignalLog || window._icebergSignalLog.length === 0 || !data || data.length < 2) return;
    let hasUpdates = false;

    for (let s = 0; s < window._icebergSignalLog.length; s++) {
        const item = window._icebergSignalLog[s];
        if (!item || item.result !== null) continue;

        const signalTime = item.candleTime;
        if (!signalTime) continue;

        for (let i = 1; i < data.length; i++) {
            const cd = data[i];
            if (!cd || cd.time == null || cd.close == null) continue;

            if (cd.time > signalTime) {
                const closeNext = Number(cd.close);
                const entryPrice = item.currentClose;
                let outcome = 'DRAW';

                if (item.direction === 'BUY') {
                    if (closeNext > entryPrice) outcome = 'WIN';
                    else if (closeNext < entryPrice) outcome = 'LOSS';
                    else outcome = 'DRAW';
                } else if (item.direction === 'SELL') {
                    if (closeNext < entryPrice) outcome = 'WIN';
                    else if (closeNext > entryPrice) outcome = 'LOSS';
                    else outcome = 'DRAW';
                }

                item.result = outcome;
                item.closeNext = closeNext;
                hasUpdates = true;
                break;
            }
        }
    }

    if (hasUpdates) {
        _recalcIcebergAudit();
    }
}

// Exportador global de Iceberg (OS #003 - ETAPA 9)
window.exportIcebergAudit = function() {
    _recalcIcebergAudit();
    const resultado = {
        audit: window._icebergAudit,
        classStats: window._icebergClassStats,
        stackStats: window._icebergStackStats,
        pocStats: window._icebergPocStats,
        lastIcebergs: window._icebergSignalLog.slice(-50)
    };
    console.log(JSON.stringify(resultado, null, 2));
    return resultado;
};

// =========================================================================
// // OS #004: Motor de Eficiência Real das Confluências (Evidence-Driven Scoring)
// =========================================================================
const CURRENT_FACTOR_WEIGHTS = {
    stackingBuy: 40,
    stackingSell: 40,
    icebergBuy: 10,
    icebergSell: 15,
    microVWAPBull: 20,
    microVWAPBear: 20,
    vwapStretchBuy: 25,
    vwapStretchSell: 25,
    deltaPositive: 20,
    deltaNegative: 20,
    tugOfWar: 30,
    trappedBuyers: 10,
    trappedSellers: 0,
    pocTop: 15,
    pocBottom: 15,
    pocShiftUp: 15,
    pocShiftDown: 0
};

function _classifyFactorWR(wr) {
    if (wr >= 60.0) return 'ELITE';
    if (wr >= 57.0) return 'FORTE';
    if (wr >= 52.0) return 'NEUTRO';
    if (wr >= 50.0) return 'FRACO';
    return 'DESCARTÁVEL';
}

function _recalcFactorAudit() {
    const factorList = [
        'stackingBuy', 'stackingSell',
        'icebergBuy', 'icebergSell',
        'trappedBuyers', 'trappedSellers',
        'deltaPositive', 'deltaNegative',
        'tugOfWar',
        'pocTop', 'pocBottom',
        'pocShiftUp', 'pocShiftDown',
        'microVWAPBull', 'microVWAPBear',
        'vwapStretchBuy', 'vwapStretchSell'
    ];

    const stats = {};
    for (const factor of factorList) {
        stats[factor] = { total: 0, wins: 0, losses: 0, draws: 0, winRate: 0, classification: 'DESCARTÁVEL' };
    }

    const combos = {
        'Stacking + VWAP': { comboName: 'Stacking + VWAP', total: 0, wins: 0, losses: 0, draws: 0, winRate: '0.0%', classification: 'DESCARTÁVEL' },
        'Stacking + Delta': { comboName: 'Stacking + Delta', total: 0, wins: 0, losses: 0, draws: 0, winRate: '0.0%', classification: 'DESCARTÁVEL' },
        'VWAP + Delta': { comboName: 'VWAP + Delta', total: 0, wins: 0, losses: 0, draws: 0, winRate: '0.0%', classification: 'DESCARTÁVEL' },
        'VWAP + Iceberg': { comboName: 'VWAP + Iceberg', total: 0, wins: 0, losses: 0, draws: 0, winRate: '0.0%', classification: 'DESCARTÁVEL' },
        'Iceberg + Trap': { comboName: 'Iceberg + Trap', total: 0, wins: 0, losses: 0, draws: 0, winRate: '0.0%', classification: 'DESCARTÁVEL' },
        'POC + VWAP': { comboName: 'POC + VWAP', total: 0, wins: 0, losses: 0, draws: 0, winRate: '0.0%', classification: 'DESCARTÁVEL' },
        'POC + Delta': { comboName: 'POC + Delta', total: 0, wins: 0, losses: 0, draws: 0, winRate: '0.0%', classification: 'DESCARTÁVEL' },
        'POC + Stacking': { comboName: 'POC + Stacking', total: 0, wins: 0, losses: 0, draws: 0, winRate: '0.0%', classification: 'DESCARTÁVEL' }
    };

    const calcWR = (w, t) => t > 0 ? Number(((w / t) * 100).toFixed(1)) : 0;

    for (let i = 0; i < window._factorAuditLog.length; i++) {
        const item = window._factorAuditLog[i];
        if (!item || !item.result) continue;

        const res = item.result;
        const f = item.factors || {};

        // 1. Estatística Individual por Fator (ETAPA 3)
        for (const factor of factorList) {
            if (f[factor]) {
                stats[factor].total++;
                if (res === 'WIN') stats[factor].wins++;
                else if (res === 'LOSS') stats[factor].losses++;
                else if (res === 'DRAW') stats[factor].draws++;
            }
        }

        // 2. Combinações de Fatores (ETAPA 5)
        const comboChecks = {
            'Stacking + VWAP': (f.stackingBuy && f.microVWAPBull) || (f.stackingSell && f.microVWAPBear),
            'Stacking + Delta': (f.stackingBuy && f.deltaPositive) || (f.stackingSell && f.deltaNegative),
            'VWAP + Delta': (f.microVWAPBull && f.deltaPositive) || (f.microVWAPBear && f.deltaNegative),
            'VWAP + Iceberg': (f.microVWAPBull && f.icebergBuy) || (f.microVWAPBear && f.icebergSell),
            'Iceberg + Trap': (f.icebergBuy && f.trappedSellers) || (f.icebergSell && f.trappedBuyers),
            'POC + VWAP': (f.pocBottom && f.microVWAPBull) || (f.pocTop && f.microVWAPBear),
            'POC + Delta': (f.pocBottom && f.deltaPositive) || (f.pocTop && f.deltaNegative),
            'POC + Stacking': (f.pocBottom && f.stackingBuy) || (f.pocTop && f.stackingSell)
        };

        for (const cName in comboChecks) {
            if (comboChecks[cName]) {
                combos[cName].total++;
                if (res === 'WIN') combos[cName].wins++;
                else if (res === 'LOSS') combos[cName].losses++;
                else if (res === 'DRAW') combos[cName].draws++;
            }
        }
    }

    // 3. Ranking Dinâmico (ETAPA 4) & Correlação de Peso Atual (ETAPA 6)
    const ranking = [];
    const weightAudit = [];

    for (const factor of factorList) {
        const wrNum = calcWR(stats[factor].wins, stats[factor].total);
        stats[factor].winRate = wrNum;
        stats[factor].classification = _classifyFactorWR(wrNum);

        if (stats[factor].total > 0) {
            ranking.push({
                factor: factor,
                winRate: wrNum,
                total: stats[factor].total,
                wins: stats[factor].wins,
                losses: stats[factor].losses,
                classification: stats[factor].classification
            });

            const weight = CURRENT_FACTOR_WEIGHTS[factor] || 20;
            const discrepancy = Number((wrNum - weight).toFixed(1));
            weightAudit.push({
                factor: factor,
                currentScoreWeight: weight,
                realWinRate: wrNum,
                discrepancy: (discrepancy > 0 ? '+' : '') + discrepancy,
                classification: stats[factor].classification
            });
        }
    }

    // Ordenação decrescente por WinRate
    ranking.sort((a, b) => b.winRate - a.winRate);
    weightAudit.sort((a, b) => b.realWinRate - a.realWinRate);

    for (const cName in combos) {
        const cWR = calcWR(combos[cName].wins, combos[cName].total);
        combos[cName].winRate = cWR.toFixed(1) + '%';
        combos[cName].classification = _classifyFactorWR(cWR);
    }

    window._factorStats = stats;
    window._confluenceRanking = ranking;
    window._comboStats = combos;
    window._weightAudit = weightAudit;
}

// Avaliação automática de Fatores na próxima vela (OS #004 - ETAPA 2)
function _evaluatePendingFactorSignals(data) {
    if (!window._factorAuditLog || window._factorAuditLog.length === 0 || !data || data.length < 2) return;
    let hasUpdates = false;

    for (let s = 0; s < window._factorAuditLog.length; s++) {
        const item = window._factorAuditLog[s];
        if (!item || item.result !== null) continue;

        const signalTime = item.signalCandleTime;
        if (!signalTime) continue;

        for (let i = 1; i < data.length; i++) {
            const cd = data[i];
            if (!cd || cd.time == null || cd.close == null) continue;

            if (cd.time > signalTime) {
                const closeNext = Number(cd.close);
                const entryPrice = item.currentClose;
                let outcome = 'DRAW';

                if (item.signalDirection === 'CALL') {
                    if (closeNext > entryPrice) outcome = 'WIN';
                    else if (closeNext < entryPrice) outcome = 'LOSS';
                    else outcome = 'DRAW';
                } else if (item.signalDirection === 'PUT') {
                    if (closeNext < entryPrice) outcome = 'WIN';
                    else if (closeNext > entryPrice) outcome = 'LOSS';
                    else outcome = 'DRAW';
                }

                item.result = outcome;
                item.closeNext = closeNext;
                hasUpdates = true;
                break;
            }
        }
    }

    if (hasUpdates) {
        _recalcFactorAudit();
    }
}

// Exportador global de Confluências e Eficiência (OS #004 - ETAPA 8)
window.exportFactorAudit = function() {
    _recalcFactorAudit();
    const resultado = {
        factorStats: window._factorStats,
        confluenceRanking: window._confluenceRanking,
        comboStats: window._comboStats,
        weightAudit: window._weightAudit,
        lastSignals: window._factorAuditLog.slice(-50)
    };
    console.log(JSON.stringify(resultado, null, 2));
    return resultado;
};
let _isAutoSniperOn = localStorage.getItem('vamod_auto_sniper') === '1';
let _sniperMode = localStorage.getItem('vamod_sniper_mode') || 'DEMO';
let _ultraSniperStrict = localStorage.getItem('vamod_ultra_sniper') !== '0'; // Ativo por padrão (Filtro estatístico rigoroso)

// Atalhos de teclado para controle instantâneo:
// A = Auto ON/OFF, M = Demo/Real, U = Ultra-Sniper Strict ON/OFF, ESC = Trava de Pânico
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
        } else if (e.key === 'u' || e.key === 'U') {
            _ultraSniperStrict = !_ultraSniperStrict;
            localStorage.setItem('vamod_ultra_sniper', _ultraSniperStrict ? '1' : '0');
            console.log(`[SNIPER HUD] Ultra-Sniper Strict (Horários Dourados + Timing 52s): ${_ultraSniperStrict ? 'ATIVADO' : 'DESATIVADO'}`);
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

    // OS #002: Avalia automaticamente o resultado (WIN/LOSS/DRAW) de sinais em velas já fechadas
    _evaluatePendingVwapSignals(data);
    // OS #003: Avalia automaticamente o resultado de Icebergs em velas já fechadas
    _evaluatePendingIcebergSignals(data);
    // OS #004: Avalia automaticamente o resultado de Confluências em velas já fechadas
    _evaluatePendingFactorSignals(data);

    try {
        const currentClose = +data[0].tick[0].close;
        const currentOpen  = +data[0].open || currentClose;

        // 1. Cronômetro da Vela Atual e Horário UTC (Item 1 Corrigido)
        const now = new Date();
        const utcHour = now.getUTCHours();
        const isGoldenHour = [0, 1, 2, 16, 17, 18, 22].includes(utcHour);

        const currentSec = now.getSeconds();
        const isMicroTiming = (currentSec >= 52 && currentSec <= 58);
        const isEntryWindow = _ultraSniperStrict ? (isMicroTiming && isGoldenHour) : (currentSec >= 50 && currentSec <= 58);
        const isEarlyStage  = (currentSec < 52);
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

        // Confluência direta com Footprint Stacked Imbalance (Pilar 1 - Opção A)
        if (all_cd_info && all_cd_info[0]) {
            if (all_cd_info[0].hasStackedBuy) hasStackBuy = true;
            if (all_cd_info[0].hasStackedSell) hasStackSell = true;
        }

        // Confluência direta com Trapped Traders no Footprint (Pilar 2)
        let hasTrappedBuyers = false;
        let hasTrappedSellers = false;
        if (all_cd_info && all_cd_info.length > 0) {
            if (all_cd_info[0].hasTrappedBuyers || (all_cd_info[1] && all_cd_info[1].hasTrappedBuyers)) hasTrappedBuyers = true;
            if (all_cd_info[0].hasTrappedSellers || (all_cd_info[1] && all_cd_info[1].hasTrappedSellers)) hasTrappedSellers = true;
        }

        const totalVol = buyVolTotal + sellVolTotal;
        const buyPct = totalVol > 0 ? Math.round((buyVolTotal / totalVol) * 100) : 50;
        const sellPct = 100 - buyPct;

        // =========================================================================
        // // VAMOD VWAP V2: Micro-VWAP Ponderado por Deslocamento de Ticks + Bias Institucional
        // Substitui a média simples por modelo ponderado pela intensidade do fluxo:
        // move-se lentamente em consolidação e responde fortemente a impulsões.
        // =========================================================================
        let weightedPV = 0;
        let weightedVol = 0;
        const ticks0 = data[0].tick || [];
        const numTicks = ticks0.length;

        for (let t = numTicks - 1; t >= 0; t--) {
            const price = +ticks0[t].close;
            let weight = 1;

            // // VAMOD VWAP V2: Deslocamento do tick em relação ao tick anterior cronológico
            if (t < numTicks - 1) {
                const prevPrice = +ticks0[t + 1].close;
                const priceChange = Math.abs(price - prevPrice);
                // Intensidade do deslocamento em escala de pips (fator de aceleração proporcional)
                const displacementPips = priceChange * 100000;
                weight += Math.min(10, displacementPips * 0.5);
            }

            weightedPV += price * weight;
            weightedVol += weight;
        }

        let microVWAP = weightedVol > 0 ? (weightedPV / weightedVol) : currentClose;

        // // VAMOD VWAP V2: Aplicação do Delta Bias Institucional via all_cd_info
        let institutionalVWAP = microVWAP;
        
        // Detecção de escala decimal dinâmica para ativos com alta precisão (Forex 5 decimais vs Cripto/Sintéticos 10 decimais)
        const closeStr = String(currentClose);
        const decPart = closeStr.split('.')[1] || '';
        const numDecimals = decPart.length;
        let pipMultiplier = 100000;
        if (numDecimals >= 9) pipMultiplier = 10000000;
        else if (numDecimals >= 7) pipMultiplier = 1000000;

        if (all_cd_info && all_cd_info.length > 0 && all_cd_info[0] && all_cd_info[0].totalVol > 0) {
            const cdTotalVol = all_cd_info[0].totalVol;
            const cdDelta = all_cd_info[0].delta || 0;
            const deltaBias = cdDelta / cdTotalVol; // Variação normalizada [-1, +1]

            // Bias leve institucional (deslocamento sutil em pipettes, adaptado à precisão do ativo)
            const pipScale = 1 / pipMultiplier;
            const biasOffset = deltaBias * (0.35 * pipScale);
            institutionalVWAP = microVWAP + biasOffset;
            microVWAP = institutionalVWAP;
        }

        const vwapDiffPips = (currentClose - microVWAP) * pipMultiplier;
        const isVwapOverstretchedBuy  = vwapDiffPips < -2.2; // Preço muito esticado abaixo da VWAP
        const isVwapOverstretchedSell = vwapDiffPips > 2.2;  // Preço muito esticado acima da VWAP

        // =========================================================================
        // // TELEMETRIA OS #001 - ETAPAS 2, 3 e 4: Coleta de Distância, Stretch e Cruzamentos
        // =========================================================================
        const vwapDist = Math.abs(currentClose - institutionalVWAP);
        if (_vwapLastCandleId !== candleId) {
            _vwapLastCandleId = candleId;
            window._vwapAuditStats.totalCandles++;
            _vwapDistanceSum += vwapDist;
            window._vwapAuditStats.avgDistance = _vwapDistanceSum / window._vwapAuditStats.totalCandles;

            // ETAPA 3: Incremento de Stretch
            if (isVwapOverstretchedBuy) {
                window._vwapAuditStats.stretchCallCount++;
            }
            if (isVwapOverstretchedSell) {
                window._vwapAuditStats.stretchPutCount++;
            }
        }
        if (vwapDist > window._vwapAuditStats.maxDistance) {
            window._vwapAuditStats.maxDistance = vwapDist;
        }

        // ETAPA 4: Monitorar cruzamentos Preço x VWAP
        const currentRelation = currentClose > institutionalVWAP ? 'above' : (currentClose < institutionalVWAP ? 'below' : _vwapLastCloseRelation);
        if (_vwapLastCloseRelation && currentRelation) {
            if (_vwapLastCloseRelation === 'below' && currentRelation === 'above') {
                window._vwapAuditStats.crossAboveCount++;
            } else if (_vwapLastCloseRelation === 'above' && currentRelation === 'below') {
                window._vwapAuditStats.crossBelowCount++;
            }
        }
        _vwapLastCloseRelation = currentRelation;

        // 4. Delta da barra atual (CD)
        let candleDelta = 0;
        if (all_cd_info && all_cd_info.length > 0) {
            candleDelta = all_cd_info[0].delta || 0;
        } else {
            candleDelta = buyVolTotal - sellVolTotal;
        }

        // Filtro Thin Book Shield (Item 2)
        const isThinBook = totalVol < 15;

        // =========================================================================
        // 4.5. ANÁLISE DE POINT OF CONTROL (POC) & ESTRUTURA QUANTITATIVA
        // =========================================================================
        function extractCandlePOC(cIdx) {
            if (!candlesdata || !candlesdata[cIdx]) return null;
            const lvls = candlesdata[cIdx];
            let maxV = 0, bestP = null;
            for (let l = 0; l < lvls.length; l++) {
                const v = Number(lvls[l][1]) || 0;
                if (v > maxV) { maxV = v; bestP = Number(lvls[l][0]); }
            }
            return bestP;
        }

        const pocCurr = extractCandlePOC(0);
        const pocPrev = extractCandlePOC(1);

        const cHigh = Number(data[0].high || data[0].max || currentClose);
        const cLow  = Number(data[0].low  || data[0].min  || currentClose);
        const cRng  = cHigh - cLow;
        let pocZone = 'MEIO';
        if (cRng > 0 && pocCurr !== null) {
            const relPos = (pocCurr - cLow) / cRng;
            if (relPos <= 0.35) pocZone = 'FUNDO';
            else if (relPos >= 0.65) pocZone = 'TOPO';
        }

        // Sequência de velas consecutivas da mesma direção (Regra R2)
        let consecCalls = 0;
        let consecPuts = 0;
        for (let c = 1; c <= 5; c++) {
            if (!data[c]) break;
            const op = Number(data[c].open || 0);
            const cl = Number(data[c].close || (data[c].tick && data[c].tick[0] ? data[c].tick[0].close : op));
            if (cl > op) {
                if (consecPuts === 0) consecCalls++; else break;
            } else if (cl < op) {
                if (consecCalls === 0) consecPuts++; else break;
            } else break;
        }

        // 5. CÁLCULO DE SCORE DE CONFLUÊNCIA HÍBRIDA (OS #005 - Adaptive Evidence-Based Scoring v1.0)
        let callScore = 0;
        let putScore = 0;
        let callReasons = [];
        let putReasons = [];
        let pocConfluences = [];

        // 1. TUG OF WAR (OS #005: 65-74% => +30, 75%+ => +45 | Base: 70.0% WR ELITE)
        if (buyPct >= 65) {
            const pts = buyPct >= 75 ? 45 : 30;
            callScore += pts;
            callReasons.push(`Tug-of-War ${buyPct}% Compra (+${pts})`);
        } else if (sellPct >= 65) {
            const pts = sellPct >= 75 ? 45 : 30;
            putScore += pts;
            putReasons.push(`Tug-of-War ${sellPct}% Venda (+${pts})`);
        }

        // 2. MICRO-VWAP V2 (OS #005: Manter +20 | Base: 54.9% WR Saudável)
        if (currentClose > microVWAP) {
            callScore += 20;
            callReasons.push('Preço > Micro-VWAP (+20)');
        } else if (currentClose < microVWAP) {
            putScore += 20;
            putReasons.push('Preço < Micro-VWAP (+20)');
        }

        // 3. REVERSÃO À MICRO-VWAP ESTICADA (+25)
        let isVwapReversalCall = false;
        let isVwapReversalPut = false;
        if (isVwapOverstretchedBuy && (pocZone === 'FUNDO' || candleDelta > 0 || hasIcebergBuy)) {
            isVwapReversalCall = true;
            callScore += 25;
            callReasons.unshift(`🎯 Reversão VWAP (${Math.abs(vwapDiffPips).toFixed(1)}p esticado)`);
            pocConfluences.push('VWAP_STRETCH_CALL');
        } else if (isVwapOverstretchedSell && (pocZone === 'TOPO' || candleDelta < 0 || hasIcebergSell)) {
            isVwapReversalPut = true;
            putScore += 25;
            putReasons.unshift(`🎯 Reversão VWAP (+${vwapDiffPips.toFixed(1)}p esticado)`);
            pocConfluences.push('VWAP_STRETCH_PUT');
        }

        // 4. DELTA DA VELA (OS #005: Manter +20 | Base: 55.5% WR Saudável)
        if (candleDelta > 5) {
            callScore += 20;
            callReasons.push(`Delta (+${candleDelta}: +20)`);
        } else if (candleDelta < -5) {
            putScore += 20;
            putReasons.push(`Delta (${candleDelta}: +20)`);
        }

        // 5. STACKING & ICEBERG (OS #005: Stacking = +40 [ELITE 63-65%], Iceberg Buy = +10 [FRACO 50%], Iceberg Sell = +15 [52.7%])
        if (hasStackBuy) {
            callScore += 40;
            callReasons.push('▲ Stacking Comprador (+40)');
        } else if (hasIcebergBuy) {
            callScore += 10;
            callReasons.push('⚡ Absorção Iceberg Compra (+10)');
        }

        if (hasStackSell) {
            putScore += 40;
            putReasons.push('▼ Stacking Vendedor (+40)');
        } else if (hasIcebergSell) {
            putScore += 15;
            putReasons.push('⚡ Absorção Iceberg Venda (+15)');
        }

        // 6. TRAPPED TRADERS (OS #005: Trapped Sellers = +0 [DESLIGADO 47.8% WR], Trapped Buyers = +10 [Contexto 52.1% WR])
        if (hasTrappedSellers) {
            // Desligado (+0) pela OS #005 por desempenho perdedor (47.8% WR)
            pocConfluences.push('TRAPPED_SELLERS');
        }
        if (hasTrappedBuyers) {
            putScore += 10;
            putReasons.unshift('🪤 Compradores Presos no Topo (+10)');
            pocConfluences.push('TRAPPED_BUYERS');
        }

        // 7. ABSORÇÃO INSTITUCIONAL AVANÇADA (OS #005: Iceberg Buy = +10, Iceberg Sell = +15)
        const isCandleBearish = currentClose < currentOpen;
        const isCandleBullish = currentClose > currentOpen;
        let isIcebergAbsorbCall = false;
        let isIcebergAbsorbPut = false;

        if (pocZone === 'FUNDO' && (hasIcebergBuy || hasStackBuy || (isCandleBearish && candleDelta > 8))) {
            isIcebergAbsorbCall = true;
            callScore += 10; // Recalibrado de 30 para 10 pela OS #005
            callReasons.unshift('🧊 Absorção no Fundo (+10)');
            pocConfluences.push('ICE_ABSORB_CALL');
        }

        if (pocZone === 'TOPO' && (hasIcebergSell || hasStackSell || (isCandleBullish && candleDelta < -8))) {
            isIcebergAbsorbPut = true;
            putScore += 15; // Recalibrado de 30 para 15 pela OS #005
            callReasons.unshift('🧊 Absorção no Topo (+15)');
            pocConfluences.push('ICE_ABSORB_PUT');
        }

        // 8. POC ESTRUTURA (OS #005: POC Topo/Fundo = +15 [Recalibrado de 20 para 15])
        if (pocZone === 'FUNDO') {
            callScore += 15;
            callReasons.push('🎯 POC no Fundo (+15)');
            pocConfluences.push('R7_POC_FUNDO');
        } else if (pocZone === 'TOPO') {
            putScore += 15;
            putReasons.push('🎯 POC no Topo (+15)');
            pocConfluences.push('R7_POC_TOPO');
        }

        // 9. TENDÊNCIA CONSECUTIVA R2 (+15)
        if (consecCalls >= 4) {
            callScore += 15;
            callReasons.push(`📈 Tendência ${consecCalls}x CALL (R2)`);
            pocConfluences.push('R2_CONSEC_CALL');
        } else if (consecPuts >= 4) {
            putScore += 15;
            putReasons.push(`📉 Tendência ${consecPuts}x PUT`);
            pocConfluences.push('R2_CONSEC_PUT');
        }

        // 10. DESLOCAMENTO DE POC R3 (OS #005: POC Subiu = +15 [56.7% WR], POC Caiu = +0 DESABILITADO [48.3% WR])
        if (pocCurr !== null && pocPrev !== null) {
            const allowR3 = !_ultraSniperStrict || isGoldenHour;
            if (allowR3) {
                if (pocCurr > pocPrev) {
                    callScore += 15;
                    callReasons.push('▲ POC Subiu (R3: +15)');
                    pocConfluences.push('R3_SUBIU');
                }
                // POC Caiu desabilitado (+0) pela OS #005 devido a 48.3% WR
            }
        }

        // 11. NOVA REGRA CRÍTICA: AMPLIFICADORES DE COMBO (OS #005)
        // Regra: Stacking + VWAP => +10 bônus (64.3% WR ELITE)
        if (hasStackBuy && currentClose > microVWAP) {
            callScore += 10;
            callReasons.push('🚀 Bônus Combo: Stacking + VWAP (+10)');
        }
        if (hasStackSell && currentClose < microVWAP) {
            putScore += 10;
            putReasons.push('🚀 Bônus Combo: Stacking + VWAP (+10)');
        }

        // Regra: Stacking + Delta => +10 bônus (62.3% WR ELITE)
        if (hasStackBuy && candleDelta > 5) {
            callScore += 10;
            callReasons.push('🚀 Bônus Combo: Stacking + Delta (+10)');
        }
        if (hasStackSell && candleDelta < -5) {
            putScore += 10;
            putReasons.push('🚀 Bônus Combo: Stacking + Delta (+10)');
        }

        // 12. REGRA DE PENALIZAÇÃO (OS #005: Iceberg + Trap => -10 penalidade [50.0% WR Zero Edge])
        if (hasIcebergBuy && hasTrappedSellers) {
            callScore = Math.max(0, callScore - 10);
            callReasons.push('⚠️ Penalidade: Iceberg + Trap (-10)');
        }
        if (hasIcebergSell && hasTrappedBuyers) {
            putScore = Math.max(0, putScore - 10);
            putReasons.push('⚠️ Penalidade: Iceberg + Trap (-10)');
        }

        // Penalidade Thin Book Shield: se o livro tiver < 15 contratos totais, reduz pontuação por risco de slippage
        if (isThinBook) {
            callScore = Math.max(0, callScore - 12);
            putScore = Math.max(0, putScore - 12);
        }

        // Determinação do Sinal
        let signalDirection = 'NEUTRAL';
        let signalScore = 0;
        let activeReasons = [];
        let isHybrid = false;

        const minScoreThreshold = _ultraSniperStrict ? 80 : 70;

        if (callScore >= minScoreThreshold && callScore > putScore) {
            signalDirection = 'CALL';
            signalScore = Math.min(99, callScore);
            activeReasons = isThinBook ? ['💧 Alerta: Book Vazio (<15 contratos)', ...callReasons] : callReasons;
            isHybrid = pocConfluences.some(r => r.includes('CALL') || r.includes('FUNDO') || r.includes('SUBIU') || r.includes('VWAP'));
        } else if (putScore >= minScoreThreshold && putScore > callScore) {
            signalDirection = 'PUT';
            signalScore = Math.min(99, putScore);
            activeReasons = isThinBook ? ['💧 Alerta: Book Vazio (<15 contratos)', ...putReasons] : putReasons;
            isHybrid = pocConfluences.some(r => r.includes('PUT') || r.includes('TOPO') || r.includes('CAIU') || r.includes('VWAP'));
        } else {
            signalScore = Math.max(callScore, putScore);
            activeReasons = isThinBook ? ['💧 Book Vazio: Aguardando liquidez...'] : ['Aguardando confluência tripla...'];
        }

        // ── Ajuste Inteligente Ultra-Sniper Strict (Item 1) ──
        // No modo REAL: bloqueio estrito total fora de horário para blindagem de banca.
        // No modo DEMO: não cega o trader; exibe confluência com tag de risco educativo e registra no forward-testing!
        let ultraBlockedReason = null;
        let isOffGoldenWarning = false;

        if (_ultraSniperStrict) {
            if (!isGoldenHour) {
                if (_sniperMode === 'REAL') {
                    ultraBlockedReason = '🌙 FORA DO DOURADO (REAL BLOQUEADO)';
                } else {
                    isOffGoldenWarning = true;
                }
            } else if (signalDirection !== 'NEUTRAL' && !isHybrid) {
                if (_sniperMode === 'REAL') {
                    ultraBlockedReason = '⚠️ EXIGE CONFLUÊNCIA DE POC (FLUXO ISOLADO)';
                } else {
                    isOffGoldenWarning = true;
                }
            }
        }

        const isIcebergAbsorbed = (isIcebergAbsorbCall && signalDirection === 'CALL') || (isIcebergAbsorbPut && signalDirection === 'PUT');
        const effectiveReasons = isOffGoldenWarning 
            ? ['⚠️ Fora da Janela Dourada (Modo Treino)', ...activeReasons]
            : (ultraBlockedReason ? [ultraBlockedReason, ...activeReasons] : activeReasons);

        // =========================================================================
        // // TELEMETRIA OS #001 & #002 - ETAPA 1 & 5: Log de Sinais Ativos (FIFO 500 registros)
        // =========================================================================
        if (signalDirection !== 'NEUTRAL' && _vwapLastLoggedSignalCandleId !== candleId) {
            _vwapLastLoggedSignalCandleId = candleId;
            const pairName = (typeof $pair !== 'undefined' && $pair && $pair.getAttribute('data-val')) || 'ATIVO';
            window._vwapSignalLog.push({
                signalTimestamp: new Date().toISOString(),
                signalCandleTime: candleId,
                ativo: pairName,
                signalDirection: signalDirection,
                signalScore: signalScore,
                currentClose: currentClose,
                institutionalVWAP: institutionalVWAP,
                vwapDiffPips: vwapDiffPips,
                buyPct: buyPct,
                delta: candleDelta,
                pocZone: pocZone,
                isStretchCall: isVwapOverstretchedBuy,
                isStretchPut: isVwapOverstretchedSell,
                result: null,
                closeNext: null
            });
            if (window._vwapSignalLog.length > 500) {
                window._vwapSignalLog.shift(); // FIFO 500
            }
        }

        // =========================================================================
        // // TELEMETRIA OS #004 - ETAPA 1: Registro Completo dos Fatores de Confluência
        // =========================================================================
        if (signalDirection !== 'NEUTRAL' && _factorLastLoggedSignalCandleId !== candleId) {
            _factorLastLoggedSignalCandleId = candleId;
            window._factorAuditLog.push({
                timestamp: new Date().toISOString(),
                signalCandleTime: candleId,
                signalDirection: signalDirection,
                signalScore: signalScore,
                currentClose: currentClose,
                result: null,
                closeNext: null,
                factors: {
                    tugOfWar: (signalDirection === 'CALL' ? buyPct >= 65 : sellPct >= 65),
                    deltaPositive: candleDelta > 5,
                    deltaNegative: candleDelta < -5,
                    microVWAPBull: currentClose > microVWAP,
                    microVWAPBear: currentClose < microVWAP,
                    stackingBuy: hasStackBuy,
                    stackingSell: hasStackSell,
                    icebergBuy: hasIcebergBuy,
                    icebergSell: hasIcebergSell,
                    trappedBuyers: hasTrappedBuyers,
                    trappedSellers: hasTrappedSellers,
                    pocTop: pocZone === 'TOPO',
                    pocBottom: pocZone === 'FUNDO',
                    pocShiftUp: (pocCurr !== null && pocPrev !== null && pocCurr > pocPrev),
                    pocShiftDown: (pocCurr !== null && pocPrev !== null && pocCurr < pocPrev),
                    vwapStretchBuy: isVwapOverstretchedBuy,
                    vwapStretchSell: isVwapOverstretchedSell
                }
            });
            if (window._factorAuditLog.length > 1000) {
                window._factorAuditLog.shift(); // FIFO 1000
            }
        }

        // =========================================================================
        // // TELEMETRIA OS #003 - ETAPAS 1 a 7: Auditoria Avançada do Motor Iceberg
        // =========================================================================
        if (Array.isArray(odList) && odList.length > 0) {
            let totalDomVol = 0;
            for (let d = 0; d < odList.length; d++) totalDomVol += (odList[d].totalVol || 0);
            const avgLvlVol = odList.length > 0 ? (totalDomVol / odList.length) : 0;

            for (let d = 0; d < odList.length; d++) {
                const item = odList[d];
                if (!item || !item.isIceberg) continue;

                const priceLevel = parseFloat(item.price);
                const levelVolume = Number(item.totalVol || 0);
                const averageLevelVolume = Number(avgLvlVol.toFixed(2));
                const volumeRatio = avgLvlVol > 0 ? Number((levelVolume / avgLvlVol).toFixed(2)) : (levelVolume >= 12 ? 2.0 : 1.0);
                const delta = Number(item.delta || 0);
                const deltaStack = Number(item.deltaStack || 0);
                const direction = (priceLevel <= currentClose) ? 'BUY' : 'SELL';

                // ETAPA 3: Classificação Experimental
                let icebergClass = 'ICEBERG_FRACO';
                if (volumeRatio >= 4.0) {
                    icebergClass = 'ICEBERG_FORTE';
                } else if (volumeRatio >= 2.5) {
                    icebergClass = 'ICEBERG_MEDIO';
                } else {
                    icebergClass = 'ICEBERG_FRACO';
                }

                // ETAPA 4: Persistência do Nível
                const priceKey = String(item.price);
                if (!_icebergPersistenceMap[priceKey]) {
                    _icebergPersistenceMap[priceKey] = { count: 1, lastCandle: candleId, lastSeenTime: Date.now() };
                } else {
                    if (_icebergPersistenceMap[priceKey].lastCandle === candleId) {
                        _icebergPersistenceMap[priceKey].count++;
                    } else {
                        _icebergPersistenceMap[priceKey].count++;
                        _icebergPersistenceMap[priceKey].lastCandle = candleId;
                    }
                    _icebergPersistenceMap[priceKey].lastSeenTime = Date.now();
                }
                const persistenceTicks = _icebergPersistenceMap[priceKey].count;

                // Deduplicação intra-vela para o log FIFO de 1000 registros
                const icebergCandleKey = candleId + '_' + item.price;
                let existing = null;
                for (let k = window._icebergSignalLog.length - 1; k >= 0 && k >= window._icebergSignalLog.length - 30; k--) {
                    if (window._icebergSignalLog[k].icebergCandleKey === icebergCandleKey) {
                        existing = window._icebergSignalLog[k];
                        break;
                    }
                }

                if (existing) {
                    // Atualiza métricas dinâmicas com o pico da vela
                    if (levelVolume > existing.levelVolume) {
                        existing.levelVolume = levelVolume;
                        existing.volumeRatio = volumeRatio;
                        existing.icebergClass = icebergClass;
                    }
                    existing.persistenceTicks = Math.max(existing.persistenceTicks, persistenceTicks);
                    existing.delta = delta;
                    existing.deltaStack = deltaStack;
                    existing.currentClose = currentClose;
                    existing.signalDirection = signalDirection;
                    existing.signalScore = signalScore;
                } else {
                    window._icebergSignalLog.push({
                        icebergCandleKey: icebergCandleKey,
                        candleTime: candleId,
                        timestamp: new Date().toISOString(),
                        direction: direction,
                        priceLevel: priceLevel,
                        currentClose: currentClose,
                        levelVolume: levelVolume,
                        averageLevelVolume: averageLevelVolume,
                        volumeRatio: volumeRatio,
                        delta: delta,
                        deltaStack: deltaStack,
                        buyPct: buyPct,
                        pocZone: pocZone,
                        signalDirection: signalDirection,
                        signalScore: signalScore,
                        result: null,
                        icebergClass: icebergClass,
                        persistenceTicks: persistenceTicks,
                        closeNext: null
                    });

                    if (window._icebergSignalLog.length > 1000) {
                        window._icebergSignalLog.shift(); // FIFO 1000 registros
                    }
                }
            }

            // Limpeza de cache de persistência para evitar memory leak
            const nowMs = Date.now();
            for (const pk in _icebergPersistenceMap) {
                if (nowMs - _icebergPersistenceMap[pk].lastSeenTime > 180000) {
                    delete _icebergPersistenceMap[pk];
                }
            }
        }

        // Exporta decisão para o Floating Chart e outros módulos
        window._lastSniperDecision = {
            action: ultraBlockedReason ? 'NEUTRAL' : signalDirection,
            direction: ultraBlockedReason ? 'NEUTRAL' : signalDirection,
            score: signalScore,
            callScore: callScore,
            putScore: putScore,
            reasons: effectiveReasons,
            buyPct: buyPct,
            isEntryWindow: isEntryWindow && !ultraBlockedReason,
            candleId: candleId,
            isHybrid: isHybrid,
            pocZone: pocZone,
            isGoldenHour: isGoldenHour,
            isMicroTiming: isMicroTiming,
            isUltraStrict: _ultraSniperStrict,
            ultraBlockedReason: ultraBlockedReason,
            isOffGoldenWarning: isOffGoldenWarning,
            isIcebergAbsorbed: isIcebergAbsorbed
        };

        // Disparo sonoro (apenas se sinal forte, janela estrita :52 - :58s e liberado)
        if (isMicroTiming && signalDirection !== 'NEUTRAL' && signalScore >= minScoreThreshold && !ultraBlockedReason) {
            if (_lastSoundCandleId !== candleId) {
                _lastSoundCandleId = candleId;
                playSignalChime(signalDirection);
            }
        }

        // Disparo e Simulação Contínua para o Servidor Local (Janela de Entrada Cirúrgica: :52s a :58s)
        if (isMicroTiming && signalDirection !== 'NEUTRAL' && signalScore >= minScoreThreshold && !ultraBlockedReason) {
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
                        reasons: effectiveReasons,
                        buyPct: buyPct,
                        delta: candleDelta,
                        microVWAP: microVWAP,
                        is_hybrid: isHybrid,
                        poc_confluences: pocConfluences,
                        utc_hour: utcHour,
                        is_golden_hour: isGoldenHour,
                        is_ultra_strict: _ultraSniperStrict,
                        is_off_golden_warning: isOffGoldenWarning,
                        is_iceberg_absorbed: isIcebergAbsorbed,
                        timing_sec: currentSec,
                        auto_execute: _isAutoSniperOn && !ultraBlockedReason
                    })
                }).then(r => r.json()).then(res => {
                    const tag = isIcebergAbsorbed ? '[🧊 ICEBERG ABSORVIDO]' : (isHybrid ? '[⚡ ULTRA-SNIPER HÍBRIDO 55s]' : (_isAutoSniperOn ? '[SNIPER DISPARO]' : '[SIMULADOR LIVE]'));
                    console.log(`${tag} Sinal despachado para o servidor:`, res);
                }).catch(err => {
                    console.warn('[SNIPER/SIMULADOR] Falha ao despachar sinal:', err);
                });
            }
        }

        // =========================================================================
        // RENDERIZAÇÃO VISUAL DO HUD NO CANVAS
        // =========================================================================
        const HUD_W = 314;
        const HUD_H = 142;
        const defaultDomX = canvas.width - 354 - 14;
        const refDomX = (typeof domPanelX === 'number' && domPanelX > 0) ? domPanelX : defaultDomX;
        const hudX = Math.max(10, refDomX - HUD_W - 12);
        const hudY = 44;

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
        if (signalDirection === 'CALL') strokeColor = isMicroTiming ? '#3afd60' : 'rgba(58,253,96,0.60)';
        if (signalDirection === 'PUT')  strokeColor = isMicroTiming ? '#f54343' : 'rgba(245,67,67,0.60)';
        if (ultraBlockedReason) strokeColor = 'rgba(234,179,8,0.50)';

        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = isMicroTiming && signalDirection !== 'NEUTRAL' && !ultraBlockedReason ? 2 : 1.2;
        ctx.beginPath();
        ctx.roundRect(hudX, hudY, HUD_W, HUD_H, 8);
        ctx.stroke();

        // 3. Barra Superior: Título & Badges Interativos (Auto, Modo, Ultra, UTC)
        ctx.font = 'bold 8.5px "Segoe UI", Arial';
        ctx.fillStyle = isHybrid ? '#3ad4fd' : '#94a3b8';
        ctx.textAlign = 'left';
        ctx.fillText(isHybrid ? '⚡ SUPER OF+POC' : 'SNIPER OF', hudX + 8, hudY + 16);

        // Badge Auto (A)
        const autoText = _isAutoSniperOn ? 'AUTO: ON' : 'AUTO: OFF';
        const autoColor = _isAutoSniperOn ? '#3afd60' : '#64748b';
        ctx.fillStyle = _isAutoSniperOn ? 'rgba(58,253,96,0.18)' : 'rgba(255,255,255,0.06)';
        ctx.beginPath();
        ctx.roundRect(hudX + 80, hudY + 6, 52, 14, 3);
        ctx.fill();
        ctx.fillStyle = autoColor;
        ctx.textAlign = 'center';
        ctx.fillText(autoText, hudX + 106, hudY + 16);

        // Badge Modo (M)
        const modeText = _sniperMode === 'REAL' ? 'REAL' : 'DEMO';
        const modeColor = _sniperMode === 'REAL' ? '#f59e0b' : '#38bdf8';
        ctx.fillStyle = _sniperMode === 'REAL' ? 'rgba(245,158,11,0.18)' : 'rgba(56,189,248,0.12)';
        ctx.beginPath();
        ctx.roundRect(hudX + 136, hudY + 6, 36, 14, 3);
        ctx.fill();
        ctx.fillStyle = modeColor;
        ctx.fillText(modeText, hudX + 154, hudY + 16);

        // Badge Ultra Strict (U)
        const ultraText = _ultraSniperStrict ? 'ULTRA: ON' : 'ULTRA: OFF';
        const ultraColor = _ultraSniperStrict ? '#38bdf8' : '#64748b';
        ctx.fillStyle = _ultraSniperStrict ? 'rgba(56,189,248,0.18)' : 'rgba(255,255,255,0.06)';
        ctx.beginPath();
        ctx.roundRect(hudX + 176, hudY + 6, 56, 14, 3);
        ctx.fill();
        ctx.fillStyle = ultraColor;
        ctx.fillText(ultraText, hudX + 204, hudY + 16);

        // Badge Janela UTC (Filtro Signal Logger)
        const utcBadgeText = isGoldenHour ? '⭐UTC' : '⚠️UTC';
        const utcBadgeColor = isGoldenHour ? '#3afd60' : '#eab308';
        ctx.fillStyle = isGoldenHour ? 'rgba(58,253,96,0.15)' : 'rgba(234,179,8,0.15)';
        ctx.beginPath();
        ctx.roundRect(hudX + 236, hudY + 6, 34, 14, 3);
        ctx.fill();
        ctx.fillStyle = utcBadgeColor;
        ctx.fillText(utcBadgeText, hudX + 253, hudY + 16);

        // Timer badge no canto
        const timerText = `${String(currentSec).padStart(2, '0')}s`;
        ctx.textAlign = 'right';
        ctx.fillStyle = isMicroTiming ? '#3afd60' : (currentSec > 58 ? '#ef4444' : '#38bdf8');
        ctx.fillText(timerText, hudX + HUD_W - 8, hudY + 16);
        ctx.textAlign = 'left';

        // Linha divisória fina
        ctx.strokeStyle = 'rgba(255,255,255,0.08)';
        ctx.beginPath();
        ctx.moveTo(hudX + 6, hudY + 24);
        ctx.lineTo(hudX + HUD_W - 6, hudY + 24);
        ctx.stroke();

        // 4. Bloco Central: Direção Grande com Destaque e Micro-Timing
        let badgeBg = 'rgba(255,255,255,0.04)';
        let badgeTextColor = '#94a3b8';
        let badgeText = '⚪ NEUTRO (OBSERVE)';

        if (ultraBlockedReason) {
            badgeBg = 'rgba(234,179,8,0.12)';
            badgeTextColor = '#eab308';
            badgeText = isGoldenHour ? '⚠️ EXIGE POC (FLUXO SÓ)' : '🌙 PAUSA: REAL PROTEGIDO';
        } else if (signalDirection === 'CALL') {
            if (isOffGoldenWarning) {
                badgeBg = 'rgba(245,158,11,0.18)';
                badgeTextColor = '#fbbf24';
                badgeText = isMicroTiming ? '🟡 DEMO: CALL ▲ (OFF-UTC)' : `⏳ DEMO ARMA CALL (${52 - currentSec}s)`;
            } else {
                badgeBg = isMicroTiming ? (isIcebergAbsorbed ? 'rgba(56,189,248,0.30)' : 'rgba(58,253,96,0.25)') : 'rgba(58,253,96,0.12)';
                badgeTextColor = isIcebergAbsorbed ? '#38bdf8' : (isHybrid ? '#38bdf8' : '#3afd60');
                if (isMicroTiming) {
                    badgeText = isIcebergAbsorbed ? '🧊 ICEBERG: CALL ▲' : (isHybrid ? '⚡ DISPARO: CALL ▲' : '🟢 ENTRAR: CALL ▲');
                } else if (currentSec < 52) {
                    badgeText = isIcebergAbsorbed ? `🧊 ARMA ICEBERG (em ${52 - currentSec}s)` : (isHybrid ? `⏳ ARMA CALL (em ${52 - currentSec}s)` : `⏳ AGUARDE :52s`);
                } else {
                    badgeText = '⛔ VELA EXPIRADA';
                }
            }
        } else if (signalDirection === 'PUT') {
            if (isOffGoldenWarning) {
                badgeBg = 'rgba(245,158,11,0.18)';
                badgeTextColor = '#fbbf24';
                badgeText = isMicroTiming ? '🟡 DEMO: PUT ▼ (OFF-UTC)' : `⏳ DEMO ARMA PUT (${52 - currentSec}s)`;
            } else {
                badgeBg = isMicroTiming ? (isIcebergAbsorbed ? 'rgba(244,114,182,0.30)' : 'rgba(245,67,67,0.25)') : 'rgba(245,67,67,0.12)';
                badgeTextColor = isIcebergAbsorbed ? '#f472b6' : (isHybrid ? '#f472b6' : '#f54343');
                if (isMicroTiming) {
                    badgeText = isIcebergAbsorbed ? '🧊 ICEBERG: PUT ▼' : (isHybrid ? '⚡ DISPARO: PUT ▼' : '🔴 ENTRAR: PUT ▼');
                } else if (currentSec < 52) {
                    badgeText = isIcebergAbsorbed ? `🧊 ARMA ICEBERG (em ${52 - currentSec}s)` : (isHybrid ? `⏳ ARMA PUT (em ${52 - currentSec}s)` : `⏳ AGUARDE :52s`);
                } else {
                    badgeText = '⛔ VELA EXPIRADA';
                }
            }
        }

        ctx.fillStyle = badgeBg;
        ctx.beginPath();
        ctx.roundRect(hudX + 8, hudY + 30, HUD_W - 16, 32, 5);
        ctx.fill();

        ctx.font = 'bolder 14px monospace';
        ctx.fillStyle = badgeTextColor;
        ctx.fillText(badgeText, hudX + 14, hudY + 52);

        // Score % no canto do badge
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'right';
        ctx.fillStyle = badgeTextColor;
        ctx.fillText(`${signalScore}%`, hudX + HUD_W - 14, hudY + 51);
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
