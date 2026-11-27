# Manual Didático Completo: DOM Jigsaw Elite (Depth & Sales)
> **VA MOD Garimpeiro FK Trader — Cyber Terminal 2026**

---

## 1. O que é o DOM e para que serve?

**DOM** significa *Depth of Market* (Profundidade de Mercado), também conhecido popularmente entre os traders profissionais como **Ladder** (Escada de Preços) ou **Livro de Preços Vertical**.

Ao contrário do gráfico tradicional de velas (candles), que mostra apenas onde o preço *já passou*, o DOM permite ver **o que está acontecendo exatamente agora** em cada nível de preço:
1. Onde estão os compradores e vendedores agredindo a mercado.
2. Onde estão as ordens institucionais e os pontos de absorção.
3. Se o preço tem força para romper ou se vai bater numa "parede" e reverter.

---

## 2. Anatomia Geral do Painel

O DOM está localizado na lateral direita do terminal e possui 4 áreas principais:

```
┌────────────────────────────────────────────────────────┐
│  🟡 JIGSAW DEPTH & SALES      SPD 0.2p  ▼ -2 [C] [🎯] [⚙]│ ← CABEÇALHO & SPREAD
├──────────────────────────┬─────────────────────────────┤
│   49% COMPRA (Verde)     │      51% VENDA (Vermelho)   │ ← BARRA TUG-OF-WAR
├──────────────────────────┴─────────────────────────────┤
│   TAPE 15s: 56% (+11)                          ⚡ 5.9 t/s│ ← TAPE 15s (VELOCIDADE)
├────────────────────────────────────────────────────────┤
│   ⚡ JANELA DE OURO :55s (54s) • EXPIRAÇÃO              │ ← RÉGUA DE TIMING :55s
├───────┬───────┬──────────────┬───────┬─────────┬───────┤
│  VOL  │  BID  │    PREÇO     │  ASK  │  + / -  │ DELTA │ ← AS 6 COLUNAS DE FLUXO
├───────┼───────┼──────────────┼───────┼─────────┼───────┤
│   18  │  14   │ 1.0978920000 │   4   │   +10   │  +10  │ ← NÍVEIS DE PREÇO (LADDER)
├───────┴───────┴──────────────┴───────┴─────────┴───────┤
│   CVD 60s  📈 ─────────────────────────────           │ ← CVD SPARKLINE (RODAPÉ)
└────────────────────────────────────────────────────────┘
```

---

## 3. O Cabeçalho e Controles Principais

No topo do DOM, você encontra os indicadores de conexão e botões rápidos de operação:

* **Ponto Amarelo Pulsante (`🟡`):** Indica que a conexão em tempo real com o feed de dados está ativa e recebendo cotações.
* **Spread do Ativo (`SPD X.Xp`):** Mostra a diferença em pips/pontos entre o Melhor Bid e o Melhor Ask. Spreads menores que 0.5p indicam alta liquidez e execução limpa.
* **Saldo Geral da Escada (`▲ +X` / `▼ -X`):** Mostra a soma de todo o delta visível no painel (Verde = mais compradores ativos; Vermelho = mais vendedores ativos).
* **Botão `[C]` (Clear / Limpar):** Zera instantaneamente todo o histórico acumulado do DOM, reiniciando o mapa de ordens do zero sem precisar recarregar a página.
* **Botão `[🎯]` (Recenter / Recentralizar):** Trava a escada de preços instantaneamente no preço atual do mercado.
* **Botão `[⚙]` (Configurações):** Abre a janela modal onde você pode personalizar quais colunas, barras e alertas quer ver ativos.

---

## 4. As Barras de Leitura Rápida (Sub-Header)

Logo abaixo do cabeçalho existem réguas fundamentais de pressão e tempo:

### A. Barra Tug-of-War (Cabo de Guerra do Volume)
* **Verde (% Compra):** Percentual do volume total executado por compradores na janela.
* **Vermelho (% Venda):** Percentual do volume executado por vendedores.
* **Como interpretar:** Se a barra estiver `70% COMPRA`, significa que os compradores estão dominando com força esmagadora.

### B. Barra Tape 15s (Velocidade e Agressão Imediata)
* **`TAPE 15s: XX% (+/- Delta)`:** Mostra exatamente o que aconteceu nos últimos 15 segundos da vela.
* **`⚡ X.X t/s` (Ticks por segundo):** Mede a velocidade da fita (frequência com que as ordens estão sendo executadas):
  - **Abaixo de 1.0 t/s:** Mercado lento, calmo ou sem liquidez.
  - **Entre 2.0 e 5.0 t/s:** Fluxo saudável e ativo.
  - **Acima de 6.0 t/s:** Ataque de fluxo / notícia / estouro de volatilidade institucional.

### C. Régua de Timing de Entrada (:50s - :57s Janela de Ouro)
Especialmente desenvolvida para estratégias de expiração em M1 / Retração:
* **Segundos :00 a :49:** Exibe o tempo decorrido do candle M1 com barra de progresso suave em tom ciano (`⏱️ TEMPO: :34s`).
* **Segundos :50 a :57:** A barra inteira acende em **amarelo neon vibrante (`⚡ JANELA DE OURO :55s (XXs) • EXPIRAÇÃO`)**, alertando que é o momento exato de executar o clique na expiração.
* **Segundos :58 a :59:** Exibe aviso de fechamento iminente da vela.

---

## 5. Explicação Detalhada das 6 Colunas

```
┌───────┬───────┬──────────────┬───────┬─────────┬───────┐
│  VOL  │  BID  │    PREÇO     │  ASK  │  + / -  │ DELTA │
└───────┴───────┴──────────────┴───────┴─────────┴───────┘
```

### 1ª Coluna: `VOL` (Volume Total do Preço)
* **O que mostra:** O total de contratos (compra + venda) negociados naquele nível exato de preço.
* **Barra Horizontal Cinza:** O comprimento da barra indica visualmente a intensidade do volume acumulado naquele nível.
* **Tags Especiais:**
  - **`VAH` (Value Area High):** O preço mais alto que faz parte dos 70% de todo o volume negociado na sessão. Funciona como uma forte resistência institucional.
  - **`VAL` (Value Area Low):** O preço mais baixo da área de valor. Funciona como um forte suporte institucional.
  - **`GAP` (Vácuo de Liquidez / Micro-FVG / LVN):** Caixa âmbar destacando níveis de baixíssimo volume (`VOL <= 1`) espremidos entre nós de alto volume (`VOL >= 6`). O preço atravessa esses vazios com extrema velocidade e sem atrito!

---

### 2ª Coluna: `BID` (Profundidade de Compra)
* **O que mostra:** Contratos executados no lado da compra agredindo a fila compradora.
* **Cor:** Azul institucional (`#38bdf8`) com barra horizontal proporcional.
* **Alerta `⚡` (Imbalance Diagonal + Memória Estrutural Multi-Vela):** Se o número estiver em dourado com um raio `⚡`, indica desequilíbrio comprador 3x empurrando para cima. Se houver ordens agregadas/adicionadas à fila compradora, o volume adicionado aparece colado no raio (ex: `⚡+25 14`) e **persiste entre as velas sem sumir no minuto seguinte**. A memória dessas taxas de defesa só é limpa quando o preço voltar lá e consumir aquele nível (Trade Through) ou se o player cancelar a ordem (Pulling expressivo)!

---

### 3ª Coluna: `PREÇO` (A Escada de Preços & LTP)
* **O que mostra:** Os preços exatos do ativo formatados na escala correta.
* **Bloco Amarelo Sólido com Texto Preto:** É o **LTP (Last Traded Price)**, ou seja, o preço onde o mercado está negociando **neste exato segundo** (estilo clássico Jigsaw DayTradr).
* **Seta Amarela `►`:** Aponta na margem esquerda exatamente para a linha do preço atual.
* **Bordas do Inside Market:**
  - **Linha Azul Superior no Preço:** Marca o **Melhor Bid** (teto imediato da liquidez compradora).
  - **Linha Vermelha Inferior no Preço:** Marca o **Melhor Ask** (piso imediato da liquidez vendedora).
* **Alert Glow (Pulso Neon no Preço Atual):**
  - Quando há **`ABS` (Absorção)** ativa no preço atual, a linha inteira emite um brilho pulsante magenta/rosa (`#f43f5e`).
  - Quando há **`MANIP` (Manipulação/Iceberg)** no preço atual, a linha emite um brilho pulsante âmbar/dourado (`#f59e0b`).
* **Linha Roxa / POC:** O nível de preço que mais teve volume na vela atual ganha uma borda roxa brilhante (**POC - Point of Control**).
* **Marcadores de Estrutura e Liquidez (no canto direito do preço):**
  - **`O` (Amarelo):** Preço de **Abertura** (Open) da vela atual. Mostra exatamente onde a vela virou de cor.
  - **`H` (Verde):** Preço da **Máxima** (High) da vela atual.
  - **`L` (Vermelho):** Preço da **Mínima** (Low) da vela atual.
  - **`PH` (Azul Claro):** **Previous High** — Máxima da vela anterior M1.
  - **`PL` (Roxo Claro):** **Previous Low** — Mínima da vela anterior M1.
  - **`SWP▲` (Dourado):** **Liquidity Sweep na Máxima** — A vela atual rompeu a máxima da vela anterior (`H > PH`), capturando os stops de compra dos varejistas (Stop Hunt).
  - **`SWP▼` (Rosa Neon):** **Liquidity Sweep na Mínima** — A vela atual rompeu a mínima da vela anterior (`L < PL`), capturando os stops de venda dos varejistas (Stop Hunt).

---

### 4ª Coluna: `ASK` (Profundidade de Venda)
* **O que mostra:** Contratos executados no lado da venda agredindo a fila vendedora.
* **Cor:** Vermelho tijolo (`#ef4444`) com barra horizontal proporcional.
* **Alerta `⚡` (Imbalance Diagonal + Memória Estrutural Multi-Vela):** Se o número estiver em laranja com um raio `⚡`, indica agressão vendedora massiva 3x empurrando para baixo. Se houver ordens agregadas à fila vendedora, o valor aparece colado ao lado do raio (ex: `6 ⚡+4` ou `25 ⚡+59`) e **permanece guardado entre as velas M1**, servindo como memória viva de taxas de defesa institucional. Ele só zera ao retestar o nível ou por cancelamento de ordens!

---

### 5ª Coluna: `+ / -` (Stacking, Pulling & Prints 5s)
Esta é a coluna mais avançada do Jigsaw para detectar **truques e intenções** dos grandes players:
* **`+X` (Azul):** *Stacking* — Grandes players adicionando ordens na fila daquele preço para defender uma posição ou atrair o mercado.
* **`-X` (Laranja):** *Pulling* — Grandes players cancelando ordens (blefe/spoofing).
* **`BxS` (ex: `12x4`):** Mostra o saldo de agressões reais dos últimos 5 segundos naquele preço (12 compras contra 4 vendas).
* **Traço `·`:** Nenhuma movimentação recente de fila naquele nível.

---

### 6ª Coluna: `DELTA` (Saldo Líquido Puro & Ininterrupto)
Mostra quem venceu a batalha em cada preço (Compras menos Vendas), sem nunca ocultar os números:
* **Barra Verde com `+X`:** Saldo líquido comprador. Ex: `+10` significa que houve 10 compras a mais do que vendas.
* **Barra Vermelha com `-X`:** Saldo líquido vendedor. Ex: `-4` significa que houve 4 vendas a mais do que compras.
* **Traço Cinza `-`:** Delta zero (nenhum contrato ou empate exato).
* **Visibilidade 100%:** O valor do Delta permanece sempre visível, mesmo durante eventos institucionais extremos.

---

### 7ª Coluna: `EVENT` (Central de Inteligência Institucional)
Coluna dedicada para exibir o que os grandes players estão aprontando em tempo real:
* **`ABS` (Rosa Neon):** **Absorção Ativa**. Muitas agressões bateram neste nível nos últimos 5 segundos, mas o preço foi absorvido e não conseguiu romper. Excelente ponto de exaustão e reversão!
* **`MANIP▲` (Verde Esmeralda):** **Manipulação Compradora / Chão Oculto**. Iceberg institucional posicionado abaixo do preço para absorver vendas e impulsionar o mercado para cima (suporte oculto).
* **`MANIP▼` (Vermelho Vivo):** **Manipulação Vendedora / Teto Oculto**. Iceberg institucional posicionado acima do preço para travar altas e empurrar o mercado para baixo (resistência oculta).
* **`⚡ICE` (Âmbar):** **Iceberg Detectado**. Lote oculto sendo renovado passivamente.
* **`ACUM` (Azul):** **Acumulação Institucional**. Zona com forte posicionamento de lotes.
* **`PROT` (Verde):** **Defesa de Posição**. Região com proteção agressiva de preço.
* **Traço `·`:** Nenhum evento anormal naquele nível.

---

## 6. Recursos Visuais Extras

### A. Static Price Lock (Trava de Escada Estilo Jigsaw DayTradr)
A escada não fica pulando para cima e para baixo a cada tick. Ela fica congelada e fixa para descanso visual. O bloco amarelo do preço desliza suavemente sobre a escada. Apenas quando o preço atinge a borda de 36% do topo ou fundo é que a escada rola suavemente para recentralizar.

### B. Heatmap Histórico (Estilo Bookmap)
Atrás de cada linha, você verá um leve gradiente térmico (azul suave para volume moderado, âmbar/laranja para grandes concentrações de volume). Isso cria uma **"memória visual"** no DOM para você saber onde já houve grande liquidez antes mesmo do preço voltar lá.

### C. Faixa Lateral da Value Area (VAH / VAL 70%)
Na borda esquerda do painel, uma linha vertical ciano/roxa abraça toda a região da **Value Area (70% do volume da sessão)**, indicando a "zona justa de valor" do ativo.

### D. CVD 60s Sparkline (Curva de Delta Acumulado no Rodapé)
Localizada no rodapé do DOM, desenha uma curva contínua do saldo de agressão do último minuto:
* **Curva Verde subindo:** Compradores acumulando pressão a cada segundo.
* **Curva Vermelha caindo:** Vendedores no controle do fluxo.
* **Divergência Letal de Topo:** Preço renova máxima, mas a curva do CVD cai fazendo topo descendente. Sinal de exaustão compradora e gatilho forte de reversão para PUT.
* **Divergência Letal de Fundo:** Preço renova mínima, mas a curva do CVD sobe fazendo fundo ascendente. Sinal de absorção institucional e gatilho forte de reversão para CALL.

---

## 7. Opções de Personalização no Modal `⚙️`

Clicando no ícone de engrenagem no cabeçalho do DOM, você pode ativar ou desativar qualquer componente:

| Opção | O que faz quando ativada |
| :--- | :--- |
| **Heatmap Histórico de Liquidez** | Renderiza a memória de calor térmico estilo Bookmap no fundo das linhas. |
| **Volume Profile da Sessão (VAH/VAL)** | Calcula e desenha as tags `VAH`, `VAL` e a faixa lateral dos 70% de valor. |
| **Agressões Recentes 5s (Prints)** | Exibe a contagem de agressões nos últimos 5 segundos na coluna `+ / -`. |
| **Imbalance Diagonal 3x (⚡)** | Destaca com raio e cor dourada desequilíbrios superiores a 300% na diagonal. |
| **Barras de Profundidade no Delta** | Desenha minibarras verdes/vermelhas proporcionais ao saldo delta. |
| **Coluna Stacking / Pulling (+ / -)** | Mostra inserção e cancelamento de ordens institucionais na fila. |
| **Marcadores de Candle (O, H, L)** | Exibe as letras de Abertura, Máxima e Mínima da vela M1 no preço. |
| **Régua de Timing de Entrada (:55s)** | Exibe a barra de contagem de segundos e o alerta neon na Janela de Ouro. |
| **Inside Market & Spread (SPD)** | Desenha linhas de Best Bid/Ask e exibe o spread em pips no topo. |
| **Alerta Glow no Preço (ABS/MANIP)** | Faz a linha do preço atual pulsar com brilho neon ao detectar absorção ou iceberg. |
| **CVD 60s Sparkline no Rodapé** | Desenha a minicurva de fluxo acumulado nos últimos 60 segundos. |
| **Cortar Dígitos Taxa (Quantower)** | Oculta N dígitos iniciais da taxa (ex: 7 ou 8 dígitos), enxugando a coluna PREÇO e facilitando o foco nos últimos dígitos. |

---

## 8. Playbook Operacional: Como Operar com o DOM

| Cenário no DOM | O que significa? | Gatilho & Ação Recomendada |
| :--- | :--- | :--- |
| **Preço encosta no `VAH` com badge `ABS` e Alert Glow rosa** | O preço tentou romper a máxima da Value Area, encontrou uma parede institucional e foi absorvido. | **VENDA (PUT)** para o final do minuto na Janela de Ouro (:50s - :57s). |
| **Preço encosta no `VAL` com badge `MANIP` e Alert Glow âmbar** | Vendedores tentaram derrubar o preço, mas foram bloqueados por um Iceberg oculto. | **COMPRA (CALL)** na Janela de Ouro (:50s - :57s). |
| **Aparece `⚡` em dourado no `BID` com velocidade `> 4.5 t/s`** | Desequilíbrio comprador massivo e agressão forte em alta velocidade. | **CALL a favor do fluxo** (continuação de alta). |
| **Linha `O` (Open) da vela sendo defendida com Stacking `+`** | Os compradores estão defendendo a virada de cor do candle para mantê-lo verde. | **Confirmação de retração compradora para CALL**. |
| **Preço em nova máxima, mas CVD 60s Sparkline curvando para baixo** | Divergência de exaustão: quem comprou no topo está sem combustível. | **VENDA (PUT)** no topo da escada. |

---

> *Este DOM une a precisão cirúrgica do Jigsaw DayTradr com a memória visual do Bookmap e a análise quantitativa do ATAS, calibrado especialmente para operações sniper de alta performance.*
