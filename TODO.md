# TODO VAMOD

Atualizado em: 2026-11-19 (Sessão #18 -- Separação Física dos Módulos JS -- CONCLUIDA)

## Status atual

v0.0.6.2 (Modular Files) — Separação física dos módulos concluída com sucesso.
Módulos físicos carregados via `<script>` antes do main (`central_indicators.js`, `orderflow_analytics.js`, `dom_panel.js`).
Sintaxe validada com `node -c` (exit code 0) em todos os arquivos.
Proxy seguro + operacional. Garimpeiro com PIN + auto-login. VAMOD.bat (1 clique).
Validacao OOS concluida: R2 70.0%, R3 59.3%, R6 59.4%.

---

## Sessão #18 (2026-11-19) -- Separação Física dos Módulos em js/modules/ (v0.0.6.2)

- [x] **Tags `<script>` adicionadas no HTML**: Incluídos antes de `javas_MOD_vanilla.js`:
  - `js/modules/central_indicators.js?v=20261119_mod_v1`
  - `js/modules/orderflow_analytics.js?v=20261119_mod_v1`
  - `js/modules/dom_panel.js?v=20261119_mod_v1`
- [x] **Cache-busting atualizado**: Main atualizado para `?v=20261119_refactor_v3`.
- [x] **Label de versão atualizada**: Rodapé exibe `Ver 0.0.6.2 (Modular Files)`.
- [x] **Sintaxe validada**: `node -c` em todos os 4 arquivos JS sem erros.
- [x] **Servidor Python Ativo**: `vamod_server.py` executando em background (porta 8888 e 8889).
- [x] **Git commit**: `e638e14` registrado com sucesso.
- [x] **Fix de Roteamento Estático no Servidor (`vamod_server.py`)**: Corrigida a regra `len(path_parts) == 2` para `>= 2`, que bloqueava subdiretórios como `js/modules/` retornando 404 para os arquivos modulares e interrompia a execução do DOM com `Uncaught ReferenceError: renderOrderFlowAnalytics is not defined`. Commit `66276d5`.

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