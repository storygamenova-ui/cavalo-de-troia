# Roadmap Institucional: Garimpeir0 FK Trader

Este documento serve como guia mestre para a evolução do indicador para o nível institucional (HFT).

## Funcionalidades a Serem Implementadas

Abaixo está a ordem sugerida de execução. Todas as funcionalidades terão botões individuais no menu (`checkboxes`) para que o usuário monte sua própria tela.

### Fase 1: Rastreador de Desequilíbrio (Stacked Imbalances)
- **O que é:** Destacar níveis de preço onde os Compradores superaram os Vendedores (ou vice-versa) em mais de 300% de volume.
- **Tarefas de Código:**
  - `[ ]` Criar checkbox "Destacar Imbalances" no menu HTML.
  - `[ ]` Adicionar estado visual (bordas coloridas ou preenchimentos fortes) no Canvas (`javas_MOD_vanilla.js`) quando a diferença `buyVal vs sellVal` passar do multiplicador X.

### Fase 2: Identificação da Área de Valor (VA - Value Area)
- **O que é:** Destacar a faixa de preço onde 70% do volume da vela foi negociado. Fundamental para operar repulsão/rejeição de preço.
- **Tarefas de Código:**
  - `[ ]` Criar checkbox "Mostrar Área de Valor (70%)".
  - `[ ]` Modificar `processCandle` para calcular e guardar os valores `VAH` (High) e `VAL` (Low) de cada vela agrupada.
  - `[ ]` Modificar `drawHorizontalVolume` para pintar um bloco semi-transparente sobre essas áreas (por trás do footprint).

### Fase 3: Absorção de Extremidade (Delta Extremes)
- **O que é:** Detectar falsos rompimentos. Ex: Preço na máxima, entra agressão extrema de compra, mas o preço não sobe e a vela reverte.
- **Tarefas de Código:**
  - `[ ]` Criar checkbox "Alerta Absorção Extremos".
  - `[ ]` Checar o Delta especificamente nos 2 "tijolos" mais altos (ou mais baixos) da vela.
  - `[ ]` Se o Delta divergir fortemente do fechamento, desenhar um alerta sonoro ou visual (Seta Especial/Estrela) acima/abaixo do pavio no Canvas.

### Fase 4: Micro-VWAP Ancorada pelo Fluxo
- **O que é:** Traçar o Preço Médio Ponderado pelo Volume da Sessão. O principal farol algorítmico do mercado.
- **Tarefas de Código:**
  - `[ ]` Criar checkbox "Mostrar Micro-VWAP".
  - `[ ]` Armazenar um histórico global acumulado de (Preço * Volume) / Volume Total desde o momento em que a aba foi aberta ou o ativo foi selecionado.
  - `[ ]` Plotar uma linha interligando esses pontos por toda a extensão do gráfico.

---
*Roadmap gerado em colaboração contínua para evolução algorítmica do setup de operações.*
