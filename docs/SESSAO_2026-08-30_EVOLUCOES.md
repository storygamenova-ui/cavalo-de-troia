# VA MOD Garimpeir0 FK Trader — Documentação Técnica
## Sessão de Desenvolvimento: 30/08/2026

> Documento de referência para todas as evoluções implementadas nesta sessão.
> Cobre arquitetura, lógica de funcionamento, parâmetros configuráveis e interpretação operacional.

---

## Índice

1. [Modal de Configurações — Sistema de Abas](#1-modal-de-configurações--sistema-de-abas)
2. [Odinak Order Flow Panel](#2-odinak-order-flow-panel)
3. [Botão REC — Gravação para Backteste](#3-botão-rec--gravação-para-backteste)
4. [Footprint — VOL Spike Configurável](#4-footprint--vol-spike-configurável)
5. [Absorção de Extremidade — Versão Melhorada](#5-absorção-de-extremidade--versão-melhorada)
6. [Micro-VWAP — Versão Corrigida](#6-micro-vwap--versão-corrigida)

---

## 1. Modal de Configurações — Sistema de Abas

### O que mudou

O modal de configurações foi expandido de coluna única (520px) para **layout de 2 colunas com sistema de abas**, permitindo acessar todas as opções sem scroll.

### Estrutura

```
┌─────────────────────────────────────────────────────────────┐
│  ⚙ Configurações do Indicador                          [✕]  │
├──────────────┬──────────────────────────────────────────────┤
│  ⚙ Geral    │  🔬 Odinak                                    │
├──────────────┴──────────────────────────────────────────────┤
│  🎨 Aparência        │  📊 Visualização                     │
│  ↑↓ Setas            │  🏛 Institucional (largura total)    │
└──────────────────────────────────────────────────────────────┘
```

### Aba ⚙ Geral

Contém todas as configurações reorganizadas em 2 colunas:

| Seção | Controles |
|---|---|
| 🎨 Aparência | Cor de fundo, tamanho de fonte, cores de valorização |
| 📊 Visualização | Cronômetro, POC, Footprint, VOL spike, Odinak master, linhas horizontais, arredondar, cortar |
| ↑↓ Setas & Gatilhos | Mostrar setas, setas pequenas, imagem de padrões |
| 🏛 Institucional | Imbalance, Value Area, Absorção, VWAP |

### Aba 🔬 Odinak

Painel dedicado às configurações avançadas do Odinak Order Flow (ver seção 2).

---

## 2. Odinak Order Flow Panel

### O que é

O **Odinak** (do russo: "одинаковый" = *igual/mesmo*) é um rastreador de níveis de preço que aparecem em múltiplas velas. Para cada nível de preço presente na vela mais recente, ele busca todas as velas do período e acumula o fluxo comprador/vendedor histórico naquele preço específico.

### Como funciona — Fluxo de dados

```
1. Vela i=0 (mais recente):
   Para cada nível de preço → tickszero[j] = [preço, vol, 0, cor, 0, 0]
                                                                  ↑count ↑lastSeen

2. Para cada vela i>0:
   Se o mesmo preço aparece → acumula buy/sell em zeroticksell[z]
                             → incrementa count (aparições distintas)
                             → atualiza lastSeen (índice da última vela)

3. Monta odList com filtros aplicados

4. Desenha painel glassmorphism no canvas
```

### Formato do painel

```
● ODINAK  ORDER FLOW              11 nv
────────────────────────────────────────
PRICE    BUY   SELL   Δ     INF
9790      1    -3    -2     x4  2v
9788      6   -11    -5     x7  9v   ◄ linha mais carregada
9781      8    -4    -6     x2  4v
...
```

| Campo | Significado |
|---|---|
| `PRICE` | Nível de preço (com `obrez` aplicado) |
| `BUY` | Volume comprador acumulado nesse nível nas últimas N velas |
| `SELL` | Volume vendedor acumulado (negativo) |
| `Δ (Delta)` | BUY + SELL — positivo = pressão compradora, negativo = pressão vendedora |
| `xN` | Contagem de velas distintas onde o nível apareceu |
| `Nv` | Há quantas velas atrás o nível foi visto pela última vez |

### Visual 2026

| Elemento | Descrição |
|---|---|
| Fundo | `rgba(6,10,22,0.82)` glassmorphism com `roundRect` radius 8px |
| Borda | Gradiente neon azul→roxo + linha brilhante no topo |
| Header | Ícone radar verde + título + badge com contagem de níveis |
| Linha ativa | Highlight + borda esquerda colorida quando preço ≤0.05% do nível |
| Heatmap | Faixa de fundo proporcional ao `|delta|` em toda a linha |
| Badge Δ | Background translúcido arredondado, cor gradiente por intensidade |
| Colunas | Offsets calculados dinamicamente via `ctx.measureText()` — sem sobreposição |

### Configurações (Aba Odinak)

#### Filtros & Dados

| Controle | ID | Padrão | Descrição |
|---|---|---|---|
| Delta mínimo | `odinak_min_delta` | `0` | Só exibe níveis com `|delta|` ≥ este valor |
| Ativar filtro delta | `odinak_min_delta_on` | off | Liga/desliga o filtro |
| Nível ativo — últimas N velas | `odinak_active_candles` | `5` | Ignora níveis não vistos recentemente |
| Ativar filtro ativo | `odinak_active_on` | off | Liga/desliga o filtro |
| Ordenar por delta | `odinak_sort_delta` | off | Ordena do maior `|delta|` para o menor |

#### Exibição no Painel

| Controle | ID | Padrão | Descrição |
|---|---|---|---|
| Contagem de aparições | `odinak_show_count` | off | Exibe `xN` ao lado do delta |
| Última aparição | `odinak_show_last` | off | Exibe `Nv` (velas atrás) |
| Barra de intensidade | `odinak_show_bar` | off | Faixa heatmap proporcional ao `|delta|` |
| Cor gradiente | `odinak_gradient_color` | off | Intensidade da cor proporcional ao delta |
| Destacar no footprint | `odinak_highlight_line` | off | Linha tracejada horizontal nos níveis com `|delta|≥3` |
| Alerta de confluência | `odinak_alert_confluence` | off | `⚠ Confluência XXXX` quando preço ≤0.05% do nível |

### Interpretação operacional

> **Nível com delta negativo alto** (`Δ = -11`, `x7`):
> "Este preço foi visitado 7 vezes. Toda vez que chegou aqui, os vendedores dominaram. É uma zona de resistência histórica carregada."

> **Nível com delta positivo e lastSeen recente** (`Δ = +5`, `1v`):
> "Na vela anterior este nível teve pressão compradora forte. Suporte dinâmico ativo."

> **Configuração ideal para operar**: Ordenar por delta + Filtro ativo (5–8 velas) + Delta mínimo 3 = mostra apenas os níveis relevantes recentes, ordenados por força.

---

## 3. Botão REC — Gravação para Backteste

### O que é

O botão **⏺ REC** na barra de controles ativa a gravação contínua de snapshots JSON do candle mais recente, salvos em `data/vamod_backtest.jsonl`.

### Como usar

1. Clique no botão **⏺** (ao lado do ⚙) para ativar
2. O botão fica **vermelho pulsando** com animação de pulse
3. O `title` do botão mostra: `⏺ REC ativo — N registros gravados`
4. Clique novamente para desativar

### Estrutura do snapshot JSON

```json
{
  "ts": "2026-08-30T20:41:32.123Z",
  "pair": "Z-CRYPTO IDX",
  "tf": "60",
  "close": 641.867403125,
  "open":  641.867400000,
  "high":  641.867403500,
  "low":   641.867399800,
  "poc_price": 641.867401000,
  "poc_vol": 141,
  "total_vol": 856,
  "delta": -25,
  "buy_vol": 380,
  "sell_vol": 476,
  "ticks": 99,
  "odinak": [
    { "price": "641.8670", "buy": 4, "sell": -8, "delta": -4, "count": 5, "last": 2 }
  ]
}
```

| Campo | Descrição |
|---|---|
| `ts` | Timestamp do tick (provider_time) |
| `pair` / `tf` | Par e timeframe |
| `close/open/high/low` | OHLC da vela atual |
| `poc_price` / `poc_vol` | Preço e volume do Point of Control |
| `total_vol` | Volume total da vela |
| `delta` | Delta acumulado (buy - sell) |
| `buy_vol` / `sell_vol` | Volumes separados |
| `ticks` | Número de ticks |
| `odinak[]` | Snapshot dos níveis Odinak ativos com contexto histórico |

### Rota no servidor

`POST /api/save-tick` — aceita JSON e appenda em `data/vamod_backtest.jsonl`.

### Exemplo de uso para backteste em Python

```python
import json

with open('data/vamod_backtest.jsonl') as f:
    candles = [json.loads(l) for l in f]

# Filtrar velas com absorção compradora (delta alto + volume alto)
signals = [c for c in candles
           if c['delta'] > 10 and c['total_vol'] > 200]

print(f"{len(signals)} sinais de absorção compradora encontrados")
```

---

## 4. Footprint — VOL Spike Configurável

### O que era

O destaque laranja no `VOL:` era acionado para **qualquer** volume acima da média — praticamente metade das velas ficavam com destaque, sem valor informacional.

### Como funciona agora

```
isHighVol = avgVol > 0  AND  totalVol >= avgVol × vol_spike_ratio
```

### Configuração

| Controle | ID | Padrão | Local |
|---|---|---|---|
| VOL spike (× média) | `vol_spike_ratio` | `1.5` | Modal → Visualização |

| Valor | Comportamento |
|---|---|
| `1.1` | 10% acima da média (muito sensível) |
| `1.5` | 50% acima da média **(padrão)** |
| `2.0` | Dobro da média |
| `3.0+` | Spikes extremos apenas |

### Interpretação

- **VOL laranja**: volume excepcional — grandes players presentes. Cruzar com delta e contexto.
- **VOL amarelo**: volume dentro da normalidade.

---

## 5. Absorção de Extremidade — Versão Melhorada

### Comparativo antes × depois

| Aspecto | Antes | Depois |
|---|---|---|
| Níveis verificados | 1 (absoluto) | N configuráveis |
| Referência de volume | Média interna | Média histórica entre velas |
| Volume mínimo | 15 fixo | `max(5, histAvg × 2%)` adaptativo |
| Proxy de direção | Cor da vela | Delta confirmado |
| Intensidade visual | Cor fixa | Gradiente proporcional ao excesso |

### Lógica completa

```
internalAvg = totalVolumeVela / qnticks
histAvg     = média dos candleVols das velas anteriores
minVol      = max(5, histAvg × 2%)

TOP ABSORPTION ⭍:
  topNVol = soma dos extreme_levels níveis do topo
  topAvgN = topNVol / extreme_levels
  SE topAvgN >= internalAvg × extreme_ratio
  E  topNVol >= minVol
  E  delta <= 0    ← vendedores confirmaram
  → Desenha ⭍ acima (cor e opacidade proporcionais à intensidade)

BOTTOM ABSORPTION ⭏:
  botNVol = soma dos extreme_levels níveis do fundo
  botAvgN = botNVol / extreme_levels
  SE botAvgN >= internalAvg × extreme_ratio
  E  botNVol >= minVol
  E  delta >= 0    ← compradores confirmaram
  → Desenha ⭏ abaixo
```

### Configurações

| Controle | ID | Padrão | Descrição |
|---|---|---|---|
| Fator Absorção | `extreme_ratio` | `2.0` | Multiplicador de volume sobre a média |
| Níveis extremo (N) | `extreme_levels` | `3` | Quantos níveis do topo/fundo somar |
| Ativar | `extreme_on` | off | Liga/desliga o alerta |

### Calibração por perfil

| Perfil | `extreme_ratio` | `extreme_levels` |
|---|---|---|
| Sensível (mais alertas) | `1.5` | `5` |
| Padrão equilibrado | `2.0` | `3` |
| Conservador | `3.0` | `2` |
| Extremo (apenas raridades) | `4.0` | `1` |

### Interpretação

- **⭍ vermelho**: mercado tentou subir, muro de venda absorveu. Os N níveis do topo têm volume X× acima da média E delta negativo confirmou. Alta probabilidade de reversão.
- **⭏ verde**: mercado tentou cair, compradores absorveram nos extremos inferiores com delta positivo. Potencial suporte.

---

## 6. Micro-VWAP — Versão Corrigida

### As três linhas

| Linha | Cor | Cálculo |
|---|---|---|
| **Buy VWAP** | 🟢 Verde tracejada | `Σ(preço_nível × vol) / Σ(vol)` apenas níveis onde `tick_color = 'green'` |
| **Sell VWAP** | 🔴 Vermelha tracejada | `Σ(preço_nível × vol) / Σ(vol)` apenas níveis onde `tick_color = 'red'` |
| **VWAP Total** | 🟣 Roxa sólida | `Σ(preço_nível × vol) / Σ(vol)` todos os níveis |

### Correções implementadas

#### 1. Função `priceToY()` — fonte única de verdade

```javascript
function priceToY(price, c) {
    const p     = clamp(price, c.lowPrice, c.highPrice)
    const ratio = (c.highPrice - p) / (c.highPrice - c.lowPrice)
    const yTop  = canvas.height - c.candleRowHeight * c.qnticks
    const yBot  = canvas.height - c.candleRowHeight
    return yTop + ratio * (yBot - yTop)
}
```

Ambos os sistemas (verde/vermelha e roxa) usam esta função — eliminando a divergência entre linhas.

#### 2. Bid/Ask VWAP usa preço real por nível

Antes usava `pocY` (coordenada de pixel do POC) como "preço" — sem significado econômico.
Agora classifica cada nível como compra ou venda via `tick_color[idx]` e usa o preço real.

#### 3. Desacoplamento do Footprint

`all_cd_info` é populado sempre que `details=1 OR vwap_on=1`. A VWAP funciona sem precisar ligar o footprint.

#### 4. Clamp nos extremos

Se a VWAP calculada sair do range `[lowPrice, highPrice]` da vela, é presa no extremo mais próximo — elimina artefatos visuais fora do canvas.

### Interpretação operacional

#### Posição relativa

| Situação | Interpretação |
|---|---|
| Preço acima da VWAP roxa | Mercado caro vs. equilíbrio — compradores no controle |
| Preço abaixo da VWAP roxa | Mercado barato vs. equilíbrio — vendedores no controle |
| Buy VWAP verde acima da Sell VWAP | Compradores pagaram mais caro — possível exaustão da alta |
| Sell VWAP vermelha abaixo da Buy VWAP | Vendedores venderam mais barato — possível exaustão da queda |
| Três linhas convergindo | Equilíbrio total — breakout iminente |
| Três linhas divergindo | Tendência em desenvolvimento |

#### Cruzamentos

| Cruzamento | Significado |
|---|---|
| Preço cruza VWAP roxa ↑ | Virada para compra (+ delta positivo = sinal forte) |
| Preço cruza VWAP roxa ↓ | Virada para venda (+ delta negativo = sinal forte) |
| Buy VWAP cruza Sell VWAP ↑ | Compradores pagando mais que vendedores recebem — aceleração compradora |

---

## Referência Rápida — Todos os Parâmetros

### Modal → ⚙ Geral → 📊 Visualização

| Parâmetro | ID | Padrão | Descrição |
|---|---|---|---|
| Footprint | `fotoprint` | off | Painel C/V/VOL/D/T sobre cada vela |
| **VOL spike (× média)** | `vol_spike_ratio` | `1.5` | Threshold para destaque laranja no VOL |
| Odinak master | `odinak` | off | Liga o painel Odinak |

### Modal → ⚙ Geral → 🏛 Institucional

| Parâmetro | ID | Padrão | Descrição |
|---|---|---|---|
| Fator Imbalance | `imbalance_ratio` | `3.0` | Multiplicador borda amarela no footprint |
| Destacar Imbalances | `imbalance_on` | off | |
| % Value Area | `va_ratio` | `70` | % do volume na Value Area |
| Mostrar Value Area | `va_on` | off | |
| Fator Absorção | `extreme_ratio` | `2.0` | Multiplicador para absorção |
| **Níveis extremo (N)** | `extreme_levels` | `3` | Quantos níveis do topo/fundo |
| Alerta Absorção | `extreme_on` | off | |
| Mostrar Micro-VWAP | `vwap_on` | off | Liga as 3 linhas VWAP |

### Modal → 🔬 Odinak

| Parâmetro | ID | Padrão |
|---|---|---|
| Delta mínimo | `odinak_min_delta` | `0` |
| Ativar filtro delta | `odinak_min_delta_on` | off |
| Nível ativo (N velas) | `odinak_active_candles` | `5` |
| Ativar filtro ativo | `odinak_active_on` | off |
| Ordenar por delta | `odinak_sort_delta` | off |
| Mostrar contagem | `odinak_show_count` | off |
| Mostrar última aparição | `odinak_show_last` | off |
| Barra de intensidade | `odinak_show_bar` | off |
| Cor gradiente | `odinak_gradient_color` | off |
| Destacar no footprint | `odinak_highlight_line` | off |
| Alerta de confluência | `odinak_alert_confluence` | off |

---

## Configuração Sugerida para Trading Ativo

```
Footprint:           ON
VOL spike:           1.8
Odinak:              ON
  Delta mínimo:      3  (ON)
  Nível ativo:       8v (ON)
  Ordenar por delta: ON
  Contagem + Última: ON
  Barra heatmap:     ON
  Alerta confluência: ON

Absorção:
  Fator:             2.0
  Níveis (N):        3
  Ativar:            ON

VWAP:                ON
Value Area (70%):    ON
Imbalances (3.0×):   ON
```

---

*VA MOD Garimpeir0 FK Trader v0.9.5.8 (Vanilla JS) — Sessão 30/08/2026*
