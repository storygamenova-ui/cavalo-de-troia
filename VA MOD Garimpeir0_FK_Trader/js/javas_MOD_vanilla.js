/**
 * ========================================================================
 * VA MOD Garimpeiro FK Trader - Volume Analysis Indicator
 * ========================================================================
 * Versão Vanilla JS (sem jQuery) - javas_MOD_vanilla.js
 * 
 * Funcionalidade: Análise de volume de mercado (vertical e horizontal)
 * para plataformas de opções binárias (Binomo, Binary, OlympTrade).
 * 
 * Esta versão NÃO depende de jQuery ou jQuery UI.
 * ========================================================================
 */

// ========================================================================
// 1. CONFIGURAÇÕES GLOBAIS
// ========================================================================

let timer_glob_sec = 0;
let prohod = 0;
let timer_glob_sec_temp = 0;
let kotirovka = 0;
let onetiksec_on = 0;
let gorizontal_on = 0;
const VAMOD_PROXY_WS = 'ws://localhost:8889/ws';
// Segredo de sessão — obtido via POST /api/login (nunca hardcoded aqui).
// Preenchido pela tela de PIN antes de qualquer conexão WebSocket.
let VAMOD_WS_SECRET = '';

let gorizontmini;
let vremya_size;
let max_size;
let gis_size;
let ur_gist;
let ur_str_size;
let str_min_size;
let font_size;
let menuopen;
let color;
let timer;
let max_obj;
let max_obj_color;
let Strelki_On;
let strelki_procent;
let blok_shema;
let odinak;
let okrugl_on;
let poc;
let obrez;
let pair2;
let okr_get_elem;
let local_get_elem;
let okrugl;
let gorizontal;
let testgorizont;
let details;

// Footprint
let vol_spike_ratio = 1.5; // multiplica avgVol — destaque laranja acima desse threshold

// Institucional
let imbalance_on;
let imbalance_ratio = 3;
let imbalance_stack_min = 3;  // minimo de imbalances consecutivos para ser "stacked"
let va_on;
let va_ratio = 70;
let extreme_on;
let extreme_ratio = 2;
let extreme_levels = 3; // quantos níveis a partir do extremo considerar para absorção
let vwap_on;

// Odinak avançado
let odinak_min_delta_on = 0;
let odinak_min_delta = 0;
let odinak_active_on = 0;
let odinak_active_candles = 5;
let odinak_sort_delta = 0;
let odinak_show_count = 0;
let odinak_show_last = 0;
let odinak_show_bar = 0;
let odinak_gradient_color = 0;
let odinak_highlight_line = 0;
let odinak_alert_confluence = 0;

// Gravação de dados para backteste
let vamod_rec      = 0;    // 0=off 1=on (controlado pelo botão REC)
let assetPrecision = 8;    // precisão de exibição — atualizada pelo metadado "precision" da Binomo

/**
 * Formata um preço numérico para exibição.
 * Exibe os dígitos reais que vieram do WebSocket, sem zeros de padding.
 * String(number) em JS preserva todos os dígitos significativos do float64
 * sem adicionar zeros extras — ex: 641.86728014 → "641.86728014" (8 decimais reais).
 * Não usa toFixed() pois isso adicionaria zeros fictícios.
 */
function fmtPrice(value) {
    if (typeof value !== 'number') return String(value);
    return String(value);
}
let vamod_rec_last_ts = ''; // evita gravar o mesmo tick duas vezes
let vamod_rec_count = 0;    // contador de registros gravados na sessão

/**
 * Grava um snapshot JSON do candle atual no servidor.
 * Chamado uma vez por tick quando vamod_rec === 1.
 */
function vamodSaveSnapshot(snapshot) {
    fetch('/api/save-tick', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(snapshot)
    }).then(r => {
        if (r.ok) {
            vamod_rec_count++;
            const btn = document.getElementById('vamod_rec_btn');
            if (btn) btn.title = '⏺ REC ativo — ' + vamod_rec_count + ' registros gravados';
        }
    }).catch(() => {}); // falha silenciosa — não interrompe o render
}

// ========================================================================
// 2. REFERÊNCIAS DO DOM (Vanilla JS)
// ========================================================================

const canvas = document.getElementById('valx');
const ctx = canvas.getContext('2d');

const $preload = document.querySelector('.preload');
const $pair = document.getElementById('pair');
const $size = document.getElementById('size');
const $divscrol = document.querySelector('.divscrol');
const $period = document.getElementById('period');

// Funções auxiliares para substituir jQuery
function isVisible(el) {
    return el && el.offsetParent !== null;
}

function showElement(el, animation) {
    if (!el) return;
    el.style.display = 'block';
    if (animation === 'fade') {
        el.style.opacity = '0';
        el.style.transition = 'opacity 0.3s';
        requestAnimationFrame(() => { el.style.opacity = '1'; });
    }
}

function hideElement(el, animation) {
    if (!el) return;
    if (animation === 'fade') {
        el.style.opacity = '0';
        el.style.transition = 'opacity 0.3s';
        setTimeout(() => { el.style.display = 'none'; }, 300);
    } else if (animation === 'blind') {
        el.style.transition = 'height 0.3s';
        el.style.overflow = 'hidden';
        el.style.height = el.scrollHeight + 'px';
        requestAnimationFrame(() => {
            el.style.height = '0px';
            setTimeout(() => { el.style.display = 'none'; el.style.height = ''; }, 300);
        });
    } else {
        el.style.display = 'none';
    }
}

function blindToggle(el) {
    if (!el) return;
    if (el.style.display === 'none' || !el.style.display) {
        el.style.display = 'block';
        el.style.height = '0px';
        el.style.overflow = 'hidden';
        el.style.transition = 'height 0.3s';
        requestAnimationFrame(() => {
            el.style.height = el.scrollHeight + 'px';
            setTimeout(() => { el.style.height = ''; el.style.overflow = ''; }, 300);
        });
    } else {
        el.style.transition = 'height 0.3s';
        el.style.overflow = 'hidden';
        el.style.height = el.scrollHeight + 'px';
        requestAnimationFrame(() => {
            el.style.height = '0px';
            setTimeout(() => { el.style.display = 'none'; el.style.height = ''; el.style.overflow = ''; }, 300);
        });
    }
}

function bindOnce(element, eventName, handler, key) {
    const bindingKey = key || eventName;
    if (!element.dataset['vamod' + bindingKey]) {
        element.addEventListener(eventName, handler);
        element.dataset['vamod' + bindingKey] = 'true';
    }
}

// ========================================================================
// 3. FUNÇÕES UTILITÁRIAS
// ========================================================================

function ArrowDraw(context, direction, startX, startY, width, height, color, lineWidth, style) {
    let directionMultiplier;
    if (direction === 'up') directionMultiplier = 1;
    if (direction === 'down') directionMultiplier = -1;

    let fillMode;
    if (style === 'str') fillMode = 1;
    if (style === 'fill') fillMode = 2;

    context.beginPath();
    context.strokeStyle = color;
    context.fillStyle = color;
    context.lineWidth = lineWidth;

    let offsetX, offsetY;
    startX += width / 2;
    context.moveTo(startX, startY);

    offsetX = width / 2;
    offsetY = directionMultiplier * height / 2;
    context.lineTo(startX + offsetX, startY + offsetY);

    offsetX = width / 5;
    offsetY = directionMultiplier * height / 2;
    context.lineTo(startX + offsetX, startY + offsetY);

    offsetX = width / 5;
    offsetY = directionMultiplier * height;
    context.lineTo(startX + offsetX, startY + offsetY);

    offsetX = -width / 5;
    offsetY = directionMultiplier * height;
    context.lineTo(startX + offsetX, startY + offsetY);

    offsetX = -width / 5;
    offsetY = directionMultiplier * height / 2;
    context.lineTo(startX + offsetX, startY + offsetY);

    offsetX = -width / 2;
    offsetY = directionMultiplier * height / 2;
    context.lineTo(startX + offsetX, startY + offsetY);

    context.closePath();
    context.stroke();
    if (fillMode === 2) context.fill();
}

function initModalTabs() {
    bindOnce(document.querySelector('.modal-tabs'), 'click', function (e) {
        const tab = e.target.closest('.modal-tab');
        if (!tab) return;
        document.querySelectorAll('.modal-tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.modal-tab-panel').forEach(p => p.classList.remove('active'));
        tab.classList.add('active');
        const panel = document.getElementById(tab.dataset.tab);
        if (panel) panel.classList.add('active');
    }, 'modalTabs');
}

function openMenuModal() {
    document.getElementById('Menu').classList.add('is-open');
    document.getElementById('modal-overlay').style.display = 'block';
    localStorage.setItem('open_menu', 'true');
    initModalTabs();
    updateArrowSettings();
}

function closeMenuModal() {
    document.getElementById('Menu').classList.remove('is-open');
    document.getElementById('modal-overlay').style.display = 'none';
    localStorage.setItem('open_menu', 'false');
    updateArrowSettings();
}
window.closeMenuModal = closeMenuModal;

function OpenMenu() {
    const btn = document.getElementById('open_menu_btn');
    if (btn) {
        bindOnce(btn, 'click', function () {
            const isOpen = document.getElementById('Menu').classList.contains('is-open');
            if (isOpen) closeMenuModal();
            else openMenuModal();
        }, 'openMenu');
    }

    // Fechar com tecla ESC
    bindOnce(document.documentElement, 'keydown', function (e) {
        if (e.key === 'Escape') closeMenuModal();
    }, 'escClose');

    // Restaurar estado salvo
    if (localStorage.getItem('open_menu') === 'true') {
        openMenuModal();
        return 1;
    } else {
        return 0;
    }
}

function updateArrowSettings() {
    bindOnce(document.getElementById('strelki_check'), 'click', function () {
        if (this.checked) {
            if (localStorage.getItem('open_menu') === 'true') {
                localStorage.setItem('strelki_check', 'true');
                return 1;
            }
        } else {
            document.getElementById('Strelki_On').style.display = 'none';
            localStorage.setItem('strelki_check', 'false');
            return 0;
        }
    }, 'arrowSettings');

    if (localStorage.getItem('open_menu') === 'true') {
        if (localStorage.getItem('strelki_check') === 'true') {
            document.getElementById('strelki_check').setAttribute('checked', 'checked');
            return 1;
        } else {
            return 0;
        }
    } else {
        if (localStorage.getItem('strelki_check') === 'true') {
            document.getElementById('strelki_check').setAttribute('checked', 'checked');
            return 1;
        } else {
            return 0;
        }
    }
}

function handleCheckbox(elementId) {
    bindOnce(document.getElementById(elementId), 'click', function () {
        if (this.checked) {
            localStorage.setItem(elementId, 'true');
            return 1;
        } else {
            localStorage.setItem(elementId, 'false');
            return 0;
        }
    }, elementId);

    if (localStorage.getItem(elementId) === 'true') {
        document.getElementById(elementId).setAttribute('checked', 'checked');
        return 1;
    } else {
        return 0;
    }
}

function setupFontSizes(elementId) {
    bindOnce(document.getElementById(elementId), 'click', function () {
        const fontSelect = document.getElementById('font');
        let selectedOption = fontSelect.options[fontSelect.selectedIndex].value;
        let targetId;

        switch (selectedOption) {
            case '0': targetId = 'vremya_size'; break;
            case '1': targetId = 'max_size'; break;
            case '2': targetId = 'gis_size'; break;
            case '3': targetId = 'ur_gist'; break;
            case '4': targetId = 'ur_str_size'; break;
            case '5': targetId = 'str_min_size'; break;
        }

        if (localStorage.getItem(targetId) >= 1) {
            let savedSize = localStorage.getItem(targetId);
            document.getElementById('font_size').setAttribute('value', savedSize);
        } else {
            document.getElementById('font_size').setAttribute('value', 14);
        }

        font_size = document.getElementById('font_size').value;
        localStorage.setItem(targetId, font_size);
        document.getElementById(elementId).setAttribute('value', font_size);
    }, elementId + 'Font');

    vremya_size = localStorage.getItem('vremya_size') >= 1 ? localStorage.getItem('vremya_size') : 14;
    max_size = localStorage.getItem('max_size') >= 1 ? localStorage.getItem('max_size') : 14;
    gis_size = localStorage.getItem('gis_size') >= 1 ? localStorage.getItem('gis_size') : 14;
    ur_gist = localStorage.getItem('ur_gist') >= 1 ? localStorage.getItem('ur_gist') : 14;
    ur_str_size = localStorage.getItem('ur_str_size') >= 1 ? localStorage.getItem('ur_str_size') : 14;
    str_min_size = localStorage.getItem('str_min_size') >= 1 ? localStorage.getItem('str_min_size') : 14;
}

function setupPatternImage(elementId) {
    bindOnce(document.getElementById(elementId), 'click', function () {
        if (this.checked) {
            localStorage.setItem(elementId, 'true');
            document.body.style.backgroundImage = "url('img/blok_shema_classic.png')";
            return 1;
        } else {
            localStorage.setItem(elementId, 'false');
            document.body.style.backgroundImage = 'none';
            return 0;
        }
    }, elementId + 'Pattern');

    if (localStorage.getItem(elementId) === 'true') {
        document.getElementById(elementId).setAttribute('checked', 'checked');
        document.body.style.backgroundImage = "url('img/blok_shema_classic.png')";
        return 1;
    } else {
        document.body.style.backgroundImage = 'none';
        return 0;
    }
}

function applyBackground(bgValue) {
    const colors = {
        '0': '#21252c', '1': '#000000', '2': '#00008b', '3': '#808080',
        '4': '#686c5e', '5': '#964b00', '6': '#ffd700', '7': '#6DB3F2', '8': 'transparent'
    };
    document.body.style.backgroundColor = colors[bgValue] || '#21252c';
}

// ========================================================================
// 4. MENU DE CONFIGURAÇÕES
// ========================================================================

function Menu() {
    menuopen = OpenMenu();
    color = handleCheckbox('color');
    timer = handleCheckbox('timer');
    max_obj = handleCheckbox('max_obj');
    max_obj_color = handleCheckbox('max_obj_color');
    Strelki_On = updateArrowSettings();
    strelki_procent = handleCheckbox('strelki_procent');
    font_size = setupFontSizes('font_size');
    blok_shema = setupPatternImage('blok_shema');
    odinak = handleCheckbox('odinak');
    okrugl_on = handleCheckbox('okrugl_on');
    onetiksec_on = handleCheckbox('onetiksec_on');
    gorizontal_on = handleCheckbox('gorizontal_on');
    poc = handleCheckbox('poc');
    details = handleCheckbox('fotoprint');
    imbalance_on = handleCheckbox('imbalance_on');
    va_on = handleCheckbox('va_on');
    extreme_on = handleCheckbox('extreme_on');
    vwap_on = handleCheckbox('vwap_on');

    // Footprint — vol spike ratio
    bindOnce(document.getElementById('vol_spike_ratio'), 'change', function () {
        vol_spike_ratio = parseFloat(this.value) || 1.5;
        this.setAttribute('value', vol_spike_ratio);
        localStorage.setItem('vol_spike_ratio', vol_spike_ratio);
        requestAnimationFrame(main.indi);
    }, 'vol_spike_ratio');
    if (localStorage.getItem('vol_spike_ratio') !== null) {
        vol_spike_ratio = parseFloat(localStorage.getItem('vol_spike_ratio')) || 1.5;
        document.getElementById('vol_spike_ratio').value = vol_spike_ratio;
        document.getElementById('vol_spike_ratio').setAttribute('value', vol_spike_ratio);
    }

    // Odinak avançado — checkboxes
    odinak_min_delta_on     = handleCheckbox('odinak_min_delta_on');
    odinak_active_on        = handleCheckbox('odinak_active_on');
    odinak_sort_delta       = handleCheckbox('odinak_sort_delta');
    odinak_show_count       = handleCheckbox('odinak_show_count');
    odinak_show_last        = handleCheckbox('odinak_show_last');
    odinak_show_bar         = handleCheckbox('odinak_show_bar');
    odinak_gradient_color   = handleCheckbox('odinak_gradient_color');
    odinak_highlight_line   = handleCheckbox('odinak_highlight_line');
    odinak_alert_confluence = handleCheckbox('odinak_alert_confluence');

    // Odinak avançado — numéricos
    bindOnce(document.getElementById('odinak_min_delta'), 'change', function () {
        odinak_min_delta = parseInt(this.value) || 0;
        localStorage.setItem('odinak_min_delta', odinak_min_delta);
        requestAnimationFrame(main.indi);
    }, 'odinak_min_delta');
    if (localStorage.getItem('odinak_min_delta') !== null) {
        odinak_min_delta = parseInt(localStorage.getItem('odinak_min_delta')) || 0;
        document.getElementById('odinak_min_delta').value = odinak_min_delta;
    }

    bindOnce(document.getElementById('odinak_active_candles'), 'change', function () {
        odinak_active_candles = parseInt(this.value) || 5;
        localStorage.setItem('odinak_active_candles', odinak_active_candles);
        requestAnimationFrame(main.indi);
    }, 'odinak_active_candles');
    if (localStorage.getItem('odinak_active_candles') !== null) {
        odinak_active_candles = parseInt(localStorage.getItem('odinak_active_candles')) || 5;
        document.getElementById('odinak_active_candles').value = odinak_active_candles;
    }

    bindOnce(document.getElementById('background'), 'change', function () {
        var bgSelect = document.getElementById('background');
        var bgValue = bgSelect.options[bgSelect.selectedIndex].value;
        applyBackground(bgValue);
        localStorage.setItem('background', bgValue);
    }, 'background');

    if (localStorage.getItem('background') > '0') {
        const bgSelect = document.querySelector('#background');
        const savedBg = localStorage.getItem('background');
        applyBackground(savedBg);
        document.getElementById('background').setAttribute('background', savedBg);
        bgSelect.value = savedBg;
    }

    bindOnce(document.getElementById('imbalance_ratio'), 'change', function () {
        imbalance_ratio = parseFloat(this.value);
        this.setAttribute('value', imbalance_ratio);
        localStorage.setItem('imbalance_ratio', imbalance_ratio);
        requestAnimationFrame(main.indi);
    }, 'imbalance_ratio');

    if (localStorage.getItem('imbalance_ratio')) {
        imbalance_ratio = parseFloat(localStorage.getItem('imbalance_ratio'));
        document.getElementById('imbalance_ratio').value = imbalance_ratio;
        document.getElementById('imbalance_ratio').setAttribute('value', imbalance_ratio);
    } else {
        imbalance_ratio = 3;
    }

    bindOnce(document.getElementById('va_ratio'), 'change', function () {
        va_ratio = parseInt(this.value);
        this.setAttribute('value', va_ratio);
        localStorage.setItem('va_ratio', va_ratio);
        requestAnimationFrame(main.indi);
    }, 'va_ratio');

    if (localStorage.getItem('va_ratio')) {
        va_ratio = parseInt(localStorage.getItem('va_ratio'));
        document.getElementById('va_ratio').value = va_ratio;
        document.getElementById('va_ratio').setAttribute('value', va_ratio);
    } else {
        va_ratio = 70;
    }

    bindOnce(document.getElementById('extreme_ratio'), 'change', function () {
        extreme_ratio = parseFloat(this.value);
        this.setAttribute('value', extreme_ratio);
        localStorage.setItem('extreme_ratio', extreme_ratio);
        requestAnimationFrame(main.indi);
    }, 'extreme_ratio');

    if (localStorage.getItem('extreme_ratio')) {
        extreme_ratio = parseFloat(localStorage.getItem('extreme_ratio'));
        document.getElementById('extreme_ratio').value = extreme_ratio;
        document.getElementById('extreme_ratio').setAttribute('value', extreme_ratio);
    } else {
        extreme_ratio = 2;
    }

    bindOnce(document.getElementById('extreme_levels'), 'change', function () {
        extreme_levels = parseInt(this.value) || 3;
        this.setAttribute('value', extreme_levels);
        localStorage.setItem('extreme_levels', extreme_levels);
        requestAnimationFrame(main.indi);
    }, 'extreme_levels');
    if (localStorage.getItem('extreme_levels')) {
        extreme_levels = parseInt(localStorage.getItem('extreme_levels'));
        document.getElementById('extreme_levels').value = extreme_levels;
        document.getElementById('extreme_levels').setAttribute('value', extreme_levels);
    } else {
        extreme_levels = 3;
    }

    bindOnce(document.getElementById('obrez'), 'change', function () {
        obrez = this.value;
        this.setAttribute('value', obrez);
        localStorage.setItem('obrez', obrez);
    }, 'obrez');

    if (isNaN(obrez)) obrez = 0;

    if (localStorage.getItem('obrez') !== document.getElementById('obrez').value) {
        document.getElementById('obrez').value = localStorage.getItem('obrez');
        obrez = localStorage.getItem('obrez');
        if (!obrez) {
            obrez = 0;
            localStorage.setItem('obrez', obrez);
        }
    } else {
        localStorage.setItem('obrez', obrez);
    }

    pair2 = $pair.getAttribute('data-val');

    bindOnce(document.getElementById('okrugl'), 'change', function () {
        okrugl = this.value;
        this.setAttribute('value', okrugl);
        localStorage.setItem('okrugl' + pair2, okrugl);
    }, 'okrugl');

    okr_get_elem = document.getElementById('okrugl').value;
    local_get_elem = localStorage.getItem('okrugl' + pair2);
    if (!local_get_elem) {
        if (okr_get_elem) {
            okrugl = okr_get_elem;
            localStorage.setItem('okrugl' + pair2, okr_get_elem);
        }
    } else {
        okrugl = localStorage.getItem('okrugl' + pair2);
        document.getElementById('okrugl').setAttribute('value', okrugl);
    }

    bindOnce(document.getElementById('gorizontal'), 'change', function () {
        gorizontal = this.value;
        this.setAttribute('value', gorizontal);
        localStorage.setItem('gorizontal' + pair2, gorizontal);
    }, 'gorizontal');

    okr_get_elem = document.getElementById('gorizontal').value;
    local_get_elem = localStorage.getItem('gorizontal' + pair2);
    if (!local_get_elem) {
        if (okr_get_elem) {
            gorizontal = okr_get_elem;
            localStorage.setItem('gorizontal' + pair2, okr_get_elem);
        }
    } else {
        gorizontal = localStorage.getItem('gorizontal' + pair2);
        document.getElementById('gorizontal').setAttribute('value', gorizontal);
    }
}

// ========================================================================
// 5. APLICAÇÃO PRINCIPAL (Classe Sign)
// ========================================================================

const Sign = function () {
    let selectedPrice = 0;
    // P3: mainpocmaxall era inicializado mas nunca lido externamente — removido
    let X_price, Y_price, candleColors, openPrices;
    let open = [];   // P3: era window.open[] (conflito com função nativa do browser)

    let main = this,
        websocket,
        isConnected = false,
        lastBarTime = 0,
        serverErrorCount = 0,
        currentHostname = window.location.hostname,
        mousePosition = { x: 0, y: 0 },
        currentPlatform = 'Binomo',
        lastQuote = 0,
        duplicateCount = 0,
        buyErrorCount = 0,
        sub_bin,
        sub_uid,
        glob_hour,
        glob_min,
        glob_sec;

    let color_text;
    let savedSettings = [];

    // Configurar canvas
    function resizeCanvas() {
        const dpr = window.devicePixelRatio || 1;
        canvas.width = window.innerWidth * dpr;
        canvas.height = window.innerHeight * dpr;
        canvas.style.width = window.innerWidth + 'px';
        canvas.style.height = window.innerHeight + 'px';
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0); // Scale context to match DPR
        
        if (typeof main !== 'undefined' && main.indi) {
            requestAnimationFrame(main.indi);
        }
    }
    resizeCanvas();

    window.addEventListener('resize', resizeCanvas);
    window.addEventListener('orientationchange', resizeCanvas);

    canvas.addEventListener('mousemove', function (event) {
        mousePosition.x = event.pageX;
        mousePosition.y = event.pageY;

        const volumeBarWidth = ((canvas.width / 100) * 15) / 100;
        const chartHeight = canvas.height - ((canvas.height / 100) * 200);

        if (mousePosition.x < (volumeBarWidth * 100) && mousePosition.y < chartHeight) {
            requestAnimationFrame(main.indi);
        }
        if (mousePosition.y > chartHeight) {
            requestAnimationFrame(main.indi);
        }
    });

    this.hitTest = function (area) {
        if (area.hp < mousePosition.y && mousePosition.y < (area.hp + area.hh) && mousePosition.x < area.ww) {
            return true;
        }
        return area.hp < mousePosition.y && mousePosition.y < (area.hp + area.hh) &&
               mousePosition.x > area.wp && mousePosition.x < (area.wp + area.ww);
    };

    this.drawVerticalVolume = function (priceData, maxVolume) {
        let index;
        const dataLength = priceData.length;
        let rowHeight = (canvas.height - ((canvas.height / 100) * 20)) / dataLength;
        let barWidth, volumeScale = maxVolume / 100;
        let volumeBarWidth = ((canvas.width / 100) * 15) / 100;

        if (window.location.hostname.length !== currentHostname.length) return;

        const hitArea = [];
        let cena_gist = 0;
        let maxLength = 0, minLength = 0;

        for (index = 0; index < dataLength; index++) {
            if (priceData[index][0].length > maxLength) maxLength = priceData[index][0].length;
            if (priceData[index][0].length < maxLength) minLength = priceData[index][0].length;
        }

        let vertikal, vertik, temp, temp_2;
        let tim, hour, plus, minut, sec;

        // ── Triângulo zona de compra — zona FIXA no canto inferior esquerdo ──────
        {
            let profileH = canvas.height - ((canvas.height / 100) * 20);
            let triTopY  = profileH * 0.72;
            let triBotY  = profileH;
            let triW     = volumeBarWidth * 150;
            ctx.beginPath();
            ctx.moveTo(0,     triTopY);
            ctx.lineTo(triW,  triTopY);
            ctx.lineTo(0,     triBotY);
            ctx.closePath();
            ctx.fillStyle = 'rgba(0, 220, 80, 0.10)';
            ctx.fill();
        }

        // ── Triângulo zona de venda — zona FIXA no canto superior esquerdo ───────
        // Espelho invertido do triângulo de compra: base no topo, vértice à direita no fundo da base
        {
            let profileH = canvas.height - ((canvas.height / 100) * 20);
            let triTopY  = 0;                  // topo da base = topo do profile
            let triBotY  = profileH * 0.28;   // fundo da base = 28% da altura do profile
            let triW     = volumeBarWidth * 150;

            // Triângulo: (0,triBotY) → (triW,triBotY) → (0,triTopY)
            ctx.beginPath();
            ctx.moveTo(0,     triBotY);  // canto inferior esquerdo da base
            ctx.lineTo(triW,  triBotY);  // vértice à direita
            ctx.lineTo(0,     triTopY);  // canto superior esquerdo da base
            ctx.closePath();
            ctx.fillStyle = 'rgba(220, 50, 50, 0.10)';
            ctx.fill();
        }
        // ─────────────────────────────────────────────────────────────────────────

        for (index = 0; index < dataLength; index++) {
            testgorizont = priceData[index][0].split('.')[1];

            if (gorizontal_on === 1) {
                if (priceData[index][0].length < maxLength) {
                    let padding = '';
                    let diff = maxLength - priceData[index][0].length;
                    if (diff === 1) padding = '0';
                    else if (diff === 2) padding = '00';
                    else if (diff === 3) padding = '000';
                    else if (diff === 4) padding = '0000';
                    else if (diff === 5) padding = '00000';
                    gorizontmini = priceData[index][0].split('.')[1] + padding;
                    if (!(gorizontmini % gorizontal)) {
                        ctx.beginPath();
                        ctx.strokeStyle = 'grey';
                        ctx.moveTo(0, (rowHeight * index + rowHeight / 2));
                        ctx.lineTo((canvas.width / 2), (rowHeight * index + rowHeight / 2));
                        ctx.stroke();
                        if (priceData[index][0] > main.data.data[0].close) ctx.fillStyle = 'rgba(210, 59, 59, 1)';
                        ctx.font = ur_gist + 'px Verdana';
                        ctx.fillText(gorizontmini, ((canvas.width / 2) + 90) - (priceData[index][0].length * 8), (rowHeight * index) + rowHeight / 2 + 5);
                    }
                } else if (priceData[index][0].length > minLength) {
                    if (!(testgorizont % gorizontal)) {
                        ctx.beginPath();
                        ctx.strokeStyle = 'grey';
                        ctx.moveTo(0, (rowHeight * index + rowHeight / 2));
                        ctx.lineTo((canvas.width / 2), (rowHeight * index + rowHeight / 2));
                        ctx.stroke();
                        if (priceData[index][0] > main.data.data[0].close) ctx.fillStyle = 'rgba(210, 59, 59, 1)';
                        ctx.fillStyle = '#fff';
                        ctx.font = ur_gist + 'px Verdana';
                        ctx.fillText(testgorizont, ((canvas.width / 2) + 100) - (priceData[index][0].length * 8), (rowHeight * index) + rowHeight / 2 + 5);
                    }
                }
            }

            if ((priceData[index][1] > 6) && (poc === 1)) {
                if (priceData[index][1] === maxVolume) {
                    ctx.beginPath();
                    ctx.strokeStyle = 'grey';
                    ctx.moveTo(0, (rowHeight * index + rowHeight / 2));
                    ctx.lineTo((canvas.width / 80) * 50, (rowHeight * index + rowHeight / 2));
                    ctx.stroke();
                    ctx.fillStyle = 'rgba(0, 33, 56, 0.61)';
                    ctx.fillRect(((canvas.width / 100) * 25) - (priceData[index][0].length * 8), (rowHeight * index + (rowHeight / 2)) - 25, String(priceData[index][0]).length * 10, 20);
                    ctx.fillStyle = 'rgba(210, 59, 59, 1)';
                    if (priceData[index][0] <= main.data.data[0].close) ctx.fillStyle = 'rgba(86, 176, 104, 1)';
                    ctx.fillRect(((canvas.width / 100) * 22) - (priceData[index][0].length * 8), (rowHeight * index + (rowHeight / 2)) - 25, String(priceData[index][1]).length * 10, 20);
                    ctx.fillStyle = '#fff';
                    ctx.font = ur_gist + 'px Verdana';
                    ctx.fillText(priceData[index][0], ((canvas.width / 100) * 25) - (priceData[index][0].length * 8), (rowHeight * index + rowHeight / 2) - 10);
                    ctx.fillText(maxVolume, ((canvas.width / 100) * 22) - (priceData[index][0].length * 8), (rowHeight * index + rowHeight / 2) - 10);
                }
            }

            barWidth = priceData[index][1];

            // REGRA ÚNICA: preço > close = VERMELHO (vendedor/resistência), preço <= close = VERDE (comprador/suporte)
            ctx.fillStyle = '#d75c48';
            if (priceData[index][0] <= main.data.data[0].close) ctx.fillStyle = '#53a15f';
            if (color === 1) {
                if (priceData[index][0] <= main.data.data[0].close) {
                    if (priceData[index][1] >= 5 && priceData[index][1] < 8) ctx.fillStyle = '#42804b';
                    else if (priceData[index][1] >= 8 && priceData[index][1] < 10) ctx.fillStyle = '#315e38';
                    else if (priceData[index][1] >= 10) ctx.fillStyle = '#203d24';
                } else {
                    if (priceData[index][1] >= 5 && priceData[index][1] < 8) ctx.fillStyle = '#bf3e2a';
                    else if (priceData[index][1] >= 8 && priceData[index][1] < 10) ctx.fillStyle = '#963121';
                    else if (priceData[index][1] >= 10) ctx.fillStyle = '#6e2418';
                }
            }

            if (priceData[index][1] == 1) ctx.fillStyle = '#ffffff';

            ctx.fillRect(0, rowHeight * index, (barWidth / volumeScale) * volumeBarWidth, rowHeight - (rowHeight / 100));

            // Volume, delta buy/sell e preco absoluto permanentes a direita de cada barra
            const barEndX = (barWidth / volumeScale) * volumeBarWidth;
            const priceAbs = parseFloat(priceData[index][0]).toString();
            const buyV  = priceData[index][2] || 0;
            const sellV = priceData[index][3] || 0;
            const delta = buyV - sellV;
            const dStr  = (delta >= 0 ? '+' : '') + delta;
            ctx.fillStyle = delta > 0
                ? 'rgba(58,253,96,0.75)'
                : delta < 0
                    ? 'rgba(245,67,67,0.75)'
                    : 'rgba(255,255,255,0.55)';
            ctx.font = '9px Verdana';
            ctx.fillText(priceData[index][1] + ' ' + dStr + '  ' + priceAbs, barEndX + 4, rowHeight * index + rowHeight * 0.72);

            if (priceData[index][0] === main.data.data[0].close) {
                cena_gist = (rowHeight * index);
                ctx.beginPath();
                ctx.strokeStyle = '#49bde8';
                ctx.moveTo(0, rowHeight * index);
                ctx.lineTo((canvas.width / 100) * 30, rowHeight * index);
                ctx.stroke();
                ctx.fillStyle = '#49bde8';
                ctx.font = gis_size + 'px Verdana';
                vertikal = (canvas.height / 2 - 100);
                vertik = Math.round(rowHeight * index);
                if (vertik > vertikal) { temp = -15; temp_2 = -45; }
                else { temp = 14; temp_2 = 60; }
                tim = new Date();
                hour = tim.getHours();
                if (timer === 1) {
                    plus = (currentPlatform === 'Binomo') ? 1 : 0;
                    minut = plus + tim.getMinutes();
                    sec = 60 - glob_sec + plus;
                } else {
                    plus = 0;
                    minut = tim.getMinutes();
                    sec = glob_sec - plus;
                }
                if (minut > 59) { minut = 0; hour = hour + plus; }
                if (hour < 10) hour = '0' + hour;
                if (minut < 10) minut = '0' + minut;
                if (sec < 10) sec = ':' + '0' + sec;
                else if (sec < 0) sec = 0;
                // P1: comparação numérica — sec pode ser string após concatenação ':0'+sec
                let secNum = parseInt(sec) || 0;
                if (timer === 1) {
                    if (secNum <= 45 && secNum > 35) ctx.fillStyle = '#ffff00';
                    if (secNum <= 35 && secNum > 30) ctx.fillStyle = '#ff0000';
                } else {
                    if (secNum >= 15 && secNum < 25) ctx.fillStyle = '#ffff00';
                    if (secNum >= 25 && secNum < 30) ctx.fillStyle = '#ff0000';
                }
                ctx.fillText(priceData[index][0], ((canvas.width / 100) * 20) - (priceData[index][0].length * 8), (rowHeight * index) + temp);
            }

            hitArea.hp = rowHeight * index;
            hitArea.hh = rowHeight - (rowHeight / 100);
            hitArea.ww = volumeBarWidth * 100;

            if (main.hitTest(hitArea) || (selectedPrice === priceData[index][0])) {
                ctx.fillStyle = 'rgba(0, 33, 56, 0.61)';
                ctx.fillRect(((canvas.width / 100) * 15.2), (rowHeight * index + (rowHeight / 2)), String(priceData[index][0]).length * 10, 20);
                ctx.fillStyle = 'rgba(210, 59, 59, 1)';
                if (priceData[index][0] <= main.data.data[0].close) ctx.fillStyle = 'rgba(86, 176, 104, 1)';
                ctx.fillRect(((canvas.width / 100) * 15.2), (rowHeight * index + (rowHeight / 2)) - 20, String(priceData[index][1]).length * 20, 20);
                ctx.beginPath();
                ctx.strokeStyle = '#fff';
                ctx.moveTo(0, rowHeight * index + (rowHeight / 2));
                ctx.lineTo((canvas.width / 100) * 15.2, rowHeight * index + (rowHeight / 2));
                ctx.stroke();
                ctx.fillStyle = '#fff';
                ctx.font = gis_size + 'px Verdana';
                if (odinak > 0) selectedPrice = priceData[index][0];
                const hoverPriceAbs = parseFloat(priceData[index][0]).toString();
                ctx.fillText(hoverPriceAbs, ((canvas.width / 100) * 15.5), (rowHeight * index + (rowHeight / 2)) + 14);
                ctx.fillText(priceData[index][1], ((canvas.width / 100) * 15.5), (rowHeight * index + (rowHeight / 2)) - 5);
            }

            let middleIndex = (dataLength - 1) / 2;
            if (index === Math.round(middleIndex)) {
                ctx.beginPath();
                ctx.lineWidth = 4;
                ctx.strokeStyle = '#ffe000';
                ctx.moveTo(0, rowHeight * index + ((Number.isInteger((dataLength - 1) / 2)) ? rowHeight / 2 : rowHeight - rowHeight));
                ctx.lineTo((canvas.width) / 100 * 30.2, rowHeight * index + ((Number.isInteger((dataLength - 1) / 2)) ? rowHeight / 2 : rowHeight - rowHeight));
                ctx.stroke();
                ctx.lineWidth = 1; // P2: reset para padrão (era 2, afetava draws seguintes)
            }
        }
    };

    this.drawCandles = function (candleData) {
        let index;
        candleColors = [];
        X_price = [];
        Y_price = [];
        openPrices = [];

        if (window.location.hostname.length !== currentHostname.length) return;

        let periodValue = $period.value;
        let maxTicks = 0;

        for (index = 0; index < periodValue; index++) {
            if (!candleData[index].tick) break;
            if (candleData[index].tick.length > maxTicks) maxTicks = candleData[index].tick.length;
        }

        const tickScale = maxTicks / 100;
        const candleWidth = (canvas.width - 120) / periodValue;
        const tickHeight = ((canvas.height / 100) * 20) / 100;

        let dataticks = 0, hour, minute, clockStr;
        let plus;

        for (index = 0; index < periodValue; index++) {
            if (!candleData[index].tick) break;
            if (candleData[index].tick) dataticks = candleData[index].tick.length;
            openPrices[index] = candleData[index].open;

            if (candleData[index].close < candleData[index].open) {
                ctx.fillStyle = '#d75c48';
                candleColors[index] = 'red';
            } else if (candleData[index].close > candleData[index].open) {
                ctx.fillStyle = '#53a15f';
                candleColors[index] = 'green';
            } else {
                ctx.fillStyle = '#808080';
                candleColors[index] = 'grey';
            }

            ctx.fillRect(candleWidth * ((periodValue - 1) - index), canvas.height, candleWidth - (candleWidth / 100), 0 - (tickHeight * (dataticks / tickScale)));

            ctx.fillStyle = '#fff';
            ctx.font = vremya_size + 'px Verdana';

            let candleTime = new Date(candleData[index].time * 1000);
            hour = candleTime.getHours();

            let sec_0;
            if (currentPlatform === 'Binomo') { plus = 1; sec_0 = 59; }
            else { plus = 0; sec_0 = 60; }

            if (timer === 1) {
                minute = (candleTime.getMinutes() + plus);
                if (index < 1) {
                    clockStr = sec_0 - glob_sec + plus;
                    if (clockStr < -1) clockStr = 59;
                    if (clockStr < -2) clockStr = 58;
                    if (clockStr < 10) clockStr = '0' + clockStr;
                } else {
                    clockStr = '';
                    ctx.font = vremya_size + 'px Verdana';
                }
                if (minute < 10) minute = '0' + minute;
                if (minute > 59) { minute = '00'; hour = (parseInt(hour) + 1); }
                if (hour < 10) hour = '0' + hour; // P3: era '0'+plus (exibia hora errada)
                if (clockStr > 59) clockStr = '00';
                // P1: comparação numérica
                let csNum1 = parseInt(clockStr) || 0;
                if (csNum1 <= 45 && csNum1 > 35) ctx.fillStyle = '#ffff00';
                if (csNum1 <= 35 && csNum1 > 30) ctx.fillStyle = '#ff0000';
            } else {
                minute = (candleTime.getMinutes() + plus);
                if (index < 1) {
                    clockStr = glob_sec - plus;
                    if (clockStr < 10) clockStr = '0' + clockStr;
                } else {
                    clockStr = '';
                    ctx.font = vremya_size + 'px Verdana';
                }
                if (minute < 10) minute = '0' + minute;
                if (minute > 59) { minute = '00'; hour = (parseInt(hour) + plus); }
                if (hour < 10) hour = '0' + hour;
                if (clockStr > 59) clockStr = '00';
                // P1: comparação numérica
                let csNum2 = parseInt(clockStr) || 0;
                if (csNum2 >= 15 && csNum2 < 25) ctx.fillStyle = '#ffff00';
                if (csNum2 >= 25 && csNum2 < 30) ctx.fillStyle = '#ff0000';
            }

            if (index < 1) {
                clockStr = ':' + clockStr;
                if (timer !== 1) minute = minute - 1;
            }

            ctx.fillText(hour + ':' + minute + clockStr, candleWidth * ((periodValue - 1) - index), canvas.height - (tickHeight * (dataticks / tickScale)) - 10);

            X_price[index] = candleWidth * ((periodValue - 1) - index);
            Y_price[index] = canvas.height - (tickHeight * (dataticks / tickScale));
            dataticks = 0;
        }
    };

    this.drawHorizontalVolume = function (data) {
        if (window.location.hostname.length !== currentHostname.length) return;

        let rash_up = 0, price = 0, totalTicks = 0, ticksmax = 0;
        let avgdelta = 0, cumulativedelta = 0, all_cd_info = [];

        let arrowDirection, tickScale, dataticks, raplength;
        let convertedData = [], rapconverted, rateandpoc = [], candlesdata = [], hitArea = [];

        let periodValue = $period.value;

        // Inicializar contadores de ticks zero
        let zeroticksell = Array.from({length: 51}, () => ({ total: 0, b: 0, s: 0 }));

        for (let j = 0; j < periodValue; j++) {
            if (!data[j].tick) break;
            dataticks = data[j].tick.length;
            if (dataticks > ticksmax) ticksmax = dataticks;

            // === AGREGAÇÃO ADAPTATIVA DE NÍVEIS ===
            // Para Z-CRYPTO IDX com precision=10, cada tick é único (200-300 níveis/min).
            // Profile fica ilegível. Solução: agregar ticks em buckets baseados na
            // amplitude real da barra (high - low).
            //
            // Estratégia:
            // 1. Calcular amplitude da barra (spread entre high e low)
            // 2. Definir tamanho de bucket para ~15-25 níveis visíveis
            // 3. Arredondar cada tick para o bucket mais próximo
            // 4. Somar volumes dos ticks no mesmo bucket
            
            // Encontrar high e low da barra atual
            let tickPrices = data[j].tick.map(t => t.close);
            let barHigh = Math.max(...tickPrices);
            let barLow = Math.min(...tickPrices);
            let amplitude = barHigh - barLow;
            
            // Evitar divisão por zero para barras planas
            if (amplitude === 0) amplitude = barHigh * 0.0001; // 0.01% do preço
            
            // Definir tamanho do bucket para ter ~20 níveis
            const TARGET_LEVELS = 20;
            let bucketSize = amplitude / TARGET_LEVELS;
            
            // Arredondar bucketSize para um valor "limpo" (potência de 10 próxima)
            let magnitude = Math.pow(10, Math.floor(Math.log10(bucketSize)));
            bucketSize = Math.ceil(bucketSize / magnitude) * magnitude;
            
            convertedData = {};
            // Calcula quantas casas decimais tem o bucketSize para arredondar corretamente
            // Ex: bucketSize=0.000001 → decimalPlaces=6 → arredonda a 6 casas
            const bsStr = bucketSize.toExponential();
            const bsExp = parseInt(bsStr.split('e')[1] || '0');
            const decimalPlaces = Math.max(0, -bsExp + 1);

            for (let i = 0; i < dataticks; i++) {
                // Arredondar preço para o bucket mais próximo
                let rawPrice = data[j].tick[i].close;
                // Arredondamento preciso usando decimalPlaces para evitar erros de float
                // ex: Math.round(641.86728014 / 0.000001) * 0.000001 = 641.8672799999999
                let bucketNum = parseFloat((Math.round(rawPrice / bucketSize) * bucketSize).toFixed(decimalPlaces));
                // Chave = String() do número — sem zeros extras, igual ao que fmtPrice() retorna
                let bucketKey = String(bucketNum);

                // Agregar volumes no mesmo bucket
                if (!convertedData[bucketKey]) convertedData[bucketKey] = 1;
                else convertedData[bucketKey]++;
            }

            rateandpoc = [];
            for (const p in convertedData) rateandpoc.push([p, convertedData[p]]);

            // Ordenação nativa O(n log n) — substitui selection sort O(n²)
            rapconverted = rateandpoc
                .filter(item => Number(item[0]) > 0)
                .sort((a, b) => Number(b[0]) - Number(a[0]));
            candlesdata.push(rapconverted);
            
            // DEBUG: primeira barra — log completo para diagnóstico do footprint
            if (j === 0) {
                console.log('[Profile Agregação j=0]', {
                    dataticks,
                    ticksmax,
                    tickScale,
                    barHigh, barLow,
                    amplitude: amplitude.toExponential(4),
                    bucketSize: bucketSize.toExponential(4),
                    decimalPlaces,
                    niveis_agregados: rapconverted.length,
                    primeiros_3_buckets: rapconverted.slice(0, 3).map(r => r[0] + ':' + r[1]),
                    candleRowHeight_estimado: ((data[j].tick.length / (dataticks/100)) * (((canvas?.height||400) / 100) * 20) / 100) / (rapconverted.length || 1)
                });
            }
        }

        let qntcandles = candlesdata.length;
        tickScale = ticksmax / 100;
        const candleWidth = (canvas.width - 120) / periodValue;
        let rowHeight = ((canvas.height / 100) * 20) / 100;

        let candleLow = 0, candleHigh = 0, max_p_find = 0;
        let candleRowHeight = 0, candleWidthCalc = 0, candleClose = 0;

        let difpoc, difprice, pocnextmax, pricenextmax, pricemax, pricemaxx;
        let pocmax, pocmaxx, lengthmax;
        let ticksofsell, ticksofbuy, negticksell, negticksbuy, zerocountbuy;
        let buymaxall, sellmaxall, ticks, delta, buyticks, sellticks;
        let odList = []; // Odinak list — acessível fora do bloco i===qntcandles-1
        let ladderbuyverify, laddersellverify;
        let pocprevmax2, pricenextmax2, middle, colorstyle;
        let lentghzero, zeroSellCount, buyarrow, sellarrow, indecisionarrow, ia;
        let po_up, procent_rassh, rash_down, arrow_down_x, arrow_down_y;
        let x, y;

        let color_trend = [], arrow_trend = [], color_poc = [], arrow_poc = [];
        let color_rate = [], arrow_rate = [], color_density = [], arrow_density = [];
        let color_maxx = [], arrow_maxx = [], color_candle = [], arrow_candle = [];
        let pocmaxall = [], tick_color = [];

        let color_buy = "", color_sell = 'rgba(210, 59, 59, 1)';
        let color_indecision = 'rgba(255,255,255, 1)', color_default = "";
        let tickszero = [];

        // Pré-calcula o VOL de cada candle e a média para destacar candles acima da média
        let candleVols = [];
        for (let i = 0; i < qntcandles; i++) {
            let vol = 0;
            for (let j = 0; j < candlesdata[i].length; j++) vol += candlesdata[i][j][1];
            candleVols[i] = vol;
        }
        let avgVol = qntcandles > 0 ? candleVols.reduce((a, b) => a + b, 0) / qntcandles : 0;

        for (let i = 0; i < qntcandles; i++) {
            // P3: 'teste = []' era variável órfã nunca lida — removida
            let qnticks = candlesdata[i].length;
            if (qnticks === 0) continue; // Skip candles sem níveis de preço
            
            candleRowHeight = ((data[i].tick.length / tickScale) * rowHeight) / qnticks;
            
            // DEBUG: altura das barras após agregação
            if (i === 0) {
                console.log('[drawHorizontalVolume i=0]', {
                    qnticks,
                    'tick.length': data[i].tick.length,
                    candleRowHeight: candleRowHeight.toFixed(4) + 'px',
                    candleClose,
                    candleHigh: candlesdata[i][0]?.[0],
                    candleLow: candlesdata[i][qnticks-1]?.[0],
                    details,
                    poc_on: poc
                });
            }
            // Usar o tick mais antigo como close de referência para classificação Buy/Sell.
            // tick[0] é o mais recente (inserido por unshift), o último elemento é o mais antigo.
            // Para a vela atual (i===0) usamos o close real (último tick recebido = tick[0]).
            // Para velas fechadas usamos o close definitivo (tick[0], que já não muda).
            // IMPORTANTE: Não arredondar — preservar TODAS as casas decimais da Binomo
            candleClose = data[i].tick[0].close;
            
            // DEBUG: Log da precisão do close para verificar se temos 9+ decimais
            if (i === 1 && Math.random() < 0.05) {
                const closeStr = String(candleClose);
                const decimals = closeStr.includes('.') ? closeStr.split('.')[1].length : 0;
                console.log('[candleClose Precision]', {
                    value: candleClose,
                    string: closeStr,
                    decimals: decimals,
                    toPrecision16: candleClose.toPrecision(16)
                });
            }

            open[i] = openPrices[i]; // 'open' agora declarado como let no topo de Sign()
            candleHigh = candlesdata[i][0][0];
            candleLow = candlesdata[i][qnticks - 1][0];

            pocnextmax = 0; pricenextmax = 0;
            pocprevmax2 = 0; pricenextmax2 = 0;
            pocmax = 0; pocmaxx = 0;
            pricemax = 0; pricemaxx = 0;
            ticksofsell = 0; ticksofbuy = 0;
            negticksell = 0; negticksbuy = 0;
            zerocountbuy = 0;
            buymaxall = 0; sellmaxall = 0;
            zeroSellCount = 0;
            ticks = 0; delta = 0;
            buyticks = 0; sellticks = 0;
            ladderbuyverify = false; laddersellverify = false;

            if (qntcandles > 1) {
                let nextIndex = i > 0 ? (i === qntcandles - 1 ? i : (i + 1)) : (i + 1);
                let nextlength = candlesdata[nextIndex].length;
                for (let length = 0; length < nextlength; length++) {
                    if (candlesdata[nextIndex][length][1] >= pocnextmax) {
                        pocnextmax = candlesdata[nextIndex][length][1];
                        pricenextmax = candlesdata[nextIndex][length][0];
                    }
                }
            }

            if (qntcandles > 1) {
                if (i <= 1) {
                    let prevIndex = i > 0 ? (i === 1 ? (i - 1) : (i + 1)) : (i + 1);
                    let prevlength = candlesdata[prevIndex].length;
                    for (let length = 0; length < prevlength; length++) {
                        if (candlesdata[prevIndex][length][1] >= pocprevmax2) {
                            pocprevmax2 = candlesdata[prevIndex][length][1];
                            pricenextmax2 = candlesdata[prevIndex][length][0];
                        }
                    }
                }
            }

            for (let j = 0; j < qnticks; j++) {
                if (candlesdata[i][j][1] > pocmaxx) {
                    pocmaxx = candlesdata[i][j][1];
                    pricemaxx = candlesdata[i][j][0];
                    lengthmax = j;
                }
                if (i === 0) {
                    let color_tickszerp = '#3afd60';
                    if (candlesdata[i][j][0] <= candleClose) color_tickszerp = '#f54343';
                    // [0]=preço [1]=vol [2]=lastCandle [3]=cor [4]=count [5]=lastSeen
                    tickszero[j] = [candlesdata[i][j][0], candlesdata[i][j][1], 0, color_tickszerp, 0, 0];
                }
            }

            pocmaxall[i] = [pricemaxx, lengthmax];

            // [FASE 2] Value Area
            if (va_on === 1) {
                let totalCandleVolume = 0;
                for (let j = 0; j < qnticks; j++) {
                    totalCandleVolume += candlesdata[i][j][1];
                }
                
                let targetVolume = totalCandleVolume * (va_ratio / 100);
                let vaVolume = candlesdata[i][lengthmax][1];
                let upperIndex = lengthmax;
                let lowerIndex = lengthmax;
                
                while (vaVolume < targetVolume) {
                    let upVol = (upperIndex > 0) ? candlesdata[i][upperIndex - 1][1] : -1;
                    let downVol = (lowerIndex < qnticks - 1) ? candlesdata[i][lowerIndex + 1][1] : -1;
                    
                    if (upVol === -1 && downVol === -1) break;
                    
                    if (upVol >= downVol) {
                        upperIndex--;
                        vaVolume += upVol;
                    } else {
                        lowerIndex++;
                        vaVolume += downVol;
                    }
                }
                
                // Desenhar o fundo da Value Area (retângulo translúcido azul)
                let yVA_top = canvas.height - (candleRowHeight * (qnticks - upperIndex));
                let yVA_bottom = canvas.height - (candleRowHeight * (qnticks - lowerIndex)) + candleRowHeight;
                
                ctx.fillStyle = 'rgba(73, 189, 232, 0.12)'; // Azul institucional bem suave
                ctx.fillRect(candleWidth * ((periodValue - 1) - i), yVA_top, candleWidth - (candleWidth / 100), yVA_bottom - yVA_top);
            }

            // [OF-2] Pre-calcula quais niveis sao imbalance para detectar stacks
            const isImbalance = new Array(qnticks).fill(false);
            if (imbalance_on === 1 && qnticks > 2) {
                for (let n = 0; n < qnticks; n++) {
                    let prevV = candlesdata[i][n === 0 ? 0 : n - 1][1];
                    let currV = candlesdata[i][n][1];
                    let nextV = candlesdata[i][n === qnticks - 1 ? n : n + 1][1];
                    if (currV >= 15 && currV >= prevV * imbalance_ratio && currV >= nextV * imbalance_ratio) {
                        isImbalance[n] = true;
                    }
                }
            }

            for (let length = qnticks - 1; length >= 0; length--) {
                if (candlesdata[i][length][1] - candlesdata[i][length === 0 ? length : length - 1][1] > 0 && candlesdata[i][length][0] < candleClose) negticksbuy++;
                if (candlesdata[i][length][0] < candleClose) {
                    // Fix P3: era "x - x >= 0" (sempre true). Agora compara com nível adjacente.
                    let diffBuy = length === 0 ? 0 : candlesdata[i][length][1] - candlesdata[i][length - 1][1];
                    if (diffBuy >= 0 && negticksbuy <= 0) {
                        if (diffBuy <= 30) {
                            if (zerocountbuy === 0) {
                                ticksofbuy++;
                                if (ticksofbuy > 2) ladderbuyverify = true;
                                if (diffBuy === 0) zerocountbuy++;
                            }
                        }
                    }
                }
            }

            for (let length = 0; length < qnticks; length++) {
                // DEBUG: primeiro nível da primeira vela
                if (i === 0 && length === 0) {
                    console.log('[drawHorizontalVolume] Loop de níveis - primeiro nível:', {
                        qnticks: qnticks,
                        price: candlesdata[i][0][0],
                        vol: candlesdata[i][0][1],
                        pocmaxx: pocmaxx
                    });
                }

                if (length > 0) {
                    if (candlesdata[i][length][1] - candlesdata[i][length - 1][1] < 0 && candlesdata[i][length][0] > candleClose) negticksell++;
                    if (candlesdata[i][length][0] <= candleClose) {
                    } else {
                        // Fix P3: era "x - x >= 0" (sempre true). Agora compara com nível adjacente.
                        let diffSell = candlesdata[i][length][1] - candlesdata[i][length - 1][1];
                        if (diffSell >= 0 && negticksell <= 0) {
                            if (diffSell <= 30) {
                                if (zeroSellCount === 0) {
                                    ticksofsell++;
                                    if (ticksofsell > 2) laddersellverify = true;
                                    if (diffSell === 0) zeroSellCount++;
                                }
                            }
                        }
                    }
                }

                if (candlesdata[i][length][1] >= pocmax) {
                    pocmax = candlesdata[i][length][1];
                    totalTicks = qnticks;
                    max_p_find = length;
                    pricemax = candlesdata[i][length][0];
                    // REGRA ÚNICA: POC acima do close = vermelho (vendedor), abaixo/igual = verde (comprador)
                    if (Number(pricemax) > candleClose) color_text = '#d75c48';
                    else color_text = '#008f1d';
                }

                // Contadores de tick/buy/sell/delta acumulam sempre (fix P1 v0.0.3.5).
                ticks += 1;
                // REGRA ÚNICA: preço > close = SELL (vendedor/resistência), preço <= close = BUY (comprador/suporte)
                if (candlesdata[i][length][0] > candleClose) {
                    // SELL — preço acima do close
                    buymaxall += 0;
                    sellmaxall += candlesdata[i][length][1];
                    sellticks += 1;
                    tick_color[length] = 'red';
                } else {
                    // BUY — preço igual ou abaixo do close
                    buymaxall += candlesdata[i][length][1];
                    buyticks += 1;
                    tick_color[length] = 'green';
                }
                delta = buymaxall - sellmaxall;

                // REGRA ÚNICA: preço > close = VERMELHO (vendedor), preço <= close = VERDE (comprador)
                ctx.fillStyle = '#930000';
                if (candlesdata[i][length][0] <= candleClose) ctx.fillStyle = '#005811';
                if (color === 1) {
                    if (candlesdata[i][length][0] <= candleClose) {
                        if (candlesdata[i][length][1] >= 6) ctx.fillStyle = '#002908';
                        if (candlesdata[i][length][1] >= 4 && candlesdata[i][length][1] < 6) ctx.fillStyle = '#0a4500';
                    } else {
                        if (candlesdata[i][length][1] >= 6) ctx.fillStyle = '#2e0000';
                        if (candlesdata[i][length][1] >= 4 && candlesdata[i][length][1] < 6) ctx.fillStyle = '#610000';
                    }
                    if (candlesdata[i][length][1] == 1) ctx.fillStyle = '#ffffff';
                }

                if (candlesdata[i][length][1] == 1) ctx.fillStyle = '#ffffff';

                candleWidthCalc = (candleWidth / 100) * (candlesdata[i][length][1] / (pocmaxx / 100));
                
                // DEBUG: primeira barra da primeira vela
                if (i === 0 && length === 0) {
                    const barY = canvas.height - (candleRowHeight * (qnticks - length));
                    const barHeight = candleRowHeight - (candleRowHeight / 100);
                    console.log('[fillRect] Desenhando primeira barra horizontal:', {
                        x: candleWidth * ((periodValue - 1) - i),
                        y: barY,
                        width: candleWidthCalc - ((candleWidthCalc / 100) * 10),
                        height: barHeight,
                        fillStyle: ctx.fillStyle,
                        candleWidth, candleWidthCalc, candleRowHeight, qnticks, length,
                        canvas_height: canvas.height,
                        y_fora_canvas: barY < 0 || barY > canvas.height,
                        height_negativa: barHeight <= 0
                    });
                }
                
                ctx.fillRect(candleWidth * ((periodValue - 1) - i), canvas.height - (candleRowHeight * (qnticks - length)), candleWidthCalc - ((candleWidthCalc / 100) * 10), candleRowHeight - (candleRowHeight / 100));

                // [OF-1] Buy/Sell por celula — mostra buyVol e sellVol dentro de cada nivel
                if (details === 1 && candleRowHeight >= 8) {
                    const levelVol  = candlesdata[i][length][1];
                    const isBuyLvl  = tick_color[length] === 'green';
                    const lvBuy     = isBuyLvl ? levelVol : 0;
                    const lvSell    = isBuyLvl ? 0 : levelVol;
                    const cellX     = candleWidth * ((periodValue - 1) - i);
                    const cellY     = canvas.height - (candleRowHeight * (qnticks - length));
                    const cellW     = candleWidthCalc - ((candleWidthCalc / 100) * 10);
                    ctx.font        = 'bold 8px Verdana';
                    // Buy (verde) a esquerda da celula
                    ctx.fillStyle   = 'rgba(58,253,96,0.90)';
                    ctx.fillText(lvBuy, cellX + 2, cellY + candleRowHeight * 0.65);
                    // Sell (vermelho) a direita da celula
                    ctx.fillStyle   = 'rgba(245,67,67,0.90)';
                    const sellLabel = String(lvSell);
                    ctx.fillText(sellLabel, cellX + cellW - (sellLabel.length * 5) - 2, cellY + candleRowHeight * 0.65);
                    // Destaque de borda se delta do nivel for forte (|buy - sell| >= 5)
                    const lvDelta = lvBuy - lvSell;
                    if (Math.abs(lvDelta) >= 5) {
                        ctx.strokeStyle = lvDelta > 0 ? 'rgba(58,253,96,0.6)' : 'rgba(245,67,67,0.6)';
                        ctx.lineWidth   = 1.5;
                        ctx.strokeRect(cellX, cellY, cellW, candleRowHeight - (candleRowHeight / 100));
                        ctx.lineWidth   = 1;
                    }
                }

                // [FASE 1 + OF-2] Imbalances individuais e Stacked Imbalances
                if (imbalance_on === 1 && isImbalance[length]) {
                    // Contar quantos consecutivos incluindo este nivel
                    let stackCount = 0;
                    for (let s = length; s >= 0 && isImbalance[s]; s--) stackCount++;
                    for (let s = length + 1; s < qnticks && isImbalance[s]; s++) stackCount++;

                    const isStacked = stackCount >= imbalance_stack_min;
                    const bx = candleWidth * ((periodValue - 1) - i);
                    const by = canvas.height - (candleRowHeight * (qnticks - length));
                    const bw = candleWidthCalc - ((candleWidthCalc / 100) * 10);
                    const bh = candleRowHeight - (candleRowHeight / 100);

                    if (isStacked) {
                        // Stacked: borda laranja grossa + label com tamanho da faixa
                        ctx.strokeStyle = '#ff6600';
                        ctx.lineWidth   = 3;
                        ctx.strokeRect(bx, by, bw, bh);
                        ctx.lineWidth   = 1;
                        ctx.font        = 'bold 7px Verdana';
                        ctx.fillStyle   = '#ff6600';
                        ctx.fillText(stackCount + 'S', bx + bw - 14, by + 8);
                    } else {
                        // Imbalance individual: borda amarela fina (comportamento anterior)
                        ctx.strokeStyle = '#ffff00';
                        ctx.lineWidth   = 2;
                        ctx.strokeRect(bx, by, bw, bh);
                        ctx.lineWidth   = 1;
                    }
                }

                hitArea.hp = canvas.height - (candleRowHeight * (qnticks - length));
                hitArea.hh = candleRowHeight;
                hitArea.wp = candleWidth * ((periodValue - 1) - i);
                hitArea.ww = candleWidthCalc - ((candleWidthCalc / 100) * 10);
                
                // [FASE 3] Absorção de Extremidade — versão melhorada
                // Condições: N níveis a partir do extremo + delta confirmatório + média histórica
                if (extreme_on === 1 && qnticks > 2) {
                    // Apenas calcular uma vez (no primeiro length do candle)
                    if (length === 0) {
                        let totalCandleVolume = 0;
                        for (let j = 0; j < qnticks; j++) totalCandleVolume += candlesdata[i][j][1];

                        // Média interna da vela (adaptativa ao número de níveis)
                        const internalAvg = (totalCandleVolume / qnticks) || 1;

                        // Média histórica de volumes entre candles (mais robusta)
                        // candleVols está no escopo externo do loop
                        const histAvg = candleVols.length > 1
                            ? candleVols.slice(1).reduce((a, b) => a + b, 0) / (candleVols.length - 1)
                            : internalAvg;

                        // Volume mínimo adaptativo: 2% do volume histórico médio (mínimo 5)
                        const minVol = Math.max(5, Math.round(histAvg * 0.02));

                        // === TOP ABSORPTION ===
                        // Somar os N níveis do topo
                        const topN = Math.min(extreme_levels, qnticks);
                        let topNVol = 0;
                        for (let n = 0; n < topN; n++) topNVol += candlesdata[i][n][1];
                        const topAvgN = topNVol / topN;

                        // Confirmação de delta: absorção real no topo tem delta NEGATIVO
                        // (mais vendedores do que compradores puxando o preço de volta)
                        const deltaConfirmsTop = delta <= 0;

                        if (topAvgN >= (internalAvg * extreme_ratio)
                            && topNVol >= minVol
                            && deltaConfirmsTop) {
                            const intensity = Math.min(topAvgN / (internalAvg * extreme_ratio), 2);
                            const alpha = Math.min(0.5 + intensity * 0.3, 1.0).toFixed(2);
                            const cx = (candleWidth * ((periodValue - 1) - i)) + (candleWidth / 2);
                            // OF-3: distinguir ABSORCAO vs AGRESSAO no topo
                            // Absorcao: preco recuou do topo (close <= high - 10% da amplitude)
                            // Agressao: preco ficou proximo do topo (close > high - 10% da amplitude)
                            const amp10 = (Number(candleHigh) - Number(candleLow)) * 0.10;
                            const isTopAbsorption = candleClose <= (Number(candleHigh) - amp10);
                            if (isTopAbsorption) {
                                // ABSORCAO — vermelho (barrou a subida, preco voltou)
                                ctx.fillStyle = `rgba(255,${Math.round(50 * (2 - intensity))},50,${alpha})`;
                                ctx.font = 'bolder 20px Verdana';
                                ctx.fillText('\u2b4d', cx - 10, hitArea.hp - 10);
                                ctx.font = 'bold 9px Verdana';
                                ctx.fillStyle = '#ff9999';
                                ctx.fillText('ABS', cx - 10, hitArea.hp - 26);
                            } else {
                                // AGRESSAO — laranja (empurrou para cima, preco ficou no topo)
                                ctx.fillStyle = `rgba(255,165,0,${alpha})`;
                                ctx.font = 'bolder 20px Verdana';
                                ctx.fillText('\u2b4d', cx - 10, hitArea.hp - 10);
                                ctx.font = 'bold 9px Verdana';
                                ctx.fillStyle = '#ffaa44';
                                ctx.fillText('AGR', cx - 10, hitArea.hp - 26);
                            }
                        }

                        // === BOTTOM ABSORPTION ===
                        // Somar os N níveis do fundo
                        const botN = Math.min(extreme_levels, qnticks);
                        let botNVol = 0;
                        for (let n = 0; n < botN; n++) botNVol += candlesdata[i][qnticks - 1 - n][1];
                        const botAvgN = botNVol / botN;

                        // Confirmação de delta: absorção real no fundo tem delta POSITIVO
                        // (mais compradores absorvendo a pressão vendedora)
                        const deltaConfirmsBot = delta >= 0;

                        if (botAvgN >= (internalAvg * extreme_ratio)
                            && botNVol >= minVol
                            && deltaConfirmsBot) {
                            const intensity = Math.min(botAvgN / (internalAvg * extreme_ratio), 2);
                            const alpha = Math.min(0.5 + intensity * 0.3, 1.0).toFixed(2);
                            const cx = (candleWidth * ((periodValue - 1) - i)) + (candleWidth / 2);
                            // OF-3: distinguir ABSORCAO vs AGRESSAO no fundo
                            // Absorcao: preco subiu do fundo (close >= low + 10% da amplitude)
                            // Agressao: preco ficou proximo do fundo (close < low + 10% da amplitude)
                            const amp10b = (Number(candleHigh) - Number(candleLow)) * 0.10;
                            const isBotAbsorption = candleClose >= (Number(candleLow) + amp10b);
                            if (isBotAbsorption) {
                                // ABSORCAO — verde (barrou a queda, preco voltou)
                                ctx.fillStyle = `rgba(50,${Math.round(200 + 55 * Math.min(intensity, 1))},50,${alpha})`;
                                ctx.font = 'bolder 20px Verdana';
                                ctx.fillText('\u2b4f', cx - 10, hitArea.hp + hitArea.hh + 20);
                                ctx.font = 'bold 9px Verdana';
                                ctx.fillStyle = '#99ff99';
                                ctx.fillText('ABS', cx - 10, hitArea.hp + hitArea.hh + 34);
                            } else {
                                // AGRESSAO — laranja (empurrou para baixo, preco ficou no fundo)
                                ctx.fillStyle = `rgba(255,165,0,${alpha})`;
                                ctx.font = 'bolder 20px Verdana';
                                ctx.fillText('\u2b4f', cx - 10, hitArea.hp + hitArea.hh + 20);
                                ctx.font = 'bold 9px Verdana';
                                ctx.fillStyle = '#ffaa44';
                                ctx.fillText('AGR', cx - 10, hitArea.hp + hitArea.hh + 34);
                            }
                        }
                    }
                }

                if (main.hitTest(hitArea) || (selectedPrice === candlesdata[i][length][0])) {
                    const priceStr = candlesdata[i][length][0];
                    ctx.fillStyle = 'rgba(0, 33, 56, 0.61)';
                    ctx.fillRect((candleWidth * ((periodValue - 1) - i)) + hitArea.ww - 1, hitArea.hp + (hitArea.hh / 2) - 20, priceStr.slice(obrez).length * 10, 20);
                    ctx.fillStyle = 'rgba(210, 59, 59, 1)';
                    if (candlesdata[i][length][0] <= candleClose) ctx.fillStyle = 'rgba(86, 176, 104, 1)';
                    ctx.fillRect((candleWidth * ((periodValue - 1) - i)) + hitArea.ww - 1, hitArea.hp + (hitArea.hh / 2) - 40, String(candlesdata[i][length][1]).length * 15, 20);
                    ctx.beginPath();
                    ctx.strokeStyle = '#fff';
                    ctx.moveTo(hitArea.wp, hitArea.hp + (candleRowHeight / 2));
                    ctx.lineTo(hitArea.wp + hitArea.ww, hitArea.hp + (candleRowHeight / 2));
                    ctx.stroke();
                    ctx.fillStyle = '#fff';
                    ctx.font = '14px Verdana';
                    if (odinak > 0) selectedPrice = priceStr;
                    ctx.fillText(priceStr.slice(obrez), (candleWidth * ((periodValue - 1) - i)) + hitArea.ww, hitArea.hp + (hitArea.hh / 2) - 5);
                    ctx.fillText(candlesdata[i][length][1], (candleWidth * ((periodValue - 1) - i)) + hitArea.ww, hitArea.hp + (hitArea.hh / 2) - 25);
                }

                let div = (qnticks - 1) / 2;
                if (length === Math.round(div)) {
                    ctx.beginPath();
                    ctx.strokeStyle = '#ffe000';
                    ctx.moveTo(hitArea.wp, hitArea.hp + ((Number.isInteger((qnticks - 1) / 2)) ? candleRowHeight / 2 : candleRowHeight - candleRowHeight));
                    ctx.lineTo(hitArea.wp + hitArea.ww, hitArea.hp + ((Number.isInteger((qnticks - 1) / 2)) ? candleRowHeight / 2 : candleRowHeight - candleRowHeight));
                    ctx.stroke();
                }

                // Processar contadores de ticks zero
                for (let z = 0; z <= 20; z++) {
                    if (tickszero[z] !== undefined) {
                        if (tickszero[z][0] === candlesdata[i][length][0]) {
                            zeroticksell[z].total += candlesdata[i][length][1];
                            if (tick_color[length] === 'red') zeroticksell[z].s -= candlesdata[i][length][1];
                            if (tick_color[length] === 'green') zeroticksell[z].b += candlesdata[i][length][1];
                            // Só conta 1x por vela (evita contar múltiplos levels)
                            if (tickszero[z][2] !== i) {
                                tickszero[z][4] += 1;          // count de velas distintas
                            }
                            tickszero[z][2] = i;               // última vela onde apareceu
                            tickszero[z][5] = i;               // lastSeen (índice)
                        }
                    }
                }
            }

            ia = 0;
            if (i === (qntcandles - 1)) {
                ctx.font = 'bolder 14px Verdana';

                // --- Montar lista de entradas Odinak ---
                odList = [];
                for (let z = 0; z <= 10; z++) {
                    if (!tickszero[z]) continue;
                    let varTotal = zeroticksell[z].total;
                    if (varTotal <= 0) continue;
                    if (tickszero[z][2] <= 0) continue;

                    let buyVal  = zeroticksell[z].b;
                    let sellVal = zeroticksell[z].s;
                    let delta_  = buyVal + sellVal;
                    let count_  = tickszero[z][4];
                    let lastS_  = tickszero[z][5]; // índice da última vela

                    // Filtro: delta mínimo
                    if (odinak_min_delta_on === 1 && Math.abs(delta_) < odinak_min_delta) continue;
                    // Filtro: nível ativo nas últimas N velas
                    if (odinak_active_on === 1 && lastS_ > odinak_active_candles) continue;

                    odList.push({ price: tickszero[z][0], buyVal, sellVal, delta: delta_, count: count_, lastSeen: lastS_, color: tickszero[z][3] });
                }

                // Ordenação
                if (odinak_sort_delta === 1) {
                    odList.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
                }

                // --- Delta máx para barra de intensidade ---
                let maxAbsDelta = 1;
                if (odinak_show_bar === 1) {
                    for (let e of odList) if (Math.abs(e.delta) > maxAbsDelta) maxAbsDelta = Math.abs(e.delta);
                }

                // --- Destaque de linhas no footprint (odinak_highlight_line) ---
                if (odinak_highlight_line === 1) {
                    for (let e of odList) {
                        if (Math.abs(e.delta) < 3) continue; // só níveis relevantes
                        // Encontrar posição Y do nível no footprint da vela i=0
                        for (let lv = 0; lv < candlesdata[0].length; lv++) {
                            if (candlesdata[0][lv][0] === e.price) {
                                let lineY = canvas.height - (candleRowHeight * (candlesdata[0].length - lv));
                                ctx.beginPath();
                                ctx.strokeStyle = e.delta < 0 ? 'rgba(245,67,67,0.45)' : 'rgba(58,253,96,0.45)';
                                ctx.lineWidth = 1;
                                ctx.setLineDash([3, 4]);
                                ctx.moveTo(0, lineY);
                                ctx.lineTo(canvas.width - 120, lineY);
                                ctx.stroke();
                                ctx.setLineDash([]);
                                ctx.lineWidth = 1;
                                break;
                            }
                        }
                    }
                }

                // --- Alerta de confluência ---
                if (odinak_alert_confluence === 1 && odList.length > 0) {
                    let currentClose = +data[0].tick[0].close;
                    for (let e of odList) {
                        let lvPrice = parseFloat(e.price);
                        let dist = Math.abs(currentClose - lvPrice) / (lvPrice || 1);
                        if (dist < 0.0005 && Math.abs(e.delta) >= 3) { // dentro de 0.05%
                            ctx.font = 'bolder 12px Verdana';
                            ctx.fillStyle = e.delta < 0 ? '#f54343' : '#3afd60';
                            ctx.fillText('⚠ Confluência ' + e.price.slice(obrez), canvas.width - 290, 22);
                            break;
                        }
                    }
                }

                // --- Desenhar painel — visual 2026 estilo Chinese Terminal ---
                if (odList.length === 0) return;

                const ROW_H   = 18;
                const COL_ROW = 14;
                const PAD_X   = 10;
                const PAD_TOP = 8;
                const HEADER  = 20;
                const DATA_FONT = '11px monospace'; // fonte única usada em medição E render

                // === Medir colunas com a fonte exata, antes de qualquer save/restore ===
                ctx.save();
                ctx.font = DATA_FONT;

                // Maior preço da lista
                let maxPriceW = 20;
                for (const e of odList) {
                    const w = ctx.measureText(e.price.slice(obrez)).width;
                    if (w > maxPriceW) maxPriceW = w;
                }
                // Maior valor de BUY (pode ser 1-3 dígitos)
                let maxBuyW = ctx.measureText('00').width;
                for (const e of odList) {
                    const w = ctx.measureText(String(e.buyVal)).width;
                    if (w > maxBuyW) maxBuyW = w;
                }
                // Maior valor de SELL (pode ser -1 a -99)
                let maxSellW = ctx.measureText('-00').width;
                for (const e of odList) {
                    const w = ctx.measureText(String(e.sellVal)).width;
                    if (w > maxSellW) maxSellW = w;
                }
                // Maior valor de Delta (pode ser +99 a -99)
                let maxDeltaW = ctx.measureText('+00').width;
                for (const e of odList) {
                    const dStr = (e.delta > 0 ? '+' : '') + e.delta;
                    const w = ctx.measureText(dStr).width;
                    if (w > maxDeltaW) maxDeltaW = w;
                }
                ctx.restore();

                const GAP = 10; // espaço entre colunas
                const COL_PRICE = 0;
                const COL_B   = COL_PRICE + maxPriceW + GAP;
                const COL_S   = COL_B     + maxBuyW   + GAP;
                const COL_D   = COL_S     + maxSellW  + GAP;
                const COL_BAR = COL_D     + maxDeltaW + GAP + 8; // +8 para o badge padding
                const PANEL_W = PAD_X + COL_BAR + 50;

                const panelX = canvas.width - 120 - PANEL_W - 4; // âncora direita: antes do painel de velas
                const panelY0 = 50;          // abaixo da barra de controles
                const panelH  = PAD_TOP + HEADER + COL_ROW + odList.length * ROW_H + 6;

                // === FUNDO glassmorphism ===
                ctx.save();

                // Sombra suave
                ctx.shadowColor = 'rgba(99,179,237,0.18)';
                ctx.shadowBlur  = 18;
                ctx.fillStyle   = 'rgba(6,10,22,0.82)';
                ctx.beginPath();
                ctx.roundRect(panelX, panelY0, PANEL_W, panelH, 8);
                ctx.fill();
                ctx.shadowBlur = 0;

                // Borda neon superior (gradiente azul→roxo)
                const grad = ctx.createLinearGradient(panelX, panelY0, panelX + PANEL_W, panelY0);
                grad.addColorStop(0,   'rgba(99,179,237,0.7)');
                grad.addColorStop(0.5, 'rgba(139,92,246,0.7)');
                grad.addColorStop(1,   'rgba(99,179,237,0.7)');
                ctx.strokeStyle = grad;
                ctx.lineWidth   = 1.5;
                ctx.beginPath();
                ctx.roundRect(panelX, panelY0, PANEL_W, panelH, 8);
                ctx.stroke();

                // Linha brilhante no topo
                ctx.strokeStyle = 'rgba(99,179,237,0.9)';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(panelX + 8, panelY0 + 1);
                ctx.lineTo(panelX + PANEL_W - 8, panelY0 + 1);
                ctx.stroke();

                // === HEADER ===
                const hdrY = panelY0 + PAD_TOP;

                // Ícone radar pulsante (círculo)
                ctx.fillStyle = '#3afd60';
                ctx.beginPath();
                ctx.arc(panelX + PAD_X + 5, hdrY + 6, 4, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = 'rgba(58,253,96,0.25)';
                ctx.beginPath();
                ctx.arc(panelX + PAD_X + 5, hdrY + 6, 7, 0, Math.PI * 2);
                ctx.fill();

                ctx.fillStyle = '#a0c4ff';
                ctx.font = 'bold 10px "Segoe UI", Arial';
                ctx.fillText('ODINAK  ORDER FLOW', panelX + PAD_X + 16, hdrY + 10);

                // Contador de níveis (badge topo direito)
                ctx.fillStyle = 'rgba(99,179,237,0.15)';
                ctx.beginPath();
                ctx.roundRect(panelX + PANEL_W - 28, hdrY + 1, 22, 14, 4);
                ctx.fill();
                ctx.fillStyle = '#63b3ed';
                ctx.font = 'bold 9px "Segoe UI", Arial';
                ctx.fillText(odList.length + ' nv', panelX + PANEL_W - 26, hdrY + 11);

                // Badge de tendência — delta cumulativo de todos os níveis
                const cumDelta = odList.reduce((acc, e) => acc + e.delta, 0);
                const trendStr = (cumDelta > 0 ? '↑ +' : '↓ ') + cumDelta;
                const trendColor = cumDelta > 0 ? '#3afd60' : '#f54343';
                ctx.font = 'bold 9px "Segoe UI", Arial';
                ctx.fillStyle = trendColor;
                ctx.fillText(trendStr, panelX + PAD_X + 16 + ctx.measureText('ODINAK  ORDER FLOW').width + 8, hdrY + 10);

                // Linha separadora do header
                const sepY = hdrY + HEADER;
                const sepGrad = ctx.createLinearGradient(panelX + 4, sepY, panelX + PANEL_W - 4, sepY);
                sepGrad.addColorStop(0,   'rgba(99,179,237,0)');
                sepGrad.addColorStop(0.3, 'rgba(99,179,237,0.4)');
                sepGrad.addColorStop(0.7, 'rgba(139,92,246,0.4)');
                sepGrad.addColorStop(1,   'rgba(139,92,246,0)');
                ctx.strokeStyle = sepGrad;
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(panelX + 4, sepY);
                ctx.lineTo(panelX + PANEL_W - 4, sepY);
                ctx.stroke();

                // === COLUNAS HEADER (mini labels) ===
                // Fundo sutil atrás das labels de coluna
                ctx.fillStyle = 'rgba(99,179,237,0.05)';
                ctx.fillRect(panelX + 2, sepY + 2, PANEL_W - 4, COL_ROW);

                ctx.fillStyle = 'rgba(148,163,184,0.75)';
                ctx.font = 'bold 8px "Segoe UI", Arial';
                const colLabelY = sepY + COL_ROW - 3;
                ctx.fillText('PRICE',  panelX + PAD_X + COL_PRICE, colLabelY);
                ctx.fillText('BUY',    panelX + PAD_X + COL_B,     colLabelY);
                ctx.fillText('SELL',   panelX + PAD_X + COL_S,     colLabelY);
                ctx.fillText('Δ',      panelX + PAD_X + COL_D,     colLabelY);
                if (odinak_show_count === 1 || odinak_show_last === 1) {
                    ctx.fillText('INF', panelX + PAD_X + COL_BAR, colLabelY);
                }

                // Linha fina separando labels de dados
                ctx.strokeStyle = 'rgba(99,179,237,0.18)';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(panelX + 4, sepY + COL_ROW + 2);
                ctx.lineTo(panelX + PANEL_W - 4, sepY + COL_ROW + 2);
                ctx.stroke();

                // === LINHAS DE DADOS ===
                const dataY0 = sepY + COL_ROW + 6;

                for (let idx = 0; idx < odList.length; idx++) {
                    const e  = odList[idx];
                    const ry = dataY0 + idx * ROW_H;

                    // Cor base
                    let isBear = e.delta < 0;
                    let intensity = odinak_gradient_color === 1
                        ? Math.min(Math.abs(e.delta) / maxAbsDelta, 1)
                        : 1;
                    // Fade por idade: lastSeen=1 → alpha 1.0 | lastSeen=5+ → alpha 0.4
                    // Nível recente = cor viva. Nível velho = cor apagada.
                    const ageAlpha = Math.max(0.4, 1.0 - (e.lastSeen - 1) * 0.15);
                    let rowColor = isBear
                        ? `rgba(245,${Math.round(67  + 60*(1-intensity))},67,${ageAlpha})`
                        : `rgba(${Math.round(30*(1-intensity))},${Math.round(200 + 53*intensity)},${Math.round(60*(1-intensity))},${ageAlpha})`;

                    // Fundo alternado nas linhas
                    if (idx % 2 === 0) {
                        ctx.fillStyle = 'rgba(255,255,255,0.03)';
                        ctx.fillRect(panelX + 2, ry - ROW_H + 5, PANEL_W - 4, ROW_H);
                    }

                    // Barra de intensidade (faixa esquerda)
                    if (odinak_show_bar === 1) {
                        let barW = Math.round((PANEL_W - 4) * 0.85 * (Math.abs(e.delta) / maxAbsDelta));
                        ctx.fillStyle = isBear ? 'rgba(245,67,67,0.08)' : 'rgba(58,253,96,0.08)';
                        ctx.fillRect(panelX + 2, ry - ROW_H + 5, barW, ROW_H);
                    }

                    // Highlight linha ativa (se o preço atual está próximo)
                    let lvPrice = parseFloat(e.price);
                    let currentClose2 = data[0] && data[0].tick && data[0].tick[0] ? +data[0].tick[0].close : 0;
                    let isNear = currentClose2 > 0 && Math.abs(currentClose2 - lvPrice) / (lvPrice || 1) < 0.0005;
                    if (isNear) {
                        ctx.fillStyle = isBear ? 'rgba(245,67,67,0.12)' : 'rgba(58,253,96,0.12)';
                        ctx.fillRect(panelX + 2, ry - ROW_H + 5, PANEL_W - 4, ROW_H);
                        // Borda esquerda de destaque
                        ctx.fillStyle = rowColor;
                        ctx.fillRect(panelX + 2, ry - ROW_H + 5, 2, ROW_H);
                    }

                    const textY = ry - 3;

                    // PREÇO — mesma fonte DATA_FONT usada na medição
                    ctx.fillStyle = rowColor;
                    ctx.font = DATA_FONT;
                    ctx.fillText(e.price.slice(obrez), panelX + PAD_X + COL_PRICE, textY);

                    // BUY/SELL — mini barra de proporção visual
                    const totalVS  = Math.abs(e.buyVal) + Math.abs(e.sellVal);
                    const buyRatio = totalVS > 0 ? Math.abs(e.buyVal) / totalVS : 0.5;
                    const barX     = panelX + PAD_X + COL_B;
                    const barW     = maxBuyW + GAP + maxSellW; // ocupa espaço das duas colunas
                    const buyBarW  = Math.round(barW * buyRatio);
                    const sellBarW = barW - buyBarW;
                    const barTop   = ry - ROW_H + 7;
                    const barH     = ROW_H - 6;
                    // fundo escuro
                    ctx.fillStyle = 'rgba(255,255,255,0.06)';
                    ctx.fillRect(barX, barTop, barW, barH);
                    // segmento BUY (verde)
                    ctx.fillStyle = 'rgba(58,253,96,0.55)';
                    ctx.fillRect(barX, barTop, buyBarW, barH);
                    // segmento SELL (vermelho)
                    ctx.fillStyle = 'rgba(245,67,67,0.55)';
                    ctx.fillRect(barX + buyBarW, barTop, sellBarW, barH);
                    // percentual BUY sobre a barra (ex: "73%")
                    ctx.fillStyle = '#ffffff';
                    ctx.font = 'bold 8px "Segoe UI", Arial';
                    ctx.fillText(Math.round(buyRatio * 100) + '%', barX + 2, textY - 1);

                    // DELTA — badge colorido
                    ctx.font = DATA_FONT;
                    let dStr   = (e.delta > 0 ? '+' : '') + e.delta;
                    let dMeasW = ctx.measureText(dStr).width + 8;
                    ctx.fillStyle = isBear ? 'rgba(245,67,67,0.22)' : 'rgba(58,253,96,0.22)';
                    ctx.beginPath();
                    ctx.roundRect(panelX + PAD_X + COL_D - 2, ry - ROW_H + 6, dMeasW, ROW_H - 2, 3);
                    ctx.fill();
                    ctx.fillStyle = rowColor;
                    ctx.font = DATA_FONT;
                    ctx.fillText(dStr, panelX + PAD_X + COL_D + 2, textY);

                    // BADGES opcionais (count x / lastSeen v)
                    let bx = panelX + PAD_X + COL_BAR;
                    if (odinak_show_count === 1 && e.count > 0) {
                        ctx.fillStyle = 'rgba(99,179,237,0.18)';
                        ctx.beginPath();
                        ctx.roundRect(bx, ry - ROW_H + 6, 22, ROW_H - 2, 3);
                        ctx.fill();
                        ctx.fillStyle = '#63b3ed';
                        ctx.font = 'bold 9px "Segoe UI", Arial';
                        ctx.fillText('x' + e.count, bx + 3, textY - 1);
                        bx += 26;
                    }
                    if (odinak_show_last === 1) {
                        ctx.fillStyle = 'rgba(148,163,184,0.15)';
                        ctx.beginPath();
                        ctx.roundRect(bx, ry - ROW_H + 6, 22, ROW_H - 2, 3);
                        ctx.fill();
                        ctx.fillStyle = '#94a3b8';
                        ctx.font = 'bold 9px "Segoe UI", Arial';
                        ctx.fillText(e.lastSeen + 'v', bx + 3, textY - 1);
                    }
                }

                // Linha de preço atual flutuante — referência visual dentro do painel
                const currentClose2 = data[0]?.tick?.[0]?.close;
                if (currentClose2 && odList.length >= 2) {
                    const topPrice    = parseFloat(odList[0].price);
                    const bottomPrice = parseFloat(odList[odList.length - 1].price);
                    const priceRange  = topPrice - bottomPrice;
                    if (priceRange > 0) {
                        const ratio  = (topPrice - currentClose2) / priceRange;
                        const clampR = Math.max(0, Math.min(1, ratio));
                        const lineY  = dataY0 + clampR * (odList.length * ROW_H);
                        // Linha pontilhada branca
                        ctx.strokeStyle = 'rgba(255,255,255,0.55)';
                        ctx.lineWidth   = 1;
                        ctx.setLineDash([2, 3]);
                        ctx.beginPath();
                        ctx.moveTo(panelX + 4,           lineY);
                        ctx.lineTo(panelX + PANEL_W - 4, lineY);
                        ctx.stroke();
                        ctx.setLineDash([]);
                        // Triângulo indicador à esquerda
                        ctx.fillStyle = 'rgba(255,255,255,0.75)';
                        ctx.beginPath();
                        ctx.moveTo(panelX + 4,  lineY - 4);
                        ctx.lineTo(panelX + 4,  lineY + 4);
                        ctx.lineTo(panelX + 11, lineY);
                        ctx.closePath();
                        ctx.fill();
                    }
                }

                // Borda inferior sutil
                ctx.strokeStyle = 'rgba(99,179,237,0.15)';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(panelX + 8, panelY0 + panelH - 1);
                ctx.lineTo(panelX + PANEL_W - 8, panelY0 + panelH - 1);
                ctx.stroke();

                ctx.restore();
            }

            avgdelta += delta > 0 ? delta : delta * -1;
            // cumulativedelta é calculado no final para seguir a ordem cronológica

            // === GRAVAÇÃO PARA BACKTESTE (vela i=0 = mais recente) ===
            if (vamod_rec === 1 && i === 0 && data[0] && data[0].tick && data[0].tick[0]) {
                const ts = data[0].tick[0].provider_time || data[0].tick[0].created_at || '';
                if (ts !== vamod_rec_last_ts) {
                    vamod_rec_last_ts = ts;
                    const snap = {
                        ts,
                        pair:       $pair.getAttribute('data-val'),
                        tf:         $size.value,
                        close:      data[0].tick[0].close,
                        open:       data[0].open,
                        high:       +candleHigh,
                        low:        +candleLow,
                        poc_price:  +pricemaxx,
                        poc_vol:    pocmaxx,
                        total_vol:  candleVols[0] || 0,
                        delta,
                        buy_vol:    buymaxall,
                        sell_vol:   sellmaxall,
                        ticks,
                        // Odinak levels snapshot
                        odinak: odList ? odList.map(e => ({
                            price:   e.price,
                            buy:     e.buyVal,
                            sell:    e.sellVal,
                            delta:   e.delta,
                            count:   e.count,
                            last:    e.lastSeen
                        })) : []
                    };
                    vamodSaveSnapshot(snap);
                }
            }

            x = X_price[i];
            y = Y_price[i];
            difpoc = pocmax - pocnextmax;

            if (i <= 1) {
                buyarrow = "⭡";
                sellarrow = "⭣";
                indecisionarrow = "⭥";

                let p1 = +pricemax;
                let p2 = +pricenextmax2;
                
                if (p1 === 0 || p2 === 0) {
                    difprice = p1 === 0 ? 0 : p1; // Fallback behavior for initial state
                } else {
                    let decimals = Math.max(
                        (p1.toString().split('.')[1] || '').length,
                        (p2.toString().split('.')[1] || '').length
                    );
                    let multiplier = Math.pow(10, decimals);
                    let points1 = Math.round(p1 * multiplier);
                    let points2 = Math.round(p2 * multiplier);
                    
                    switch (i) {
                        case 0: difprice = points1 - points2; break;
                        case 1: difprice = points2 - points1; break;
                    }
                }

                // Cores de tendência
                switch (true) {
                    case qntcandles === 1:
                        color_trend[i] = 'rgb(155,159,155)';
                        arrow_trend[i] = indecisionarrow;
                        arrow_rate[i] = indecisionarrow;
                        break;
                    case difprice > 0:
                        color_trend[i] = 'rgba(86, 176, 104, 1)';
                        arrow_trend[i] = buyarrow;
                        arrow_rate[i] = buyarrow;
                        if (difprice <= 3) color_rate[i] = 'rgb(4,246,255)';
                        else if (difprice > 3) color_rate[i] = 'rgb(255,224,0)';
                        break;
                    case difprice < 0:
                        color_trend[i] = 'rgba(210, 59, 59, 1)';
                        arrow_trend[i] = sellarrow;
                        arrow_rate[i] = sellarrow;
                        if (difprice >= -3) color_rate[i] = 'rgb(4,246,255)';
                        else if (difprice < -3) color_rate[i] = 'rgb(255,224,0)';
                        break;
                    case difprice === 0:
                        color_trend[i] = 'rgb(255,255,255)';
                        color_rate[i] = 'rgb(255,255,255)';
                        arrow_trend[i] = indecisionarrow;
                        arrow_rate[i] = indecisionarrow;
                        break;
                }

                // Cores POC
                switch (true) {
                    case qntcandles === 1:
                        color_poc[i] = 'rgb(155,159,155)';
                        arrow_poc[i] = indecisionarrow;
                        break;
                    case difpoc > 0:
                        if (difpoc <= 3) {
                            if (color_trend[i] === 'rgba(86, 176, 104, 1)') arrow_poc[i] = buyarrow;
                            else if (color_trend[i] === 'rgba(210, 59, 59, 1)') arrow_poc[i] = sellarrow;
                            else arrow_poc[i] = indecisionarrow;
                            color_poc[i] = 'rgb(4,246,255)';
                        } else if (difpoc > 3) {
                            if (color_trend[i] === 'rgba(86, 176, 104, 1)') arrow_poc[i] = buyarrow;
                            else if (color_trend[i] === 'rgba(210, 59, 59, 1)') arrow_poc[i] = sellarrow;
                            else arrow_poc[i] = indecisionarrow;
                            color_poc[i] = 'rgb(255,224,0)';
                        }
                        break;
                    case difpoc < 0:
                        color_poc[i] = 'rgb(155,159,155)';
                        arrow_poc[i] = indecisionarrow;
                        break;
                    case difpoc === 0:
                        color_poc[i] = 'rgb(255,255,255)';
                        arrow_poc[i] = indecisionarrow;
                        break;
                    default:
                        color_poc[i] = 'rgb(155,159,155)';
                        break;
                }

                // Cores de densidade
                switch (true) {
                    case qntcandles === 1:
                        color_density[i] = 'rgb(155,159,155)';
                        arrow_density[i] = indecisionarrow;
                        break;
                    case ladderbuyverify === true && laddersellverify === true:
                        color_density[i] = 'rgb(255,224,0)';
                        arrow_density[i] = indecisionarrow;
                        break;
                    case ladderbuyverify === true && color_trend[i] === 'rgba(210, 59, 59, 1)':
                        arrow_density[i] = buyarrow;
                        color_density[i] = 'rgb(255,224,0)';
                        break;
                    case laddersellverify === true && color_trend[i] === 'rgba(86, 176, 104, 1)':
                        arrow_density[i] = sellarrow;
                        color_density[i] = 'rgb(255,224,0)';
                        break;
                    case ladderbuyverify === true && color_trend[i] === 'rgba(86, 176, 104, 1)':
                        arrow_density[i] = buyarrow;
                        color_density[i] = 'rgb(4,246,255)';
                        break;
                    case laddersellverify === true && color_trend[i] === 'rgba(210, 59, 59, 1)':
                        arrow_density[i] = sellarrow;
                        color_density[i] = 'rgb(4,246,255)';
                        break;
                    case ladderbuyverify === true && color_trend[i] === 'rgb(255,255,255)':
                        arrow_density[i] = buyarrow;
                        color_density[i] = 'rgba(255,255,255)';
                        break;
                    case laddersellverify === true && color_trend[i] === 'rgb(255,255,255)':
                        arrow_density[i] = sellarrow;
                        color_density[i] = 'rgba(255,255,255)';
                        break;
                    default:
                        color_density[i] = 'rgb(155,159,155)';
                        arrow_density[i] = indecisionarrow;
                        break;
                }

                // Cores máximo
                middle = (qnticks / 2) - 0.5;
                switch (true) {
                    case qntcandles === 1:
                        color_maxx[i] = 'rgb(155,159,155)';
                        arrow_maxx[i] = indecisionarrow;
                        break;
                    case lengthmax > middle && color_trend[i] === 'rgba(210, 59, 59, 1)':
                        arrow_maxx[i] = buyarrow;
                        color_maxx[i] = 'rgb(255,224,0)';
                        break;
                    case lengthmax < middle && color_trend[i] === 'rgba(86, 176, 104, 1)':
                        arrow_maxx[i] = sellarrow;
                        color_maxx[i] = 'rgb(255,224,0)';
                        break;
                    case lengthmax > middle && color_trend[i] === 'rgba(86, 176, 104, 1)':
                        arrow_maxx[i] = buyarrow;
                        color_maxx[i] = 'rgb(4,246,255)';
                        break;
                    case lengthmax < middle && color_trend[i] === 'rgba(210, 59, 59, 1)':
                        arrow_maxx[i] = sellarrow;
                        color_maxx[i] = 'rgb(4,246,255)';
                        break;
                    case lengthmax > middle && color_trend[i] === 'rgb(255,255,255)':
                        arrow_maxx[i] = buyarrow;
                        color_maxx[i] = 'rgb(255,255,255)';
                        break;
                    case lengthmax < middle && color_trend[i] === 'rgb(255,255,255)':
                        arrow_maxx[i] = sellarrow;
                        color_maxx[i] = 'rgb(255,255,255)';
                        break;
                    case lengthmax === middle:
                        arrow_maxx[i] = indecisionarrow;
                        color_maxx[i] = 'rgb(255,255,255)';
                        break;
                }

                // Cores vela
                switch (true) {
                    case qntcandles === 1:
                        color_candle[i] = 'rgb(155,159,155)';
                        arrow_candle[i] = indecisionarrow;
                        break;
                    case candleColors[i] === 'green' && color_trend[i] === 'rgba(210, 59, 59, 1)':
                        arrow_candle[i] = buyarrow;
                        color_candle[i] = 'rgb(255,224,0)';
                        break;
                    case candleColors[i] === 'red' && color_trend[i] === 'rgba(86, 176, 104, 1)':
                        arrow_candle[i] = sellarrow;
                        color_candle[i] = 'rgb(255,224,0)';
                        break;
                    case candleColors[i] === 'green' && color_trend[i] === 'rgba(86, 176, 104, 1)':
                        arrow_candle[i] = buyarrow;
                        color_candle[i] = 'rgb(4,246,255)';
                        break;
                    case candleColors[i] === 'red' && color_trend[i] === 'rgba(210, 59, 59, 1)':
                        arrow_candle[i] = sellarrow;
                        color_candle[i] = 'rgb(4,246,255)';
                        break;
                    case candleColors[i] === 'green' && color_trend[i] === 'rgb(255,255,255)':
                        arrow_candle[i] = buyarrow;
                        color_candle[i] = 'rgb(255,225,255)';
                        break;
                    case candleColors[i] === 'red' && color_trend[i] === 'rgb(255,255,255)':
                        arrow_candle[i] = sellarrow;
                        color_candle[i] = 'rgb(255,225,255)';
                        break;
                    case candleColors[i] === 'grey' && color_trend[i] === 'rgb(255,225,255)':
                        arrow_candle[i] = indecisionarrow;
                        color_candle[i] = 'rgb(255,225,255)';
                        break;
                    case candleColors[i] === 'grey':
                        color_candle[i] = 'rgb(255,225,255)';
                        arrow_candle[i] = indecisionarrow;
                        break;
                    default:
                        color_candle[i] = 'rgb(155,159,155)';
                        arrow_candle[i] = indecisionarrow;
                        break;
                }

                // Desenhar setas
                switch (i) {
                    case 0:
                        ctx.beginPath();
                        ctx.font = 'bold 24px Verdana';
                        ctx.fillStyle = color_trend[i];
                        ctx.fillText(arrow_trend[i], (canvas.width / 2) + ((canvas.width / 2) - 508), (canvas.height / 2) - ((canvas.height / 2) - 52));
                        ctx.fillStyle = color_poc[i];
                        ctx.fillText(arrow_poc[i], (canvas.width / 2) + ((canvas.width / 2) - 488), (canvas.height / 2) - ((canvas.height / 2) - 52));
                        ctx.fillStyle = color_rate[i];
                        ctx.fillText(arrow_rate[i], (canvas.width / 2) + ((canvas.width / 2) - 468), (canvas.height / 2) - ((canvas.height / 2) - 52));
                        ctx.fillStyle = color_density[i];
                        ctx.fillText(arrow_density[i], (canvas.width / 2) + ((canvas.width / 2) - 448), (canvas.height / 2) - ((canvas.height / 2) - 52));
                        ctx.fillStyle = color_maxx[i];
                        ctx.fillText(arrow_maxx[i], (canvas.width / 2) + ((canvas.width / 2) - 428), (canvas.height / 2) - ((canvas.height / 2) - 52));
                        ctx.fillStyle = color_candle[i];
                        ctx.fillText(arrow_candle[i], (canvas.width / 2) + ((canvas.width / 2) - 408), (canvas.height / 2) - ((canvas.height / 2) - 52));
                        break;
                    case 1:
                        ctx.font = 'bold 24px Verdana';
                        ctx.fillStyle = color_density[i];
                        ctx.fillText(arrow_density[i], (canvas.width / 2) + ((canvas.width / 2) - 448), (canvas.height / 2) - ((canvas.height / 2) - 74));
                        ctx.fillStyle = color_maxx[i];
                        ctx.fillText(arrow_maxx[i], (canvas.width / 2) + ((canvas.width / 2) - 428), (canvas.height / 2) - ((canvas.height / 2) - 74));
                        ctx.fillStyle = color_candle[i];
                        ctx.fillText(arrow_candle[i], (canvas.width / 2) + ((canvas.width / 2) - 408), (canvas.height / 2) - ((canvas.height / 2) - 74));
                        break;
                }
            }

            // Footprint
            if (details === 1) {
                ctx.font = '14px Verdana';
                ctx.fillStyle = '#00ffb2';
                ctx.fillText("C:" + (buymaxall + " - " + buyticks), x, y - (vremya_size * 4.6));
                ctx.fillStyle = '#f54343';
                ctx.fillText("V:" + (sellmaxall + " - " + sellticks), x, y - (vremya_size * 5.6));
                let totalVol = sellmaxall + buymaxall;
                // Destaque laranja apenas quando VOL supera a média em ≥50%
                // (candles com volume normal ficam sem destaque, em amarelo simples)
                let isHighVol = avgVol > 0 && totalVol >= avgVol * vol_spike_ratio;
                if (isHighVol) {
                    ctx.fillStyle = 'rgba(255, 140, 0, 0.85)';
                    ctx.fillRect(x - 2, y - (vremya_size * 6.6) - 12, 80, 16);
                    ctx.fillStyle = '#000000';
                    ctx.font = 'bold 14px Verdana';
                    ctx.fillText("VOL:" + totalVol, x, y - (vremya_size * 6.6));
                    ctx.font = '14px Verdana';
                } else {
                    ctx.fillStyle = '#ddff00';
                    ctx.fillText("VOL:" + totalVol, x, y - (vremya_size * 6.6));
                }
                
                // Divergência de Delta (Esforço vs Resultado)
                let isBullish = candleClose > openPrices[i];
                let isBearish = candleClose < openPrices[i];
                let isDivergence = (isBullish && delta < 0) || (isBearish && delta > 0);
                
                if (isDivergence) {
                    ctx.fillStyle = '#ffcc00'; // Fundo Amarelo
                    ctx.fillRect(x - 2, y - (vremya_size * 7.6) - 12, 70, 16);
                    ctx.fillStyle = '#000000'; // Texto Preto
                    ctx.font = 'bold 13px Verdana';
                    ctx.fillText("⚠️ D:" + delta, x, y - (vremya_size * 7.6));
                    ctx.font = '14px Verdana'; // Reset font
                } else {
                    // Verde se comprador (delta > 0), Vermelho se vendedor (delta < 0), Branco se zero
                    if (delta > 0) ctx.fillStyle = '#00ffb2';
                    else if (delta < 0) ctx.fillStyle = '#f54343';
                    else ctx.fillStyle = '#ffffff';
                    ctx.fillText("D:" + delta, x, y - (vremya_size * 7.6));
                }
                
                ctx.fillStyle = '#ffffff';
                ctx.fillText("T:" + ticks, x, y - (vremya_size * 8.6));
                
                // Armazena os dados do Cumulative Delta / VWAP
            }

            // all_cd_info populado sempre que details=1 OU vwap_on=1
            // (desacoplado do bloco de desenho do footprint)
            if (details === 1 || vwap_on === 1) {
                let poc_y = (candleRowHeight * max_p_find) + ((canvas.height / 2) - ((candleRowHeight * qnticks) / 2)) + (candleRowHeight / 2);
                let candle_x = (candleWidth * ((periodValue - 1) - i)) + (candleWidth / 2);
                let highPrice = parseFloat(candlesdata[i][0][0]);
                let lowPrice = parseFloat(candlesdata[i][qnticks - 1][0]);

                all_cd_info.push({
                    delta: delta,
                    x: x,
                    y: y,
                    vremya_size: vremya_size,
                    buy: buymaxall,
                    sell: sellmaxall,
                    isBullish: candleClose > openPrices[i],
                    isBearish: candleClose < openPrices[i],
                    pocY: poc_y,
                    pocPrice: parseFloat(pricemax),
                    highPrice: highPrice,
                    lowPrice: lowPrice,
                    pocVol: pocmax,
                    totalVol: buymaxall + sellmaxall,
                    candleX: candle_x,
                    candleRowHeight: candleRowHeight,
                    qnticks: qnticks,
                    levels: candlesdata[i].map((lv, idx) => ({
                        price: parseFloat(lv[0]),
                        vol:   lv[1],
                        isBuy: tick_color[idx] === 'green'
                    }))
                });
            }

            // Volume máximo
            if (max_obj === 1) {
                if (max_obj_color === 1) ctx.fillStyle = color_text;
                else ctx.fillStyle = '#ffffff';
                pricemax = pricemax.slice(obrez);
                ctx.font = max_size + 'px Verdana';
                ctx.fillText(pricemax, x, y - (vremya_size * 2.2));
                ctx.font = "bolder " + max_size + 'px Verdana';
                ctx.fillText(pocmax, x, y - (vremya_size * 3.4));
            }

            // Setas de porcentagem
            if (strelki_procent === 1) {
                ctx.fillStyle = color_text;
                const arrowUp = '⬈', arrowDown = '⬊', arrowNeutral = '⬍';
                procent_rassh = (max_p_find * 100 / totalTicks);
                procent_rassh = parseFloat(procent_rassh.toFixed());
                ctx.font = str_min_size + 'px Verdana';

                if (candleColors[i] === 'red') {
                    arrowDirection = 'down';
                    procent_rassh = 100 - procent_rassh;
                }
                if (candleColors[i] === 'green') arrowDirection = 'up';
                if (candleColors[i] === 'grey') arrowDirection = '0';

                if (arrowDirection === 'up') {
                    ctx.fillText(arrowUp + procent_rassh, x + (hitArea.ww / 4), y - (parseFloat(max_size) + parseFloat(vremya_size) + parseFloat(max_size) * 2.4));
                    rash_up = procent_rassh;
                    rash_down = 100 - procent_rassh;
                } else if (arrowDirection === 'down') {
                    ctx.fillText(arrowDown + procent_rassh, x + (hitArea.ww / 4), y - (parseFloat(max_size) + parseFloat(vremya_size) + parseFloat(max_size) * 2.4));
                    rash_up = 100 - procent_rassh;
                    rash_down = procent_rassh;
                } else {
                    ctx.fillText(arrowNeutral + procent_rassh, x + (hitArea.ww / 4), y - (parseFloat(max_size) + parseFloat(vremya_size) + parseFloat(max_size) * 2.4));
                    rash_up = procent_rassh;
                    rash_down = procent_rassh;
                }
                po_up = 2;
            }

            // Setas grandes — taxa em tempo real (vela atual i===0)
            if (Strelki_On === 1) {
                if (i === 0) {
                    const centerX = (canvas.width / 2);
                    const centerY = (canvas.height / 10);
                    arrow_down_x = centerX;
                    arrow_down_y = centerY + 330;
                    ctx.font = ur_str_size + 'px Verdana';
                    // Pega o tick mais recente da vela atual (tick[0] = mais recente por unshift)
                    const liveClose = data[0].tick && data[0].tick.length > 0
                        ? data[0].tick[0].close
                        : candleClose;
                    // Formata com a precisão do ativo (assetPrecision vindo do metadado da Binomo)
                    const closeFmt = fmtPrice(liveClose);

                    // OF-4: Press5 — pressao dos ultimos 5 ticks em tempo real
                    // +1 por tick que subiu, -1 por tick que desceu, 0 = igual
                    let press5val = 0;
                    if (data[0].tick && data[0].tick.length >= 2) {
                        const last5 = data[0].tick.slice(0, Math.min(5, data[0].tick.length));
                        for (let p = 0; p < last5.length - 1; p++) {
                            // tick[0]=mais recente, entao comparamos tick[p] vs tick[p+1]
                            if (last5[p].close > last5[p+1].close)      press5val++;
                            else if (last5[p].close < last5[p+1].close) press5val--;
                        }
                    }
                    // Mini barra de pressao: segmentos coloridos abaixo do preco
                    {
                        const barBaseX = centerX + 30;
                        const barBaseY = arrow_down_y / 1.6 + 18;
                        const segW = 10, segH = 6, segGap = 2;
                        const totalSegs = 4; // range -4 a +4
                        for (let s = -totalSegs; s <= totalSegs; s++) {
                            const sx = barBaseX + (s + totalSegs) * (segW + segGap);
                            const active = press5val >= 0 ? (s >= 0 && s <= press5val)
                                                          : (s <= 0 && s >= press5val);
                            ctx.fillStyle = active
                                ? (press5val > 0 ? 'rgba(58,253,96,0.85)' : 'rgba(245,67,67,0.85)')
                                : 'rgba(255,255,255,0.15)';
                            ctx.fillRect(sx, barBaseY, segW, segH);
                        }
                        // Valor numerico ao lado
                        ctx.font = 'bold 10px Verdana';
                        ctx.fillStyle = press5val > 0 ? '#3afd60' : press5val < 0 ? '#f54343' : '#ffffff';
                        ctx.fillText((press5val > 0 ? '+' : '') + press5val,
                            barBaseX + (totalSegs * 2 + 1) * (segW + segGap) + 4,
                            barBaseY + segH);
                    }
                    if (color_text === '#d75c48') {
                        ArrowDraw(ctx, 'up', centerX, centerY, 150, 150, 'green', 1, 'str');
                        ArrowDraw(ctx, 'down', arrow_down_x, arrow_down_y, 150, 150, 'red', 1, 'fill');
                        ctx.fillText(closeFmt, centerX + 30, arrow_down_y / 1.6);
                        if (strelki_procent === 1) {
                            ctx.fillStyle = '#fff';
                            ctx.fillText(rash_down + '%', centerX + 50, arrow_down_y / po_up * 1.5);
                            ctx.fillText(rash_up + '%', centerX + 50, arrow_down_y / po_up);
                        }
                    } else if (color_text === '#008f1d') {
                        ArrowDraw(ctx, 'up', centerX, centerY, 150, 150, 'green', 1, 'fill');
                        ArrowDraw(ctx, 'down', arrow_down_x, arrow_down_y, 150, 150, 'red', 1, 'str');
                        ctx.fillText(closeFmt, centerX + 30, arrow_down_y / 1.6);
                        if (strelki_procent === 1) {
                            ctx.fillStyle = '#fff';
                            ctx.fillText(rash_down + '%', centerX + 50, arrow_down_y / po_up * 1.5);
                            ctx.fillText(rash_up + '%', centerX + 50, arrow_down_y / po_up);
                        }
                    } else if (color_text === '#ffffff') {
                        ArrowDraw(ctx, 'up', centerX, centerY, 150, 150, 'green', 1, 'str');
                        ArrowDraw(ctx, 'down', arrow_down_x, arrow_down_y, 150, 150, 'red', 1, 'str');
                        ctx.fillText((closeFmt + ' fechou no vol. máx.'), centerX + 30, arrow_down_y / 1.6);
                        if (strelki_procent === 1) {
                            ctx.fillStyle = '#fff';
                            ctx.fillText(rash_down + '%', centerX + 50, arrow_down_y / po_up * 1.5);
                            ctx.fillText(rash_up + '%', centerX + 50, arrow_down_y / po_up);
                        }
                    }
                }
            }
        }

        // Helper: converte preço real → coordenada Y do footprint
        // Usa candleRowHeight e qnticks armazenados em each cd_info entry
        function priceToY(price, c) {
            if (!c.levels || c.levels.length < 2) return c.y;
            const high = c.highPrice;
            const low  = c.lowPrice;
            if (high === low) return canvas.height - c.candleRowHeight;
            // Clamp: se VWAP sair do range, prender no extremo
            const p = Math.max(low, Math.min(high, price));
            // level index 0 = topo (high), index qnticks-1 = fundo (low)
            // Y do topo:   canvas.height - candleRowHeight * qnticks
            // Y do fundo:  canvas.height - candleRowHeight
            const yTop    = canvas.height - c.candleRowHeight * c.qnticks;
            const yBottom = canvas.height - c.candleRowHeight;
            const ratio   = (high - p) / (high - low); // 0=topo, 1=fundo
            return yTop + ratio * (yBottom - yTop);
        }

        // [NOVOS ANALÍTICOS DE ORDER FLOW]
        if (details === 1 && all_cd_info.length > 0) {
            let running_cd = 0;
            let cumBuyVol = 0, cumBuyPV = 0;
            let cumSellVol = 0, cumSellPV = 0;
            let buyVwapPath = [], sellVwapPath = [];
            let nakedPOCs = [];

            // Varremos de trás pra frente (mais velha -> mais nova)
            for (let k = all_cd_info.length - 1; k >= 0; k--) {
                let current = all_cd_info[k];
                
                // --- 1. Cumulative Delta ---
                running_cd += current.delta;
                ctx.font = '14px Verdana';
                ctx.fillStyle = running_cd > 0 ? '#3afd60' : running_cd < 0 ? '#f54343' : '#ffffff';
                ctx.fillText("CD:" + (running_cd > 0 ? '+' : '') + running_cd, current.x, current.y - (current.vremya_size * 9.6));

                // --- 2. Delta Decay (Exhaustion) ---
                if (k <= all_cd_info.length - 3) {
                    let prev1 = all_cd_info[k + 1];
                    let prev2 = all_cd_info[k + 2];
                    
                    if (current.isBullish && prev1.isBullish && prev2.isBullish) {
                        if (current.delta > 0 && prev1.delta > 0 && prev2.delta > 0) {
                            if (current.delta < prev1.delta && prev1.delta < prev2.delta) {
                                ctx.font = '18px Verdana';
                                ctx.fillStyle = '#ff9900';
                                ctx.fillText("⏳", current.candleX - 10, current.y - (current.vremya_size * 10.6));
                            }
                        }
                    }
                    if (current.isBearish && prev1.isBearish && prev2.isBearish) {
                        if (current.delta < 0 && prev1.delta < 0 && prev2.delta < 0) {
                            if (current.delta > prev1.delta && prev1.delta > prev2.delta) { // Approaching 0
                                ctx.font = '18px Verdana';
                                ctx.fillStyle = '#ff9900';
                                ctx.fillText("⏳", current.candleX - 10, current.y - (current.vremya_size * 10.6));
                            }
                        }
                    }
                }

                // --- 3. Bid/Ask VWAP — preço real por nível via tick_color ---
                if (vwap_on === 1 && current.levels) {
                    for (const lv of current.levels) {
                        if (lv.vol <= 0) continue;
                        if (lv.isBuy) {
                            cumBuyVol += lv.vol;
                            cumBuyPV  += lv.price * lv.vol;
                        } else {
                            cumSellVol += lv.vol;
                            cumSellPV  += lv.price * lv.vol;
                        }
                    }
                    // Converter preço VWAP → Y usando o mapeamento real do footprint
                    if (cumBuyVol > 0) {
                        const buyVwapPrice = cumBuyPV / cumBuyVol;
                        buyVwapPath.push({ x: current.candleX, y: priceToY(buyVwapPrice, current) });
                    }
                    if (cumSellVol > 0) {
                        const sellVwapPrice = cumSellPV / cumSellVol;
                        sellVwapPath.push({ x: current.candleX, y: priceToY(sellVwapPrice, current) });
                    }
                }

                // --- 4. Naked POCs ---
                // Checar quebra de Naked POCs anteriores
                for (let p = nakedPOCs.length - 1; p >= 0; p--) {
                    let poc = nakedPOCs[p];
                    if (poc.active) {
                        let cHigh = Math.max(current.highPrice, current.lowPrice);
                        let cLow = Math.min(current.highPrice, current.lowPrice);
                        if (poc.price >= cLow && poc.price <= cHigh) {
                            poc.active = false;
                            poc.endX = current.candleX;
                        }
                    }
                }

                // Identificar novo POC extremo
                let imbalance = Math.abs(current.delta) / current.totalVol;
                if (imbalance >= 0.65 && current.totalVol > 15) {
                    nakedPOCs.push({
                        price: current.pocPrice,  // OF-5: armazena preco real, Y recalculado a cada frame
                        startX: current.candleX,
                        endX: canvas.width,
                        isBuy: current.delta > 0,
                        active: true
                    });
                }
            }

            // --- Desenhar Bid/Ask VWAP ---
            if (vwap_on === 1) {
                // Compradores (Verde)
                if (buyVwapPath.length > 1) {
                    ctx.beginPath();
                    ctx.setLineDash([4, 4]);
                    ctx.strokeStyle = '#00ff00';
                    ctx.lineWidth = 1.5;
                    ctx.moveTo(buyVwapPath[0].x, buyVwapPath[0].y);
                    for (let n = 1; n < buyVwapPath.length; n++) ctx.lineTo(buyVwapPath[n].x, buyVwapPath[n].y);
                    ctx.stroke();
                }
                // Vendedores (Vermelha)
                if (sellVwapPath.length > 1) {
                    ctx.beginPath();
                    ctx.setLineDash([4, 4]);
                    ctx.strokeStyle = '#ff0000';
                    ctx.lineWidth = 1.5;
                    ctx.moveTo(sellVwapPath[0].x, sellVwapPath[0].y);
                    for (let n = 1; n < sellVwapPath.length; n++) ctx.lineTo(sellVwapPath[n].x, sellVwapPath[n].y);
                    ctx.stroke();
                }
                ctx.setLineDash([]);
            }

            // --- Desenhar Naked POCs ---
            // OF-5: usa preco real + priceToY() para recalcular Y a cada frame
            // Evita posicionamento incorreto quando candleRowHeight muda com novos ticks
            const pocRef = all_cd_info.length > 0 ? all_cd_info[0] : null;
            ctx.setLineDash([2, 2]);
            ctx.lineWidth = 1.5;
            for (let poc of nakedPOCs) {
                if (!pocRef) continue;
                const pocY = priceToY(poc.price, pocRef);
                ctx.beginPath();
                ctx.strokeStyle = poc.isBuy ? '#00ff00' : '#ff0000';
                let finalX = poc.active ? canvas.width : poc.endX;
                ctx.moveTo(poc.startX, pocY);
                ctx.lineTo(finalX, pocY);
                ctx.stroke();
            }
            ctx.setLineDash([]);
        }

        // [FASE 4] Micro-VWAP Ancorada — versão corrigida
        // Usa all_cd_info (já populado com levels + candleRowHeight + qnticks)
        // para garantir que o mapeamento Y é consistente com o footprint
        if (vwap_on === 1 && all_cd_info.length > 0) {

            // Helper: converte preço real → Y pixel usando o mapeamento do footprint
            // (mesma função usada pelo Bid/Ask VWAP acima)
            let cumVol = 0, cumPV = 0;
            let vwapPath = [];

            // Varre do mais velho ao mais novo (all_cd_info[last] = mais velho)
            for (let k = all_cd_info.length - 1; k >= 0; k--) {
                const c = all_cd_info[k];
                if (!c.levels || c.levels.length === 0) continue;

                // Acumular todos os níveis da vela (preço real × volume)
                for (const lv of c.levels) {
                    if (lv.vol > 0) {
                        cumVol += lv.vol;
                        cumPV  += lv.price * lv.vol;
                    }
                }

                if (cumVol > 0) {
                    const vwapPrice = cumPV / cumVol;
                    vwapPath.push({ x: c.candleX, y: priceToY(vwapPrice, c) });
                }
            }

            if (vwapPath.length > 1) {
                ctx.beginPath();
                ctx.strokeStyle = '#e040fb'; // Roxa Institucional
                ctx.lineWidth = 2;
                for (let k = 0; k < vwapPath.length; k++) {
                    if (k === 0) ctx.moveTo(vwapPath[k].x, vwapPath[k].y);
                    else ctx.lineTo(vwapPath[k].x, vwapPath[k].y);
                }
                ctx.stroke();
                ctx.lineWidth = 1;
            }
        }

        if (isVisible($preload)) {
            console.log('Carregamento concluído');
            hideElement($preload, 'fade');
        }
    };

    this.connectWebSocket = function (pairName = 'EURUSD', barSize = 60) {
        if (!VAMOD_WS_SECRET) {
            // Secret ainda não foi obtido via PIN — aguardar login
            return;
        }
        if (window.location.hostname.length !== currentHostname.length) return;

        console.log('Carregando dados...');
        showElement($preload, 'fade');

        const selectedValue = $pair.getAttribute('data-val');
        const selectedElement = document.getElementById(selectedValue.replace(/[/]/g, '_')) ||
            document.querySelector('.sels[data-val="' + selectedValue + '"]');
        if (!selectedElement) {
            console.error('Ativo não encontrado:', selectedValue);
            hideElement($preload, 'fade');
            return;
        }
        let selectedPlatform = selectedElement.getAttribute('data-platform');

        if (selectedPlatform !== currentPlatform || !websocket) {
            currentPlatform = selectedPlatform;
            if (websocket) websocket.close();

            updateWsStatus('connecting');

            if (currentPlatform === 'OlympTrade') {
                console.log('OlympTrade');
                websocket = new WebSocket('wss://olymptrade.com/ds/v4');
            }
            if (currentPlatform === 'Binary') {
                console.log('Binary');
                websocket = new WebSocket('wss://blue.binaryws.com/websockets/v3?app_id=1&l=RU');
            }
            if (currentPlatform === 'Binomo') {
                console.log('Binomo via proxy');
                websocket = new WebSocket(VAMOD_PROXY_WS);
            }

            websocket.onopen = function () {
                updateWsStatus('connected');
                main.reconnectDelay = 1000;
                if (currentPlatform === 'OlympTrade') {
                    let sendMsg = '[{"t":2,"e":4,"d":[{"p":"' + pairName + '","tf":' + barSize + '}]}]';
                    websocket.send(sendMsg);
                }
                if (currentPlatform === 'Binary') {
                    websocket.send('{"ticks_history":"' + pairName + '","style":"ticks","end":"latest","count":20,"subscribe":1,"req_id":1,"passthrough":{}}');
                }
                if (currentPlatform === 'Binomo') {
                    // Passo 1: autenticar sessão local
                    websocket.send(JSON.stringify({ type: 'session', secret: VAMOD_WS_SECRET }));
                    // Passo 2: enviar credenciais Binomo (proxy usará as do .env se vazias)
                    websocket.send(JSON.stringify({ type: 'auth', token: '', deviceId: '' }));
                }
            };

            websocket.onclose = function () {
                updateWsStatus('error');
                main.reconnectDelay = Math.min((main.reconnectDelay || 1000) * 2, 30000);
                console.log(`Conexão fechada... Reconectando em ${main.reconnectDelay / 1000}s`);
                setTimeout(() => {
                    main.connectWebSocket($pair.getAttribute('data-val'), $size.value);
                }, main.reconnectDelay);
            };

            websocket.onmessage = function (event) {
                let parsed = JSON.parse(event.data);
                let timer_temp, timer_test;
                let temp_data_t0, temp_data_t1;

                if (currentPlatform === 'Binomo') {
                    if (parsed.type === 'auth_ok') {
                        websocket.send('subscribe:' + pairName);
                        console.log('Proxy autenticado; subscribe:' + pairName);
                        return;
                    }
                    if (parsed.type === 'auth_error') {
                        updateWsStatus('error');
                        console.log('Proxy falhou a autenticação:', parsed.message);
                        return;
                    }
                    if (!parsed.data || !parsed.data[0] || !parsed.data[0].assets) return;
                    if (parsed.data[0].assets && parsed.data[0].assets[0].provider_time) {
                        const asset = parsed.data[0].assets[0];
                        const rate = asset.rate;
                        
                        // Atualiza a precisão global com o metadado da Binomo
                        if (asset.precision && Number.isInteger(asset.precision) && asset.precision > 0) {
                            assetPrecision = asset.precision; // ex: 10 para Z-CRYPTO IDX
                        }
                        
                        // Log de debug para verificar precisão (5% dos ticks)
                        if (Math.random() < 0.05) {
                            const rateStr = rate.toPrecision(16); // Mostra até 16 dígitos significativos
                            const decimals = String(rate).includes('.') ? String(rate).split('.')[1].length : 0;
                            console.log('[Tick Binomo]', {
                                rate: rateStr,
                                rate_float: rate,
                                decimals_js: decimals,
                                precision_metadata: asset.precision,
                                bid: asset.bid,
                                ask: asset.ask
                            });
                        }
                        
                        hideElement($preload, 'fade');
                        // Usar provider_time (timestamp real do gerador) em vez de created_at
                        // (created_at é sempre ceil(provider_time) truncado ao segundo — inútil para timing)
                        timer_temp = parsed.data[0].assets[0].provider_time;
                        timer_test = new Date(timer_temp);
                        timer_glob_sec = timer_test.getSeconds();
                        kotirovka = parsed.data[0].assets[0].rate;

                        if (onetiksec_on === 1) {
                            if (prohod === 0) { prohod = 1; temp_data_t0 = event.data; }
                            else { prohod = 0; temp_data_t1 = event.data; }
                            if (timer_glob_sec_temp !== timer_test.getSeconds()) {
                                timer_glob_sec_temp = timer_test.getSeconds();
                                if (prohod === 1) main.preprocessData(temp_data_t0);
                                else if (prohod === 0) main.preprocessData(temp_data_t1);
                            }
                        } else {
                            try {
                                main.preprocessData(event.data);
                            } catch (error) {
                                console.error('Erro ao processar tick Binomo:', error);
                                hideElement($preload, 'fade');
                            }
                        }
                    }
                } else if (currentPlatform === 'Binary') {
                    if (parsed.tick && parsed.tick.quote) {
                        timer_temp = (parsed.tick.epoch * 1000);
                        timer_test = new Date(timer_temp);
                        timer_glob_sec = timer_test.getSeconds();
                        kotirovka = parsed.tick.quote;

                        if (onetiksec_on === 1) {
                            if (prohod === 0) { prohod = 1; temp_data_t0 = event.data; }
                            else { prohod = 0; temp_data_t1 = event.data; }
                            if (timer_glob_sec_temp !== timer_test.getSeconds()) {
                                timer_glob_sec_temp = timer_test.getSeconds();
                                if (prohod === 1) main.preprocessData(temp_data_t0);
                                else if (prohod === 0) main.preprocessData(temp_data_t1);
                            }
                        } else {
                            main.preprocessData(event.data);
                        }
                    }
                }

                document.getElementById('tik').setAttribute('value', kotirovka);
            };
        } else {
            if (currentPlatform === 'OlympTrade' && websocket) {
                if (!uuid) uuid = (Date.now().toString(36) + Math.random().toString(36).substr(2, 12)).toUpperCase();
                if (sub_uid === 'undefined') {
                    if (websocket.readyState === WebSocket.OPEN) {
                        websocket.close();
                        websocket = new WebSocket('wss://olymptrade.com/ds/v4');
                    }
                    websocket.onopen = function () {
                        let sendMsg = '[{"t":2,"e":4,"d":[{"p":"' + pairName + '","tf":' + barSize + '}]}]';
                        websocket.send(sendMsg);
                    };
                } else {
                    let sendSubUid = '[{"t":2,"e":5,"uuid":"' + uuid + '","d":[{"sub_uid":"' + sub_uid + '"}]}]';
                    websocket.send(sendSubUid);
                    let sendMsg = '[{"t":2,"e":4,"uuid":"' + uuid + '","d":[{"p":"' + pairName + '","tf":' + barSize + '}]}]';
                    websocket.send(sendMsg);
                }
            }
            if (currentPlatform === 'Binary') {
                websocket.send('{"forget_all":["ticks","candles"],"passthrough":{}}');
                websocket.send('{"ticks_history":"' + pairName + '","style":"ticks","end":"latest","count":20,"subscribe":1,"req_id":1,"passthrough":{}}');
            }
            if (currentPlatform === 'Binomo') {
                console.log('Binomo reconnect');
                if (sub_bin === 'undefined') {
                    if (websocket.readyState === WebSocket.OPEN) {
                        websocket.close();
                        websocket = new WebSocket(VAMOD_PROXY_WS);
                    }
                    websocket.onopen = function () {
                        // Passo 1: segredo de sessão (obrigatório antes do auth)
                        websocket.send(JSON.stringify({ type: 'session', secret: VAMOD_WS_SECRET }));
                        // Passo 2: credenciais Binomo
                        websocket.send(JSON.stringify({ type: 'auth', token: '', deviceId: '' }));
                        console.log('Autenticando via proxy (reconexão)');
                    };
                } else {
                    websocket.send('unsubscribe:' + main.data.pair);
                    console.log('unsubscribe:' + main.data.pair);
                    websocket.send('subscribe:' + pairName);
                    console.log('subscribe:' + pairName);
                }
            }
            duplicateCount = 0;
        }
    };

    this.preprocessData = function (rawData) {
        let newCandle;
        let index;
        let arrayprice = JSON.parse(rawData);
        let test_time;

        if (currentPlatform === 'OlympTrade') {
            sub_bin = 'undefined';
            newCandle = {};
            let timestamp;

            if (lastQuote === 0 && arrayprice[5]) {
                if (lastQuote === 0 && arrayprice[5].e === 4) sub_uid = arrayprice[5].d[0].sub_uid;
            } else {
                if (arrayprice[0].d[0].sub_uid) sub_uid = arrayprice[0].d[0].sub_uid;
                else if (arrayprice[5]) {
                    if (arrayprice[5].e === 4) {
                        if (arrayprice[5].d[0]) sub_uid = arrayprice[5].d[0].sub_uid;
                    }
                }
            }

            if (lastQuote === 0 && arrayprice[0].e === 1) lastQuote = arrayprice[0].d[0].q;
            if (arrayprice[0].d && arrayprice[0].d[0]) {
                if (lastQuote === arrayprice[0].d[0].close) {
                    duplicateCount++;
                } else {
                    lastQuote = arrayprice[0].d[0].close;
                    duplicateCount = 0;
                }
            }

            if (arrayprice[0].e === 1) {
                arrayprice = arrayprice[0].d[0];
                timestamp = arrayprice.t;
                test_time = new Date(timestamp * 1000);

                if (isConnected === true) {
                    newCandle.pair = arrayprice.p;
                    newCandle.time = +timestamp;
                    newCandle.open = +arrayprice.q;
                    newCandle.low = +arrayprice.q;
                    newCandle.high = +arrayprice.q;
                    newCandle.close = +arrayprice.q;
                } else if (isConnected === false) {
                    newCandle.barsize = +$size.value;
                    newCandle.data = [];
                    newCandle.pair = arrayprice.p;
                    let baseTime = timestamp - (timestamp % $size.value);
                    let basePrice = +arrayprice.q;
                    for (index = 0; index < 72; index++) {
                        newCandle.data.push({
                            pair: arrayprice.p,
                            time: baseTime - (index * $size.value),
                            open: basePrice,
                            low: basePrice,
                            high: basePrice,
                            close: basePrice,
                            tick: []
                        });
                    }
                }
            }
            main.processCandle(newCandle);
        }

        if (currentPlatform === 'Binary') {
            sub_bin = 'undefined';
            newCandle = {};
            let timestamp;

            if (lastQuote === 0 && arrayprice.tick) lastQuote = arrayprice.tick.quote;
            if (arrayprice.tick) {
                if (lastQuote === arrayprice.tick.quote) {
                    duplicateCount++;
                } else {
                    lastQuote = arrayprice.tick.quote;
                    duplicateCount = 0;
                }
            }

            if (arrayprice.tick) {
                arrayprice = arrayprice.tick;
                timestamp = arrayprice.epoch;

                if (okrugl_on === 1) {
                    let num = arrayprice.quote;
                    let KF = Math.pow(10, okrugl);
                    arrayprice.quote = Math.trunc(num * KF) / KF;
                }

                test_time = new Date(timestamp * 1000);
                glob_hour = test_time.getHours();
                glob_min = test_time.getMinutes();
                glob_sec = test_time.getSeconds();

                if (isConnected === true) {
                    newCandle.pair = arrayprice.symbol;
                    newCandle.time = +timestamp;
                    newCandle.open = +arrayprice.quote;
                    newCandle.low = +arrayprice.quote;
                    newCandle.high = +arrayprice.quote;
                    newCandle.close = +arrayprice.quote;
                } else if (isConnected === false) {
                    newCandle.barsize = +$size.value;
                    newCandle.data = [];
                    newCandle.pair = arrayprice.symbol;
                    let baseTime = timestamp - (timestamp % $size.value);
                    let basePrice = +arrayprice.quote;
                    for (index = 0; index < 72; index++) {
                        newCandle.data.push({
                            pair: arrayprice.symbol,
                            time: baseTime - (index * $size.value),
                            open: basePrice,
                            low: basePrice,
                            high: basePrice,
                            close: basePrice,
                            tick: []
                        });
                    }
                }
            }
            main.processCandle(newCandle);
        }

        if (currentPlatform === 'Binomo') {
            sub_uid = 'undefined';
            sub_bin = 0;
            newCandle = {};
            let timestamp;

            if (lastQuote === 0 && arrayprice.data[0].action) {
                if (arrayprice.data[0].action === 'subscribe') sub_bin = 123;
            }
            if (lastQuote === 0 && arrayprice.data[0].assets) {
                lastQuote = arrayprice.data[0].assets[0].rate;
            }
            if (arrayprice.data[0].assets) {
                if (lastQuote === arrayprice.data[0].assets[0].rate) {
                    duplicateCount++;
                } else {
                    lastQuote = arrayprice.data[0].assets[0].rate;
                    duplicateCount = 0;
                }
            }

            if (arrayprice.errors[0]) {
                newCandle = { "servertime": 1234567890 };
            } else if (arrayprice.data[0].assets) {
                arrayprice = arrayprice.data[0].assets[0];

                if (okrugl_on === 1) {
                    let num = arrayprice.rate;
                    let KF = Math.pow(10, okrugl);
                    arrayprice.rate = Math.trunc(num * KF) / KF;
                } else {
                    // SEM arredondamento automático — mantém valores ABSOLUTOS da Binomo.
                    // O rate vem como número float64 do JSON (15-17 dígitos de precisão).
                    // JavaScript preserva essa precisão em operações aritméticas.
                    // O profile usa agregação adaptativa por amplitude para criar níveis
                    // visualmente úteis (~20 níveis) sem perder informação crítica.
                    // Se o usuário quiser arredondar manualmente, deve ligar okrugl_on.
                }

                // provider_time: timestamp real do gerador Binomo (granularidade 200ms).
                // created_at era ceil(provider_time) ao segundo — causava viés de +0 a +1s
                // no agrupamento de candles e no cronômetro descendente.
                timestamp = String(Date.parse(arrayprice.provider_time));
                let tim_00 = Date.parse(arrayprice.provider_time);
                test_time = new Date(tim_00);
                glob_sec = test_time.getSeconds();
                glob_min = test_time.getMinutes();
                glob_hour = test_time.getHours();
                timestamp = Number(timestamp.substring(0, timestamp.length - 3));

                if (isConnected === true) {
                    newCandle.pair = arrayprice.ric;
                    newCandle.time = +timestamp;
                    newCandle.open = +arrayprice.rate;
                    newCandle.low = +arrayprice.rate;
                    newCandle.high = +arrayprice.rate;
                    newCandle.close = +arrayprice.rate;
                } else if (isConnected === false) {
                    newCandle.barsize = +$size.value;
                    newCandle.data = [];
                    newCandle.pair = arrayprice.ric;
                    let baseTime = timestamp - (timestamp % $size.value);
                    let basePrice = +arrayprice.rate;
                    for (index = 0; index < 72; index++) {
                        newCandle.data.push({
                            pair: arrayprice.ric,
                            time: baseTime - (index * $size.value),
                            open: basePrice,
                            low: basePrice,
                            high: basePrice,
                            close: basePrice,
                            tick: [] // Array vazio único para cada candle
                        });
                    }
                }
            }
            main.processCandle(newCandle);
        }
    };

    this.indi = function () {
        let length, i;
        if (!main.data) return;
        if (window.location.hostname.length !== currentHostname.length) return;

        const data = main.data.data;
        if (!data[0].tick) return;

        let periodValue = $period.value;
        // Profile lateral usa o mesmo bucket aggregation do footprint
        // para garantir que quando ha 1 vela os dois displays sejam identicos.
        // Calcula amplitude global (high/low de todos os ticks do periodo),
        // define bucketSize por TARGET_LEVELS=20 e agrupa os ticks.
        let priceList = [], maxCount = 0;
        {
            // 1. Coletar todos os ticks do periodo
            let allPrices = [];
            for (i = 0; i < periodValue; i++) {
                if (!data[i].tick) break;
                for (length = 0; length < data[i].tick.length; length++) {
                    allPrices.push(data[i].tick[length].close);
                }
            }
            if (allPrices.length > 0) {
                // 2. Calcular amplitude global e bucketSize (mesmo algoritmo do drawHorizontalVolume)
                let gHigh = allPrices.reduce((a, b) => a > b ? a : b, allPrices[0]);
                let gLow  = allPrices.reduce((a, b) => a < b ? a : b, allPrices[0]);
                let amp   = gHigh - gLow || gHigh * 0.0001;
                let bSize = amp / 20;
                let mag   = Math.pow(10, Math.floor(Math.log10(bSize)));
                bSize = Math.ceil(bSize / mag) * mag;
                const bsExp = parseInt(bSize.toExponential().split('e')[1] || '0');
                const dp    = Math.max(0, -bsExp + 1);
                // 3. Agregar em buckets com buy/sell por variacao tick-a-tick
                let buckets = {};
                for (let k = 0; k < allPrices.length; k++) {
                    let p   = allPrices[k];
                    let bn  = parseFloat((Math.round(p / bSize) * bSize).toFixed(dp));
                    let key = bn.toFixed(10);
                    if (!buckets[key]) buckets[key] = { total: 0, buy: 0, sell: 0 };
                    buckets[key].total++;
                    // Direcao: rate subiu vs tick anterior = buy, desceu = sell
                    if (k > 0) {
                        if (p > allPrices[k-1])      buckets[key].buy++;
                        else if (p < allPrices[k-1]) buckets[key].sell++;
                    }
                }
                // 4. Montar priceList: [key, total, buy, sell]
                for (const [key, v] of Object.entries(buckets)) {
                    if (v.total > maxCount) maxCount = v.total;
                    priceList.push([key, v.total, v.buy, v.sell]);
                }
            }
        }

        let sortedData = priceList.filter(item => Number(item[0]) > 0).sort((a, b) => Number(b[0]) - Number(a[0]));

        ctx.clearRect(0, 0, canvas.width, canvas.height);
        main.drawVerticalVolume(sortedData, maxCount);
        main.drawCandles(data);
        main.drawHorizontalVolume(data);
    };

    this.processCandle = function (candleData) {
        selectedPrice = 0;

        if (candleData.servertime) serverErrorCount++;

        if (candleData.time) {
            serverErrorCount = 0;
            let timeMod = candleData.time % main.data.barsize;

            if (timeMod === 0 || Math.floor(candleData.time / main.data.barsize) > Math.floor(main.data.data[0].time / main.data.barsize)) {
                if (candleData.time > lastBarTime) {
                    lastBarTime = candleData.time + 10;
                    main.data.data.unshift(candleData);
                    // P2: limita array a 200 velas para evitar crescimento ilimitado em memória
                    if (main.data.data.length > 200) main.data.data.length = 200;
                    // P3: chave inclui par+barsize para evitar colisão com outros indicadores
                    let lsKey = 'vamod_data_' + main.data.pair + '_' + main.data.barsize;
                    localStorage.setItem(lsKey, JSON.stringify(main.data));
                }
            } else {
                if (candleData.close) {
                    serverErrorCount = 0;
                    if (main.data.data[0].high < candleData.high) main.data.data[0].high = candleData.high;
                    if (main.data.data[0].low > candleData.low) main.data.data[0].low = candleData.low;
                    main.data.data[0].close = candleData.close;
                    document.getElementById('tikokrugl').setAttribute('value', main.data.data[0].close);
                    // Sempre adiciona o tick ao array — independente de o preço ter mudado.
                    // A condição anterior (close !== candleData.close) bloqueava ativos com
                    // ticks de preço repetido (ex: Z-CRYPTO IDX), impedindo a formação de barras.
                    if (!main.data.data[0].tick) {
                        main.data.data[0].tick = [];
                        main.data.data[0].tick.push(candleData);
                    } else {
                        main.data.data[0].tick.unshift(candleData);
                    }
                }
            }
            requestAnimationFrame(main.indi);
        } else {
            if (candleData.data) {
                if (!isConnected) {
                    // P3: chave inclui par+barsize (alinhado com o setItem acima)
                    let lsKey = 'vamod_data_' + candleData.pair + '_' + candleData.barsize;
                    const savedData = JSON.parse(localStorage.getItem(lsKey));
                    if (savedData) {
                        if (savedData.pair === candleData.pair && savedData.barsize === candleData.barsize) {
                            // Validação: dados salvos devem ter ticks para serem usáveis.
                            // Sem ticks, o indi() retorna imediatamente e o gráfico não aparece.
                            const hasUsableTicks = savedData.data && savedData.data[0] && savedData.data[0].tick && savedData.data[0].tick.length > 0;
                            main.data = hasUsableTicks ? savedData : candleData;
                        } else {
                            main.data = candleData;
                        }
                    } else {
                        main.data = candleData;
                    }
                    isConnected = true;
                }
            }
        }

        if (serverErrorCount > 2 || duplicateCount > 20) {
            const canvasHeight = canvas.height;
            const canvasWidth = canvas.width;
            ctx.clearRect(0, 0, canvasWidth, canvasHeight);
            ctx.strokeStyle = '#fff';
            ctx.font = ((canvasWidth / 100) * 4) + 'px Verdana';
            const msg = 'Cotações ' + $pair.textContent + ' indisponíveis';
            ctx.strokeText(msg, (canvasWidth / msg.length) * 4, canvasHeight / 2);
            lastQuote = 0;
            duplicateCount = 0;
            if (isVisible($preload)) {
                console.log('preload4');
                hideElement($preload, 'fade');
            }
        }
    };

    this.changePair = function () {
        isConnected = false;
        let affValue = 0;
        if (savedSettings.aff) affValue = savedSettings.aff;

        const settings = {
            aff: affValue,
            pair: $pair.getAttribute('data-val'),
            period: $period.value,
            size: $size.value,
            date: savedSettings.date
        };

        serverErrorCount = 0;
        localStorage.setItem('dsav', JSON.stringify(settings));
        main.connectWebSocket($pair.getAttribute('data-val'), $size.value);
    };

    // Event listeners (Vanilla JS)
    $size.addEventListener('change', function () { main.changePair(); });

    $pair.addEventListener('click', function () {
        if ($divscrol.style.display === 'none' || !$divscrol.style.display) {
            blindToggle($divscrol);
        } else {
            blindToggle($divscrol);
        }
    });

    canvas.addEventListener('click', function () {
        if ($divscrol.style.display !== 'none' && $divscrol.style.display) {
            blindToggle($divscrol);
        }
    });

    document.querySelectorAll('.sels').forEach(function (el) {
        el.setAttribute('role', 'button');
        el.setAttribute('tabindex', '0');
        el.addEventListener('click', function (event) {
            event.stopPropagation();
            if (this.getAttribute('data-val') !== $pair.getAttribute('data-val')) {
                $pair.setAttribute('data-val', this.getAttribute('data-val'));
                $pair.innerHTML = this.innerHTML;
                main.changePair();
            }
            blindToggle($divscrol);
        });
        el.addEventListener('keydown', function (event) {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                this.click();
            }
        });
    });

    $pair.setAttribute('role', 'button');
    $pair.setAttribute('tabindex', '0');
    $pair.setAttribute('aria-haspopup', 'listbox');
    $divscrol.setAttribute('role', 'listbox');
    $pair.addEventListener('keydown', function (event) {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            blindToggle($divscrol);
        }
    });

    const menuLabels = {
        background: 'Fundo', color: 'Cores de Valorização',
        timer: 'Cronômetro Descendente', max_obj: 'Volume Máximo', poc: 'POC',
        strelki_check: 'Mostrar Setas', strelki_procent: 'Mostrar Pequenas Setas',
        blok_shema: 'Imagem de Padrões', max_obj_color: 'Cores no Volume Máximo',
        odinak: 'Buscar os Mesmos Valores', onetiksec_on: 'Um Tick por Segundo',
        fotoprint: 'Footprint', gorizontal: 'Período das Linhas', gorizontal_on: 'Linhas',
        okrugl: 'Casas Decimais', okrugl_on: 'Arredondar', obrez: 'Cortar Início',
        font: 'Fonte', font_size: 'Tamanho da Fonte', period: 'Período', size: 'Intervalo'
    };
    Object.entries(menuLabels).forEach(function ([elementId, label]) {
        const element = document.getElementById(elementId);
        if (element) element.setAttribute('aria-label', label);
    });

    $period.addEventListener('change', function () {
        if (this.value < 2) this.value = 2;
        if (this.value > 72) this.value = 72;

        let affValue = 0;
        if (savedSettings.aff) affValue = savedSettings.aff;

        const settings = {
            aff: affValue,
            pair: $pair.getAttribute('data-val'),
            period: $period.value,
            size: $size.value,
            date: savedSettings.date
        };
        localStorage.setItem('dsav', JSON.stringify(settings));
    });

    // Restaurar configurações salvas
    savedSettings = JSON.parse(localStorage.getItem('dsav'));
    let currentDate = new Date();
    currentDate = currentDate.getTime();

    if (savedSettings) {
        if (savedSettings.pair) {
            const savedPairElement = document.getElementById(savedSettings.pair.replace(/[/]/g, '_')) ||
                document.querySelector('.sels[data-val="' + savedSettings.pair + '"]');
            if (savedPairElement) {
                $pair.setAttribute('data-val', savedSettings.pair);
                $pair.innerHTML = savedPairElement.innerHTML;
            }
        }
        if (savedSettings.period) $period.value = savedSettings.period;
        if (savedSettings.size) {
            $size.options[2].removeAttribute('selected');
            document.getElementById(savedSettings.size).setAttribute('selected', 'selected');
        }
    } else {
        const defaultSettings = {
            aff: 'null',
            pair: $pair.value,
            period: $period.value,
            size: $size.value,
            date: currentDate
        };
        localStorage.setItem('dsav', JSON.stringify(defaultSettings));
        savedSettings = defaultSettings;
    }

    // Limpa chave legada 'data' de versões anteriores a 0.0.3.6 (sem limite de 200 velas)
    // evita QuotaExceededError em browsers com cache antigo
    try { localStorage.removeItem('data'); } catch (e) {}

    // Inicializar Menu uma vez e escutar mudanças
    Menu();
    document.getElementById('Menu').addEventListener('change', Menu);

    // Criar indicador de status WS visual
    const wsStatus = document.createElement('div');
    wsStatus.id = 'ws-status';
    wsStatus.title = 'Status da Conexão';
    wsStatus.style.cssText = 'position:absolute; right:520px; top:12px; width:10px; height:10px; border-radius:50%; background:#f54343; box-shadow:0 0 5px #f54343; z-index:100; transition:background 0.3s, box-shadow 0.3s;';
    document.querySelector('.divinp').appendChild(wsStatus);
    
    function updateWsStatus(status) {
        if (!document.getElementById('ws-status')) return;
        let color = '#f54343'; // vermelho (erro/fechado)
        if (status === 'connected') color = '#3afd60'; // verde
        if (status === 'connecting') color = '#ddff00'; // amarelo
        document.getElementById('ws-status').style.background = color;
        document.getElementById('ws-status').style.boxShadow = `0 0 5px ${color}`;
    }
    // Tornar função global para que `main.connectWebSocket` consiga acessá-la
    window.updateWsStatus = updateWsStatus;

    // Conectar ao WebSocket — só executado APÓS o login PIN (VAMOD_WS_SECRET preenchido).
    // Se o secret já estiver disponível (ex.: recarga com login anterior), conecta imediatamente.
    // Caso contrário, o script de login em Vamod_Garimpeiro_FK_trader.html dispara a conexão.
    if (VAMOD_WS_SECRET) {
        main.connectWebSocket(document.getElementById('pair').getAttribute('data-val'), document.getElementById('size').value);
    }

    // Expõe instância para o script de login (inline no HTML) disparar connectWebSocket após PIN
    window.vamodSign = main;

    // Adicionar versão
    let versionLink = document.createElement('a');
    let versionLabel = document.createElement('LABEL');
    versionLabel.textContent = ' Ver 0.0.5.8 (Vanilla JS) ';
    versionLabel.style.right = '15px';
    versionLabel.style.bottom = '5px';
    versionLabel.style.position = 'absolute';
    versionLink.appendChild(versionLabel);
    document.body.appendChild(versionLink);
};

window.onload = function () {
    Sign();
};
