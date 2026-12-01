# Gatilhos de Entradas — VA MOD Garimpeiro FK Trader

> Documento técnico de referência. Descreve todos os gatilhos automáticos detectados pelo DOM Panel, como funcionam, o que sinalizam e como usar na prática.

---

## Estrutura do Sistema

O DOM possui **dois níveis de leitura**:

1. **Gatilhos de Nível** — tags que aparecem na coluna EVENT de cada preço individual (MANIP, ABS, STK, PULL, ACUM, PROT, GAP)
2. **Engine de Confluência** — sistema que cruza todos os gatilhos ativos e emite o veredito final (CALL / PUT / NEUTRO / AGUARDA / ESTICADO)

---

## Nível 1 — Gatilhos por Preço (Coluna EVENT)

### MANIP▲ — Suporte Oculto (Iceberg Comprador)

**O que é:** parede de liquidez compradora detectada abaixo do preço atual. Grande player com ordens escondidas sustentando o nível.

**Condição de disparo:**
- Volume isolado ≥ max(minIce × 1,8 · média\_geral × 3,2) com desequilíbrio < 35%
- **OU** volume ≥ minIce com prints intensos nos últimos 5s (≥5 prints) ou deltaStack |≥15|

**O que fazer:**
- Preço retornando para o nível de MANIP▲ = zona de suporte ativa → bias CALL
- Se MANIP▲ desaparece (PULL no mesmo nível) = player saiu → suporte rompido

---

### MANIP▼ — Resistência Oculta (Iceberg Vendedor)

**O que é:** parede de liquidez vendedora detectada acima do preço atual.

**Condição de disparo:** mesma lógica do MANIP▲, mas nível está acima do preço.

**O que fazer:**
- Preço subindo em direção ao MANIP▼ = teto ativo → bias PUT
- MANIP▼ próximo + score alto = entrada PUT na janela de ouro

---

### ABS — Absorção Ativa

**O que é:** o preço está sendo absorvido intensamente num nível. Muitos prints em 5 segundos no mesmo ponto — comprador ou vendedor passivo engolindo agressão.

**Condição de disparo:** ≥ 6 ticks (prints) nos últimos 5 segundos no nível.

**O que fazer:**
- ABS abaixo do preço atual = suporte sendo absorvido → bias CALL
- ABS acima do preço atual = resistência sendo absorvida → bias PUT
- ABS + MANIP no mesmo nível = sinal muito forte (dupla confirmação)

---

### STK▲ — Stacked Imbalance Comprador

**O que é:** 3 ou mais níveis consecutivos com imbalance comprador empilhado. Bloco de liquidez comprador na ladder — estrutura clássica de defesa de posição.

**Condição de disparo:**
- buyVal ≥ 4 E buyVal ≥ sellVal\_do\_nível\_acima × 3
- 3+ níveis consecutivos nessa condição

**O que fazer:**
- STK▲ abaixo do preço = zona de suporte estrutural → bias CALL
- Quanto mais níveis empilhados, mais forte o bloco

---

### STK▼ — Stacked Imbalance Vendedor

**O que é:** 3+ níveis consecutivos com imbalance vendedor empilhado. Bloco de resistência estrutural.

**Condição de disparo:** sellVal ≥ 4 E sellVal ≥ buyVal\_do\_nível\_abaixo × 3 (3+ consecutivos)

**O que fazer:**
- STK▼ acima do preço = zona de resistência estrutural → bias PUT

---

### PULL — Pulling Rate Alert (Cancelamento Agressivo)

**O que é:** um player está cancelando ordens agressivamente num nível. deltaStack ≤ -6 significa que o volume do nível caiu bruscamente — alguém saiu.

**Condição de disparo:** deltaStack ≤ -6 E volume total ≥ max(3, média\_geral × 0,5)

**O que fazer:**
- PULL num nível de MANIP▲ = suporte foi retirado → cuidado com long
- PULL num nível de MANIP▼ = resistência foi retirada → cuidado com short
- PULL isolado = informação de saída de player, sem direção clara

---

### ACUM — Acumulação Silenciosa

**O que é:** nível com volume acima da média mas sem desequilíbrio direcional claro. Player acumulando posição sem mostrar direção.

**Condição de disparo:** volume ≥ max(8, média × 1,5) E desequilíbrio < 35%

**O que fazer:**
- Referência de zona de interesse. Aguarda confirmação direcional (MANIP, ABS ou STK)

---

### PROT — Proteção Direcional

**O que é:** nível com volume moderado e desequilíbrio direcional alto (≥60%). Player protegendo um lado específico.

**Condição de disparo:** volume ≥ max(6, média × 0,8) E ratio ≥ 0,6

**O que fazer:**
- PROT comprador = pequeno suporte pontual
- PROT vendedor = pequena resistência pontual

---

### GAP — Vácuo de Liquidez (LVN / Micro-FVG)

**O que é:** nível com volume ≤1 cercado de níveis com alto volume. Vácuo de liquidez — o preço passa rápido por aqui quando atravessa.

**Condição de disparo:** totalVol ≤ 1 E níveis vizinhos (dentro de 3 acima e abaixo) têm volume ≥ 6

**O que fazer:**
- GAP entre o preço atual e uma resistência = o preço vai acelerar se romper
- GAP entre o preço atual e um suporte = queda rápida se perder o suporte
- Não entrar na direção de um GAP — esperar o preço atravessá-lo primeiro

---

## Nível 2 — Indicadores de Fluxo (Barras de Topo)

### TAPE 15s — Pressão Direcional Recente

**O que é:** percentual de ticks compradores vs vendedores nos últimos 15 segundos. Leitura imediata de quem está no controle agora.

| Leitura | Score | Significado |
|---|---|---|
| ≥ 68% compra | TAPE↑ (+2) | Compradores dominando fortemente |
| 55–67% compra | tape↑ (+1) | Compradores com leve vantagem |
| 45–54% | neutro | Equilíbrio |
| 33–45% compra | tape↓ (-1) | Vendedores com leve vantagem |
| ≤ 32% compra | TAPE↓ (-2) | Vendedores dominando fortemente |

**velocidade (t/s):** ticks por segundo. velocidade alta = mercado acelerado. velocidade baixa = letargia.

---

### OFM — Order Flow Momentum (Aceleração)

**O que é:** taxa de aceleração do delta — mede se o fluxo está ganhando ou perdendo força nos últimos 5 segundos.

| Leitura | Score | Significado |
|---|---|---|
| OFM ≥ +4 | OFM▲▲ (+2) | Compradores acelerando forte |
| OFM +1 a +3 | OFM▲ (+1) | Compradores acelerando |
| OFM -1 a -3 | OFM▼ (-1) | Vendedores acelerando |
| OFM ≤ -4 | OFM▼▼ (-2) | Vendedores acelerando forte |

---

### CVD — Cumulative Volume Delta (15 segundos)

**O que é:** tendência acumulada do delta nos últimos 15 segundos. Elimina spikes momentâneos — confirma que a pressão é sustentada.

| Leitura | Score | Significado |
|---|---|---|
| cvdDelta > +3 | CVD↑ (+1) | Tendência compradora confirmada |
| cvdDelta < -3 | CVD↓ (-1) | Tendência vendedora confirmada |

---

### Tug-of-War — Pressão Total da Sessão

**O que é:** percentual total de compra vs venda de todos os níveis visíveis acumulados na sessão. Viés geral do DOM.

- ≥ 58% compra = DOM com viés comprador
- ≤ 42% compra = DOM com viés vendedor
- 43–57% = equilíbrio (evitar entradas contratendência)

---

## Nível 3 — Contexto de Sessão

### VAH / VAL / POC da Sessão (Value Area)

**O que é:** o perfil de volume acumulado de toda a sessão. VAH = topo da zona de valor. VAL = fundo da zona de valor. POC = preço mais negociado.

| Posição do Preço | Score | Significado |
|---|---|---|
| Acima do VAH (> 5 níveis) | -1 | Esticado em alta — viés reversão |
| Perto do VAH (dentro de 1,5 nível) | -1 | ~VAH, zona de resistência |
| Dentro da VA | neutro | Equilíbrio, sem viés |
| Perto do VAL (dentro de 1,5 nível) | +1 | ~VAL, zona de suporte |
| Abaixo do VAL (> 5 níveis) | +1 | Esticado em baixa — viés reversão |

---

### SWP▲ / SWP▼ — Sweep (Armadilha de Liquidez)

**O que é:** o preço varrreu o topo ou fundo da vela anterior para capturar stops e retornou. Clássico stop-hunt institucional.

| Evento | Score | Significado |
|---|---|---|
| SWP▲ (varreu topo anterior) | -2 | Armadilha de alta → viés PUT |
| SWP▼ (varreu fundo anterior) | +2 | Armadilha de baixa → viés CALL |
| PH / PL | — | Anterior high/low intacto (referência) |

---

### FLIP — Inversão de Controle no Nível Atual

**O que é:** o delta do nível onde o preço está trocou de dominância (compra → venda ou venda → compra) nos últimos 5 segundos.

- FLIP↑ (+1) = controle passou para compradores
- FLIP↓ (-1) = controle passou para vendedores
- Dura 5 segundos após o flip

---

## Nível 4 — Veredito Final (Confluence Engine)

### Como o Score é Calculado

Todos os gatilhos acima somam ou subtraem pontos:

```
Score máximo positivo: +14 (todos os sinais compradores ativos)
Score máximo negativo: -14 (todos os sinais vendedores ativos)
```

### Vereditos

| Veredito | Condição | Cor |
|---|---|---|
| **CALL** | Score ≥ +4 + evento institucional ativo + janela :50s–:02s | 🟢 Verde |
| **PUT** | Score ≤ -4 + evento institucional ativo + janela :50s–:02s | 🔴 Vermelho |
| **AGUARDA** | Score pronto (±4) mas fora da janela de timing | ⚪ Cinza |
| **ESTICADO** | Preço > 5 níveis fora da VA + evento segurando o extremo | 🟠 Laranja |
| **NEUTRO** | Score insuficiente | 🟡 Amarelo |

> **Evento institucional obrigatório:** CALL ou PUT só disparam se ao menos um de MANIP, ABS ou STK estiver ativo dentro de 2,5 níveis do preço atual. Sem isso, o sinal é só momentum — falso positivo clássico.

---

### Janela de Ouro — Timing Gate

A entrada só é válida na janela **:50s a :02s** (segundos do relógio).

- Fora da janela: veredito fica em **AGUARDA** mesmo com score pronto
- Dentro da janela: barra pisca amarela com ⚡ JANELA DE OURO
- Expiração da operação: vela M1 seguinte (1 minuto)

---

## Protocolo de Entrada — Resumo

```
1. Esperar veredito CALL ou PUT aparecer (nunca NEUTRO ou AGUARDA)

2. Confirmar visualmente no ladder:
   → MANIP▲/▼ ou STK▲/▼ ou ABS visível perto do preço atual
   → Tug-of-War ≥ 58% na direção do sinal
   → OFM na mesma direção

3. Checar timing:
   → Barra amarela ⚡ = janela aberta

4. Entrar na direção do veredito
   → CALL: posição compradora, expiração próxima vela
   → PUT: posição vendedora, expiração próxima vela

5. Se aparecer ESTICADO na janela:
   → Reverter a leitura anterior
   → Preço está no extremo — reversão provável
```

---

## Checklist Rápido

| Item | CALL | PUT |
|---|---|---|
| Veredito | CALL ✓ | PUT ✓ |
| Evento institucional próximo | MANIP▲ / ABS↑ / STK▲ | MANIP▼ / ABS↓ / STK▼ |
| Tug-of-War | ≥ 58% compra | ≤ 42% compra |
| OFM | OFM▲ ou OFM▲▲ | OFM▼ ou OFM▼▼ |
| Timing | ⚡ janela ativa | ⚡ janela ativa |
| Sem GAP entre preço e direção | ✓ | ✓ |

**3 de 5 itens confirmados = entrada válida.**
**5 de 5 confirmados = entrada com tamanho maior.**

---

*Gerado automaticamente pelo VA MOD Garimpeiro FK Trader — 29/11/2026*
