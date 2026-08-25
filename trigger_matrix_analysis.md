# Matriz de Decisão: Gatilhos de Entrada (Setas Superiores)

Este documento mapeia exatamente como a matriz de 6 setas superiores é calculada com base no fluxo de ordens (Footprint). O sistema compara sempre a vela/tick atual com o estado da vela anterior.

## Visão Geral da Posição das Setas
As setas são renderizadas da esquerda para a direita na seguinte ordem:
1. **Seta 1:** Tendência (Deslocamento do Preço do POC)
2. **Seta 2:** Força do POC (Variação de Volume)
3. **Seta 3:** Aceleração (Intensidade do Deslocamento)
4. **Seta 4:** Densidade (Escoras e Absorção)
5. **Seta 5:** Exaustão (Posição do POC na Vela)
6. **Seta 6:** Divergência (Corpo da Vela vs POC)

---

## Detalhamento Lógico de Cada Seta

### Seta 1: Tendência (arrow_trend)
Mede o **deslocamento de preço** onde ocorreu o maior volume (POC).
- **Lógica:** Preço do POC Atual - Preço do POC Anterior.
- **⬆ Seta Verde:** O POC subiu de preço. (Viés de Alta)
- **⬇ Seta Vermelha:** O POC desceu de preço. (Viés de Baixa)
- **↕ Seta Cinza:** O POC estagnou no mesmo preço. (Indecisão)
> **Nota:** Esta é a seta mais importante. Ela define a base de tendência que será usada para colorir as outras setas.

### Seta 2: Força do POC (arrow_poc)
Mede a variação de **volume puro** injetado no POC.
- **Lógica:** Volume do POC Atual - Volume do POC Anterior. A direção da seta copia a direção da Seta 1 (Tendência).
- Se o volume **AUMENTOU**:
  - **Ciano:** Aumento leve (diferença de até 3 de volume).
  - **Amarela:** Aumento forte (diferença maior que 3). Indica agressão institucional confirmando a direção.
- Se o volume **DIMINUIU**:
  - **↕ Seta Cinza (Indecisão):** O volume caiu. Falta de interesse em continuar deslocando o preço.

### Seta 3: Aceleração (arrow_rate)
Mede a **distância** em pontos que o POC "saltou".
- **Lógica:** Copia a direção da Seta 1, mas avalia a distância em pontos que o POC percorreu desde a vela anterior.
- **Ciano:** O POC andou devagar (até 3 níveis de preço).
- **Amarela:** O POC deu um salto agressivo (mais de 3 níveis).

### Seta 4: Densidade e Escora (arrow_density)
Mede a **formação de escadas (ladders)**, onde grandes players "escoram" (seguram) o preço ao injetar ordens sequenciais muito próximas, travando a subida ou descida.
- **Lógica:** Procura concentrações anormais de compras ou vendas agrupadas na barra.
- **Amarela (Contra a tendência):** Encontrou uma escora contra o movimento principal (ex: Escora de Compra, mas a tendência é de Baixa). Forte sinal de absorção (parada do preço).
- **Ciano (A favor da tendência):** Encontrou uma escora a favor do movimento (players empurrando o preço).
- **↕ Amarela:** Concentração pesada de compras e vendas lutando no mesmo nível. Região de briga forte.

### Seta 5: Exaustão do Movimento (arrow_maxx)
Mede onde o POC ocorreu **em relação ao corpo da vela** (se no topo, meio, ou fundo).
- **Lógica:** Verifica se o POC está na metade superior ou inferior do tamanho da vela, e compara com a Tendência (Seta 1).
- **Amarela (Sinal de Reversão):** 
  - Tendência de Baixa (Seta 1), mas o POC ocorreu na **metade de cima** da vela. (Vendedores gastaram tudo no topo e foram barrados).
  - Tendência de Alta (Seta 1), mas o POC ocorreu na **metade de baixo**. (Compradores gastaram tudo no fundo).
- **Ciano (Sinal de Continuação):** O POC está empurrando o preço do lado certo da vela.

### Seta 6: Divergência de Vela (arrow_candle)
Analisa a anatomia básica da vela (fechou positiva ou negativa) versus a realidade do Fluxo (Seta 1).
- **Lógica:** Compara a Cor da Vela (Fechamento vs Abertura) com a Seta 1 (Tendência do POC).
- **Amarela (Divergência):**
  - Vela fechou POSITIVA (Verde), mas a tendência do volume foi NEGATIVA (Seta 1 Vermelha). Gatilho de **reversão pra Alta** (Volume real não corresponde ao que o gráfico mostra).
  - Vela fechou NEGATIVA (Vermelha), mas a tendência do volume foi POSITIVA (Seta 1 Verde). Gatilho de **reversão pra Baixa**.
- **Ciano (Confluência):** Vela e Volume apontam na mesma direção. Movimento saudável e harmônico.
