# Manual do Módulo Institucional (Order Flow) - VA MOD Garimpeir0

Este manual descreve os 4 novos recursos analíticos avançados implementados no indicador VA MOD Garimpeir0 FK Trader, projetados para ler o fluxo de ordens institucionais e o comportamento das "mãos fortes" do mercado.

---

## 1. Destacar Imbalances (Stacked Imbalances)
**O que é:** O Imbalance (Desequilíbrio) ocorre quando os compradores ou vendedores agridem o mercado com tanto lote (volume) em um nível de preço específico que esgotam a liquidez daquele nível, criando um "vácuo" ou uma disparidade massiva em relação aos preços vizinhos.
**Como visualizar:** Quando ativado, os blocos de Footprint que sofrem essa agressão receberão uma forte **borda em Neon Amarelo**.
**Personalização:** Você pode alterar o "Multiplicador". Se configurado como `3`, o bloco só acenderá se tiver 3x (300%) mais volume do que o preço imediatamente acima e abaixo dele.
**Exemplo Prático (Gatilho):** Se o preço cai rapidamente e deixa blocos de Imbalance amarelos para trás, esses blocos agem como um *ímã* magnético. Quando o preço retornar àquela região, os grandes players tenderão a defender sua posição, tornando o bloco amarelo um excelente suporte ou resistência invisível.

---

## 2. Mostrar Value Area (Área de Valor)
**O que é:** A Área de Valor (Value Area) representa a zona de preços onde ocorreu a maior concentração de negociações (aceitação institucional) dentro de uma vela. Baseado na Teoria do Leilão, o mercado passa a maior parte do tempo na zona onde o preço é considerado "justo".
**Como visualizar:** Uma coluna translúcida em **Azul Institucional** é desenhada no fundo do Footprint de cada vela, abraçando o POC (Point of Control) e se expandindo.
**Personalização:** O padrão é englobar **70%** de todo o volume negociado na vela. Você pode mudar para 50%, 80%, etc.
*   **VAH (Value Area High):** O topo da mancha azul.
*   **VAL (Value Area Low):** O fundo da mancha azul.
**Exemplo Prático (Gatilho):** Se uma vela abre e fecha *dentro* da mancha azul da vela anterior, o mercado está em aceitação (consolidação). Se uma vela ganha agressão e fecha muito *fora* da VAH ou VAL, indica um rompimento legítimo. Tentar operar reversões contra velas que fecham fora da Value Area é perigoso!

---

## 3. Alerta Absorção de Extremos (Delta Extremes)
**O que é:** Detecta a armadilha clássica onde investidores de varejo tentam romper um topo ou fundo, mas o dinheiro institucional (Big Players) coloca lotes gigantes passivos "escorando" o preço. Eles absorvem toda a agressão e forçam o preço a reverter.
**Como visualizar:** 
*   **Armadilha de Topo:** Se a vela fechar vermelha, mas o tijolo *mais alto* do pavio tiver um volume absurdamente alto, uma grossa seta vermelha **⭍** pisca em cima do pavio.
*   **Armadilha de Fundo:** Se a vela fechar verde, mas o tijolo *mais baixo* do pavio tiver um volume muito alto, uma grossa seta verde **⭏** pisca embaixo do pavio.
**Personalização:** O multiplicador padrão é `2`. Isso significa que o topo/fundo precisa ter o dobro de volume da média geral daquela vela para acionar o alerta.
**Exemplo Prático (Gatilho):** Este é o gatilho de *Reversão de Mão* mais letal. Ao ver a seta verde **⭏** no fundo de um movimento de queda, significa que a exaustão vendedora foi totalmente absorvida. É um momento de altíssima probabilidade para entrar comprado (Call).

---

## 4. Mostrar Micro-VWAP
**O que é:** O *Volume Weighted Average Price* (Preço Médio Ponderado pelo Volume) é a métrica número um usada por robôs HFT e fundos de investimento para definir se estão comprando barato ou caro em uma sessão. 
**Como visualizar:** Uma linha contínua **Roxa** atravessa o gráfico e o Footprint. Ela ancora (inicia) na vela mais antiga da sua tela e vem calculando o volume acumulado até o segundo atual.
**Exemplo Prático (Gatilho):** A VWAP age como o "chão de concreto" ou o "teto de vidro" do mercado. 
*   Se o preço está acima da linha roxa, o viés do mercado é de **Alta**. Bateu na VWAP e recuou? É oportunidade de Call.
*   Se o preço está abaixo da linha roxa, o viés é de **Baixa**. Pullbacks que batem na VWAP por baixo são excelentes pontos para Put. 

## 5. Cumulative Delta (CD)
**O que é:** O Delta de uma única vela é a diferença líquida entre todo o volume agredido na compra e na venda. O *Cumulative Delta* (Delta Cumulativo) é a soma contínua desses saldos ao longo do tempo. Ele revela qual força (compradora ou vendedora) está ganhando a "guerra de atrito" no fundo, acumulando o saldo histórico do fluxo.
**Como visualizar:** A métrica `CD:` aparece na base do Footprint de cada vela (quando a opção de detalhes do footprint está ativa). O valor começa a ser acumulado da vela mais antiga da sua tela até a mais recente. Valores positivos ficam **Verdes**, valores negativos ficam **Vermelhos**.
**Exemplo Prático (Gatilho):** O grande poder do Cumulative Delta é detectar **Divergências Ocultas**. 
* Se o preço do ativo está **subindo** no gráfico (topos mais altos), mas o Cumulative Delta está **caindo** e ficando negativo, isso revela que a força compradora secou e grandes players estão vendendo passivamente. A tendência de alta é falsa e prestes a reverter (ótima oportunidade para Put).
* Se o preço está **caindo**, mas o CD está ficando cada vez mais verde/positivo, grandes players estão enchendo o carrinho sorrateiramente. A queda é uma armadilha para atrair liquidez antes de uma alta forte (ótima oportunidade para Call).

## 6. Divergência de Delta (Esforço vs Resultado)
**O que é:** Uma anomalia detectada quando a direção da vela no gráfico contradiz o fluxo real de agressão. É a aplicação pura da Lei de Esforço vs Resultado de Wyckoff.
**Como visualizar:** Quando ativado, se uma vela fechar em Alta (Verde), mas o seu Delta for Negativo (Venda) — ou vice-versa — a caixa do Delta `D:` no rodapé acenderá com um **fundo Amarelo brilhante e um ícone ⚠️**.
**Exemplo Prático (Gatilho):** Muita agressão vendedora (Delta negativo) que não conseguiu empurrar o preço para baixo (vela fechou positiva). Isso indica que todo o esforço de venda foi *absorvido* passivamente por lotes institucionais de compra. Sinal fortíssimo de Call na próxima vela.

---

## 7. Delta Decay (Rastreador de Exaustão)
**O que é:** O mercado não reverte de surpresa; ele perde combustível antes de virar. O Delta Decay rastreia a perda de aceleração da agressão em um movimento direcional de 3 velas.
**Como visualizar:** Se o preço fizer 3 velas de alta seguidas, mas o saldo comprador (Delta) estiver encolhendo consecutivamente (ex: +300 ➔ +150 ➔ +30), um ícone de **Ampulheta ⏳** aparecerá no topo/fundo da coluna de Footprint da 3ª vela.
**Exemplo Prático (Gatilho):** Ao ver a ⏳ no topo de uma perna de alta, significa que os touros estão exaustos. É o momento exato para antecipar a reversão e abrir uma operação de Put com altíssima precisão.

---

## 8. Bid/Ask VWAPs (As Linhas Neon)
**O que é:** Uma evolução agressiva da VWAP tradicional. Em vez de uma linha só baseada no volume total, separamos o mercado ao meio.
**Como visualizar:** Quando a Micro-VWAP estiver ligada, você verá duas linhas pontilhadas correndo dentro do Footprint:
*   **Tracejado Verde Neon:** Preço médio pago pelos *Compradores Agressivos* (Buy VWAP).
*   **Tracejado Vermelho Neon:** Preço médio pago pelos *Vendedores Agressivos* (Sell VWAP).
**Exemplo Prático (Gatilho):** O distanciamento (spread) entre as duas linhas mostra quem tem o controle absoluto. Se a linha Verde estiver bem acima da Vermelha, os compradores estão esmagando. O cruzamento mortífero entre as duas indica mudança imediata no controle do mercado.

---

## 9. Naked POCs (Gatilhos Virgens)
**O que é:** Point of Control (POC) é o bloco de maior volume da vela. Se esse bloco tiver um desequilíbrio extremo de agressão (ex: mais de 65% de todo o volume for só de Venda) e o preço fechar e for embora, aquele nível de preço torna-se um "Quartel General" institucional que ninguém testou ainda (Virgem/Naked).
**Como visualizar:** O indicador atira uma **linha reta pontilhada** a partir desse POC extremo (Verde = POC extremo comprador; Vermelha = POC extremo vendedor). Ela cruza a tela em direção ao futuro infinito.
**Exemplo Prático (Gatilho):** A mágica: se o preço do mercado cair e tocar nessa linha horas depois, os Big Players defenderão a posição. Assim que a vela atual esbarrar na linha, a linha é apagada (deixa de ser "Naked"). São pontos espetaculares para Snipers operarem suporte e resistência.

---
*Gerado automaticamente em sincronia com as atualizações do sistema de arquitetura de fluxo (Agosto 2026).*
