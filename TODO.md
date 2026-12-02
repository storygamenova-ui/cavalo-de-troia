# TODO VAMOD

Atualizado em: 2026-12-01 (Sessão #23 -- Integração Synthetic Flow DOM + Setup do Ambiente Local)

## Status atual

v0.0.9.2 (Timing Engine Shadow Audit OS #005B) — Telemetria Científica em Modo Sombra:
1. **Zero Alteração Operacional**:
   - `signalDirection`, `callScore`, `putScore`, `Ghost Sniper`, `isEntryWindow`, `AutoSniper` e `/api/signal` 100% INTOCADOS.
2. **Motor de Auditoria de Timing (OS #005B)**:
   - `window._timingAudit`: métricas individuais por segundo de disparo real (`sec52` a `sec58`).
   - `window._timingSignalLog`: buffer FIFO de sinais reais com segundo de entrada, preço e resultado.
   - `window._virtualTimingAudit`: simulação paralela (shadow mode) para cada sinal disparado aos :52s, capturando os preços reais de :53s a :57s e medindo seus resultados individuais contra o fechamento da vela seguinte.
   - `window._timingComparison`: comparador estatístico direto entre `real52WR` vs `virtual53WR`..`virtual57WR`.
   - `window._noiseAudit`: métrica de ruído (`lostByNoise`: perdas por $\le 0.05$ pips vs perdas direcionais reais).
   - `window.exportTimingAudit()`: exportador estruturado completo.
3. Calibração Operacional OS #005A mantida (Tug-of-War 30/45, Stacking 40, Trap+Delta 10, Combos +10).
Sintaxe validada com `node -c`.

---

## Sessão #23 (2026-12-01) — Integração Synthetic Flow DOM + Setup do Ambiente Local

### O que foi feito

- [x] **Integração do módulo `tick_engine.js` (Synthetic Flow DOM)**:
  - Adicionada tag `<script src="js/modules/synthetic_flow/tick_engine.js">` em `Vamod_Garimpeiro_FK_trader.html`, antes de `floating_chart.js`.
  - Instanciado `window.syntheticFlowTickEngine` em `javas_MOD_vanilla.js` antes de `this.connectWebSocket`.
  - Adicionado bloco de ingestão `window.syntheticFlowTickEngine.ingest({...})` no ramo Binomo de `preprocessData`, logo após `arrayprice = arrayprice.data[0].assets[0]`.
  - Commit `e6b9550` na branch `feat/synthetic-flow-dom` (push confirmado no remote).

- [x] **Criação do ambiente virtual Python (`vamod/`)**:
  - Virtualenv criado com `python -m venv vamod`.
  - Dependências instaladas: `python-dotenv>=1.0.0` e `websockets>=15.0`.

- [x] **Criação do `.env`**:
  - `BINOMO_AUTH_TOKEN`, `BINOMO_DEVICE_ID`, `BINOMO_WS_URL` preenchidos.
  - Porta alterada de `8888` para `17432` (`VAMOD_PORT=17432`) para evitar conflito.
  - `VAMOD_WS_SECRET=vamod2026local` fixado para estabilizar o handshake JS↔proxy.

- [x] **Correção da porta do WebSocket no JS**:
  - `VAMOD_PROXY_WS` estava hardcoded em `ws://localhost:8889/ws`.
  - Corrigido para `ws://localhost:17433/ws` (porta real do WS server).

- [x] **Atualização do `VAMOD.bat`**:
  - URL do browser atualizada para `http://localhost:17432/Vamod_Garimpeiro_FK_trader.html`.

---

## Sessão #22 (2026-11-24) -- Ordem de Serviço #005B: Timing Engine Audit (Shadow Mode) (v0.0.9.2)

- [x] **Instrumentação Shadow Mode OS #005B (`signal_hud.js`) (v0.0.9.2)**:
  - Implementada coleta de timing real e amostragem contínua de preços virtuais (53s..57s) para sinais de 52s.
  - Avaliação automatizada de desfechos reais e virtuais na transição de velas via `_evaluatePendingTimingSignals(data)`.
  - Criado agregador `_recalcTimingAudit()` com comparador direto `window._timingComparison` e detector de ruído `window._noiseAudit`.
  - Adicionado exportador `window.exportTimingAudit()`.
  - Métrica de aprovação para futura OS #006 estabelecida: Virtual55 ou Virtual56 superar Real52 por mínimo 5 p.p. em pelo menos 100 sinais analisados.
  - Zero alterações em regras operacionais, thresholds ou rotas.

- [x] **Dashboard de Telemetria em Tempo Real (`backtest.html` & `vamod_server.py`)**:
  - `vamod_server.py`: adicionado agregador de `timing_stats`, `timing_52`, `timing_late` e `noise_stats` em `get_summary()`.
  - `backtest.html`: adicionados 3 cards em tempo real no grid live (WR :52s Prematuro, WR :55s~:57s Elite, Perdas por Ruído ≤0.05p).
  - Adicionada aba dedicada `⏱️ AUDITORIA DE TIMING & RUÍDO (OS #005B)` com tabela detalhada segundo a segundo (:52 a :58) e barra diagnóstica de ruído vs direcional.
  - Identificação visual imediata nas linhas de simulação com badges de segundo de disparo e etiqueta `🪤 RUÍDO` / `❌ DIRECIONAL`.
  - Botão de exportação instantânea do JSON de auditoria de timing.

- [x] **Calibração Operacional OS #005A (`signal_hud.js`) (v0.0.9.1)**:
  - Adotada abordagem conservadora: Trap Sellers/Buyers não são descartados às cegas, mas condicionados ao Delta (`candleDelta > 5` ou `candleDelta < -5`) somando +10.
  - Stacking separado de Iceberg com pontuações dedicadas (+40 Stacking, +10 Iceberg Buy, +15 Iceberg Sell).
  - Tug-of-War elevado para 30/45 pts.
  - POC Shift Up elevado para 15 pts, Shift Down desabilitado (+0).
  - Adicionados amplificadores de Combo (+10 para Stack+VWAP e Stack+Delta).
  - Removida penalidade agressiva de -10 para manter estabilidade amostral gradual.
  - Corrigido bug de unshift em putReasons na absorção de topo.
  - Mantida integridade total de assinaturas, HUD, Ghost Sniper, /api/signal e MicroVWAP V2.

---

## Sessão #22 (2026-11-24) -- Ordem de Serviço #005: Adaptive Evidence-Based Scoring (v0.0.9.0)

- [x] **Calibração Operacional OS #005 (`signal_hud.js`) (v0.0.9.0)**:
  - Recalibrados pesos de pontuação com base nas taxas de vitória reais de 291 sinais auditados.
  - Implementados amplificadores de combo (+10 para Stacking+VWAP e Stacking+Delta).
  - Implementada penalidade (-10 para Iceberg+Trap).
  - Desligados os fatores comprovadamente perdedores (Trapped Sellers = 0, POC Shift Down = 0).
  - Mantida integridade total de assinaturas, HUD, Ghost Sniper, /api/signal e MicroVWAP V2.

- [x] **Instrumentação OS #004 (`signal_hud.js`) (v0.0.8.9)**:
  - Criado buffer `window._factorAuditLog` (FIFO 1000) mapeando cada um dos 17 fatores de confluência ativos em cada sinal.
  - Avaliação automática do desfecho do sinal pós-fechamento via `_evaluatePendingFactorSignals(data)`.
  - Criado agregador de estatísticas individuais `window._factorStats`.
  - Criado ranking dinâmico `window._confluenceRanking` ordenado por WinRate.
  - Criada auditoria de sinergia de combinações `window._comboStats` para 8 pares estratégicos.
  - Criada correlação de pesos `window._weightAudit` (peso no código vs WinRate real).
  - Implementada taxonomia automática: `ELITE`, `FORTE`, `NEUTRO`, `FRACO` e `DESCARTÁVEL`.
  - Criada função `window.exportFactorAudit()` com retorno estruturado e log no console.
  - Zero alterações em scores, thresholds, payloads da API, Ghost Sniper, HUD ou regras operacionais.

- [x] **Instrumentação OS #003 (`signal_hud.js`) (v0.0.8.8)**:
  - Criado objeto consolidado `window._icebergAudit` (total, wins, losses, draws, winRate, buy/sell).
  - Criado buffer circular `window._icebergSignalLog` (FIFO 1000) com métricas detalhadas de cada nível iceberg.
  - Implementada classificação experimental: `ICEBERG_FRACO`, `ICEBERG_MEDIO`, `ICEBERG_FORTE`.
  - Adicionado rastreador de persistência (`persistenceTicks`) com mapa de persistência e expiração anti-leak.
  - Criados agregadores `window._icebergClassStats`, `window._icebergStackStats` e `window._icebergPocStats`.
  - Implementada avaliação automática de desfecho pós-vela `_evaluatePendingIcebergSignals(data)`.
  - Criado exportador global `window.exportIcebergAudit()`.
  - Zero alterações em scores, thresholds, payloads da API, Ghost Sniper, HUD ou regras operacionais.

- [x] **Instrumentação OS #002 (`signal_hud.js`) (v0.0.8.7)**:
  - Expandido registro de `window._vwapSignalLog` com `signalTimestamp`, `signalCandleTime`, `signalDirection`, `signalScore`, `currentClose`, `institutionalVWAP`, `vwapDiffPips`, `buyPct`, `delta`, `pocZone`, `result: null`, `closeNext: null`, `isStretchCall`, `isStretchPut`.
  - Avaliação automática do desfecho do sinal na vela subsequente via `_evaluatePendingVwapSignals(data)` chamada a cada tick no início de `renderSignalHUD()`.
  - Criado `window._vwapPerformance` computando `totalSignals`, `wins`, `losses`, `draws` e `winRate`.
  - Criado `window._vwapStretchStats` segregando métricas e assertividade de CALLs e PUTs operados em estiramento de VWAP.
  - Criado `window._vwapDistanceStats` com segmentação em faixas de distância: `0-2 pips`, `2-4 pips`, `4-6 pips` e `6+ pips` para descoberta de borda estatística.
  - Criada função `window.exportVwapPerformance()` com exportação estruturada e log formatado no console.
  - Zero alterações em scores, thresholds, payloads da API, Ghost Sniper, HUD ou regras operacionais.

- [x] **Instrumentação OS #001 (`signal_hud.js`) (v0.0.8.6)**:
  - Criado objeto de métricas `window._vwapAuditStats`.
  - Rastreadas distâncias média/máxima, eventos de estiramento (`stretchCallCount`/`stretchPutCount`) e cruzamentos (`crossAboveCount`/`crossBelowCount`).
  - Criado buffer circular `window._vwapSignalLog` (FIFO 500) armazenando sinais ativos com métricas completas de contexto.
  - Implementada função global `window.exportVwapAudit()`.
  - Zero alterações em scores, thresholds, payloads ou regras operacionais.
- [x] **Rolling Micro-VWAP & Auto-Scale Decimal (v0.0.8.5)**:
  - Transformada a linha visual da VWAP no Gráfico Flutuante e no Footprint em Rolling Window de 6 velas.
  - Calibrado multiplicador de estiramento dinâmico em `signal_hud.js` para ativos de 10 decimais.
- [x] **Refatoração Cirúrgica MicroVWAP V2 (`signal_hud.js`) (v0.0.8.4)**:
  - Substituído modelo de média simples por ponderação adaptativa por deslocamento de ticks (`// VAMOD VWAP V2`).
  - Integrado `institutionalVWAP` com delta bias leve via `all_cd_info[0].totalVol`.
  - Mantida integridade total de `renderSignalHUD()`, `window._lastSniperDecision`, `/api/signal` e variáveis de score (`isVwapOverstretchedBuy/Sell`).
- [x] **Seletor de Modo dos Clusters Laterais (v0.0.8.3)**:
  - Adicionado select `#footprint_cluster_mode` com persistência em `localStorage`.
  - Modos implementados: `vol_delta` (padrão), `delta_pure` (agressão líquida pura) e `vol_va` (Value Area 70% dinâmica).
- [x] **Fundo 100% Transparente nos Clusters Laterais (v0.0.8.2)**:
  - O preenchimento vertical do candle foi restrito apenas à largura do tijolo Bid x Ask.
  - Aplicado `clearRect` na coluna do cluster lateral para que as barras horizontais flutuem limpas diretamente sobre o fundo do terminal.
- [x] **Clusters Laterais Mais Largos e Sem Grade (v0.0.8.1)**:
  - Removidos caixotes escuros de fundo e linhas divisórias na lateral dos clusters.
  - Largura padrão elevada para 40% com ajuste dinâmico até 65% nas configurações.
- [x] **Clusters Laterais Sem Amarelo & Largura Configurável (v0.0.8.0)**:
  - Removida cor amarela das barras dos clusters e contorno do POC lateral; barras agora refletem 100% o fluxo real (Verde Compra, Vermelho Venda).
  - Adicionado campo `Largura Clusters (%)` no modal de configurações (15% a 55%, padrão 30%).
- [x] **Clusters Laterais Acoplados (Mini Volume Profile) (v0.0.7.9)**:
  - Adicionado toggle no Modal de Configurações (`#footprint_side_profile`).
  - Cada coluna do Footprint renderiza o tijolo Dual-Tile à esquerda e a barra de histograma de volume horizontal à direita.
  - O POC da vela recebe barra dourada destacada e moldura contínua.
- [x] **Decomposição Real Bid x Ask & Imbalances Diagonais (v0.0.7.4)**:
  - Processamento cronológico de ticks via Lee-Ready Tick Rule (`[price, totalVol, buyVol, sellVol]`).
  - Imbalances Diagonais ($\ge 300\%$ com $\ge 3$ contratos) e Stacked Imbalances ($\ge 3S$).
  - Weighted VWAP por Bid e Ask reais em `orderflow_analytics.js`.
- [x] **Dual-Tile Pro Footprint Brick & Seletor de Estilo (v0.0.7.5 & v0.0.7.6)**:
  - Célula dividida em tijolo institucional com preenchimento interno proporcional (Vermelho Bid à esquerda, Verde Ask à direita).
  - Molduras de ouro para POC (`#ffd700`) e ciano/laranja para Stacked Imbalances (`#00e5ff` / `#ff3d00`).
  - Seletor em Configurações (`#footprint_style`) permitindo alternar instantaneamente entre Dual-Tile e Clássico.
- [x] **Auto-Cluster Mínimo Inteligente (v0.0.7.7)**:
  - Agrupamento automático de micro-ticks em ~10 a 14 níveis altos e legíveis (16-22px) quando `details === 1`.
  - Eliminação completa de textos espremidos em ativos com 10 casas decimais.
- [x] **Header Cleanup & Trapped Traders (v0.0.7.8)**:
  - Suprimido `max_obj` e `strelki_procent` no modo Dual-Tile para limpar o topo da vela.
  - Reposicionado timestamp e CD em harmonia com o Mini-Dashboard Pill.
  - Detecção institucional de Trapped Buyers (topo) e Trapped Sellers (fundo) com borda `#e040fb` e badge `🪤TRAP`.
  - Confluência direta no Cyber Sniper HUD (`signal_hud.js`) agregando +25 score de confluência reversiva.

---

## Sessão #20 (2026-11-19) -- Ponte Stealth de Auto-Execução (v0.0.6.4)

- [x] **Endpoints de Sinais no Servidor (`vamod_server.py`)**:
  - `POST /api/signal`: Recebe disparo de ordem do Sniper HUD com trava anti-duplicação por vela (cooldown de 40s).
  - `GET /api/signal/latest`: Polling leve com validade de 12s para o UserScript consumir.
  - `POST /api/signal/ack`: Confirmação de execução física e medição do delay em milissegundos.
  - Suporte completo a CORS preflight (`OPTIONS`).
- [x] **Controles Interativos no Sniper HUD (`signal_hud.js`)**:
  - Badges visuais no cabeçalho do HUD: `[AUTO: ON/OFF (A)]` e `[MODO: DEMO/REAL (M)]`.
  - Atalhos de teclado instantâneos:
    - Tecla `A`: Liga/Desliga o envio automático de ordens.
    - Tecla `M`: Alterna entre modo DEMO e modo REAL.
    - Tecla `ESC`: Trava de pânico de emergência (Kill Switch imediato).
  - Auto-dispatch para `/api/signal` exatamente entre `:52s` e `:56s` quando confluência $\ge 70\%$.
- [x] **UserScript Stealth (`js/binomo_stealth_clicker.user.js`)**:
  - Instalação via Tampermonkey / Violentmonkey na aba da Binomo (`https://binomo.com/*`).
  - Simulação de trajetória de cursor por Curvas Cúbicas de Bézier com micro-tremores.
  - Jitter de latência de reação humana aleatório (180ms a 340ms).
  - Seleção de pixel aleatório dentro do botão da Binomo (nunca clica no centro exato).
  - Despacho da cascata física de eventos (`pointerover`, `pointerenter`, `pointerdown`, `mousedown`, `mouseup`, `click`).
  - Badge flutuante discreto no canto inferior da Binomo indicando status da conexão com o VAMOD.

---

## Sessão #19 (2026-11-19) -- Módulo Signal HUD "Cyber Sniper" (v0.0.6.3)

- [x] **Criação do Módulo `js/modules/signal_hud.js`**:
  - Detecção dos 3 setups táticos de Order Flow:
    1. Reversão por Absorção com Iceberg / Stacking no DOM.
    2. Rompimento por Desequilíbrio & Vácuo no Tug-of-War (> 65%/75%).
    3. Alinhamento de Tendência Institucional (Preço vs Micro-VWAP + Delta da Vela).
  - Cálculo de Confluência Multivariada (Score de 0% a 99%).
  - Identificação de Janela Ideal de Execução (:35s a :52s).
  - Sintetizador de áudio Web Audio API (chime futurista ascendente para CALL e descendente para PUT, 1x por vela).
- [x] **Integração no Canvas**:
  - Card Glassmorphism dark neon posicionado estrategicamente ao lado do painel DOM.
  - Exibição de direção garrafal: `🟢 ENTRAR: CALL ▲` ou `🔴 ENTRAR: PUT ▼` com percentual de força.
  - Barra de confluência proporcional e diagnóstico em texto dos motivos da entrada.
  - Timer regressivo em tempo real (`⏱️ JANELA IDEAL (Ns restantes) — CLIQUE!`).
- [x] **Inclusão no HTML & Cache-Busting**:
  - Tag adicionada em `Vamod_Garimpeiro_FK_trader.html`: `js/modules/signal_hud.js?v=20261119_sniper_v1`.
  - Main atualizado para `?v=20261119_refactor_v4`.
  - Versão do rodapé incrementada para `Ver 0.0.6.3 (Sniper HUD)`.
- [x] **Validação & Servidor**:
  - `node -c` exit code 0 em todos os 5 arquivos JS.
  - Servidor `vamod_server.py` ativo e servindo todos os módulos com status `200 OK`.
  - Git index recuperado e commit `f59d4ee` registrado.

---

## Sessão #18 (2026-11-19) -- Separação Física dos Módulos em js/modules/ & Fix de Roteamento (v0.0.6.2)

- [x] **Criação dos Módulos Físicos**:
  - `js/modules/dom_panel.js`: DOM Ladder 3 colunas, Tug-of-War bar, Auto-centering, Pulling & Stacking (▲/▼), Iceberg (`⚡ICE`).
  - `js/modules/orderflow_analytics.js`: Cumulative Delta, Delta Decay, Bid/Ask VWAP pontilhada, Naked POCs com `priceToY(...)`, Micro-VWAP Ancorada.
  - `js/modules/central_indicators.js`: Setas direcionais (`ArrowDraw`), taxa ao vivo com formatação dinâmica, mini-barra Press5 (OF-4).
- [x] **Tags `<script>` adicionadas no HTML**: Carregamento modular ordenado antes de `javas_MOD_vanilla.js`:
  - `<script src="js/modules/central_indicators.js?v=20261119_mod_v1"></script>`
  - `<script src="js/modules/orderflow_analytics.js?v=20261119_mod_v1"></script>`
  - `<script src="js/modules/dom_panel.js?v=20261119_mod_v1"></script>`
- [x] **Cache-Busting & Versionamento**:
  - Main atualizado para `?v=20261119_refactor_v3`.
  - Label no rodapé atualizada para `Ver 0.0.6.2 (Modular Files)`.
- [x] **Resolução do Bug do DOM Oculto (Erro 404 em Módulos)**:
  - Causa raiz: `vamod_server.py` barrava subdiretórios com a condição `len(path_parts) == 2`, gerando 404 para `js/modules/*.js`.
  - Consequência: `ReferenceError: renderOrderFlowAnalytics is not defined` no console interrompia o frame antes de desenhar o DOM.
  - Correção: Ajustada verificação para `len(path_parts) >= 2` no servidor.
  - Teste: Requisições HTTP para os 3 módulos validadas com status `200 OK`.
- [x] **Sintaxe Validada**: `node -c` passou em todos os 4 arquivos JavaScript sem erros.
- [x] **Servidor Python Ativo**: `vamod_server.py` operando em daemon (portas 8888 e 8889).
- [x] **Commits Git**:
  - `e638e14`: refactor: modular split dom_panel, orderflow_analytics, central_indicators (v0.0.6.2)
  - `66276d5`: fix(server): permitir subdiretórios estáticos em js/modules/ (corrige 404 de módulos e DOM)
  - `e4cce75`: docs: registrar fix de subdiretorios dos modulos no TODO
  - `4aa5c13`: feat(dom): expandir largura (354px), 16 níveis, alinhamento profissional e correção do ponteiro de preço atual única linha
  - `a54b8b3`: fix(dom): desacoplar coordenadas verticais entre linha de cabeçalho e primeira linha de dados (elimina sobreposição)
  - `9f8e1a5`: feat(dom): integrar motor Tape & Flow real-time com captura tick-a-tick da barra atual (Lee-Ready) e preenchimento real de BID/ASK e Tug-of-War ao vivo

---

## Sessão #17 (2026-11-19) -- Refatoração Modular do javas_MOD_vanilla.js (Fases 1, 2 e 3)

- [x] **Fase 1 (Painel DOM & UI Reativa)**:
  - Extração de mais de 440 linhas do DOM Ladder para a função autônoma `renderDOMPanel(...)`.
  - Remoção de múltiplos `console.log` de debug a cada frame no Canvas (aumento de FPS).
  - Refatoração de `handleCheckbox(...)` com evento `change` e callbacks reativos imediatos (sem reload).
- [x] **Fase 2 (Analíticos de Order Flow)**:
  - Extração de ~195 linhas de cálculos para a função autônoma `renderOrderFlowAnalytics(...)`.
  - Encapsulamento de Cumulative Delta, Delta Decay, Bid/Ask VWAP pontilhada, Naked POCs com recálculo via `priceToY(...)` e Micro-VWAP Ancorada institucional.
- [x] **Fase 3 (Indicadores Centrais & Press5)**:
  - Extração de ~80 linhas para `renderCentralIndicators(...)`.
  - Encapsulamento das setas grandes de direção, taxa ao vivo com formatação dinâmica e mini-barra Press5 (OF-4).
- [x] **Redução de Complexidade**: A função central `drawHorizontalVolume` foi reduzida em mais de 700 linhas.
- [x] **Validação & Versionamento**: Testes de sintaxe Node.js validados com sucesso (exit code 0), versão incrementada para `Ver 0.0.6.1 (Refactored Phase 3)` e cache-busting `?v=20261119_refactor_v2`.

---

## Sessão #16 (2026-11-19) -- Painel DOM Elite (Order Flow Cyber Terminal 2026)

- [x] **Arquitetura & Renderização Contínua**: Migração de todo o pipeline do DOM para fora e após o loop de velas (`qntcandles`), eliminando a falha de ocultação quando a última vela histórica vinha vazia (`qnticks === 0`).
- [x] **DOM-1: Layout 3-Colunas Clássico**: Implementação do visual padrão institucional `[ BID (Buy) ] | [ PREÇO ] | [ ASK (Sell) ] | [ DELTA ] | [ FLOW/ICE ]`.
- [x] **DOM-2: Tug-of-War Imbalance Bar**: Barra proporcional superior de pressão compradora vs vendedora (`% COMPRA` em verde neon vs `% VENDA` em vermelho neon).
- [x] **DOM-3: Auto-Centering Dinâmico**: Janela de 10 níveis centralizada no preço ao vivo (`close`), com ponteiro neon `►` e linha pontilhada de referência.
- [x] **DOM-4: Pulling & Stacking**: Rastreador em tempo real de alteração de liquidez por nível (`window._vamod_dom_hist`) com badges `▲+N` / `▼-N`.
- [x] **DOM-5: Detector de Iceberg / Extrema Absorção**: Tag âmbar `⚡ICE` quando o volume do nível atinge `>= 2x` a média do DOM e `>= 12 ticks`.
- [x] **Design Cyber Terminal 2026**: Fundo glassmorphism com glow sutil, gradientes neon azul-violeta, linhas de separação e badge de delta acumulado no topo.
- [x] **Cache-Busting & Estabilidade**: Cabeçalhos `Cache-Control: no-cache` no proxy Python e script tag versionada `?v=20261119_dom_v2`.

---

## Concluido nesta sessao

### Footprint
- [x] Remove opcao "Cores de Tendencia" (invert) — sistema simplificado (v0.0.3.8).
- [x] Regra unica de cores em TODO o sistema: preco>close=vermelho, preco<=close=verde (v0.0.4.2).
- [x] Profile vertical esquerdo corrigido (v0.0.4.1).
- [x] Cor do POC consistente com footprint (v0.0.4.0).
- [x] Delta colorido: verde(D>0), vermelho(D<0), branco(D=0) (v0.0.4.3).
- [x] VOL em destaque laranja+bold quando acima da media dos candles (v0.0.4.4).

### Profile — triangulo zona de compra
- [x] Triangulo verde suave fixo na parte inferior do profile (v0.0.4.5 a v0.0.5.7).
- [x] Zona fixa em percentual do canvas (72% altura, largura 150x) — sem calculo de preco.
- [x] Triangulo estatico: nao acompanha preco, nao acompanha close, nao acompanha POC.
- [x] Posicao e tamanho ajustados iterativamente com feedback visual (v0.0.5.7).

## Concluido anteriormente

- [x] Fix String(price) crash + localStorage cleanup + bump v0.0.3.7.
- [x] Arquivar scripts experimentais em archive/, docs em docs/.
- [x] Reativar proxy Binomo e migrar credenciais para .env.
- [x] Tela de PIN no Garimpeiro + auto-login sessionStorage + VAMOD.bat.
- [x] Fix created_at -> provider_time (v0.0.3.4).
- [x] Fix footprint 4 bugs (v0.0.3.5).
- [x] Fix auditoria 8 bugs JS (v0.0.3.6).
- [x] garimpo_out_of_sample.py — validacao OOS 66/34 com regras congeladas.
- [x] signal_logger.py — Fase 3 log hipotetico ao vivo (358 sinais, 58.9% acerto).
- [x] fase1_report.py + investigate_clock.py — qualidade do feed confirmada.

## Proxima sessao

- [ ] Continuar coletando ticks (meta: 30+ dias / 400.000+ ticks) para ampliar n OOS.
- [ ] Rodar `python signal_logger.py --report` periodicamente.
- [ ] Criar testes de contrato para HTTP, WebSocket, parser e logger.
- [ ] Publicar tag v0.3.0.
- [ ] Rotacionar credenciais expostas em historico de conversa/terminal.

## Criterios de liberacao

- [ ] Nenhum segredo no Git ou nos logs.
- [x] .env retorna 404 pelo HTTP.
- [x] Proxy autentica e recebe ticks.
- [x] Amostra estatistica definida e separada (OOS 34% congelado).
- [x] Sinais validados out-of-sample com taxa > 54.35% (R2, R3, R6).
- [ ] Testes de contrato HTTP/WS/parser passando.
- [ ] Paper trading com signal_logger.py por 30+ dias antes de qualquer operacao real.