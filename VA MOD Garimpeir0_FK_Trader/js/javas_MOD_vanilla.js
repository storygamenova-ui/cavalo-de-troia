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
let invert;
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

function OpenMenu() {
    bindOnce(document.getElementById('open_menu'), 'click', function () {
        if (this.checked) {
            document.getElementById('Menu').style.display = 'block';
            localStorage.setItem('open_menu', 'true');
            updateArrowSettings();
            return 1;
        } else {
            document.getElementById('Menu').style.display = 'none';
            localStorage.setItem('open_menu', 'false');
            updateArrowSettings();
            return 0;
        }
    }, 'openMenu');

    if (localStorage.getItem('open_menu') === 'true') {
        document.getElementById('open_menu').setAttribute('checked', 'checked');
        document.getElementById('Menu').style.display = 'block';
        return 1;
    } else {
        document.getElementById('Menu').style.display = 'none';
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
            if (invert === 1) {
                document.body.style.backgroundImage = "url('img/blok_shema_mod.png')";
            } else {
                document.body.style.backgroundImage = "url('img/blok_shema_classic.png')";
            }
            return 1;
        } else {
            localStorage.setItem(elementId, 'false');
            document.body.style.backgroundImage = 'none';
            return 0;
        }
    }, elementId + 'Pattern');

    if (localStorage.getItem(elementId) === 'true') {
        document.getElementById(elementId).setAttribute('checked', 'checked');
        if (invert === 1) {
            document.body.style.backgroundImage = "url('img/blok_shema_mod.png')";
        } else {
            document.body.style.backgroundImage = "url('img/blok_shema_classic.png')";
        }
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
    invert = handleCheckbox('invert');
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

    pair2 = $pair.getAttribute('val');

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
    mainpocmaxall = [];
    let X_price, Y_price, candleColors, openPrices;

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
    canvas.setAttribute('width', window.innerWidth);
    canvas.setAttribute('height', window.innerHeight);

    window.addEventListener('resize orientationchange', function () {
        canvas.setAttribute('width', window.innerWidth);
        canvas.setAttribute('height', window.innerHeight);
    });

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
                        if (priceData[index][0] <= main.data.data[0].close) ctx.fillStyle = 'rgba(210, 59, 59, 1)';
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
                        if (priceData[index][0] <= main.data.data[0].close) ctx.fillStyle = 'rgba(210, 59, 59, 1)';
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

            if (invert === 1) {
                ctx.fillStyle = '#d75c48';
                if (priceData[index][0] <= main.data.data[0].close) ctx.fillStyle = '#53a15f';
                if (color === 1) {
                    if (priceData[index][1] >= 5 && priceData[index][1] < 8) ctx.fillStyle = '#bf3e2a';
                    else if (priceData[index][1] >= 8 && priceData[index][1] < 10) ctx.fillStyle = '#963121';
                    else if (priceData[index][1] >= 10) ctx.fillStyle = '#6e2418';
                    if (priceData[index][0] <= main.data.data[0].close) {
                        if (priceData[index][1] == 1) ctx.fillStyle = '#ffffff';
                        else if (priceData[index][1] >= 5 && priceData[index][1] < 8) ctx.fillStyle = '#42804b';
                        else if (priceData[index][1] >= 8 && priceData[index][1] < 10) ctx.fillStyle = '#315e38';
                        else if (priceData[index][1] >= 10) ctx.fillStyle = '#203d24';
                    }
                }
            } else {
                ctx.fillStyle = '#53a15f';
                if (priceData[index][0] <= main.data.data[0].close) ctx.fillStyle = '#d75c48';
                if (color === 1) {
                    if (priceData[index][1] >= 5 && priceData[index][1] < 8) ctx.fillStyle = '#42804b';
                    else if (priceData[index][1] >= 8 && priceData[index][1] < 10) ctx.fillStyle = '#315e38';
                    else if (priceData[index][1] >= 10) ctx.fillStyle = '#203d24';
                    if (priceData[index][0] <= main.data.data[0].close) {
                        if (priceData[index][1] >= 5 && priceData[index][1] < 8) ctx.fillStyle = '#bf3e2a';
                        else if (priceData[index][1] >= 8 && priceData[index][1] < 10) ctx.fillStyle = '#963121';
                        else if (priceData[index][1] >= 10) ctx.fillStyle = '#6e2418';
                    }
                }
            }

            if (priceData[index][1] == 1) ctx.fillStyle = '#ffffff';

            ctx.fillRect(0, rowHeight * index, (barWidth / volumeScale) * volumeBarWidth, rowHeight - (rowHeight / 100));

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
                if (timer === 1) {
                    if (sec <= '45' && sec > '35') ctx.fillStyle = '#ffff00';
                    if (sec <= '35' && sec > '30') ctx.fillStyle = '#ff0000';
                } else {
                    if (sec >= '15' && sec < '25') ctx.fillStyle = '#ffff00';
                    if (sec >= '25' && sec < '30') ctx.fillStyle = '#ff0000';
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
                ctx.fillText(priceData[index][0], ((canvas.width / 100) * 15.5), (rowHeight * index + (rowHeight / 2)) + 14);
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
                ctx.lineWidth = 2;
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
                if (hour < 10) hour = '0' + plus;
                if (clockStr > 59) clockStr = '00';
                if (clockStr <= '45' && clockStr > '35') ctx.fillStyle = '#ffff00';
                if (clockStr <= '35' && clockStr > '30') ctx.fillStyle = '#ff0000';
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
                if (clockStr >= '15' && clockStr < '25') ctx.fillStyle = '#ffff00';
                if (clockStr >= '25' && clockStr < '30') ctx.fillStyle = '#ff0000';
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
        let avgdelta = 0, cumulativedelta = 0;

        let arrowDirection, tickScale, dataticks, raplength;
        let convertedData = [], rapconverted, rateandpoc = [], candlesdata = [], hitArea = [];

        let periodValue = $period.value;

        // Inicializar contadores
        let zeroticksell0 = 0, zeroticksell0_b = 0, zeroticksell0_s = 0;
        let zeroticksell1 = 0, zeroticksell1_b = 0, zeroticksell1_s = 0;
        let zeroticksell2 = 0, zeroticksell2_b = 0, zeroticksell2_s = 0;
        let zeroticksell3 = 0, zeroticksell3_b = 0, zeroticksell3_s = 0;
        let zeroticksell4 = 0, zeroticksell4_b = 0, zeroticksell4_s = 0;
        let zeroticksell5 = 0, zeroticksell5_b = 0, zeroticksell5_s = 0;
        let zeroticksell6 = 0, zeroticksell6_b = 0, zeroticksell6_s = 0;
        let zeroticksell7 = 0, zeroticksell7_b = 0, zeroticksell7_s = 0;
        let zeroticksell8 = 0, zeroticksell8_b = 0, zeroticksell8_s = 0;
        let zeroticksell9 = 0, zeroticksell9_b = 0, zeroticksell9_s = 0;
        let zeroticksell10 = 0, zeroticksell10_b = 0, zeroticksell10_s = 0;
        let zeroticksell11 = 0, zeroticksell11_b = 0, zeroticksell11_s = 0;
        let zeroticksell12 = 0, zeroticksell12_b = 0, zeroticksell12_s = 0;
        let zeroticksell13 = 0, zeroticksell13_b = 0, zeroticksell13_s = 0;
        let zeroticksell14 = 0, zeroticksell14_b = 0, zeroticksell14_s = 0;
        let zeroticksell15 = 0, zeroticksell15_b = 0, zeroticksell15_s = 0;
        let zeroticksell16 = 0, zeroticksell16_b = 0, zeroticksell16_s = 0;
        let zeroticksell17 = 0, zeroticksell17_b = 0, zeroticksell17_s = 0;
        let zeroticksell18 = 0, zeroticksell18_b = 0, zeroticksell18_s = 0;
        let zeroticksell19 = 0, zeroticksell19_b = 0, zeroticksell19_s = 0;
        let zeroticksell20 = 0, zeroticksell20_b = 0, zeroticksell20_s = 0;
        let zeroticksell21 = 0, zeroticksell22 = 0, zeroticksell23 = 0;
        let zeroticksell24 = 0, zeroticksell25 = 0, zeroticksell26 = 0;
        let zeroticksell27 = 0, zeroticksell28 = 0, zeroticksell29 = 0;
        let zeroticksell30 = 0, zeroticksell31 = 0, zeroticksell32 = 0;
        let zeroticksell33 = 0, zeroticksell34 = 0, zeroticksell35 = 0;
        let zeroticksell36 = 0, zeroticksell37 = 0, zeroticksell38 = 0;
        let zeroticksell39 = 0, zeroticksell40 = 0, zeroticksell41 = 0;
        let zeroticksell42 = 0, zeroticksell43 = 0, zeroticksell44 = 0;
        let zeroticksell45 = 0, zeroticksell46 = 0, zeroticksell47 = 0;
        let zeroticksell48 = 0, zeroticksell49 = 0, zeroticksell50 = 0;

        for (let j = 0; j < periodValue; j++) {
            if (!data[j].tick) break;
            dataticks = data[j].tick.length;
            if (dataticks > ticksmax) ticksmax = dataticks;

            convertedData = [];
            for (let i = 0; i < dataticks; i++) {
                if (!convertedData[data[j].tick[i].close]) convertedData[data[j].tick[i].close] = 1;
                else convertedData[data[j].tick[i].close]++;
            }

            rateandpoc = [];
            for (const p in convertedData) rateandpoc.push([p, convertedData[p]]);

            raplength = rateandpoc.length;
            let rprev;
            rapconverted = [];

            for (let r = 0; r < raplength; r++) {
                if (Number(rateandpoc[r][0]) > 0) {
                    rprev = r;
                    price = rateandpoc[r][0];
                    for (let s = 0; s < raplength; s++) {
                        if (Number(rateandpoc[s][0]) > price) {
                            price = rateandpoc[s][0];
                            rprev = s;
                            if (r > 0) r--;
                        }
                    }
                    rapconverted.push([price, rateandpoc[rprev][1]]);
                    rateandpoc[rprev][0] = 0;
                }
            }
            candlesdata.push(rapconverted);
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
        let ladderbuyverify, laddersellverify;
        let pocprevmax2, pricenextmax2, middle, colorstyle;
        let lentghzero, zeroticksell, buyarrow, sellarrow, indecisionarrow, ia;
        let po_up, procent_rassh, rash_down, arrow_down_x, arrow_down_y;
        let x, y;

        let color_trend = [], arrow_trend = [], color_poc = [], arrow_poc = [];
        let color_rate = [], arrow_rate = [], color_density = [], arrow_density = [];
        let color_maxx = [], arrow_maxx = [], color_candle = [], arrow_candle = [];
        let pocmaxall = [], tick_color = [];

        let color_buy = "", color_sell = 'rgba(210, 59, 59, 1)';
        let color_indecision = 'rgba(255,255,255, 1)', color_default = "";
        let tickszero = [];

        for (let i = 0; i < qntcandles; i++) {
            teste = [];
            let qnticks = candlesdata[i].length;
            candleRowHeight = ((data[i].tick.length / tickScale) * rowHeight) / qnticks;
            candleClose = data[i].tick[0].close;

            open[i] = openPrices[i];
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
            zeroticksell = 0;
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
                    tickszero[j] = [candlesdata[i][j][0], candlesdata[i][j][1], 0, color_tickszerp];
                }
            }

            pocmaxall[i] = [pricemaxx, lengthmax];

            for (let length = qnticks - 1; length >= 0; length--) {
                if (candlesdata[i][length][1] - candlesdata[i][length === 0 ? length : length - 1][1] > 0 && candlesdata[i][length][0] < candleClose) negticksbuy++;
                if (candlesdata[i][length][0] < candleClose) {
                    if (candlesdata[i][length][1] - candlesdata[i][length][1] >= 0 && negticksbuy <= 0) {
                        if (candlesdata[i][length][1] - candlesdata[i][length === 0 ? length : length - 1][1] <= 30) {
                            if (zerocountbuy === 0) {
                                ticksofbuy++;
                                if (ticksofbuy > 2) ladderbuyverify = true;
                                if (candlesdata[i][length][1] - candlesdata[i][length === 0 ? length : length - 1][1] === 0) zerocountbuy++;
                            }
                        }
                    }
                }
            }

            for (let length = 0; length < qnticks; length++) {
                if (length > 0) {
                    if (candlesdata[i][length][1] - candlesdata[i][length - 1][1] < 0 && candlesdata[i][length][0] > candleClose) negticksell++;
                    if (candlesdata[i][length][0] <= candleClose) {
                    } else {
                        if (candlesdata[i][length][1] - candlesdata[i][length][1] >= 0 && negticksell <= 0) {
                            if (candlesdata[i][length][1] - candlesdata[i][length - 1][1] <= 30) {
                                if (zeroticksell === 0) {
                                    ticksofsell++;
                                    if (ticksofsell > 2) laddersellverify = true;
                                    if (candlesdata[i][length][1] - candlesdata[i][length - 1][1] === 0) zeroticksell++;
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
                    if (pricemax < candleClose) color_text = '#008f1d';
                    if (pricemax > candleClose) color_text = '#d75c48';
                    if (Number(candlesdata[i][length][0]) === candleClose) color_text = '#ffffff';
                }

                if (invert === 1) {
                    ticks += 1;
                    ctx.fillStyle = '#930000';
                    if (candlesdata[i][length][0] <= candleClose) {
                        ctx.fillStyle = '#005811';
                        buymaxall += candlesdata[i][length][1];
                        buyticks += 1;
                    } else {
                        sellmaxall += candlesdata[i][length][1];
                        sellticks += 1;
                    }
                    colorstyle = ctx.fillStyle;
                    switch (colorstyle) {
                        case '#930000': tick_color[length] = 'red'; break;
                        case '#005811': tick_color[length] = 'green'; break;
                    }
                    delta = buymaxall - sellmaxall;
                    if (color === 1) {
                        if (candlesdata[i][length][1] >= 6) ctx.fillStyle = '#2e0000';
                        if (candlesdata[i][length][1] >= 4 && candlesdata[i][length][1] < 6) ctx.fillStyle = '#610000';
                        if (candlesdata[i][length][0] <= candleClose) {
                            if (candlesdata[i][length][1] >= 6) ctx.fillStyle = '#002908';
                            if (candlesdata[i][length][1] >= 4 && candlesdata[i][length][1] < 6) ctx.fillStyle = '#005c12';
                        }
                    }
                } else {
                    ctx.fillStyle = '#005811';
                    if (candlesdata[i][length][0] <= candleClose) ctx.fillStyle = '#930000';
                    if (color === 1) {
                        if (candlesdata[i][length][1] >= 6) ctx.fillStyle = '#002908';
                        if (candlesdata[i][length][1] >= 4 && candlesdata[i][length][1] < 6) ctx.fillStyle = '#0a4500';
                        if (candlesdata[i][length][0] <= candleClose) {
                            if (candlesdata[i][length][1] >= 6) ctx.fillStyle = '#2e0000';
                            if (candlesdata[i][length][1] >= 4 && candlesdata[i][length][1] < 6) ctx.fillStyle = '#610000';
                        }
                        if (candlesdata[i][length][1] == 1) ctx.fillStyle = '#ffffff';
                    }
                }

                if (candlesdata[i][length][1] == 1) ctx.fillStyle = '#ffffff';

                candleWidthCalc = (candleWidth / 100) * (candlesdata[i][length][1] / (pocmaxx / 100));
                ctx.fillRect(candleWidth * ((periodValue - 1) - i), canvas.height - (candleRowHeight * (qnticks - length)), candleWidthCalc - ((candleWidthCalc / 100) * 10), candleRowHeight - (candleRowHeight / 100));

                hitArea.hp = canvas.height - (candleRowHeight * (qnticks - length));
                hitArea.hh = candleRowHeight;
                hitArea.wp = candleWidth * ((periodValue - 1) - i);
                hitArea.ww = (candleWidth / 100) * (pocmaxx / (pocmaxx / 100));

                if (main.hitTest(hitArea) || (selectedPrice === candlesdata[i][length][0])) {
                    const priceStr = candlesdata[i][length][0];
                    ctx.fillStyle = 'rgba(0, 33, 56, 0.61)';
                    ctx.fillRect((candleWidth * ((periodValue - 1) - i)) + hitArea.ww - 1, hitArea.hp + (hitArea.hh / 2) - 20, priceStr.slice(obrez, 12).length * 10, 20);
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
                    ctx.fillText(priceStr.slice(obrez, 12), (candleWidth * ((periodValue - 1) - i)) + hitArea.ww, hitArea.hp + (hitArea.hh / 2) - 5);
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
                if (1 === 1) {
                    for (let z = 0; z <= 20; z++) {
                        if (tickszero[z] !== undefined) {
                            if (tickszero[z][0] === candlesdata[i][length][0]) {
                                let varName = 'zeroticksell' + z;
                                let buyVar = varName + '_b';
                                let sellVar = varName + '_s';
                                eval(varName + ' += candlesdata[i][length][1]');
                                if (tick_color[length] === 'red') eval(sellVar + ' -= candlesdata[i][length][1]');
                                if (tick_color[length] === 'green') eval(buyVar + ' += candlesdata[i][length][1]');
                                tickszero[z][2] = i;
                            }
                        }
                    }
                }
            }

            ia = 0;
            if (1 === 1) {
                if (i === (qntcandles - 1)) {
                    ctx.font = 'bolder 14px Verdana';
                    for (let z = 0; z <= 10; z++) {
                        let varTotal = eval('zeroticksell' + z);
                        if (varTotal > 0) {
                            if (tickszero[z][2] > 0) {
                                ia += 15;
                                ctx.fillStyle = tickszero[z][3];
                                ctx.fillText(tickszero[z][0].slice(obrez, 12), (canvas.width / 2) + ((canvas.width / 2) - 170), (canvas.height / 2) - ((canvas.height / 2) - (28 + ia)));
                                let pricelength = tickszero[z][0].slice(obrez, 12).length;
                                ctx.fillStyle = '#ffffff';
                                let buyVal = eval('zeroticksell' + z + '_b');
                                let sellVal = eval('zeroticksell' + z + '_s');
                                ctx.fillText("  ".repeat(pricelength) + " => " + buyVal + " : " + sellVal + " = ", (canvas.width / 2) + ((canvas.width / 2) - 170), (canvas.height / 2) - ((canvas.height / 2) - (28 + ia)));
                                let delta_ = (buyVal + sellVal);
                                let textl = (" => " + buyVal + " : " + sellVal + " =").length;
                                ctx.fillStyle = delta_ < 0 ? '#f54343' : '#3afd60';
                                ctx.fillText(("  ".repeat((textl + pricelength) - 2)) + "" + delta_, (canvas.width / 2) + ((canvas.width / 2) - 170), (canvas.height / 2) - ((canvas.height / 2) - (28 + ia)));
                            }
                        }
                    }
                }
            }

            avgdelta += delta > 0 ? delta : delta * -1;
            cumulativedelta += delta;

            x = X_price[i];
            y = Y_price[i];
            difpoc = pocmax - pocnextmax;

            if (i <= 1) {
                buyarrow = "⭡";
                sellarrow = "⭣";
                indecisionarrow = "⭥";

                let formatpricemax = pricemax === 0 ? pricemax : +pricemax.toString().split('.')[1];
                let formatpricenextmax = pricenextmax2 === 0 ? pricenextmax2 : +pricenextmax2.toString().split('.')[1];

                if (formatpricemax.toString().length - formatpricenextmax.toString().length > 0) {
                    let repeat = formatpricemax.toString().length - formatpricenextmax.toString().length;
                    formatpricenextmax = +String(formatpricenextmax + "0".repeat(repeat));
                }
                if (formatpricenextmax.toString().length - formatpricemax.toString().length > 0) {
                    let repeat = formatpricenextmax.toString().length - formatpricemax.toString().length;
                    formatpricemax = +String(formatpricemax + "0".repeat(repeat));
                }

                switch (i) {
                    case 0: difprice = formatpricemax - formatpricenextmax; break;
                    case 1: difprice = formatpricenextmax - formatpricemax; break;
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
                ctx.fillStyle = '#ddff00';
                ctx.fillText("VOL:" + (sellmaxall + buymaxall), x, y - (vremya_size * 6.6));
                ctx.fillStyle = '#ffffff';
                ctx.fillText("D:" + delta, x, y - (vremya_size * 7.6));
                ctx.fillText("T:" + ticks, x, y - (vremya_size * 8.6));
                ctx.fillText("CD: 0", x, y - (vremya_size * 9.6));
            }

            // Volume máximo
            if (max_obj === 1) {
                if (max_obj_color === 1) ctx.fillStyle = color_text;
                else ctx.fillStyle = '#ffffff';
                pricemax = pricemax.slice(obrez, 12);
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

            // Setas grandes
            if (Strelki_On === 1) {
                if (i === 1) {
                    const centerX = (canvas.width / 2);
                    const centerY = (canvas.height / 10);
                    arrow_down_x = centerX;
                    arrow_down_y = centerY + 330;
                    ctx.font = ur_str_size + 'px Verdana';
                    if (color_text === '#d75c48') {
                        ArrowDraw(ctx, 'up', centerX, centerY, 150, 150, 'green', 1, 'str');
                        ArrowDraw(ctx, 'down', arrow_down_x, arrow_down_y, 150, 150, 'red', 1, 'fill');
                        ctx.fillText(candleClose, centerX + 30, arrow_down_y / 1.6);
                        if (strelki_procent === 1) {
                            ctx.fillStyle = '#fff';
                            ctx.fillText(rash_down + '%', centerX + 50, arrow_down_y / po_up * 1.5);
                            ctx.fillText(rash_up + '%', centerX + 50, arrow_down_y / po_up);
                        }
                    } else if (color_text === '#008f1d') {
                        ArrowDraw(ctx, 'up', centerX, centerY, 150, 150, 'green', 1, 'fill');
                        ArrowDraw(ctx, 'down', arrow_down_x, arrow_down_y, 150, 150, 'red', 1, 'str');
                        ctx.fillText(candleClose, centerX + 30, arrow_down_y / 1.6);
                        if (strelki_procent === 1) {
                            ctx.fillStyle = '#fff';
                            ctx.fillText(rash_down + '%', centerX + 50, arrow_down_y / po_up * 1.5);
                            ctx.fillText(rash_up + '%', centerX + 50, arrow_down_y / po_up);
                        }
                    } else if (color_text === '#ffffff') {
                        ArrowDraw(ctx, 'up', centerX, centerY, 150, 150, 'green', 1, 'str');
                        ArrowDraw(ctx, 'down', arrow_down_x, arrow_down_y, 150, 150, 'red', 1, 'str');
                        ctx.fillText((candleClose + ' закр. на макс. объёме'), centerX + 30, arrow_down_y / 1.6);
                        if (strelki_procent === 1) {
                            ctx.fillStyle = '#fff';
                            ctx.fillText(rash_down + '%', centerX + 50, arrow_down_y / po_up * 1.5);
                            ctx.fillText(rash_up + '%', centerX + 50, arrow_down_y / po_up);
                        }
                    }
                }
            }
        }

        if (isVisible($preload)) {
            console.log('Carregamento concluído');
            hideElement($preload, 'fade');
        }
    };

    this.connectWebSocket = function (pairName = 'EURUSD', barSize = 60) {
        if (window.location.hostname.length !== currentHostname.length) return;

        console.log('Carregando dados...');
        showElement($preload, 'fade');

        const selectedValue = $pair.getAttribute('val');
        const selectedElement = document.getElementById(selectedValue.replace(/[/]/g, '_')) ||
            document.querySelector('.sels[val="' + selectedValue + '"]');
        if (!selectedElement) {
            console.error('Ativo não encontrado:', selectedValue);
            hideElement($preload, 'fade');
            return;
        }
        let selectedPlatform = selectedElement.getAttribute('data');

        if (selectedPlatform !== currentPlatform || !websocket) {
            currentPlatform = selectedPlatform;
            if (websocket) websocket.close();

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
                if (currentPlatform === 'OlympTrade') {
                    let sendMsg = '[{"t":2,"e":4,"d":[{"p":"' + pairName + '","tf":' + barSize + '}]}]';
                    websocket.send(sendMsg);
                }
                if (currentPlatform === 'Binary') {
                    websocket.send('{"ticks_history":"' + pairName + '","style":"ticks","end":"latest","count":20,"subscribe":1,"req_id":1,"passthrough":{}}');
                }
                if (currentPlatform === 'Binomo') {
                    websocket.send(JSON.stringify({ type: 'auth', token: '', deviceId: '' }));
                }
            };

            websocket.onclose = function () {
                console.log('Conexão fechada...');
                main.connectWebSocket($pair.getAttribute('val'), $size.value);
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
                        console.error('Falha na autenticação Binomo:', parsed.message);
                        return;
                    }
                    if (!parsed.data || !parsed.data[0] || !parsed.data[0].assets) return;
                    if (parsed.data[0].assets && parsed.data[0].assets[0].created_at) {
                        console.log('Tick Binomo recebido:', parsed.data[0].assets[0].rate);
                        hideElement($preload, 'fade');
                        timer_temp = parsed.data[0].assets[0].created_at;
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
                        websocket.send(JSON.stringify({ type: 'auth', token: '', deviceId: '' }));
                        console.log('Autenticando via proxy');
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
            if (arrayprice[0].d) {
                if (lastQuote === arrayprice[0].d[0].close) duplicateCount++;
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
                    let baseCandle = {};
                    baseCandle.pair = arrayprice.p;
                    baseCandle.time = timestamp - (timestamp % $size.value);
                    baseCandle.open = +arrayprice.q;
                    baseCandle.low = +arrayprice.q;
                    baseCandle.high = +arrayprice.q;
                    baseCandle.close = +arrayprice.q;
                    for (index = 0; index < 72; index++) {
                        newCandle.data.push(baseCandle);
                        baseCandle.time = timestamp - $size.value;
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
                if (lastQuote === arrayprice.tick.quote) duplicateCount++;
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
                    let baseCandle = {};
                    baseCandle.pair = arrayprice.symbol;
                    baseCandle.time = timestamp - (timestamp % $size.value);
                    baseCandle.open = +arrayprice.quote;
                    baseCandle.low = +arrayprice.quote;
                    baseCandle.high = +arrayprice.quote;
                    baseCandle.close = +arrayprice.quote;
                    for (index = 0; index < 72; index++) {
                        newCandle.data.push(baseCandle);
                        baseCandle.time = timestamp - $size.value;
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
                if (lastQuote === arrayprice.data[0].assets[0].rate) duplicateCount++;
            }

            if (arrayprice.errors[0]) {
                newCandle = { "servertime": 1234567890 };
            } else if (arrayprice.data[0].assets) {
                arrayprice = arrayprice.data[0].assets[0];

                if (okrugl_on === 1) {
                    let num = arrayprice.rate;
                    let KF = Math.pow(10, okrugl);
                    arrayprice.rate = Math.trunc(num * KF) / KF;
                }

                timestamp = String(Date.parse(arrayprice.created_at));
                let tim_00 = Date.parse(arrayprice.created_at);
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
                    let baseCandle = {};
                    baseCandle.pair = arrayprice.ric;
                    baseCandle.time = timestamp - (timestamp % $size.value);
                    baseCandle.open = +arrayprice.rate;
                    baseCandle.low = +arrayprice.rate;
                    baseCandle.high = +arrayprice.rate;
                    baseCandle.close = +arrayprice.rate;
                    for (index = 0; index < 72; index++) {
                        newCandle.data.push(baseCandle);
                        baseCandle.time = timestamp - $size.value;
                    }
                }
            }
            main.processCandle(newCandle);
        }

        Menu();
    };

    this.indi = function () {
        let length, i;
        if (!main.data) return;
        if (window.location.hostname.length !== currentHostname.length) return;

        const data = main.data.data;
        if (!data[0].tick) return;

        let periodValue = $period.value;
        let priceCounts = [], maxCount = 0, priceList = [];

        for (i = 0; i < periodValue; i++) {
            if (!data[i].tick) break;
            for (length = 0; length < data[i].tick.length; length++) {
                if (!priceCounts[data[i].tick[length].close]) priceCounts[data[i].tick[length].close] = 1;
                else priceCounts[data[i].tick[length].close]++;
            }
        }

        for (const price in priceCounts) {
            if (priceCounts[price] > maxCount) maxCount = priceCounts[price];
            priceList.push([price, priceCounts[price]]);
        }

        let listLength = priceList.length;
        let maxIndex, sortedData = [];
        let currentPrice;

        for (i = 0; i < listLength; i++) {
            if (Number(priceList[i][0]) > 0) {
                maxIndex = i;
                currentPrice = priceList[i][0];
                for (length = 0; length < listLength; length++) {
                    if (Number(priceList[length][0]) > currentPrice) {
                        currentPrice = priceList[length][0];
                        maxIndex = length;
                        if (i > 0) i--;
                    }
                }
                sortedData.push([currentPrice, priceList[maxIndex][1]]);
                priceList[maxIndex][0] = 0;
            }
        }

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
                    localStorage.setItem('data', JSON.stringify(main.data));
                }
            } else {
                if (candleData.close) {
                    serverErrorCount = 0;
                    if (main.data.data[0].high < candleData.high) main.data.data[0].high = candleData.high;
                    if (main.data.data[0].low > candleData.low) main.data.data[0].low = candleData.low;
                    document.getElementById('tikokrugl').setAttribute('value', main.data.data[0].close);
                    if (main.data.data[0].close !== candleData.close) {
                        main.data.data[0].close = candleData.close;
                        if (!main.data.data[0].tick) {
                            main.data.data[0].tick = [];
                            main.data.data[0].tick.push(candleData);
                        } else {
                            main.data.data[0].tick.unshift(candleData);
                        }
                    }
                }
            }
            requestAnimationFrame(main.indi);
        } else {
            if (candleData.data) {
                if (!isConnected) {
                    const savedData = JSON.parse(localStorage.getItem('data'));
                    if (savedData) {
                        if (savedData.pair === candleData.pair && savedData.barsize === candleData.barsize) {
                            main.data = savedData;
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
            pair: $pair.getAttribute('val'),
            period: $period.value,
            size: $size.value,
            date: savedSettings.date
        };

        serverErrorCount = 0;
        localStorage.setItem('dsav', JSON.stringify(settings));
        main.connectWebSocket($pair.getAttribute('val'), $size.value);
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
            if (this.getAttribute('val') !== $pair.getAttribute('val')) {
                $pair.setAttribute('val', this.getAttribute('val'));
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
        background: 'Fundo', color: 'Cores de Valorização', invert: 'Cores de Tendência',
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
            pair: $pair.getAttribute('val'),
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
                document.querySelector('.sels[val="' + savedSettings.pair + '"]');
            if (savedPairElement) {
                $pair.setAttribute('val', savedSettings.pair);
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

    // Conectar ao WebSocket
    main.connectWebSocket(document.getElementById('pair').getAttribute('val'), document.getElementById('size').value);

    // Adicionar versão
    let versionLink = document.createElement('a');
    let versionLabel = document.createElement('LABEL');
    versionLabel.textContent = ' Ver 0.0.3.1 (Vanilla JS) ';
    versionLabel.style.right = '15px';
    versionLabel.style.bottom = '5px';
    versionLabel.style.position = 'absolute';
    versionLink.appendChild(versionLabel);
    document.body.appendChild(versionLink);
};

window.onload = function () {
    Sign();
};
