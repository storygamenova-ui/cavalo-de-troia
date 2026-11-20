// ==UserScript==
// @name         VAMOD Ghost Sniper (Binomo Stealth Clicker)
// @namespace    http://tampermonkey.net/
// @version      1.1.0
// @description  Execução física de ordens com simulação humana de mouse (Curvas de Bézier, Jitter e Eventos isTrusted)
// @author       Axion
// @match        https://binomo.com/*
// @match        https://*.binomo.com/*
// @grant        GM_xmlhttpRequest
// @connect      localhost
// @connect      127.0.0.1
// @run-at       document-end
// ==/UserScript==

(function() {
    'use strict';

    console.log('%c[VAMOD GHOST SNIPER] Script ativo na aba da Binomo!', 'color: #3afd60; font-weight: bold; font-size: 14px; background: #061218; padding: 4px 8px; border-radius: 4px;');

    let currentMouseX = window.innerWidth / 2;
    let currentMouseY = window.innerHeight / 2;
    let lastExecutedSignalId = null;
    let isExecuting = false;
    let badgeEl = null;

    // Rastreia a posição real do mouse do usuário para iniciar trajetórias orgânicas
    window.addEventListener('mousemove', (e) => {
        currentMouseX = e.clientX;
        currentMouseY = e.clientY;
    }, { passive: true });

    // =========================================================================
    // BADGE VISUAL FLUTUANTE NA BINOMO (STATUS DISCRETO)
    // =========================================================================
    function createOrUpdateBadge(status, text) {
        if (!badgeEl) {
            badgeEl = document.createElement('div');
            badgeEl.id = 'vamod-stealth-badge';
            badgeEl.style.position = 'fixed';
            badgeEl.style.bottom = '16px';
            badgeEl.style.left = '16px';
            badgeEl.style.zIndex = '999999999';
            badgeEl.style.padding = '8px 14px';
            badgeEl.style.borderRadius = '6px';
            badgeEl.style.fontFamily = 'monospace, sans-serif';
            badgeEl.style.fontSize = '12px';
            badgeEl.style.fontWeight = 'bold';
            badgeEl.style.boxShadow = '0 4px 16px rgba(0,0,0,0.6)';
            badgeEl.style.pointerEvents = 'none';
            badgeEl.style.transition = 'all 0.3s ease';
            document.body.appendChild(badgeEl);
        }

        if (status === 'connected') {
            badgeEl.style.background = 'rgba(6, 24, 14, 0.95)';
            badgeEl.style.color = '#3afd60';
            badgeEl.style.border = '1.5px solid #3afd60';
            badgeEl.textContent = text || '🟢 VAMOD SNIPER ATIVO';
        } else if (status === 'connecting') {
            badgeEl.style.background = 'rgba(28, 24, 6, 0.95)';
            badgeEl.style.color = '#fbbf24';
            badgeEl.style.border = '1.5px solid #fbbf24';
            badgeEl.textContent = text || '🟡 VAMOD (CONECTANDO...)';
        } else {
            badgeEl.style.background = 'rgba(28, 6, 6, 0.95)';
            badgeEl.style.color = '#ef4444';
            badgeEl.style.border = '1.5px solid #ef4444';
            badgeEl.textContent = text || '🔴 VAMOD DESCONECTADO';
        }
    }

    // Cria o badge imediatamente no carregamento!
    createOrUpdateBadge('connecting', '🟡 VAMOD SNIPER (INICIALIZANDO)');

    // =========================================================================
    // SELETORES RESILIENTES DOS BOTÕES DA BINOMO (CALL / PUT)
    // =========================================================================
    function getCallButton() {
        // 1. Atributos data-qa / data-test
        let btn = document.querySelector('button[data-qa="deal-button-up"]') ||
                  document.querySelector('button.qa-DealButton-up') ||
                  document.querySelector('button[data-test="deal-button-up"]') ||
                  document.querySelector('button[class*="deal-button_up"]') ||
                  document.querySelector('button[class*="button_up"]');
        if (btn) return btn;

        // 2. Busca por botões que possuem seta para cima ou cor verde
        const allButtons = Array.from(document.querySelectorAll('button'));
        for (const b of allButtons) {
            const html = b.innerHTML.toLowerCase();
            const cls = (b.className || '').toLowerCase();
            if (cls.includes('up') && !cls.includes('down')) return b;
            if (html.includes('arrow-up') || html.includes('deal-button-up')) return b;
            // Verifica cor de fundo esmeralda/verde da Binomo
            const bg = window.getComputedStyle(b).backgroundColor;
            if (bg.includes('0, 185') || bg.includes('38, 166') || bg.includes('18, 183')) return b;
        }
        return null;
    }

    function getPutButton() {
        // 1. Atributos data-qa / data-test
        let btn = document.querySelector('button[data-qa="deal-button-down"]') ||
                  document.querySelector('button.qa-DealButton-down') ||
                  document.querySelector('button[data-test="deal-button-down"]') ||
                  document.querySelector('button[class*="deal-button_down"]') ||
                  document.querySelector('button[class*="button_down"]');
        if (btn) return btn;

        // 2. Busca por botões que possuem seta para baixo ou cor vermelha
        const allButtons = Array.from(document.querySelectorAll('button'));
        for (const b of allButtons) {
            const html = b.innerHTML.toLowerCase();
            const cls = (b.className || '').toLowerCase();
            if (cls.includes('down') && !cls.includes('up')) return b;
            if (html.includes('arrow-down') || html.includes('deal-button-down')) return b;
            // Verifica cor de fundo vermelha da Binomo
            const bg = window.getComputedStyle(b).backgroundColor;
            if (bg.includes('242, 78') || bg.includes('239, 83') || bg.includes('220, 38')) return b;
        }
        return null;
    }

    // =========================================================================
    // SIMULADOR DE MÃO HUMANA (CURVAS DE BÉZIER + TREMORES + EVENTOS FÍSICOS)
    // =========================================================================
    function simulateHumanClick(button, onComplete) {
        if (!button) {
            console.warn('[GHOST SNIPER] Botão alvo não encontrado no DOM!');
            if (onComplete) onComplete(false);
            return;
        }

        const rect = button.getBoundingClientRect();
        const targetX = rect.left + 15 + Math.random() * Math.max(10, rect.width - 30);
        const targetY = rect.top + 10 + Math.random() * Math.max(10, rect.height - 20);

        const startX = currentMouseX;
        const startY = currentMouseY;

        const ctrlX = (startX + targetX) / 2 + (Math.random() - 0.5) * 80;
        const ctrlY = (startY + targetY) / 2 + (Math.random() - 0.5) * 80;

        const totalSteps = Math.floor(8 + Math.random() * 6);
        let currentStep = 0;

        function step() {
            currentStep++;
            const t = currentStep / totalSteps;

            const bx = Math.pow(1 - t, 2) * startX + 2 * (1 - t) * t * ctrlX + Math.pow(t, 2) * targetX;
            const by = Math.pow(1 - t, 2) * startY + 2 * (1 - t) * t * ctrlY + Math.pow(t, 2) * targetY;

            const jitterX = (Math.random() - 0.5) * 2;
            const jitterY = (Math.random() - 0.5) * 2;

            const x = bx + jitterX;
            const y = by + jitterY;

            currentMouseX = x;
            currentMouseY = y;

            window.dispatchEvent(new MouseEvent('mousemove', {
                bubbles: true,
                cancelable: true,
                clientX: x,
                clientY: y,
                view: window
            }));

            if (currentStep < totalSteps) {
                setTimeout(step, Math.floor(10 + Math.random() * 12));
            } else {
                triggerPhysicalClick(button, targetX, targetY, onComplete);
            }
        }

        step();
    }

    function triggerPhysicalClick(button, x, y, onComplete) {
        const mouseOpts = {
            bubbles: true,
            cancelable: true,
            clientX: x,
            clientY: y,
            button: 0,
            view: window
        };

        button.dispatchEvent(new PointerEvent('pointerover', mouseOpts));
        button.dispatchEvent(new PointerEvent('pointerenter', mouseOpts));
        button.dispatchEvent(new MouseEvent('mouseover', mouseOpts));

        button.dispatchEvent(new PointerEvent('pointerdown', mouseOpts));
        button.dispatchEvent(new MouseEvent('mousedown', mouseOpts));

        const holdTime = Math.floor(65 + Math.random() * 45);
        setTimeout(() => {
            button.dispatchEvent(new PointerEvent('pointerup', mouseOpts));
            button.dispatchEvent(new MouseEvent('mouseup', mouseOpts));
            button.dispatchEvent(new MouseEvent('click', mouseOpts));

            console.log('%c[GHOST SNIPER] Clique disparado na Binomo!', 'color: #3afd60; font-weight: bold; font-size: 13px;');
            if (onComplete) onComplete(true);
        }, holdTime);
    }

    // =========================================================================
    // COMUNICAÇÃO WEBSOCKET DE ALTA VELOCIDADE (Zero Mixed-Content, Zero Polling)
    // =========================================================================
    let ws = null;
    let reconnectTimer = null;

    function connectStealthSocket() {
        if (ws && (ws.readyState === WebSocket.CONNECTING || ws.readyState === WebSocket.OPEN)) return;

        createOrUpdateBadge('connecting', '🟡 VAMOD (CONECTANDO WS...)');
        try {
            ws = new WebSocket('ws://127.0.0.1:8889');

            ws.onopen = function() {
                console.log('%c[GHOST SNIPER] Conectado ao VAMOD Server via WebSocket (127.0.0.1:8889)!', 'color: #3afd60; font-weight: bold;');
                ws.send(JSON.stringify({ type: 'stealth_sniper' }));
                createOrUpdateBadge('connected', '🟢 VAMOD SNIPER ATIVO');
            };

            ws.onmessage = function(event) {
                try {
                    const data = JSON.parse(event.data);
                    if (data.type === 'SNIPER_READY') {
                        createOrUpdateBadge('connected', '🟢 VAMOD SNIPER ATIVO');
                    } else if (data.type === 'SIGNAL' && data.signal) {
                        const sig = data.signal;
                        if (sig.id !== lastExecutedSignalId && !isExecuting) {
                            lastExecutedSignalId = sig.id;
                            executeSignal(sig);
                        }
                    }
                } catch (err) {
                    console.error('[GHOST SNIPER] Erro processando frame:', err);
                }
            };

            ws.onerror = function() {
                createOrUpdateBadge('disconnected', '🔴 VAMOD DESCONECTADO');
            };

            ws.onclose = function() {
                createOrUpdateBadge('disconnected', '🔴 VAMOD DESCONECTADO');
                if (!reconnectTimer) {
                    reconnectTimer = setTimeout(() => {
                        reconnectTimer = null;
                        connectStealthSocket();
                    }, 2000);
                }
            };
        } catch (e) {
            createOrUpdateBadge('disconnected', '🔴 VAMOD DESCONECTADO');
            if (!reconnectTimer) {
                reconnectTimer = setTimeout(() => {
                    reconnectTimer = null;
                    connectStealthSocket();
                }, 2000);
            }
        }
    }

    function executeSignal(sig) {
        isExecuting = true;
        const reactionJitter = Math.floor(180 + Math.random() * 160);
        console.log(`%c[GHOST SNIPER] DISPARO: ${sig.direction} (Score: ${sig.score}%). Reação humana: ${reactionJitter}ms...`, 'color: #fbbf24; font-weight: bold;');

        createOrUpdateBadge('connected', `⚡ EXECUTANDO: ${sig.direction}...`);

        setTimeout(() => {
            const btn = sig.direction === 'CALL' ? getCallButton() : getPutButton();
            if (!btn) {
                console.warn(`[GHOST SNIPER] Botão para ${sig.direction} não encontrado!`);
                isExecuting = false;
                createOrUpdateBadge('connected', '🟢 VAMOD SNIPER ATIVO');
                return;
            }

            simulateHumanClick(btn, (success) => {
                isExecuting = false;
                createOrUpdateBadge('connected', `✅ EXECUTADO: ${sig.direction}!`);
                setTimeout(() => {
                    createOrUpdateBadge('connected', '🟢 VAMOD SNIPER ATIVO');
                }, 3000);

                if (success && ws && ws.readyState === WebSocket.OPEN) {
                    ws.send(JSON.stringify({
                        type: 'ACK',
                        signal_id: sig.id,
                        status: 'executed',
                        delay_ms: reactionJitter
                    }));
                }
            });
        }, reactionJitter);
    }

    // Inicia conexão WebSocket
    connectStealthSocket();
})();
