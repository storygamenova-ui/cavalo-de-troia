# TODO VAMOD

Atualizado em: 2026-11-19 (Sessão #16 -- Painel DOM Elite Cyber Terminal 2026 -- CONCLUIDA)

## Status atual

v0.0.6.1 (Refatoração Fases 1-3 Concluídas) -- Dashboard operacional com Z-CRYPTO IDX.
Order flow completo: buy/sell por celula, stacked imbalances, absorcao vs agressao,
press5 ao vivo, naked POC corrigido, profile com delta e CVD por nivel, ODINAK completo.
Painel DOM Elite Permanente (Cyber Terminal 2026): layout clássico 3 colunas, barra Tug-of-War Buy/Sell,
auto-centering no preço ao vivo, indicador de Pulling & Stacking (▲/▼) e detector de Iceberg (⚡ICE).
Refatoração modular: desacoplamento de renderDOMPanel, renderOrderFlowAnalytics e renderCentralIndicators.
Granularidade maxima exata (tick-a-tick) e controle dinamico de precisao decimal + altura de barras na UI.
signal_logger com 8 regras, filtro de horario, classificador de regime, confluencia.

---

## Sessão #17 (2026-11-19) -- Refatoração Modular do javas_MOD_vanilla.js (Fases 1, 2 e 3)

- [x] **Fase 1 (Painel DOM & UI Reativa)**:
  - Extração de mais de 440 linhas do DOM Ladder para a função autônoma `renderDOMPanel(...)`.
  - Remoção de múltiplos `console.log` de debug a cada frame no Canvas (aumento de FPS).
  - Refatoração de `handleCheckbox(...)` com evento `change` e callbacks reativos imediatos (sem necessidade de reload).
- [x] **Fase 2 (Analíticos de Order Flow)**:
  - Extração de ~195 linhas de cálculos para a função autônoma `renderOrderFlowAnalytics(...)`.
  - Encapsulamento de Cumulative Delta, Delta Decay, Bid/Ask VWAP pontilhada, Naked POCs com recálculo via `priceToY(...)` e Micro-VWAP Ancorada institucional.
- [x] **Fase 3 (Indicadores Centrais & Press5)**:
  - Extração de ~80 linhas para `renderCentralIndicators(...)`.
  - Encapsulamento das setas grandes de direção, taxa ao vivo com formatação dinâmica e mini-barra Press5 (OF-4).
- [x] **Redução de Complexidade**: A função central `drawHorizontalVolume` foi reduzida em mais de 700 linhas, tornando o código altamente legível e manutenível.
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

## Concluido nesta sessao (2026-11-18) -- Granularidade Maxima, Precisao Decimal e Alinhamento de Candles

- [x] OF-3: Campo absorptionType no snapshot de backteste (/api/save-tick)
- [x] OF-6: CVD por nivel no Profile Lateral (gradiente verde/vermelho/cinza proporcional ao Delta)
- [x] Seletor e controle dinamico de Precisao Decimal da Taxa na UI (Opcao B=9 casas, Opcao C=10 casas, 8 casas, auto e customizado via localStorage)
- [x] Granularidade Maxima e Exata das Barras Horizontais (Modo Exato tick-a-tick sem buckets artificiais ou degraus de 70, com modos micro, fino, medio e personalizacao livre)
- [x] Fix loop de reconexao WebSocket / collector_busy com protecao de verificacao de erro de autenticacao e protecao contra nulos
- [x] Sincronizacao e fixacao da altura dos candles verticais e footprint (altura fixa proporcional desde o segundo 1 da vela, sem deslizar/subir progressivamente)
- [x] Controle dinamico de "Altura Barras (%)" adicionado na UI do terminal com persistencia no localStorage
- [x] Remocao de barras cinzas vazias (candles sem ticks) no historico/futuro (dataticks === 0)

---

## Concluido anteriormente (2026-11-12) -- Order Flow Visual (OF-1 a OF-5)

- [x] OF-1: Buy/Sell por celula no footprint horizontal (vol verde esq, vol vermelho dir, borda delta)
- [x] OF-2: Stacked Imbalances (N consecutivos = borda laranja grossa + label "3S")
- [x] OF-3: Absorcao Real vs Agressao (ABS verde/vermelho vs AGR laranja, 10% amplitude)
- [x] OF-4: Press5 visual em tempo real (mini barra 9 segmentos abaixo do preco central)
- [x] OF-5: Naked POC Y corrigido (priceToY() a cada frame, sem distorcao com novos ticks)
- [x] Profile lateral com mesmo bucket aggregation do footprint (1 vela = displays identicos)
- [x] Labels permanentes vol + delta + preco absoluto em cada barra do profile
- [x] Delta buy/sell por nivel no profile (tick-a-tick, verde/vermelho)
- [x] ODINAK: fade por idade, badge tendencia, barra BUY/SELL, linha preco flutuante, ordenacao delta
- [x] Governanca: hook PreToolUse + steering file (aprovacao obrigatoria antes de editar)

## Concluido anteriormente (2026-11-12) -- Precisao decimal + signal_logger

- [x] Fix Z-CRYPTO IDX sem barras: sempre adicionar tick ao array
- [x] Fix profile invisivel: bucket aggregation adaptativo ~20 niveis
- [x] Fix precisao decimal na seta grande: i===0 (vela atual, tempo real)
- [x] Fix vamod_rec not defined: restaurar variavel global removida
- [x] signal_logger: R2/R3/R4/R5/R6/R7/R8 + cooldown anti-autocorrelacao + Wilson CI
- [x] signal_logger: Fase1 filtro horario (57.3% bom vs 46.7% ruim)
- [x] signal_logger: Fase2 classificador de regime (TRENDING/RANGING/NORMAL/DEAD/VOLATILE)
- [x] signal_logger: Fase3 R8 delta divergencia + buy_ticks/sell_ticks no CandleBuffer
- [x] signal_logger: Fase4 concurrent_rules (confluencia de regras)

## Concluido anteriormente (pre-2026-11-12)

- [x] Fix String(price): crash no drawVerticalVolume
- [x] Reativar proxy Binomo, migrar credenciais para .env
- [x] Tela de PIN + auto-login sessionStorage + VAMOD.bat
- [x] Fix created_at -> provider_time, fix footprint bugs, fix auditoria JS
- [x] garimpo_out_of_sample.py -- validacao OOS 66/34
- [x] Arquivar scripts experimentais em archive/

---

## Proxima sessao -- Estatistica (signal_logger)

- [ ] Rodar signal_logger --report semanalmente
- [ ] Apos 100+ sinais com regime: decidir quais bloquear (DEAD? RANGING?)
- [ ] Apos 50+ sinais R8: avaliar se direcao esta certa (reversao ou continuacao?)
- [ ] Apos 100+ sinais com confluencia: verificar se acerto > solo
- [ ] R2 validado com n >= 200 (atual: 176, IC=[52%,67%])
- [ ] R4 validado com n >= 50  (atual: 35,  IC=[67%,92%] -- promissor)
- [ ] R7 validado com n >= 50  (atual: 23,  IC=[58%,90%] -- promissor)
- [ ] Fase 5: gestao de risco (pausa apos 3 losses, peso dobrado em confluencia)

---

## Criterios de liberacao

- [ ] Nenhum segredo no Git ou nos logs
- [x] .env retorna 404 pelo HTTP
- [x] Proxy autentica e recebe ticks
- [x] Amostra estatistica definida e separada (OOS 34% congelado)
- [x] Sinais validados out-of-sample com taxa > 54.35% (R2, R6)
- [ ] Testes de contrato HTTP/WS/parser passando
- [ ] Paper trading com signal_logger por 30+ dias antes de operacao real

---

## Notas tecnicas -- Z-CRYPTO IDX

A Binomo envia precision:10 no metadado mas rates variam:
- 38% dos ticks: 8 casas decimais | 59%: 9 casas | 3%: 7 casas
O VAMOD exibe os digitos reais via parseFloat().toString() sem padding.

Horarios bons (UTC): 00h-02h, 16h-18h, 22h (57.3% de acerto, n=1.621)
Horarios ruins (UTC): 03h, 14h-15h, 19h-21h (46.7% de acerto, n=875)

---

## Tasks files ativos

- .kiro/tasks/odinak-melhorias.md        -- CONCLUIDO (5/5)
- .kiro/tasks/plano-sistema-vencedor.md  -- EM ANDAMENTO (Fases 1-4 feitas, 5-6 aguardam dados)
- .kiro/tasks/plano-orderflow-visual.md  -- CONCLUIDO (OF-1 a OF-6)
