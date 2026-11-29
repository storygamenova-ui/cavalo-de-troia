# Manual Didático Completo: DOM Jigsaw Elite (Depth & Sales)
> **VA MOD Garimpeiro FK Trader — Cyber Terminal 2026 | v23 — Jigsaw OFM**

---

## 1. O que é o DOM e para que serve?

**DOM** significa *Depth of Market* (Profundidade de Mercado), também conhecido entre traders profissionais como **Ladder** (Escada de Preços) ou **Livro de Preços Vertical**.

Ao contrário do gráfico de velas que mostra onde o preço *já passou*, o DOM permite ver **o que está acontecendo agora** em cada nível de preço:
1. Onde estão os compradores e vendedores agredindo a mercado.
2. Onde estão as ordens institucionais e os pontos de absorção.
3. Se o preço tem força para romper ou vai bater numa "parede" e reverter.

---

## 2. Anatomia Geral do Painel (v23)

```
┌──────────────────────────────────────────────────────────────────┐
│  🟡 JIGSAW DEPTH & SALES    SPD 0.2p  ▼ -2    [C] [🎯] [⚙]      │ ← CABEÇALHO
│  1M:▲+12  2M:▼-3  3M:▲+5                                        │ ← MULTI-TF DELTA
├──────────────────────────┬───────────────────────────────────────┤
│  49% COMPRA (Verde)      │  51% VENDA (Vermelho)                 │ ← TUG-OF-WAR
├──────────────────────────┴───────────────────────────────────────┤
│  OFM:▲▲+6  TAPE 15s: 56% (+11)                        ⚡ 5.9 t/s │ ← TAPE 15s + OFM
├──────────────────────────────────────────────────────────────────┤
│  🟢 CALL  +6  ● ● ○ ● ○ ● ○ ● ○                                 │ ← CONFLUENCE ENGINE
├──────────────────────────────────────────────────────────────────┤
│  ⚡ JANELA DE OURO :55s (54s) • EXPIRAÇÃO                        │ ← TIMING :55s
├────────┬────────┬──────────────┬────────┬──────────┬───────┬─────┤
│  VOL   │  BID   │    PREÇO     │  ASK   │  + / -   │ DELTA │EVENT│ ← 7 COLUNAS
├────────┼────────┼──────────────┼────────┼──────────┼───────┼─────┤
│   18   │  14    │ 1.0978920000 │   4    │   +10    │  +10  │MANIP│ ← LADDER
├────────┴────────┴──────────────┴────────┴──────────┴───────┴─────┤
│  ● ● ● ● ● ● ● ● ● ● ● ● ● ● ● ● ● ●  (tape scanner 18 dots)   │ ← TAPE SCANNER
│  CVD 60s  📈 ──────────────────────────────────────              │ ← CVD SPARKLINE
└──────────────────────────────────────────────────────────────────┘
```

---

## 3. O Cabeçalho e Controles Principais

* **`🟡` Ponto Pulsante:** Conexão em tempo real ativa.
* **`SPD X.Xp`:** Spread em pips. Abaixo de 0.5p = alta liquidez e execução limpa.
* **`▲ +X` / `▼ -X`:** Saldo geral da escada (delta total visível no painel).
* **`[C]` Clear:** Zera todo histórico do DOM sem recarregar a página.
* **`[🎯]` Recenter:** Trava a escada no preço atual instantaneamente.
* **`[⚙]` Configurações:** Abre o modal de personalização.

### 🆕 Multi-TF Delta (Linha abaixo do cabeçalho)

Exibe o delta acumulado das **3 últimas velas M1 fechadas**, dando contexto estrutural multi-frame:

| Rótulo | Significado |
|:---|:---|
| `1M:▲+12` | Vela mais recente fechada: delta comprador +12 |
| `2M:▼-3` | Duas velas atrás: delta vendedor -3 |
| `3M:▲+5` | Três velas atrás: delta comprador +5 |

**Como ler:** Três sinais iguais (ex: `▲▲▲`) indicam tendência estrutural consistente. Alternância frequente indica mercado indeciso ou de duas mãos.

---

## 4. Barras de Leitura Rápida (Sub-Header)

### A. Barra Tug-of-War (Cabo de Guerra do Volume)

* **Verde (% Compra):** Percentual do volume total por compradores na janela.
* **Vermelho (% Venda):** Percentual do volume por vendedores.
* **70%+** em uma direção = dominância com força expressiva.

---

### B. Barra Tape 15s + OFM (Velocidade e Aceleração)

Mostra o que aconteceu nos últimos 15 segundos da vela, agora com **OFM integrado à esquerda**:

```
OFM:▲▲+6   TAPE 15s: 68% (+22)                   ⚡ 7.2 t/s
```

#### `TAPE 15s: XX% (±Delta)`

* Percentual de agressões compradoras nos últimos 15 segundos.
* `≥68%` = forte pressão compradora | `≤32%` = forte pressão vendedora.

#### `⚡ X.X t/s` — Ticks por segundo (velocidade de fita)

| Velocidade | Leitura |
|:---|:---|
| Abaixo de 1.0 | Mercado lento, baixa liquidez |
| 2.0 – 5.0 | Fluxo saudável |
| Acima de 6.0 | Ataque institucional / notícia / explosão de volatilidade |

#### 🆕 `OFM:▲▲+6` — Order Flow Momentum (Aceleração do Delta)

Mede a **variação do delta15s** comparado com 5 segundos atrás. Detecta se o fluxo está **acelerando ou desacelerando** — o que o tape simples não mostra.

| Display | Significado |
|:---|:---|
| `OFM:▲▲+6` | Aceleração compradora forte (≥ +4) |
| `OFM:▲+2` | Leve pressão compradora crescente (+1 a +3) |
| `OFM:▼▼-5` | Aceleração vendedora forte (≤ -4) |
| `OFM:▼-1` | Leve pressão vendedora crescente (-1 a -3) |
| *(ausente)* | OFM = 0, fluxo neutro sem aceleração |

**Uso prático:** `TAPE 68% + OFM▲▲` = fluxo comprador acelerando → reforça CALL. `TAPE 55% + OFM▼▼` = apesar do tape neutro, a pressão vendedora está crescendo → alerta de reversão para PUT.

---

### C. 🆕 Confluence Engine Bar (Veredicto Institucional)

**Localizada entre a barra Tape e a régua de timing**, é o **cérebro analítico do DOM** — agrega todos os sinais ativos em tempo real e emite um veredicto de direção:

```
🟢 CALL  +6  ● ● ○ ● ○ ● ○ ● ○
```

#### Cores do Veredicto

| Badge | Score | Significado |
|:---|:---|:---|
| `🟢 CALL` | ≥ +4 | Pressão compradora institucional confirmada |
| `🔴 PUT` | ≤ -4 | Pressão vendedora institucional confirmada |
| `🟡 NEUTRO` | -3 a +3 | Mercado indeciso / sem confluência clara |
| `🟠 ESTICADO` | Override | Preço 5+ níveis fora da VA + evento institucional no extremo |

#### Sinais que compõem o Score

| Sinal | Contribuição |
|:---|:---|
| TAPE 15s ≥ 68% | +2 (forte compra) |
| TAPE 15s ≥ 55% | +1 (leve compra) |
| TAPE 15s ≤ 32% | -2 (forte venda) |
| TAPE 15s ≤ 45% | -1 (leve venda) |
| CVD 60s tendência de alta | +1 |
| CVD 60s tendência de queda | -1 |
| Preço acima do VAH | -1 (sobrecomprado, fora de valor) |
| Preço abaixo do VAL | +1 (sobrevendido, fora de valor) |
| SWP▲ (sweep na máxima) | +2 (captura de stops bullish → reversão) |
| SWP▼ (sweep na mínima) | -2 (captura de stops bearish → reversão) |
| MANIP▲ (iceberg comprador ativo) | +2 |
| MANIP▼ (iceberg vendedor ativo) | -2 |
| ABS próximo ao VAL | +1 (absorção no suporte) |
| ABS próximo ao VAH | -1 (absorção na resistência) |
| STK▲ (stacked imbalance buy) | +2 |
| STK▼ (stacked imbalance sell) | -2 |
| OFM ≥ +4 | +2 |
| OFM +1 a +3 | +1 |
| OFM ≤ -4 | -2 |
| OFM -1 a -3 | -1 |
| FLIP↑ (reversão detectada para cima) | +1 |
| FLIP↓ (reversão detectada para baixo) | -1 |

> **⚠️ ESTICADO** é um override que substitui CALL/PUT quando o preço está em região extrema sem retorno. Indica momento de **não operar** ou esperar compressão de volta para a Value Area.

---

### D. Régua de Timing de Entrada (:50s — :57s Janela de Ouro)

| Período | Display | Significado |
|:---|:---|:---|
| `:00` a `:49` | `⏱️ TEMPO: :34s` (ciano suave) | Construção do candle M1 |
| `:50` a `:57` | `⚡ JANELA DE OURO :55s (XXs) • EXPIRAÇÃO` (amarelo neon) | Execute o clique agora |
| `:58` a `:59` | Aviso de fechamento iminente | Vela quase fechando |

---

## 5. As 7 Colunas do DOM

```
┌────────┬────────┬──────────────┬────────┬──────────┬───────┬─────┐
│  VOL   │  BID   │    PREÇO     │  ASK   │  + / -   │ DELTA │EVENT│
└────────┴────────┴──────────────┴────────┴──────────┴───────┴─────┘
```

---

### 1ª Coluna: `VOL` — Volume Total do Nível

* Total de contratos negociados naquele preço exato (compra + venda).
* Barra cinza horizontal = intensidade visual do volume acumulado.

**Tags especiais no VOL:**

| Tag | Cor | Significado |
|:---|:---|:---|
| `VAH` | Âmbar | *Value Area High* — teto dos 70% de volume da sessão. Resistência institucional. |
| `VAL` | Âmbar | *Value Area Low* — piso dos 70% de volume. Suporte institucional. |
| `GAP` | Âmbar | *Micro-FVG / LVN* — vácuo de liquidez (VOL ≤ 1 entre zonas de alto volume). O preço cruza esses buracos com velocidade extrema e sem atrito. |

---

### 2ª Coluna: `BID` — Profundidade Compradora

* Contratos executados no lado comprador agredindo a fila.
* Cor: azul institucional (`#38bdf8`).

#### 🆕 Volume Cluster Intensity (VCI) — Gradiente de 3 Tiers

A barra de BID tem gradiente de intensidade baseado na proporção de volume relativo:

| Tier | Cor | Condição |
|:---|:---|:---|
| **Alto** | Azul brilhante `#38bdf8` | Volume ≥ 60% da média da escada |
| **Médio** | Azul médio `#0ea5e9` | Volume 30–60% |
| **Baixo** | Azul escuro `#0369a1` | Volume < 30% |

#### Alerta `⚡` (Imbalance Diagonal com Memória Multi-Vela)

* Raio dourado = desequilíbrio comprador ≥ 3x o lado vendedor diagonal.
* Volume agregado aparece colado: `⚡+25 14` (25 unidades na fila + 14 de execução).
* **Memória estrutural:** persiste entre velas M1 até que o preço reteste e consuma o nível (trade-through) ou o player cancele (pulling). Não zera no fechamento do minuto.

---

### 3ª Coluna: `PREÇO` — Escada de Preços & LTP

* **Bloco Amarelo Sólido:** LTP (*Last Traded Price*) — onde o mercado está agora.
* **Seta `►`:** Aponta para o preço atual na margem esquerda.
* **Linha Azul Superior:** Melhor Bid (teto imediato da liquidez compradora).
* **Linha Vermelha Inferior:** Melhor Ask (piso imediato da liquidez vendedora).
* **Linha Roxa / POC:** Nível com maior volume na vela atual.
* **Alert Glow:**
  - Rosa/Magenta pulsante = `ABS` ativo no preço atual.
  - Âmbar/Dourado pulsante = `MANIP` ativo no preço atual.

**Marcadores estruturais visíveis no PREÇO:**

| Marcador | Cor | Significado |
|:---|:---|:---|
| `O` | Amarelo | Open — abertura da vela M1 atual |
| `H` | Verde | High — máxima da vela atual |
| `L` | Vermelho | Low — mínima da vela atual |
| `PH` | Azul claro | *Previous High* — máxima da vela anterior M1 |
| `PL` | Roxo claro | *Previous Low* — mínima da vela anterior M1 |
| `SWP▲` | Dourado | Sweep na máxima: vela atual rompeu PH, capturando stops de compra (Stop Hunt bullish) |
| `SWP▼` | Rosa neon | Sweep na mínima: vela atual rompeu PL, capturando stops de venda (Stop Hunt bearish) |

> **💡 Dica:** `SWP▲` seguido de retorno + `MANIP▼` = setup PUT de alta precisão. `SWP▼` seguido de absorção + `MANIP▲` = setup CALL de alta precisão.

---

### 4ª Coluna: `ASK` — Profundidade Vendedora

* Contratos executados no lado vendedor agredindo a fila.
* Cor: vermelho (`#ef4444`).
* VCI de 3 tiers idêntico ao BID (tons de vermelho).
* `⚡` laranja = imbalance vendedor ≥ 3x. Memória multi-vela idêntica ao BID.

---

### 5ª Coluna: `+ / -` — Stacking, Pulling & Prints 5s

A coluna mais avançada para detectar as intenções dos grandes players:

| Display | Cor | Significado |
|:---|:---|:---|
| `+X` | Azul | *Stacking* — player adicionando ordens à fila (defesa / atração) |
| `-X` | Laranja | *Pulling* — player cancelando ordens (blefe / spoofing) |
| `BxS` ex: `12x4` | Mix | Agressões reais nos últimos 5s naquele nível (Bid x Ask) |
| `·` | Cinza | Nenhuma movimentação recente |

---

### 6ª Coluna: `DELTA` — Saldo Líquido Puro

Quem venceu a batalha em cada preço (Compras − Vendas):

| Display | Cor | Significado |
|:---|:---|:---|
| `+X` com barra | Verde | Saldo comprador líquido |
| `-X` com barra | Vermelho | Saldo vendedor líquido |
| `-` | Cinza | Delta zero |

O valor permanece **sempre visível**, nunca oculto por eventos sobrepostos.

---

### 7ª Coluna: `EVENT` — Central de Inteligência Institucional

Exibe em tempo real o que os grandes players estão operando em cada nível:

| Badge | Cor | Significado |
|:---|:---|:---|
| `ABS` | Rosa Neon | *Absorção Ativa* — agressões fortes foram absorvidas sem romper o nível. Excelente ponto de exaustão e reversão. |
| `MANIP▲` | Verde Esmeralda | *Manipulação Compradora* — Iceberg institucional abaixo do preço absorvendo vendas (suporte oculto). |
| `MANIP▼` | Vermelho Vivo | *Manipulação Vendedora* — Iceberg institucional acima do preço travando altas (resistência oculta). |
| `⚡ICE` | Âmbar | *Iceberg Detectado* — Lote oculto sendo renovado passivamente. |
| `ACUM` | Azul | *Acumulação Institucional* — forte posicionamento de lotes na zona. |
| `PROT` | Verde | *Defesa de Posição* — região com proteção agressiva de preço. |
| `STK▲` | Ciano/Teal | *Stacked Imbalance Buy* — 2+ níveis consecutivos com imbalance comprador ativo (parede empilhada de pressão compradora). |
| `STK▼` | Laranja | *Stacked Imbalance Sell* — 2+ níveis consecutivos com imbalance vendedor ativo (parede empilhada de pressão vendedora). |
| `PULL` | Vermelho | *Pulling Rate Alert* — cancelamento agressivo de ordens compradoras (deltaStack ≤ -6). Sinal de fraqueza ou blefe. |
| `FLIP↑` | Verde Claro | *Flip Detection ↑* — reversão de pressão detectada: o mercado virou de vendedor para comprador nos últimos 5s. |
| `FLIP↓` | Laranja Claro | *Flip Detection ↓* — reversão de pressão: mercado virou de comprador para vendedor nos últimos 5s. |
| `·` | Cinza | Nenhum evento anormal naquele nível. |

---

## 6. Recursos Visuais Extras

### A. Static Price Lock (Trava Estilo Jigsaw DayTradr)

A escada fica **congelada e fixa** para descanso visual. O bloco amarelo do LTP desliza suavemente. Só rola suavemente para recentrar quando o preço atinge a borda de 36% do topo ou fundo.

---

### B. Heatmap Histórico (Estilo Bookmap)

Gradiente térmico atrás de cada linha: azul suave para volume moderado, âmbar/laranja para grandes concentrações. **Memória visual** do DOM — você sabe onde houve grande liquidez antes de o preço retornar.

---

### C. Faixa Lateral da Value Area (VAH / VAL 70%)

Linha vertical ciano/roxa na borda esquerda abraçando toda a **Value Area (70% do volume da sessão)** — a "zona justa de valor" do ativo.

---

### D. 🆕 Tape Scanner Strip (Rodapé Superior)

**18 pontos coloridos** no rodapé do DOM, cada um representando um tick recente da fita:

| Cor | Significado |
|:---|:---|
| Verde brilhante | Tick comprador recente |
| Vermelho brilhante | Tick vendedor recente |
| Verde/Vermelho desbotado | Tick mais antigo (fade = tempo decorrido) |

**Como ler:** Últimos 6–8 dots todos verdes → fluxo comprador consistente. Alternância rápida = mercado equilibrado ou indeciso.

---

### E. CVD 60s Sparkline (Rodapé Inferior)

Curva do saldo de agressão do último minuto:

| Comportamento | Leitura |
|:---|:---|
| Curva Verde subindo | Compradores acumulando pressão |
| Curva Vermelha caindo | Vendedores no controle |
| **Divergência de Topo** | Preço faz nova máxima, CVD cai → exaustão compradora → PUT |
| **Divergência de Fundo** | Preço faz nova mínima, CVD sobe → absorção institucional → CALL |

---

## 7. Opções de Personalização (`⚙️` Modal)

| Opção | O que faz |
|:---|:---|
| **Heatmap Histórico de Liquidez** | Gradiente térmico estilo Bookmap no fundo das linhas |
| **Volume Profile da Sessão (VAH/VAL)** | Calcula e desenha tags `VAH`, `VAL` e faixa lateral dos 70% |
| **Agressões Recentes 5s (Prints)** | Exibe `BxS` na coluna `+ / -` |
| **Imbalance Diagonal 3x (⚡)** | Raio e cor para desequilíbrios ≥ 300% na diagonal |
| **Barras de Profundidade no Delta** | Minibarras verdes/vermelhas proporcionais ao saldo |
| **Coluna Stacking / Pulling (+ / -)** | Inserção e cancelamento de ordens na fila |
| **Marcadores de Candle (O, H, L)** | Abertura, Máxima e Mínima da vela M1 no preço |
| **Régua de Timing de Entrada (:55s)** | Barra de segundos + alerta neon na Janela de Ouro |
| **Inside Market & Spread (SPD)** | Linhas de Best Bid/Ask e spread em pips no cabeçalho |
| **Alerta Glow no Preço (ABS/MANIP)** | Pulso neon na linha do LTP ao detectar absorção ou iceberg |
| **CVD 60s Sparkline no Rodapé** | Minicurva de fluxo acumulado nos últimos 60s |
| **Cortar Dígitos Taxa (Quantower)** | Oculta N dígitos iniciais da taxa, foco nos últimos dígitos |

---

## 8. Playbook Operacional — Como Operar com o DOM

### Setups Clássicos

| Cenário | Leitura | Ação |
|:---|:---|:---|
| Preço toca `VAH` + `ABS` + Alert Glow rosa | Absorção na resistência de valor — sem força para romper | **PUT** na Janela de Ouro |
| Preço toca `VAL` + `MANIP▲` + Glow âmbar | Iceberg oculto segurando o suporte | **CALL** na Janela de Ouro |
| `⚡` BID dourado + velocidade > 4.5 t/s | Desequilíbrio comprador + fita acelerada | **CALL** a favor do fluxo |
| `STK▲` + `Confluence CALL +5` | Parede empilhada de compradores + confluência forte | **CALL** com alta confiança |
| `STK▼` + `Confluence PUT -5` | Parede empilhada de vendedores + confluência forte | **PUT** com alta confiança |
| `SWP▲` + retorno para dentro da VA | Stop hunt na máxima + preço voltando | **PUT** (reversão pós-sweep) |
| `SWP▼` + `MANIP▲` ativo | Stop hunt na mínima + suporte oculto confirmado | **CALL** (reversão pós-sweep) |
| Preço em nova máxima + CVD 60s caindo | Divergência de exaustão no topo | **PUT** |
| `OFM:▲▲+6` + Tape ≥ 68% | Aceleração compradora forte em fita quente | **CALL** (momentum) |
| `OFM:▼▼-5` + Tape ≤ 35% | Aceleração vendedora forte | **PUT** (momentum) |
| `FLIP↑` + `MANIP▲` abaixo do LTP | Reversão confirmada com suporte oculto | **CALL** (entrada cirúrgica) |
| `FLIP↓` + `STK▼` acima do LTP | Reversão confirmada com resistência empilhada | **PUT** (entrada cirúrgica) |
| `PULL` badge + preço caindo | Cancelamento agressivo de suporte — blefe exposto | **PUT** (fraqueza real) |
| Confluence = `ESTICADO` | Preço em extremo fora da VA sem retorno | **Não operar — aguardar compressão** |

---

### Como Usar a Confluence Engine na Prática

1. **Antes de cada entrada**, olhe o veredicto: `CALL`, `PUT`, `NEUTRO` ou `ESTICADO`.
2. **Score ≥ +6 ou ≤ -6** = alta confiança. Priorize essas entradas.
3. **Score ±4 a ±5** = confluência moderada. Confirme com um sinal adicional (Tape ou OFM).
4. **Score -3 a +3 (NEUTRO)** = mercado sem direção clara. Espere.
5. **ESTICADO** = preço em região de risco extremo. Não operar.

---

### Como Usar o OFM

| OFM + TAPE | Interpretação |
|:---|:---|
| `OFM▲▲` + Tape ≥ 68% | Compradores acelerando forte — setup CALL de alta performance |
| `OFM▲` + Tape 55–67% | Pressão crescente, moderada — CALL com confirmação |
| `OFM▼▼` + Tape ≤ 32% | Vendedores acelerando forte — setup PUT de alta performance |
| `OFM▼` + Tape 33–45% | Pressão vendedora crescendo — PUT com confirmação |
| `OFM▼▼` + Tape ≥ 55% | ⚠️ ARMADILHA — fita compradora mas fluxo desacelerando. Cuidado. |
| OFM = 0 | Fluxo plano, sem aceleração em nenhuma direção |

---

### Leitura do Multi-TF Delta

| Padrão | Interpretação |
|:---|:---|
| `1M:▲+15  2M:▲+8  3M:▲+6` | Tendência estrutural compradora consistente — bias de CALL |
| `1M:▼-12  2M:▼-9  3M:▼-5` | Tendência estrutural vendedora — bias de PUT |
| `1M:▲+10  2M:▼-3  3M:▲+7` | Alternância — mercado de duas mãos, sem tendência clara |
| `1M:▲+20  2M:▲+2  3M:▼-1` | Aceleração recente — a vela mais nova é a que importa |

---

> *Este DOM une a precisão cirúrgica do Jigsaw DayTradr com a memória visual do Bookmap e a análise quantitativa do ATAS, agora potencializado com Confluence Engine, OFM, Flip Detection e Multi-TF Delta — calibrado para operações sniper de ultra-alta performance em Z-CRY/IDX M1.*
