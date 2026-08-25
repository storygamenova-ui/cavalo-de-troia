# Upgrade Institucional do Footprint: HFT Order Flow

Este plano detalha a implementação de 4 recursos de fluxo de ordens (Order Flow) de nível institucional no seu indicador web. O objetivo é transformar o sistema atual em uma ferramenta de precisão comparável a plataformas profissionais de mercado.

## User Review Required
> [!IMPORTANT]
> Avalie este roadmap com atenção. Ele ditará as próximas fases do desenvolvimento do seu projeto. Aprovar este plano me autoriza a começar imediatamente a Fase 1.

## Proposed Changes

Todas as novas funcionalidades terão checkboxes no menu lateral, permitindo que você ative ou desative cada visualização conforme necessário.

### Arquivos Modificados
---

#### [MODIFY] [Vamod_Garimpeiro_FK_trader.html](file:///F:/Indicador%20MT4/VA%20MOD%20Garimpeir0_FK_Trader.rar%E2%80%A6/VA%20MOD%20Garimpeir0_FK_Trader/VA%20MOD%20Garimpeir0_FK_Trader/Vamod_Garimpeiro_FK_trader.html)
- **Menu:** Adição de 4 novos checkboxes na div `.menu`:
  - `imbalance_on`: "Destacar Imbalances"
  - `va_on`: "Mostrar Value Area (70%)"
  - `extreme_on`: "Alerta Absorção Extremos"
  - `vwap_on`: "Mostrar Micro-VWAP"

#### [MODIFY] [javas_MOD_vanilla.js](file:///F:/Indicador%20MT4/VA%20MOD%20Garimpeir0_FK_Trader.rar%E2%80%A6/VA%20MOD%20Garimpeir0_FK_Trader/VA%20MOD%20Garimpeir0_FK_Trader/js/javas_MOD_vanilla.js)
- **Fase 1: Rastreador de Desequilíbrio (Imbalances)**
  - Atualizar `handleCheckbox` para a variável `imbalance_on`.
  - Na função `drawHorizontalVolume`, dentro do loop que desenha as barras, comparar agressões de compra vs venda (ex: 300% de diferença).
  - Desenhar contornos (ex: amarelo ou rosa choque) ao redor dos "tijolos" (blocos de footprint) que apresentarem desequilíbrio empilhado (Stacked Imbalance).
- **Fase 2: Identificação da Área de Valor (VA)**
  - Atualizar variável `va_on`.
  - Na função `processCandle`, após calcular o POC, iterar sobre os níveis de preço acima e abaixo do POC acumulando o volume até atingir 70% do volume total da vela (cálculo de VAH e VAL).
  - Na função `drawHorizontalVolume`, desenhar uma área retangular translúcida azul/cinza cobrindo a Área de Valor de cada vela.
- **Fase 3: Absorção de Extremidade (Delta Extremes)**
  - Atualizar variável `extreme_on`.
  - Na função `drawHorizontalVolume`, avaliar o topo e o fundo exatos do pavio (os últimos tijolos).
  - Se o delta no topo for excessivamente positivo e a vela fechar vermelha, pintar uma marcação especial (ex: círculo vermelho ou seta 🡇) acima da vela.
- **Fase 4: Micro-VWAP Ancorada pelo Fluxo**
  - Atualizar variável `vwap_on`.
  - Criar um array acumulativo `vwap_data`. A cada tick processado (`preprocessData`), acumular `Preço * Volume` e dividir pelo `Volume Total` acumulado desde o início da sessão.
  - Na função `drawCandles` (ou uma nova função de desenho), ligar os pontos do VWAP formando uma linha dinâmica cortando o gráfico.

## Verification Plan

### Manual Verification
- Clicar nos novos botões do menu e garantir que ativam/desativam visualmente as camadas gráficas no Canvas.
- Validar se o cálculo da Value Area (VA) realmente engloba as regiões de maior volume (visualmente próximas ao POC).
- Testar com o mercado rolando para garantir que os Imbalances piscam nas barras de grande pressão institucional.
