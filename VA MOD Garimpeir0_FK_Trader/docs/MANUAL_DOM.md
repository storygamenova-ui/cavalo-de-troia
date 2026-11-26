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
│  🟡 JIGSAW DEPTH & SALES              ▼ -2  [C] [🎯] [⚙] │ ← CABEÇALHO & CONTROLES
├──────────────────────────┬─────────────────────────────┤
│   49% COMPRA (Verde)     │      51% VENDA (Vermelho)   │ ← BARRA TUG-OF-WAR
├──────────────────────────┴─────────────────────────────┤
│   TAPE 15s: 56% (+11)                          ⚡ 5.9 t/s│ ← TAPE 15s (VELOCIDADE)
├───────┬───────┬──────────────┬───────┬─────────┬───────┤
│  VOL  │  BID  │    PREÇO     │  ASK  │  + / -  │ DELTA │ ← AS 6 COLUNAS DE FLUXO
├───────┼───────┼──────────────┼───────┼─────────┼───────┤
│   18  │  14   │ 1.0978920000 │   4   │   +10   │  +10  │ ← NÍVEIS DE PREÇO (LADDER)
└───────┴───────┴──────────────┴───────┴─────────┴───────┘
```

---

## 3. O Cabeçalho e Botões de Controle

No topo do DOM, você encontra os botões rápidos de operação:

* **Ponto Amarelo Pulsante (`🟡`):** Indica que a conexão em tempo real com o feed de dados está ativa e recebendo cotações.
* **Saldo Geral da Escada (`▲ +X` / `▼ -X`):** Mostra a soma de todo o delta visível no painel (Verde = mais compradores ativos; Vermelho = mais vendedores ativos).
* **Botão `[C]` (Clear / Limpar):** Zera instantaneamente todo o histórico acumulado do DOM, reiniciando o mapa de ordens do zero sem precisar atualizar a página.
* **Botão `[🎯]` (Recenter / Recentralizar):** Trava a escada de preços instantaneamente no preço atual do mercado.
* **Botão `[⚙]` (Configurações):** Abre a janela modal onde você pode personalizar quais colunas, barras e alertas quer ver ativos.

---

## 4. As Barras de Leitura Rápida (Sub-Header)

Logo abaixo do cabeçalho existem duas réguas fundamentais de pressão:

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

---

### 2ª Coluna: `BID` (Profundidade de Compra)
* **O que mostra:** Contratos executados no lado da compra agredindo a fila compradora.
* **Cor:** Azul institucional (`#38bdf8`) com barra horizontal proporcional.
* **Alerta `⚡` (Imbalance Diagonal):** Se o número estiver em dourado com um raio `⚡`, significa que o volume de compra neste nível é **pelo menos 3 vezes maior** do que a venda do nível diagonal acima. Isso indica forte desequilíbrio comprador empurrando o preço para cima!

---

### 3ª Coluna: `PREÇO` (A Escada de Preços & LTP)
* **O que mostra:** Os preços exatos do ativo formatados na escala correta.
* **Bloco Amarelo Sólido com Texto Preto:** É o **LTP (Last Traded Price)**, ou seja, o preço onde o mercado está negociando **neste exato segundo** (estilo clássico Jigsaw DayTradr).
* **Seta Amarela `►`:** Aponta na margem esquerda exatamente para a linha do preço atual.
* **Linha Roxa / POC:** O nível de preço que mais teve volume na vela atual ganha uma borda roxa brilhante (**POC - Point of Control**).
* **Marcadores `O`, `H`, `L` (no canto direito do preço):**
  - **`O` (Amarelo):** Preço de **Abertura** (Open) da vela atual. Mostra exatamente onde a vela virou de cor.
  - **`H` (Verde):** Preço da **Máxima** (High) da vela atual.
  - **`L` (Vermelho):** Preço da **Mínima** (Low) da vela atual.

---

### 4ª Coluna: `ASK` (Profundidade de Venda)
* **O que mostra:** Contratos executados no lado da venda agredindo a fila vendedora.
* **Cor:** Vermelho tijolo (`#ef4444`) com barra horizontal proporcional.
* **Alerta `⚡` (Imbalance Diagonal):** Se o número estiver em laranja com um raio `⚡`, significa que o volume de venda é **pelo menos 3 vezes maior** do que a compra do nível diagonal abaixo. Indica agressão vendedora massiva empurrando para baixo!

---

### 5ª Coluna: `+ / -` (Stacking, Pulling & Prints 5s)
Esta é a coluna mais avançada do Jigsaw para detectar **truques e intenções** dos grandes players:
* **`+X` (Azul):** *Stacking* — Grandes players adicionando ordens na fila daquele preço para defender uma posição ou atrair o mercado.
* **`-X` (Laranja):** *Pulling* — Grandes players cancelando ordens (blefe/spoofing).
* **`BxS` (ex: `12x4`):** Mostra o saldo de agressões reais dos últimos 5 segundos naquele preço (12 compras contra 4 vendas).
* **Traço `·`:** Nenhuma movimentação recente de fila naquele nível.

---

### 6ª Coluna: `DELTA` (Saldo Líquido & Alertas Institucionais)
Mostra quem venceu a batalha em cada preço (Compras menos Vendas):
* **Barra Verde com `+X`:** Saldo líquido comprador. Ex: `+10` significa que houve 10 compras a mais do que vendas.
* **Barra Vermelha com `-X`:** Saldo líquido vendedor. Ex: `-4` significa que houve 4 vendas a mais do que compras.
* **Traço Cinza `-`:** Delta zero (nenhum contrato ou empate exato). Sem badges falsos.
* **Badges Especiais de Inteligência Artificial:**
  - **`MANIP` (Laranja):** Detecção de **Iceberg / Manipulação**. Um player gigante escondeu uma ordem enorme neste nível para travar o mercado.
  - **`ABS` (Rosa):** Detecção de **Absorção Ativa**. Muitas agressões bateram neste preço nos últimos 5 segundos, mas o preço não conseguiu passar dele. Excelente ponto de exaustão e reversão!
  - **`ACUM` (Azul):** Zona de acumulação de contratos institucionais.
  - **`PROT` (Verde):** Zona onde uma posição compradora/vendedora está sendo fortemente defendida.

---

## 6. Recursos Visuais Extras

### A. Static Price Lock (Trava de Escada)
A escada não fica pulando para cima e para baixo a cada tick. Ela fica congelada e fixa para facilitar a leitura visual dos olhos, e apenas o bloco amarelo do preço desliza livremente. Se o preço se afastar muito para os extremos, o DOM rola suavemente para centralizar.

### B. Heatmap Histórico (Estilo Bookmap)
Atrás de cada linha, você verá um leve gradiente térmico (azul suave para volume moderado, âmbar/laranja para grandes concentrações de volume). Isso cria uma **"memória visual"** no DOM para você saber onde já houve grande liquidez antes mesmo do preço voltar lá.

### C. Faixa Lateral da Value Area
Na borda esquerda do painel, uma linha vertical ciano/roxa abraça toda a região da **Value Area (70% do volume da sessão)**, indicando a "zona justa de valor" do ativo.

---

## 7. Como Operar Usando o DOM no Dia a Dia (Exemplos Práticos)

| Cenário no DOM | O que significa? | Ação Recomendada |
| :--- | :--- | :--- |
| **Preço encosta no `VAH` e aciona badge `ABS` com delta negativo** | O preço tentou romper a máxima da Value Area, encontrou uma parede institucional e foi absorvido. | **Gatilho de VENDA (PUT)** para o próximo candle ou final do minuto (:55s). |
| **Preço encosta no `VAL` com badge `MANIP` e delta comprador `+`** | Vendedores tentaram derrubar o preço, mas foram bloqueados por um Iceberg comprador. | **Gatilho de COMPRA (CALL)**. |
| **Aparece `⚡` em dourado no `BID` com velocidade `> 4.5 t/s`** | Desequilíbrio comprador massivo e agressão forte em alta velocidade. | **Continuação de Tendência de Alta**. |
| **Linha `O` (Open) da vela sendo defendida com Stacking `+`** | Os compradores estão defendendo a virada de cor do candle para deixá-lo verde. | **Confirmação de retração compradora**. |

---

> *Este DOM foi construído unindo a clareza do Jigsaw DayTradr com a profundidade do Bookmap e do ATAS, calibrado especialmente para operações de precisão.*
