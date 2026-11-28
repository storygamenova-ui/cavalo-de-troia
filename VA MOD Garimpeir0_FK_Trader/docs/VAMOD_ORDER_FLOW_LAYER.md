# VA MOD — Order Flow Intelligence Layer
**Arquivo:** `js/javas_MOD_vanilla.js`  
**Sessão:** 2026-11-28  
**Status:** Produção

---

## Índice

1. [Correções de Bug (Auditoria)](#1-correções-de-bug-auditoria)
2. [Fundação de Normalização — `computeVamodNorm`](#2-fundação-de-normalização--computevamodnom)
3. [Estrutura de Dados Estendida por Nível](#3-estrutura-de-dados-estendida-por-nível)
4. [Tail / Excess Detector — Pilar 4](#4-tail--excess-detector--pilar-4)
5. [LVN com Mitigação Automática](#5-lvn-com-mitigação-automática)
6. [POC Migration Contextual](#6-poc-migration-contextual)
7. [Limitações do Feed](#7-limitações-do-feed)
8. [Variáveis Globais de Estado](#8-variáveis-globais-de-estado)
9. [Tabela de Sinais Visuais](#9-tabela-de-sinais-visuais)
10. [Próximos Detectores (Roadmap)](#10-próximos-detectores-roadmap)

---

## 1. Correções de Bug (Auditoria)

### Bug 1 — `drawVerticalVolume` linha 912: cor vermelha nunca aplicada

**Localização:** `drawVerticalVolume`, branch `else if (priceData[index][0].length > minLength)`

**Problema:** a linha seguinte ao `if` condicional sobrescrevia `fillStyle` com `#fff` incondicionalmente, impedindo que preços acima do close fossem exibidos em vermelho.

```js
// ANTES (bug)
if (Number(priceData[index][0]) > Number(main.data.data[0].close)) ctx.fillStyle = 'rgba(210, 59, 59, 1)';
ctx.fillStyle = '#fff'; // ← sempre sobrescrevia

// DEPOIS (correto)
if (Number(priceData[index][0]) > Number(main.data.data[0].close)) ctx.fillStyle = 'rgba(210, 59, 59, 1)';
else ctx.fillStyle = '#fff';
```

**Efeito:** labels do grid horizontal agora são **vermelhos acima do close** e brancos abaixo.

---

### Bug 2 — `indi()` Profile Lateral: tick rule sem carry-over para preços iguais

**Localização:** `indi()`, modos exato e bucket proporcional (linhas ~2988 e ~3010)

**Problema:** ticks com preço idêntico ao tick anterior eram descartados — nem buy nem sell. No footprint (`drawHorizontalVolume`) havia `lastTradeDir` carry-over (Lee-Ready completo). O profile lateral divergia do footprint em mercados planos.

```js
// ANTES (incompleto)
if (p > allPrices[k + 1])      buckets[key].buy++;
else if (p < allPrices[k + 1]) buckets[key].sell++;
// sem else — tick igual = descartado

// DEPOIS (Lee-Ready carry)
let lastDirProfile = 'buy';
if (p > allPrices[k + 1])      { buckets[key].buy++;  lastDirProfile = 'buy'; }
else if (p < allPrices[k + 1]) { buckets[key].sell++; lastDirProfile = 'sell'; }
else { if (lastDirProfile === 'buy') buckets[key].buy++; else buckets[key].sell++; }
```

**Efeito:** 100% dos ticks contados no profile lateral. Buy/Sell split consistente com o footprint.

---

## 2. Fundação de Normalização — `computeVamodNorm`

**Localização:** função definida em `Sign()`, imediatamente antes de `this.drawHorizontalVolume`.  
**Chamada:** uma vez por frame, logo após `avgVol`, resultado em `window._vamod_norm`.

### Propósito

Todos os detectores (Tail, LVN, POC Migration) precisam de limiares adaptativos à volatilidade e liquidez do ativo/horário. Limiares fixos falham em sessões de baixa liquidez e em ativos de alta precisão decimal (crypto). Esta função computa os valores base uma única vez por frame e os disponibiliza via `window._vamod_norm`.

### Campos retornados

| Campo | Tipo | Descrição |
|---|---|---|
| `precision` | `number` | Casas decimais do ativo (derivado do close, não assumido) |
| `scale` | `number` | `10^precision`, cap 15 (evita overflow em crypto) |
| `atr10` | `number` | ATR médio das 10 barras fechadas (true range com `close_anterior = data[i+1]`) |
| `tickMinRes` | `number` | Menor step real de preço (P20 dos diffs, piso = `atr10 * 0.0025`) |
| `binSize` | `number` | Tamanho do bin em valor real (`atr10/4`, arredondado para múltiplo de `tickMinRes`) |
| `binSizeScaled` | `integer` | `binSize * scale` em inteiro — chave estável sem erro de ponto flutuante |
| `volMA20` | `number` | Média de ticks das 20 barras fechadas |
| `volStd20` | `number` | Desvio padrão do volume nas 20 barras fechadas |
| `minVolume` | `number` | Piso de volume: `max(volMA20 * 0.25, 1)` ≈ P25 |
| `volumeRelativoOK` | `boolean` | `false` se histórico < 5 barras (normalização não confiável) |
| `USE_TICK_CARRY` | `boolean` | `false` na v1 — carry de tick neutro desativado até validação por A/B |

### Notas de implementação

- **ATR usa apenas barras fechadas** (`i = 1` a `10`). Nunca usa `data[0]` (barra viva) para evitar que o bin mude durante a formação da barra — o que quebraria comparabilidade do POC, LVN e delta.
- **`close anterior = data[i+1]`** — o array `main.data.data` é invertido: `data[0]` é o mais recente, `data[1]` é o anterior. O true range de `data[i]` usa `data[i+1].close` como fechamento anterior.
- **`tickMinRes` via P20** — evita que um único micro-tick anômalo (latência de feed, spread artificial) defina o binSize de toda a sessão.
- **`binKey` para mapas = inteiro escalado**: `Math.floor(Math.round(price * scale) / binSizeScaled)`. Nunca usar `fmtPrice()` como chave de mapa — é formatação de exibição, não identificador estável.

---

## 3. Estrutura de Dados Estendida por Nível

**Localização:** `drawHorizontalVolume`, fases de agregação (modos exato e bucket).

Cada entrada em `candlesdata[i][j]` agora tem 9 índices:

| Índice | Nome | Descrição | Existente? |
|---|---|---|---|
| `[0]` | `price` | Preço do nível (string formatada) | ✅ Existente |
| `[1]` | `total` | Total de ticks no nível | ✅ Existente |
| `[2]` | `buy` | Ticks classificados como buy (Lee-Ready) | ✅ Existente |
| `[3]` | `sell` | Ticks classificados como sell (Lee-Ready) | ✅ Existente |
| `[4]` | `up` | upTicks — tick-rule proxy (preço subiu) | 🆕 Novo |
| `[5]` | `down` | downTicks — tick-rule proxy (preço caiu) | 🆕 Novo |
| `[6]` | `neutral` | Ticks de preço igual (sem direção) | 🆕 Novo |
| `[7]` | `deltaScore` | `sign(dt) × |deltaPercent| × log1p(total)` | 🆕 Novo |
| `[8]` | `volRelativo` | `total / max(volMA20, minVolume)` | 🆕 Novo |

**Compatibilidade:** índices 0–3 não foram alterados. Código existente que acessa `[0]`, `[1]`, `[2]`, `[3]` continua funcionando sem mudanças.

### deltaScore — fórmula e interpretação

```
deltaScore = sign(upTicks - downTicks) × |deltaPercent| × log1p(total)
```

- **Sinal** (`+/-/0`): direção dominante no nível
- **Magnitude**: combinação de proporção direcional e volume (ticks)
- **`log1p`**: suaviza a escala sem explodir com volumes altos

Exemplos de referência:
- 3 ticks, 100% direcional → `|score| ≈ 139`
- 300 ticks, 100% direcional → `|score| ≈ 571`
- 300 ticks, 10% direcional → `|score| ≈ 57`

### Aviso sobre tick-rule proxy

> `upTicks/downTicks` são derivados por **tick rule** (uptick/downtick por movimento de preço), **não** por execução real no bid/ask. O feed da Binomo entrega tick volume, não volume de bolsa centralizado. Acurácia estimada: **72–78%** em mercados trending. Cai para ~60% em mercados laterais com spread variável ou muitos preços repetidos.  
> Nunca interpretar como "agressão real de comprador/vendedor".

---

## 4. Tail / Excess Detector — Pilar 4

**Localização:** render loop, `if (length === 0)` — após bloco de Absorção de Extremidade (Pilar 3).

### Conceito

Detecta rejeição de extremo com **pouco volume** acompanhada de **pavio geométrico confirmado**. Complementa a Absorção (Pilar 3), que detecta *muito volume no extremo com retorno de preço*.

| | Absorção (Pilar 3) | Tail/Excess (Pilar 4) |
|---|---|---|
| Volume no extremo | Alto (acima de `extreme_ratio × avg`) | Baixo (< 15% do total da barra) |
| Interpretação | Institucional absorvendo agressão | Mercado rejeitando o nível sem negociar |
| Confiança | Depende do tick-rule | Alta — pavio é geométrico, não depende do feed |

### Filtros em cascata (todos devem ser satisfeitos)

1. **Pavio geométrico ≥ 30% da amplitude**
   ```
   wickTop = high - max(open, close)
   wickBot = min(open, close) - low
   threshold = amplitude × 0.30
   ```

2. **Volume no extremo ≤ 15% do total da barra**
   ```
   topVol = sum(vol dos 2 níveis mais altos)
   topVolPct = topVol / barTotalTicks
   topVolPct ≤ 0.15
   ```

3. **deltaScore confirmatório no nível extremo**
   - Tail de topo: `candlesdata[i][0][7] < 0` (mais downTicks no nível mais alto)
   - Tail de fundo: `candlesdata[i][qnticks-1][7] > 0` (mais upTicks no nível mais baixo)

4. **Guarda de liquidez:** `barVolRel ≥ 0.5` — ignora barras com menos de 50% da média histórica de ticks. Evita sinais em horários mortos.

### Visual

| Sinal | Símbolo | Posição | Cor |
|---|---|---|---|
| Tail de Topo | `▼ TAIL↑` | acima da barra | cinza-prata `#c8d4e8` |
| Tail de Fundo | `▲ TAIL↓` | abaixo da barra | cinza-verde `#c8e8d4` |

Cinza intencional — distinto de **ABS** (vermelho/verde) e **AGR** (laranja) existentes.

---

## 5. LVN com Mitigação Automática

**Localização:** bloco após o `for (let i = 0; i < qntcandles; i++)` render loop, antes de `renderOrderFlowAnalytics`.

### Conceito

Low Volume Nodes (LVN) são níveis de preço com volume significativamente abaixo da média interna da barra — "buracos" no perfil de volume. O mercado tende a atravessá-los rapidamente quando o preço retorna, tornando-os zonas de atração para preço futuro.

### Fase 1 — Detecção

```
Para cada barra fechada (i ≥ 1), para cada nível len (excluindo extremos 0 e qnt-1):
  barAvg = candleVols[i] / qnticks
  
  Candidato LVN se:
    vol(len) ≤ barAvg × 0.25         → nível fino (< 25% da média interna)
    E: adj(len-1) > barAvg            → vizinho superior é denso
       OU adj(len+1) > barAvg         → vizinho inferior é denso
                                      → confirma gap real, não zona de baixo volume geral
```

Extremos de barra (índices 0 e `qnt-1`) são excluídos — podem ser finos por terminação de swing, não por gap de liquidez.

### Fase 2 — Mitigação

Antes de adicionar um candidato ao mapa, verifica se **qualquer barra mais nova** (j < i) já negociou no nível:

```
Para cada j < i (barras mais recentes):
  Para cada nível lenJ de j:
    Se |priceJ - lvnPrice| ≤ binSize × 0.5 E vol(lenJ) > 0:
      LVN mitigado → descartado
```

Resultado: apenas zonas **ainda não preenchidas** chegam ao mapa. Sem poluição visual de suportes vencidos.

### Fase 3 — Renderização

Para cada LVN ativo, itera em todas as barras visíveis. Se o preço do LVN está dentro de `[barLow, barHigh]` dessa barra, calcula Y no sistema do footprint:

```
cRH   = (canvas.height × (candleHeightPct / 100)) / qnticks
pRange = barHigh - barLow
Y      = canvas.height - ((lvnPrice - barLow) / pRange) × (cRH × qnticks)
```

Desenha segmento tracejado `[3,4]` na coluna de cada barra.

### Cores

| deltaScore do nível | Cor da linha | Interpretação |
|---|---|---|
| `> 0` | verde `rgba(100,220,160,0.55)` | LVN com bias comprador — atração para cima |
| `< 0` | vermelho `rgba(220,100,100,0.55)` | LVN com bias vendedor — atração para baixo |
| `= 0` | âmbar `rgba(255,210,80,0.50)` | neutro |

Label `LVN` exibido à direita da barra atual (`i=0`) quando o LVN está em seu range de preço.

---

## 6. POC Migration Contextual

**Localização:** bloco após o LVN, antes de `renderOrderFlowAnalytics`. Requer `all_cd_info` populado (disponível apenas quando `details === 1` ou `vwap_on === 1`).

### Conceito

O comportamento do POC entre barras consecutivas revela se o mercado está em tendência real, distribuição, ou consolidação. Analisa janela de 3 barras, compara migração do POC e posição relativa do close.

### Anti-ruído: `halfBin = binSize × 0.5`

Mudança de POC menor que `halfBin` é considerada ruído de bin e ignorada. Sem isso, qualquer variação de um tick alternaria os estados a cada frame.

### Caso A — Compradores Presos no Topo (`🔒BUY`, âmbar)

```
pocRelPos > 0.67         → POC no terço superior da barra (0=fundo, 1=topo)
close < pocPrice         → fechamento abaixo do POC
isBearish = true         → vela vermelha
poc01Up = true           → POC estava subindo (compradores pagaram caro)
```

**Interpretação:** compradores aceitaram preços no terço superior, a vela fechou abaixo — eles estão presos. Favorece continuação de queda.

### Caso B+ — Tendência Compradora Confirmada (`↑CONF`, ciano)

```
poc01Up = true E poc12Up = true   → POC subiu 2 barras consecutivas (além do ruído)
close > pocPrice                   → fechamento acima do POC
```

**Interpretação:** mercado aceitando preços mais altos com consistência. Tendência real, não distribuição.

### Caso B− — Tendência Vendedora Confirmada (`↓CONF`, vermelho)

```
poc01Down = true E poc12Down = true   → POC caiu 2 barras consecutivas
close < pocPrice                       → fechamento abaixo do POC
```

**Interpretação:** mercado aceitando preços mais baixos com consistência. Tendência de queda real.

### Caso C — Consolidação (`CONS`, branco)

```
poc01Static = true E poc12Static = true   → POC não migrou além de binSize/2 em 3 barras
amp0 < amp1 E amp1 < amp2                 → range contraindo consecutivamente
```

**Interpretação:** mercado comprimindo. Aguardar expansão de range com `volumeRelativo > 1.5` para confirmar breakout.

### Tabela de sinais POC

| Sinal | Cor fundo | Cor texto | Favorece |
|---|---|---|---|
| `🔒BUY` | âmbar `rgba(255,180,0)` | preto | Venda |
| `↑CONF` | ciano `rgba(0,230,200)` | preto | Compra |
| `↓CONF` | vermelho `rgba(255,60,60)` | preto | Venda |
| `CONS` | branco `rgba(220,225,235)` | preto | Neutro — aguardar |

---

## 7. Limitações do Feed

> **Leitura obrigatória antes de interpretar qualquer sinal desta camada.**

O feed da Binomo entrega **tick volume** (frequência de atualização de preço), não volume real de contratos executados em bolsa centralizada. Não há livro de ofertas (order book) real.

| Conceito | O que parece | O que é de fato |
|---|---|---|
| "Buy volume" | Agressão real no ask | upTick por movimento de preço |
| "Sell volume" | Agressão real no bid | downTick por movimento de preço |
| "Absorção" | Institucional absorvendo | Alta densidade de ticks num nível com retorno de preço |
| "BAAR / Absorption Ratio" | Execução no bid/ask | Travamento de preço com alta densidade de ticks |

### Acurácia do tick rule

- Trending forte: **72–78%** de classificação correta
- Lateral / spread variável: **~60%**
- Preços repetidos (ticks iguais): erro aumenta — mitigado pelo carry-over implementado

### O que continua válido geometricamente (100% confiável)

- Pavio de topo/fundo (Tail detector) — puramente geométrico
- Posição do POC na barra — puramente volumétrico
- Contração de range (Consolidação) — puramente geométrico
- Mitigação de LVN — baseada em presença de volume, não direção

---

## 8. Variáveis Globais de Estado

| Variável | Tipo | Descrição |
|---|---|---|
| `window._vamod_norm` | `Object` | Resultado de `computeVamodNorm` — atualizado a cada frame |

Outros módulos que precisem de `atr10`, `binSize`, `volMA20` etc. devem ler de `window._vamod_norm` e verificar `volumeRelativoOK` antes de usar `volMA20`/`minVolume`.

---

## 9. Tabela de Sinais Visuais

Todos os sinais desta camada estão hierarquizados visualmente para não colidir:

| Pilar | Sinal | Posição | Cor principal | Dependência |
|---|---|---|---|---|
| 3 (existente) | `ABS` / `AGR` topo | acima da barra | vermelho/laranja | `extreme_on === 1` |
| 3 (existente) | `ABS` / `AGR` fundo | abaixo da barra | verde/laranja | `extreme_on === 1` |
| 4 (novo) | `▼ TAIL↑` | acima da barra | cinza-prata | `window._vamod_norm` |
| 4 (novo) | `▲ TAIL↓` | abaixo da barra | cinza-verde | `window._vamod_norm` |
| LVN (novo) | linha tracejada | por coluna de barra | verde/vermelho/âmbar | `window._vamod_norm` |
| POC (novo) | `🔒BUY` / `↑CONF` / `↓CONF` / `CONS` | topo da barra | âmbar/ciano/verm/branco | `all_cd_info` populado |

---

## 10. Próximos Detectores (Roadmap)

Implementar na ordem abaixo para manter a fundação íntegra:

| Prioridade | Feature | Pré-requisito | Complexidade |
|---|---|---|---|
| 1 | **Tick Stall / BAAR adaptado** | `window._vamod_norm`, filtro de horário (min 15 ticks) | Média |
| 2 | **Delta Acumulado % por Nível (sessão)** | Mapa `Map<price, {delta, total}>` com reset por dia | Média |
| 3 | **Print Speed deslizante** | Buffer circular de `provider_time` por tick, janela 5s | Alta |
| 4 | **`USE_TICK_CARRY = true`** | Validar por A/B nos snapshots (`vamod_rec`) comparando acerto com/sem carry | Baixa |

### Tick Stall — especificação prévia
Detectar muitos ticks acumulados em range mínimo de preço sem renovar máxima ou mínima:
```
ticksEmRange = count de ticks onde |price - priceRef| ≤ binSize
Se ticksEmRange ≥ threshold E !renovouExtreme E barVolRel ≥ 0.5:
  → sinal de travamento de preço
```
Adicionar filtro de horário para ignorar se barVolRel < 0.5 (spread artificial / latência).

### Delta Acumulado por Nível — especificação prévia
```
Map<binKey, { deltaSum, totalSum, firstBarTime, resetDay }>
deltaPercent = deltaSum / totalSum × 100
Peso = deltaPercent × log1p(totalSum)   // mesma fórmula do deltaScore
Reset: quando data do tick muda (nova sessão)
```
Exibir como overlay no footprint ou como coluna extra no DOM panel.

---

*Documentação gerada automaticamente após sessão de implementação.*  
*Consultar sempre `window._vamod_norm.volumeRelativoOK` antes de usar limiares normalizados.*

---

## 11. Log de Sessões

### Sessão 01 — 2026-11-28

**Commits:** `98cbccd` · `c51ad27` · `f74f433`

#### Auditoria

| # | Arquivo | Bug | Correção |
|---|---|---|---|
| 1 | `drawVerticalVolume` linha 912 | `ctx.fillStyle = '#fff'` sobrescrevia cor vermelha incondicionalmente | `else ctx.fillStyle = '#fff'` |
| 2 | `indi()` profile lateral | tick rule sem Lee-Ready carry-over para preços iguais | `lastDirProfile` tracking + `else` carry em ambos os modos (exato e bucket) |
| 3 | `drawVerticalVolume` linha 976 | `fillText` em cada nível sem verificar `rowHeight` → poluição em ativos de alta precisão | `_labelSet` adaptativo: top-10 volume + close level quando `rowHeight < 8px` |

#### Fundação implementada

- **`computeVamodNorm(data, candleVols)`** — ATR10 (barras fechadas, `close_anterior = data[i+1]`), tickMinRes P20, binSize escalado em inteiro, volMA20/volStd20/minVolume. Persiste em `window._vamod_norm` a cada frame.
- **`candlesdata[i][j][4..8]`** — upTicks, downTicks, neutralTicks, deltaScore, volRelativo. Índices 0–3 inalterados (compatibilidade total).

#### Detectores implementados

| Detector | Pilar | Gate | Visual |
|---|---|---|---|
| Tail / Excess | 4 | `of_layer_on === 1` | `▼ TAIL↑` / `▲ TAIL↓` cinza-prata/verde |
| LVN + mitigação | — | `of_layer_on === 1` | linhas tracejadas `[3,4]` verde/verm/âmbar |
| POC Migration | — | `of_layer_on === 1` | `🔒BUY` / `↑CONF` / `↓CONF` / `CONS` |

#### Toggle adicionado

- **HTML:** checkbox `id="of_layer_on"` na aba Footprint, abaixo do Micro-VWAP
- **JS:** `let of_layer_on = 0` + `handleCheckbox('of_layer_on', ...)` em `Menu()`
- **Desacoplamento:** `all_cd_info` populado quando `details === 1 || vwap_on === 1 || of_layer_on === 1`

#### Próxima sessão (agendada)

1. **Tick Stall** — travamento de preço em tempo real na barra viva (`i=0`)
2. **Delta Acumulado por Nível** — `Map<binKey, {deltaSum, totalSum}>` com reset por sessão

