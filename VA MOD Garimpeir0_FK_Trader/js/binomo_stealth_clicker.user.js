// ==UserScript==
// @name         VAMOD Ghost Sniper (Binomo Stealth Clicker)
// @namespace    http://tampermonkey.net/
// @version      1.0.0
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

    console.log('%c[VAMOD GHOST SNIPER] Inicializado na aba da Binomo!', 'color: #3afd60; font-weight: bold; font-size: 13px;');

    let currentMouseX = window.innerWidth / 2;
    let currentMouseY = window.innerHeight / 2;
    let lastExecutedSignalId = null;
    let isExecuting = false;

    // Rastreia a posição real do mouse do usuário para iniciar trajetórias orgânicas
    window.addEventListener('mousemove', (e) => {
        currentMouseX = e.clientX;
        currentMouseY = e.clientY;
    }, { passive: true });

    // =========================================================================
    // SELETORES RESILIENTES DOS BOTÕES DA BINOMO (CALL / PUT)
    // =========================================================================
    function getCallButton() {
        // Tenta seletores comuns da interface da Binomo
        return document.querySelector('button[data-qa="deal-button-up"]') ||
               document.querySelector('button.qa-DealButton-up') ||
               document.querySelector('button[data-test="deal-button-up"]') ||
               document.querySelector('button[class*="deal-button_up"]') ||
               document.querySelector('button[class*="button_up"]');
    }

    function getPutButton() {
        return document.querySelector('button[data-qa="deal-button-down"]') ||
               document.querySelector('button.qa-DealButton-down') ||
               document.querySelector('button[data-test="deal-button-down"]') ||
               document.querySelector('button[class*="deal-button_down"]') ||
               document.querySelector('button[class*="button_down"]');
    }

    // =========================================================================
    // SIMULADOR DE MÃO HUMANA (CURVAS DE BÉZIER + TREMORES + EVENTOS FÍSICOS)
    // =========================================================================
    function simulateHumanClick(button, onComplete) {
        if (!button) {
            console.warn('[GHOST SNIPER] Botão alvo não encontrado no DOM da Binomo!');
            if (onComplete) onComplete(false);
            return;
        }

        const rect = button.getBoundingClientRect();
        // Coordenada aleatória dentro do botão (evita clicar sempre no centro exato)
        const targetX = rect.left + 15 + Math.random() * (rect.width - 30);
        const targetY = rect.top + 10 + Math.random() * (rect.height - 20);

        const startX = currentMouseX;
        const startY = currentMouseY;

        // Ponto de controle da Curva de Bézier com desvio orgânico
        const ctrlX = (startX + targetX) / 2 + (Math.random() - 0.5) * 80;
        const ctrlY = (startY + targetY) / 2 + (Math.random() - 0.5) * 80;

        const totalSteps = Math.floor(8 + Math.random() * 6); // 8 a 14 micro-movimentos
        let currentStep = 0;

        function step() {
            currentStep++;
            const t = currentStep / totalSteps;

            // Equação quadrática de Bézier: B(t) = (1-t)^2 * P0 + 2(1-t)t * P1 + t^2 * P2
            const bx = Math.pow(1 - t, 2) * startX + 2 * (1 - t) * t * ctrlX + Math.pow(t, 2) * targetX;
            const by = Math.pow(1 - t, 2) * startY + 2 * (1 - t) * t * ctrlY + Math.pow(t, 2) * targetY;

            // Micro-tremor humano
            const jitterX = (Math.random() - 0.5) * 2;
            const jitterY = (Math.random() - 0.5) * 2;

            const x = bx + jitterX;
            const y = by + jitterY;

            currentMouseX = x;
            currentMouseY = y;

            const moveEvt = new MouseEvent('mousemove', {
                bubbles: true,
                cancelable: true,
                clientX: x,
                clientY: y,
                view: window
            });
            window.dispatchEvent(moveEvt);

            if (currentStep < totalSteps) {
                setTimeout(step, Math.floor(10 + Math.random() * 12));
            } else {
                // Chegou ao botão! Executa a sequência de clique física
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

        // Duração natural de pressão do botão do mouse (60ms a 110ms)
        const holdTime = Math.floor(65 + Math.random() * 45);
        setTimeout(() => {
            button.dispatchEvent(new PointerEvent('pointerup', mouseOpts));
            button.dispatchEvent(new MouseEvent('mouseup', mouseOpts));
            button.dispatchEvent(new MouseEvent('click', mouseOpts));

            console.log('%c[GHOST SNIPER] Clique físico disparado com sucesso!', 'color: #3afd60; font-weight: bold;');
            if (onComplete) onComplete(true);
        }, holdTime);
    }

    // =========================================================================
    // COMUNICAÇÃO LOCAL COM O VAMOD SERVER (POLLING HTTP COM GM_xmlhttpRequest)
    // =========================================================================
    function checkVamodSignals() {
        if (typeof GM_xmlhttpRequest === 'undefined') return;

        GM_xmlhttpRequest({
            method: 'GET',
            url: 'http://localhost:8888/api/signal/latest?t=' + Date.now(),
            timeout: 800,
            onload: function(response) {
                try {
                    updateStatusBadge(true);
                    const res = JSON.parse(response.responseText);
                    if (res && res.ok && res.signal) {
                        const sig = res.signal;
                        if (sig.id !== lastExecutedSignalId && !isExecuting) {
                            lastExecutedSignalId = sig.id;
                            executeSignal(sig);
                        }
                    }
                } catch (e) {
                    // Ignora parsing
                }
            },
            onerror: function() {
                updateStatusBadge(false);
            }
        });
    }

    function executeSignal(sig) {
        isExecuting = true;
        // Jitter de reação humana (180ms a 340ms)
        const reactionJitter = Math.floor(180 + Math.random() * 160);
        console.log(`[GHOST SNIPER] Sinal recebido: ${sig.direction} (Score: ${sig.score}%). Aplicando reação humana de ${reactionJitter}ms...`);

        setTimeout(() => {
            const btn = sig.direction === 'CALL' ? getCallButton() : getPutButton();
            if (!btn) {
                console.warn(`[GHOST SNIPER] Botão para ${sig.direction} não encontrado na página!`);
                isExecuting = false;
                return;
            }

            simulateHumanClick(btn, (success) => {
                isExecuting = false;
                if (success) {
                    // Notifica confirmação de volta para o servidor local
                    GM_xmlhttpRequest({
                        method: 'POST',
                        url: 'http://localhost:8888/api/signal/ack',
                        headers: { 'Content-Type': 'application/json' },
                        data: JSON.stringify({ signal_id: sig.id, status: 'executed', delay_ms: reactionJitter })
                    });
                }
            });
        }, reactionJitter);
    }

    // Inicia polling a cada 250ms
    setInterval(checkVamodSignals, 250);

    // =========================================================================
    // BADGE VISUAL FLUTUANTE NA BINOMO (STATUS DISCRETO)
    // =========================================================================
    let badgeEl = null;
    function updateStatusBadge(connected) {
        if (!badgeEl) {
            badgeEl = document.createElement('div');
            badgeEl.style.position = 'fixed';
            badgeEl.style.bottom = '12px';
            badgeEl.style.left = '12px';
            badgeEl.style.zIndex = '999999';
            badgeEl.style.padding = '5px 10px';
            badgeEl.style.borderRadius = '5px';
            badgeEl.style.fontFamily = 'monospace';
            badgeEl.style.fontSize = '11px';
            badgeEl.style.fontWeight = 'bold';
            badgeEl.style.boxShadow = '0 2px 8px rgba(0,0,0,0.5)';
            badgeEl.style.pointerEvents = 'none';
            badgeEl.style.transition = 'all 0.3s ease';
            document.body.appendChild(badgeEl);
        }

        if (connected) {
            badgeEl.style.background = 'rgba(6, 18, 12, 0.90)';
            badgeEl.style.color = '#3afd60';
            badgeEl.style.border = '1px solid #3afd60';
            badgeEl.textContent = '🟢 VAMOD SNIPER ATIVO';
        } else {
            badgeEl.style.background = 'rgba(24, 6, 6, 0.90)';
            badgeEl.style.color = '#ef4444';
            badgeEl.style.border = '1px solid #ef4444';
            badgeEl.textContent = '🔴 VAMOD DESCONECTADO';
        }
    }
})();
