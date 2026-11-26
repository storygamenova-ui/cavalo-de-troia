# TODO VAMOD

Atualizado em: 2026-11-25 (Sessão #34 -- OS #006 Protected Entry Engine · Shadow Mode)

## Status atual

v0.0.9.4 (Protected Entry Engine — OS #006 · Shadow Mode) — Pesquisa arquitetural de PREÇO DE ENTRADA:
1. **Zero Alteração Operacional**: `signalDirection`, `callScore`, `putScore`, `Ghost Sniper`, `AutoSniper`, `HUD`, `/api/signal` e `isEntryWindow` 100% INTOCADOS. Nenhuma ordem real é executada.
2. **Snapshot do Sinal (`window._protectedEntryAudit`, FIFO 1000)**: Registra `signalId`, direção, score, `signalPrice`, `candleNClose`, `deltaN`, `buyPctN`, stacking, `pocContext`, `vwapSide`, combos e status do ciclo sombra.
3. **Janela de Observação (0s a 20s da vela N+1)**: Amostragem contínua de preço, delta, buy/sell %, stacking e VWAP; série compacta de até 20 amostras por sinal.
4. **Persistence Score (0 a 100)**: Delta +25, Stacking +25, VWAP +20, DOM +20, direção não virou +10 (fator persistiu quando alinhado em ≥ 80% das amostras).
5. **Taxa Protegida & Entry Advantage**: CALL = menor preço observado; PUT = maior preço observado; advantage em unidades de preço e em pips.
6. **Simulação Paralela (`resultOriginal` vs `resultProtected`)**: Mesmo fechamento da vela N+1, entradas diferentes. Nenhuma ordem é enviada.
7. **Tax Conversion Audit (`window._taxConversionAudit`)**: `lossesTurnedWins`, `winsTurnedLosses`, `unchangedWins`, `unchangedLosses`.
8. **Persistence Classification & Combo Stats**: `ELITE` (≥80), `FORTE` (60-79), `FRACA` (<60) e `window._protectedComboStats` (Stack+VWAP, Stack+Delta, TugOfWar, POC, Iceberg).
9. **Dashboard PROTECTED ENTRY LAB (`backtest.html`)**: Nova aba com os 5 indicadores, checklist automático das 4 regras de aprovação e tabelas de classificação/combos/últimos sinais.
10. **Exportador Oficial (`window.exportProtectedEntryAudit()`)**: Retorna `protectedEntryAudit`, `taxConversionAudit`, `protectedComboStats`, `persistenceStats` e `lastSignals`.
Sintaxe validada com `node --check` e testes de fumaça do ciclo completo (snapshot → janela → persistência → simulação → conversão).

---

## Sessão #34 (2026-11-25) -- Ordem de Serviço #006: Protected Entry Engine (Shadow Mode) (v0.0.9.4)

- [x] **Instrumentação Shadow Mode OS #006 (`js/modules/signal_hud.js`)**:
  - Criado `window._protectedEntryAudit` (FIFO 1000) com snapshot completo do sinal original (direção, score, `signalPrice`, `deltaN`, `buyPctN`, stacking, `pocContext`, `vwapSide`, combos).
  - Implementada janela de observação dos primeiros 20s da vela N+1 com amostragem de preço, delta, buy/sell %, stacking, VWAP e DOM.
  - Implementado `persistenceScore` (0-100) com classificação `ELITE` / `FORTE` / `FRACA`.
  - Implementada taxa protegida (menor preço em CALL, maior em PUT) e `entryAdvantage` em unidades de preço e em pips.
  - Implementada simulação paralela `resultOriginal` vs `resultProtected` no fechamento da vela N+1.
  - Criados `window._taxConversionAudit`, `window._protectedComboStats` e `window._persistenceStats`.
  - Criado `window.exportProtectedEntryAudit()` e espelho em `localStorage` (`vamod_protected_entry_audit`) para o dashboard.
  - Zero alterações em scores, thresholds, timing de entrada, payloads da API ou regras operacionais.

- [x] **Dashboard PROTECTED ENTRY LAB (`backtest.html`)**:
  - Nova aba `🛡️ PROTECTED ENTRY LAB (OS #006)` com Persistence Avg, Entry Advantage Avg, Loss→Win Conversion, Best Combo e Worst Combo.
  - Checklist automático das 4 regras de aprovação (amostra ≥ 200, conversão ≥ 10%, advantage > 0.05, ELITE − FRACA ≥ 8 p.p.).
  - Tabelas de Persistence Classification, auditoria por confluência e últimos sinais sombra (entrada real vs protegida).
  - Botões de exportação e importação do JSON da auditoria.

- [x] **Versão (`js/javas_MOD_vanilla.js`)**: label atualizado para `Ver 0.0.9.4 (Protected Entry Lab OS #006)`.

---

## Sessão #33 (2026-11-25) -- OS #005C Timing Intelligence Audit V2 (v0.0.9.3)

v0.0.9.3 (Timing Intelligence Audit V2 OS #005C) — Isolamento matemático de Tempo vs Qualidade de Sinal no Shadow Mode:
1. **Segmentação por Faixa de Score e Segundo (`window._scoreTimingStats`)**: Agrupamento dos sinais em `score70_79`, `score80_89`, `score90_94`, `score95_99` cruzados contra os segundos `:52` a `:58`.
2. **Overfitting Audit (`window._scoreQualityAudit`)**: Verificação da curva de decaimento ou ascensão real do Win Rate conforme o score aumenta (verificando se 95-99 supera 80-89 ou sofre de overfitting).
3. **Combo Timing Audit (`window._comboTimingAudit`)**: Auditoria cruzada de performance por segundo para cada combo (`Stack+VWAP`, `Stack+Delta`, `TugOfWar`, `Iceberg`, `Trap`, `POC`).
4. **Segmentação de Ruído por Score (`window._noiseAudit`)**: Identificação das faixas de score mais vulneráveis a perdas por micro-ruído ($\le 0.05$ pips nos últimos 8s).
5. **Winner Delta & Critério Formal de Aprovação (`window._timingEdge`)**: Cálculo do Edge temporal (`virtual55WR - real52WR` e `virtual56WR - real52WR`) global e segmentado por faixa de score. Avalia automaticamente recomendação para a futura OS #006 caso a melhora temporal seja $\ge 5$ p.p. com amostra $\ge 100$ sinais dentro da mesma faixa.
6. **Exportador Oficial (`window.exportTimingIntelligence()`)**: Retorna o payload completo com os 6 núcleos da telemetria da OS #005C.

---

## Sessão #29 (2026-11-22) -- Bugfix Temporal do HUD :50s e Footprint Pilar 1: Bid x Ask Real & Diagonal Imbalance (v0.0.7.4)

- [x] **Diagnóstico e Correção do Desaparecimento do HUD aos 50s (`js/modules/signal_hud.js`)**:
  - Causa raiz identificada: Variável `isGoldenHour` avaliada dentro da expressão condicional `isEntryWindow` na linha 108 antes de ser instanciada na linha 211 via `const`.
  - Como `currentSec < 52` mantinha `isMicroTiming = false`, o JavaScript avaliava por curto-circuito sem erro. No segundo 52, `isMicroTiming` virava `true`, acionando a avaliação de `isGoldenHour` e disparando `ReferenceError: Cannot access 'isGoldenHour' before initialization`. O erro era capturado no `catch` interno e abortava o desenho do HUD no Canvas.
  - Correção: Movida a declaração de `utcHour` e `isGoldenHour` para o topo da função `renderSignalHUD` (linha 105), eliminando o TDZ.
  - Validação via script de teste em Node.js simulando `currentSec = 54` com passagem 100% limpa.
- [x] **Pilar 1 do Footprint: Decomposição Real de Agressões Bid x Ask (`js/javas_MOD_vanilla.js`)**:
  - Implementação da Lee-Ready Tick Rule na agregação de buckets de cada candle (`dataticks - 1` até `0` em ordem cronológica):
    - Subida de preço $\rightarrow$ `buyVol++` (agressão no Ask).
    - Queda de preço $\rightarrow$ `sellVol++` (agressão no Bid).
    - Preço estável $\rightarrow$ herda direção do último tick ativo.
  - Cada nível em `candlesdata[i]` passa a armazenar `[price, totalVol, buyVol, sellVol]`, mantendo 100% de compatibilidade retroativa.
  - Cálculo do delta da barra e das cores dos níveis alimentado pelos volumes reais acumulados.
- [x] **Pilar 1 do Footprint: Diagonal Stacked Imbalance de Leilão (`js/javas_MOD_vanilla.js`)**:
  - Comparação diagonal entre `candlesdata[i][n][2]` (Ask superior) e `candlesdata[i][n + 1][3]` (Bid inferior).
  - Razão $\ge 300\%$ (`imbalance_ratio = 3`) com volume mínimo de 3 contratos para evitar ruídos de spread.
  - Destaque no ladder: Ask acende em amarelo neon / Bid em laranja vivo.
  - Algoritmo de contagem de faixas consecutivas: detecta zonas empilhadas ($\ge 3$ níveis) e desenha moldura neon com badge central `3S` (ciano para compra, vermelho para venda).
- [x] **Integração de Confluência no Cyber Sniper HUD (`js/modules/signal_hud.js`)**:
  - Conexão de `all_cd_info[0].hasStackedBuy` e `hasStackedSell` com as flags `hasStackBuy` e `hasStackSell` do HUD, somando força institucional instantânea aos gatilhos de disparo.
- [x] **Ponderação Real no Bid/Ask VWAP (`js/modules/orderflow_analytics.js`)**:
  - Substituição da lógica anterior (tudo ou nada) por soma ponderada dos volumes reais `lv.buy` e `lv.sell` por taxa.
- [x] **Atualização de Versão e Cache-Busting (`Vamod_Garimpeiro_FK_trader.html` & `javas_MOD_vanilla.js`)**:
  - Versão atualizada para `Ver 0.0.7.4 (Footprint Diagonal Imbalance)`.
  - Cache-buster nos scripts atualizado para `v=20261122_footprint_v1`.
  - Servidor validado respondendo HTTP 200 na porta 8888.
- [ ] **Próximos Passos (Para Amanhã)**:
  - **Pilar 2 (Opção B)**: Trapped Traders (Detecção e moldura visual de Compradores e Vendedores Engaiolados no Topo/Fundo da vela com delta oposto ao fechamento).
  - **Pilar 3 (Opção C)**: Limpeza e polimento tipográfico (eliminar colisão de dígitos decimais longos nos preços das células e adicionar fundo Heatmap suave por delta).
  - **Pilar 4**: Unfinished Auction (identificação de leilão inacabado com linha magnética de retorno do preço).

---

## Sessão #28 (2026-11-22) -- 5 Pilares de Evolução Cirúrgica da Interface & Motor (v0.0.7.2)

- [x] **Pilar 1: Modo Educativo Fora da Janela Dourada (`js/modules/signal_hud.js`)**:
  - Segregação de proteção: Conta REAL mantém bloqueio restrito de capital; Conta DEMO exibe sinais normalmente com badge âmbar `🟡 DEMO: CALL ▲ (OFF-UTC)`.
  - Disparo de telemetria para o simulador live mantido para enriquecer o banco estatístico.
- [x] **Pilar 2: Thin Book Shield de Liquidez (`js/modules/dom_panel.js` & `signal_hud.js`)**:
  - Contagem do volume total visível de ordens limitadas (`totalDomVol`).
  - Indicador visual `💧 X ctrs` em amarelo no cabeçalho do DOM Ladder quando $<15$ contratos.
  - Penalidade de -12 pontos no score do HUD e motivo explícito de alerta contra vácuo de liquidez.
- [x] **Pilar 3: Gatilho de Reversão à Micro-VWAP Esticada (`js/modules/signal_hud.js`)**:
  - Cálculo de estiramento em pips: `vwapDiffPips = (currentClose - microVWAP) * 100000`.
  - Confluência de reversão quando $|vwapDiffPips| > 2.2$ pips alinhado com absorção de POC (+25 score, tag `VWAP_STRETCH`).
- [x] **Pilar 4: Setas Neon Direto nos Candles Flutuantes (`js/modules/floating_chart.js`)**:
  - Renderização de setas elegantes (▲ / ▼) com glow neon ativo na base/topo da vela atual.
  - Tag visual `🧊ICE` exibida diretamente na vela quando confirmada absorção iceberg.
- [x] **Pilar 5: Posicionamento Inteligente e Persistência da Janela Flutuante (`js/modules/floating_chart.js`)**:
  - Nova posição padrão calculada dinamicamente à esquerda do DOM (`window.innerWidth - 354 - 630`).
  - Salvamento e recuperação persistente de coordenadas X, Y no `localStorage`.
- [x] **Controle de Versão e Cache-Busting (`Vamod_Garimpeiro_FK_trader.html` & `javas_MOD_vanilla.js`)**:
  - Versão oficial atualizada para `Ver 0.0.7.2 (5-Pillar Sniper Evolution)`.
  - Scripts sincronizados com `v=20261122_evol_v2`.

---

## Sessão #27 (2026-11-22) -- Algoritmo de Absorção Iceberg por Delta Divergente (v0.0.7.1)

- [x] **Modelagem da Absorção Iceberg por Delta Divergente (`js/modules/signal_hud.js`)**:
  - Cruzamento de 3 fatores para CALL Reversal:
    1. POC posicionado no FUNDO ($\le 35\%$, Regra R7).
    2. Presença de Iceberg no book inferior (`hasIcebergBuy` / `hasStackBuy`) OU Divergência de Delta (candle de baixa com `candleDelta > 8`).
    3. Confirmação de esgotamento vendedor contra barreira compradora passiva (+30 score, tag `ICE_ABSORB_CALL`).
  - Cruzamento de 3 fatores para PUT Reversal:
    1. POC posicionado no TOPO ($\ge 65\%$, Regra R7 Inversa).
    2. Presença de Iceberg no book superior (`hasIcebergSell` / `hasStackSell`) OU Divergência de Delta (candle de alta com `candleDelta < -8`).
    3. Confirmação de esgotamento comprador contra barreira vendedora passiva (+30 score, tag `ICE_ABSORB_PUT`).
- [x] **Renderização Temática no Cyber Sniper HUD (`js/modules/signal_hud.js`)**:
  - Botão central do HUD com cor de destaque ciano/rosa e texto `🧊 ICEBERG: CALL ▲` / `🧊 ICEBERG: PUT ▼`.
  - Motivo de entrada prioritário: `🧊 Absorção Iceberg no Fundo` / `🧊 Absorção Iceberg no Topo`.
  - Flag `is_iceberg_absorbed` despachada no payload do `/api/signal`.
- [x] **Métricas de Forward-Testing no Backend (`vamod_server.py`)**:
  - `add_simulation` atualizado com o campo booleano `is_iceberg_absorbed`.
  - `get_summary()` computa dinamicamente: `iceberg_total`, `iceberg_wins`, `iceberg_losses` e `iceberg_win_rate`.
  - Tag de console dedicada: `[SIMULATOR] 🚀 Nova Entrada Simulada: CALL (Score: 95%) [🧊 ICEBERG ABSORVIDO] a 641.86720`.
- [x] **Visualização no Dashboard de Backtesting (`backtest.html`)**:
  - Novo card de telemetria: `🧊 WR Iceberg Absorvido` com contorno ciano.
  - Badge visual `🧊 ICEBERG` inserida nas linhas da tabela de forward-testing.
- [x] **Controle de Versão e Cache-Busting (`Vamod_Garimpeiro_FK_trader.html` & `javas_MOD_vanilla.js`)**:
  - Versão oficial do sistema atualizada para `Ver 0.0.7.1 (Iceberg Absorption)`.
  - Scripts atualizados com tag de cache `v=20261122_iceberg_v1`.

---

## Sessão #26 (2026-11-20) -- Modo Ultra-Sniper Strict & Micro-Timing 52s-58s (v0.0.7.0)

- [x] **Investigação e Mineração Quantitativa Cruzada (8.790 Sinais Históricos)**:
  - Análise estatística de todas as regras cruzadas com regimes de horário UTC:
    - R7 (POC no Fundo) em Horário Dourado: **68.5% Win Rate** (n=346, +90.08 un PnL).
    - R9 (Spike de Ticks) em Horário Dourado: **64.8% Win Rate** (n=179, +34.44 un PnL).
    - R2 (5 Candles Seguidos) em Horário Dourado: **62.7% Win Rate** (n=255, +39.40 un PnL).
    - R3/R6 fora de Horário Dourado: **47.1% Win Rate** (-130.40 un PnL) $\rightarrow$ identificadas como causadoras de perdas severas fora das janelas de liquidez.
- [x] **Motor de Micro-Timing e Modo Ultra-Sniper (`js/modules/signal_hud.js`)**:
  - Implementada variável de estado `_ultraSniperStrict` (salva em `localStorage.getItem('vamod_ultra_sniper')`, default `true`).
  - Novo atalho de teclado: tecla `U` para alternar Ultra-Sniper Strict ON/OFF instantaneamente.
  - Bloqueio de Micro-Timing:
    - Disparos autorizados exclusivamente entre os segundos **52s e 58s** (`isMicroTiming`).
    - Antes dos 52s: aviso dinâmico `⏳ ARMA CALL (em Xs)` / `⏳ AGUARDE :52s`.
    - Após os 58s: trava contra atraso `⛔ VELA EXPIRADA`.
  - Trava de Horário Dourado: se fora das janelas douradas (0, 1, 2, 16, 17, 18, 22h UTC), o HUD desarma e exibe `🌙 PAUSA: FORA DO DOURADO`.
  - Confluência Híbrida obrigatória no modo Ultra: exige score $\ge 80\%$ e confirmação de POC.
  - Atualização do painel no Canvas:
    - Largura expandida para 314px.
    - Nova badge superior: `ULTRA: ON` / `ULTRA: OFF` com acento ciano.
    - Cronômetro no canto superior direito colorido em verde neon durante a janela de disparo.
- [x] **Telemetria de Micro-Timing no Backend (`vamod_server.py`)**:
  - `add_simulation` atualizado para receber `is_ultra_strict` e `timing_sec`.
  - Resumo de telemetria `/api/simulations` agora calcula dinamicamente: `ultra_total`, `ultra_wins`, `ultra_losses` e `ultra_win_rate`.
- [x] **Dashboard de Forward-Testing Atualizado (`backtest.html`)**:
  - Adicionado card de destaque roxo elétrico: `🎯 WR Ultra-Sniper (55s)` exibindo assertividade das entradas filtradas.
  - Coluna de estratégia e motivos enriquecida com badges `🎯 ULTRA` e `⏱️ Xs` para cada ordem.
- [x] **Controle de Versão e Cache-Busting (`Vamod_Garimpeiro_FK_trader.html` & `javas_MOD_vanilla.js`)**:
  - Versão oficial atualizada para `Ver 0.0.7.0 (Ultra-Sniper 55s)`.
  - Scripts com cache-busting `v=20261120_ultra_v2`.

---

## Sessão #25 (2026-11-20) -- Confluência Híbrida (Order Flow + POC) & Supervisor Contínuo (v0.0.6.9)

- [x] **Supervisor de Segundo Plano do Signal Logger (`vamod_server.py`)**:
  - Implementado `signal_logger_supervisor()` com loop assíncrono que detecta, inicializa e ressuscita automaticamente o processo `signal_logger.py` como processo filho do servidor daemon.
  - Limpeza automática de locks de processo (`data/logger.lock`) em inicializações a frio.
- [x] **Confluência Híbrida em Tempo Real no Cyber Sniper HUD (`js/modules/signal_hud.js`)**:
  - Extração matemática do Point of Control (POC) diretamente dos clusters de volume de tick no array `candlesdata` (`extractCandlePOC`).
  - Classificação de zona de POC: `FUNDO` (absorção passiva de fundo $\le 35\%$), `TOPO` (absorção de topo $\ge 65\%$) ou `MEIO`.
  - Detecção da regra quantitativa R7 (+20 score se POC no FUNDO para CALL ou TOPO para PUT).
  - Detecção da regra quantitativa R2 (+15 score se $\ge 4$ candles consecutivos na mesma direção).
  - Detecção da regra R3 (+10 score por deslocamento favorável de POC entre candles).
  - Filtro estatístico de horário UTC dourado (+5 score e badge `⭐UTC` se dentro das janelas de alto edge estatístico: 0, 1, 2, 16, 17, 18, 22h UTC).
  - Classificação e despacho de payload com flag `is_hybrid: true` e lista de `poc_confluences`.
  - Badges visuais neon dinâmicos na interface do Canvas: `⚡ SUPER OF+POC` no cabeçalho e `⚡ SUPER CALL ▲` / `⚡ SUPER PUT ▼` no botão principal.
- [x] **Métricas de Forward-Testing Híbrido no Backend (`LiveSimulationManager`)**:
  - Adicionados campos `is_hybrid` e `poc_confluences` no rastreador de simulações ativas e concluídas.
  - Cálculo dinâmico de `hybrid_total`, `hybrid_wins`, `hybrid_losses`, `hybrid_win_rate` e `flow_only_win_rate` no resumo de telemetria `/api/simulations`.
- [x] **Visualização de Assertividade Híbrida no Dashboard (`backtest.html`)**:
  - Novo card de destaque com contorno ciano: `⚡ WR Híbrido (OF + POC)` exibindo a taxa de vitória exclusiva de operações com confluência dupla.
  - Tag visual `⚡ HÍBRIDO` adicionada nas linhas da tabela de forward-testing para operações que uniram fluxo e POC.
- [x] **Controle de Versão e Cache-Busting (`Vamod_Garimpeiro_FK_trader.html` & `javas_MOD_vanilla.js`)**:
  - Atualização dos scripts de injeção (`v=20261120_hybrid_v1`).
  - Versão oficial do sistema atualizada para `Ver 0.0.6.9 (Hybrid OF+POC)`.

---

## Sessão #24 (2026-11-20) -- Investigação do Signal Logger & Laboratório Analítico Integrado (v0.0.6.8)

- [x] **Investigação e Engenharia Reversa do `signal_logger.py` (Fase 3 do Roadmap)**:
  - Análise aprofundada da arquitetura quantitativa autônoma de geração e resolução de sinais hipotéticos a partir do `cryptoidx_ticks.jsonl`:
    - Processamento simultâneo em 3 timeframes: 30 segundos (`30s`), 1 minuto (`M1`) e 2 minutos (`M2`).
    - Catálogo de regras de Point of Control (POC), sequências de velas e regimes de volatilidade:
      - **R2 [M1 CALL]**: 5 velas CALL consecutivas (micro-tendência forte) $\rightarrow$ 62.1% Win Rate (n=124, PnL: +17.68 un).
      - **R3 [M2 CALL]**: POC Subiu em relação ao candle anterior sob regime `NORMAL` $\rightarrow$ 53.8% Win Rate (n=757, PnL: -7.64 un).
      - **R6 [30s CALL]**: POC posicionado na zona de `FUNDO` (absorção passiva na mínima) $\rightarrow$ 53.0% Win Rate (n=995, PnL: -24.00 un).
      - **R7 [M1 CALL]**: Pressão neutra (`press5 == 0`) com POC no `FUNDO` fora das 16h UTC $\rightarrow$ 67.9% Win Rate (n=53, PnL: +13.24 un) 🚀.
      - **R9 [M1]**: Pico de volume de ticks anômalo ($>149$ ticks) com operação a favor do movimento em lag+2 $\rightarrow$ 64.3% Win Rate (n=42, PnL: +7.68 un) 🚀.
      - **Regras Descartadas**: R4 (46.4%), R5 (45.8%) e R8 (48.1%) identificadas com edge negativo comprovado em amostras expressivas.
    - Mecanismos de blindagem de risco: Cooldown anti-autocorrelação, filtro de janelas operacionais lucrativas (0h, 1h, 2h, 16h, 17h, 18h, 22h UTC) e circuito de congelamento após 3 losses consecutivos.
- [x] **Backend & Endpoints de Estatísticas de POC (`vamod_server.py`)**:
  - `GET /api/poc-signals`: leitura atômica e deduplicação de 2.591+ sinais históricos de `data/sinais_hipoteticos.jsonl`.
    - Agregação dinâmica de Win Rate, volume de amostras, PnL acumulado em unidades (calculado com payout real de 84%), expectativa matemática por operação (`PnL/op`) e log dos últimos 200 sinais resolvidos.
  - `POST /api/poc-signals/run`: acionamento assíncrono do `signal_logger.py --history` para reprocessamento completo do arquivo de ticks sob demanda via subprocesso.
- [x] **Redesign Completo do Dashboard com Segregação em Abas (`backtest.html`)**:
  - Navegação superior dinâmica por abas comutáveis:
    - `⚡ TESTES DE ORDER FLOW (DOM)`: exibe exclusivamente simulações live do Sniper HUD, cards dos Setups A, B, C, D e Triple+, heatmap 24h e log de ticks do livro de ofertas.
    - `🎯 TESTES DE POC & PREÇO (SIGNAL LOGGER)`: exibe exclusivamente as estratégias de POC (R2, R3, R6, R7, R9), métricas de PnL em unidades, classificação de regime de mercado e log de sinais quantitativos.
    - `👁️ VISÃO COMPLETA (AMBOS LADO A LADO)`: exibe ambos os módulos simultaneamente com faixas temáticas e cores distintas (Verde vs Ciano) para comparação lado a lado.
  - Identidade visual temática e cristalina:
    - Order Flow: acentos em Verde Neon (#3afd60), badges de confluência do DOM e telemetria tick-a-tick.
    - POC & Preço: acentos em Ciano Elétrico (#3ad4fd), badges de regras (`R2`, `R7`, `R9`) e badges de regime (`NORMAL`, `TRENDING`, `VOLATILE`).
  - Filtros independentes para cada tabela e sincronização periódica a cada 2 segundos.

---

---

## Sessão #23 (2026-11-20) -- Reposicionamento da UI e Motor de Forward-Testing Live (v0.0.6.7)

- [x] **Ajuste Ergonômico de Interface (`Vamod_Garimpeiro_FK_trader.html`)**:
  - Reposicionamento do botão `📊 BACKTESTER` do topo superior direito para o canto inferior esquerdo (`bottom: 12px; left: 16px`).
  - Desobstrução completa do menu superior de seleção de par (`Z CRYPTO IDX`) e timeframe (`M1`).
- [x] **Motor de Simulação e Forward-Testing Contínuo (`LiveSimulationManager` em `vamod_server.py`)**:
  - Coleta automática e ininterrupta de cotações em tempo real a partir do feed de WebSocket da Binomo (`LAST_MARKET_RATE`).
  - Monitoramento ativo de sinais disparados via `POST /api/signal`:
    - Registro de ordens simuladas com preço exato (`entry_price`), score, confluências ativas e timestamp de expiração ($t + 60\text{s}$).
    - Segregação de segurança: simulações rodam continuamente mesmo se a auto-execução física estiver desligada (`auto_execute=false`), protegendo a conta.
    - Loop assíncrono contínuo (`simulation_ticker_loop`) a cada 1 segundo para verificar expirações.
    - Apuração automática de resultado pós-expiração:
      - CALL: WIN se $P_{\text{saída}} > P_{\text{entrada}}$, LOSS se $P_{\text{saída}} < P_{\text{entrada}}$, EMPATE se igual.
      - PUT: WIN se $P_{\text{saída}} < P_{\text{entrada}}$, LOSS se $P_{\text{saída}} > P_{\text{entrada}}$, EMPATE se igual.
      - Cálculo da variação do movimento em pips ($10^5$).
    - Persistência contínua do histórico e estatísticas em `data/live_simulations.json`.
- [x] **Atualização do HUD de Sinais (`js/modules/signal_hud.js`)**:
  - Envio instantâneo dos gatilhos de confluência ($\ge 70\%$ de score) na janela :52s a :56s diretamente para o simulador.
  - Inclusão dos dados de telemetria da vela: preço atual de fechamento (`entryPrice`), lista de confluências ativas (`reasons`), delta e VWAP.
  - Incremento de cache-busting para `v=20261120_sim_v1`.
- [x] **Dashboard com Seção de Forward-Testing Live (`backtest.html`)**:
  - Banner dinâmico com badge pulsante `● FORWARD-TESTING LIVE`.
  - Cards em tempo real: Win Rate Live do dia, Assertividade de CALL, Assertividade de PUT e Contador de Ordens em Andamento.
  - Tabela ao vivo exibindo ordens abertas com contagem regressiva ativa (`⏳ Restam Xs`) e ordens finalizadas com resultado colorido e pips.
  - Polling assíncrono a cada 2 segundos via `GET /api/simulations`.
  - Botão de gerenciamento `🗑️ RESETAR PLACAR` integrado a `POST /api/simulations/clear`.

---

---

## Sessão #22 (2026-11-20) -- Motor de Backtesting e Dashboard dos Setups de Order Flow (v0.0.6.6)

- [x] **Calibração do Motor de Backtesting (`backtest_engine.py`)**:
  - Diagnóstico e adaptação dos thresholds analíticos aos dados históricos gravados (`data/cryptoidx_ticks.jsonl` com 3.095+ velas M1):
    - Setup A (Tug-of-War / Balanço de Ticks): calibração de pressão em 55% (moderado) e 60% (forte).
    - Setup B (Micro-VWAP): verificação de fechamento em relação à média ponderada interna da vela M1.
    - Setup C (Delta Direcional Líquido): variação absoluta em pips ($\ge 1.0\text{ pips}$).
    - Setup D (Iceberg / Ticks Repetidos): identificação de absorção passiva a partir de repetição de cotações com direcionamento de volume.
    - Confluência Triple+: detecção de sinais com $\ge 3$ setups alinhados na mesma direção.
  - Processamento de 2.356 sinais validados contra a vela seguinte com log detalhado e cálculo de Win Rate por setup, hora e dia da semana.
- [x] **Criação do Dashboard Web (`backtest.html`)**:
  - Interface Dark Cyber temática com paleta verde/amarelo/vermelho em CSS nativo (sem dependências externas).
  - Cards de Win Rate: Geral, Setup A, Setup B, Setup C, Setup D e Triple+.
  - Heatmap horário 24h (UTC) com cores adaptativas por faixa de aproveitamento.
  - Desempenho comparativo por dia da semana (Dom a Sáb).
  - Tabela interativa com filtros dinâmicos por Direção (CALL/PUT), Resultado (WIN/LOSS), Setup e Hora.
  - Botão de atualização imediata e botão de reprocessamento assíncrono com barra de status e animação.
- [x] **Integração de Endpoints no Servidor (`vamod_server.py`)**:
  - `GET /api/backtest`: entrega os resultados calculados em JSON com controle de cache e cabeçalhos CORS.
  - `POST /api/backtest/run`: executa o script `backtest_engine.py` via subprocesso assíncrono e retorna status e logs em tempo real.
  - Registro de `backtest.html` na lista `PUBLIC_FILES` para servir o arquivo estático sem autenticação prévia.
- [x] **Acesso Rápido na Interface Principal (`Vamod_Garimpeiro_FK_trader.html`)**:
  - Botão flutuante `📊 BACKTESTER` posicionado no canto superior direito para abertura instantânea do painel em nova aba (`_blank`).

---

---

## Sessão #21 (2026-11-19) -- Validação e Blindagem Antifraude da Execução Stealth na Binomo (v0.0.6.5)

- [x] **Superação de Restrições do Navegador (Brave & Mixed Content)**:
  - Diagnóstico da proteção de rede privada do Brave e bloqueio de Mixed Content em requisições de página HTTPS (`https://binomo.com`) para `http://localhost`.
  - Migração estratégica para o **Tampermonkey** com concessão de `@grant GM_xmlhttpRequest` e `@grant GM.xmlHttpRequest`, permitindo comunicação de baixa latência em nível de extensão sem restrições de CSP ou CORS.
  - Implementação de fallback duplo no servidor Python: suporte a conexões WebSocket com identificação de cliente stealth e endpoint HTTP de polling leve a cada 150ms.
- [x] **Engenharia Reversa dos Botões de Negociação da Binomo (Angular 2026)**:
  - Identificação dos componentes de ícone internos proprietários da Binomo:
    - Botão CALL (Verde): `<button>` pai de `<vui-icon name="up_filled">`.
    - Botão PUT (Vermelho): `<button>` pai de `<vui-icon name="down_filled">`.
  - Eliminação de seletores genéricos em favor de busca cirúrgica via `icon.closest('button')` com fallback por bounding box na lateral direita (`x > window.innerWidth - 250`).
- [x] **Correção Crítica no Disparo de Eventos no Tampermonkey**:
  - Resolução do erro `Uncaught TypeError: Failed to construct 'MouseEvent': Failed to read the 'view' property from 'UIEventInit': Failed to convert value to 'Window'`.
  - Causa raiz: No ambiente sandbox do Tampermonkey, o objeto `window` é um Proxy que não atende à assinatura C++ do navegador para `UIEventInit.view`.
  - Correção: Remoção da propriedade `view` dos dicionários de `MouseEvent` e `PointerEvent`, permitindo dispatch físico nativo de `pointerover`, `pointerenter`, `mouseover`, `pointerdown`, `mousedown`, `pointerup`, `mouseup` e `click`.
- [x] **Validação em Tempo Real na Conta Demo da Binomo**:
  - Teste 1: Confluência orgânica de Order Flow identificada pelo HUD com Score de 90% (PUT).
  - Teste 2: Disparo forçado via comando de teste CALL (Score 98%) executado fisicamente na tela da corretora com confirmação no gráfico.
- [x] **Mecanismos de Blindagem Antifraude Documentados**:
  - **Curvas de Bézier Quadráticas**: Trajetória contínua a partir da última coordenada real do cursor do trader com micro-tremores de $\pm 2\text{px}$.
  - **Dispersão de Coordenadas de Impacto**: Coordenadas aleatórias dentro da área útil do botão (nunca clica no centro matemático exato).
  - **Latência de Reação Humana (Neuro-Jitter)**: Atraso biológico aleatório calibrado entre 180ms e 340ms entre o sinal e o início do movimento.
  - **Duração de Pressionamento (`Hold Time`)**: Retenção do clique entre 60ms e 100ms antes de liberar o botão (`mouseup`).
  - **Isolamento de Contexto**: Execução no Isolated World da extensão, invisível à telemetria JavaScript da corretora.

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