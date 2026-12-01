# Plano de Implementação — Gráfico de Candles Flutuante com Inteligência VAMOD

Objetivo: Criar uma janela flutuante (floating window/HUD) interativa dentro do VAMOD, com botão na tela principal para abrir/fechar, permitindo visualizar candles tradicionais em tempo real integrados com as leituras analíticas do VAMOD (POCs, Imbalances, Absorções, Agressão e Sinais).

---

## 📐 Visão Geral da Arquitetura

1. **Trigger na UI Principal**:
   - Botão fixo no cabeçalho ou rodapé (ex: `🕯️ GRÁFICO` ao lado do botão de configurações ou do botão do Backtester).
   - Abre/fecha o painel flutuante com persistência do estado (aberto/fechado, posição e dimensões salvas no `localStorage`).

2. **Container Flutuante (Window Widget)**:
   - Header arrastável (`draggable`), botões de minimizar (`_`), maximizar (`◻`) e fechar (`✕`).
   - Redimensionável (`resize: both` ou handles dedicadas).
   - Fundo semi-transparente estilo HUD dark com bordas suaves, sem bloquear a operação de fundo caso minimizado.

3. **Motor Gráfico (Canvas 2D Nativo / Leve)**:
   - Renderização limpa de velas japonesas (High, Low, Open, Close, Cores Bull/Bear).
   - Escala de preço e tempo dinâmica e independente do zoom do footprint principal.
   - Sincronização em tempo real alimentada pelo feed de candles e ticks do `main.data.data`.

4. **Camadas Analíticas do VAMOD (Overlays Chave)**:
   - **Camada 1: Linhas de POC**: Traço horizontal das POCs das últimas N velas.
   - **Camada 2: Zonas de Imbalance / Stacked Imbalance**: Destaques nos preços de desequilíbrio.
   - **Camada 3: Absorção Real vs Agressão**: Marcadores visuais no topo ou fundo da vela.
   - **Camada 4: Delta e Sinais VAMOD**: Badge de delta por candle e setas/ícones de gatilhos das regras (R1..R9).

---

## 📋 Lista de Tarefas (Flegáveis)

### Fase 1: Estrutura HTML/CSS e Janela Flutuante (HUD)
- [x] **F1.1** — Adicionar botão de abertura/fechamento na UI principal (`Vamod_Garimpeiro_FK_trader.html`).
- [x] **F1.2** — Criar container flutuante `#vamod-chart-window` com cabeçalho, barra de controles e corpo.
- [x] **F1.3** — Implementar comportamento de arrastar (`drag & drop`) pelo cabeçalho sem conflitar com o canvas de fundo.
- [x] **F1.4** — Implementar botões de minimizar (`_`), fechar (`✕`) e persistência de posição/tamanho no `localStorage`.
- [x] **F1.5** — Estilizar o tema escuro/transparente consistente com a estética do VAMOD (`styleshi.css` ou bloco dedicado).

### Fase 2: Motor de Renderização de Candles (Canvas)
- [x] **F2.1** — Implementar Canvas 2D dedicado dentro da janela flutuante com tratamento de DPI/Retina (`devicePixelRatio`).
- [x] **F2.2** — Criar cálculo de auto-escala (Min Price, Max Price, padding) baseado nas últimas N velas visíveis.
- [x] **F2.3** — Renderizar candles clássicos (pavio fino, corpo preenchido verde/vermelho, vela atual dinâmica).
- [x] **F2.4** — Eixo de preços lateral e linha pontilhada de cotação atual (preço do último tick).
- [x] **F2.5** — Suporte a zoom/pan ou seleção de quantidade de velas visíveis (ex: 20, 50, 100 velas).

### Fase 3: Conexão e Sincronização em Tempo Real com o VAMOD
- [x] **F3.1** — Criar hook/evento no fechamento e atualização de ticks em `javas_MOD_vanilla.js` para atualizar o gráfico flutuante.
- [x] **F3.2** — Atualizar em tempo real o candle corrente (formação do tick a tick) sem sobrecarregar a CPU.
- [x] **F3.3** — Reagir à troca de ativo (par) e tempo gráfico (`barsize`) de forma automática e instantânea.

### Fase 4: Camadas Analíticas do VAMOD sobre os Candles (Overlays)
- [x] **F4.1** — Adicionar barra de ferramentas superior com toggles (`checkboxes` / `chips`) para ligar/desligar camadas.
- [x] **F4.2** — **Overlay POC**: Renderizar linhas de POC de cada candle (e projeção de POC não testada).
- [x] **F4.3** — **Overlay Imbalances**: Pintar níveis de preço com desequilíbrio e faixas de Stacked Imbalances direto no candle.
- [x] **F4.4** — **Overlay Absorção vs Agressão**: Plotar ícones nos extremos da vela identificando rejeição por fluxo ou agressão forte.
- [x] **F4.5** — **Overlay Delta / Volume**: Exibir barra/valor de Delta no rodapé de cada candle ou como coloração complementar.
- [x] **F4.6** — **Overlay Sinais VAMOD (R1..R9)**: Plotar badges ou setas de compra/venda quando uma regra validar no candle.

### Fase 5: Testes, Refinamento e Validação Operacional
- [x] **F5.1** — Teste de performance (CPU/FPS) com janela aberta durante alta volatilidade (ex: Crypto IDX / Binomo).
- [x] **F5.2** — Testar transição entre ativos sem vazamento de memória ou desincronização de ticks.
- [x] **F5.3** — Ajuste visual de tipografia, contraste e proporção para leitura rápida sem distrações (Identidade Binomo: cores `#00b977` e `#ff334b`, mesma taxa viva com ponteiro lateral, pulso de tick e timer de contagem regressiva).
- [x] **F5.4** — Redimensionamento interativo da janela via mouse (handles dedicadas no canto inferior direito, borda direita e inferior).

### Fase 6: Overlays Analíticos de Confluência Máxima (Concluído)
- [x] **F6.1** — **Micro-VWAP Contínua (`#e040fb`)**: Curva contínua de VWAP ancorada calculada a partir de volume e preço por nível das velas visíveis com glow violeta institucional.
- [x] **F6.2** — **Naked POCs Ativos (`NPOC`)**: Linhas pontilhadas verdes/vermelhas projetadas para a direita para POCs com desequilíbrio (Imbalance >= 55%), testando mitigação candle a candle.
- [x] **F6.3** — **Sub-painel Histograma de Cumulative Delta (`CD HIST`)**: Painel de barras dinâmico no rodapé com linha zero e leitura em tempo real da divergência de agressão acumulada.
- [x] **F6.4** — **Score Sniper no Candle (`SCORE`)**: Badge de porcentagem de confluência (0-99%) plotado acima/abaixo do candle no momento de gatilho do Cyber Sniper.
- [x] **F6.5** — **Mini-barra Tug-of-War (`TUG`)**: Micro-barra vertical bicolor ao lado de cada vela com proporção Buy% vs Sell% e indicador de domínio absoluto (>=80%).
- [x] **F6.6** — **Delta Decay / Exaustão (`EXH`)**: Ícone `⏳` renderizado nos extremos de velas quando detectada exaustão de tendência de 3 velas consecutivas.
- [x] **F6.7** — **Janela de Entrada Dinâmica (`ENTRY ⚡`)**: Realce com aura dourada e badge durante o intervalo de decisão :50s a :57s da vela.
- [x] **F6.8** — Controles na toolbar com persistência no `localStorage`.
