# Plano Order Flow Visual -- VAMOD Dashboard

Objetivo: tornar o dashboard capaz de mostrar movimento real,
fluxo direcional, absorcao genuina, agressao e liquidez por nivel.

Prioridade definida por impacto operacional para leitura de fluxo.

---

## OF-1 -- Buy/Sell por celula no footprint horizontal
**Prioridade: CRITICA -- sem isso o footprint mostra volume, nao fluxo**

Hoje cada celula mostra apenas volume total (ex: 16).
O objetivo e mostrar "12 x 4" (12 buy, 4 sell) dentro de cada celula.

Os dados ja existem via tick_color[length] (verde = buy, vermelho = sell),
mas nao sao renderizados por celula.

### O que muda
- drawHorizontalVolume: no loop de niveis, alem de candlesdata[i][length][1]
  (volume total), calcular buyVol e sellVol por nivel usando tick_color.
- Renderizar dentro de cada celula do footprint: "buyVol x sellVol"
  com verde a esquerda e vermelho a direita.
- Celulas com delta forte (|buy - sell| >= threshold) recebem destaque de borda.

### Arquivos afetados
- js/javas_MOD_vanilla.js -- funcao drawHorizontalVolume, loop de niveis

### Status
| Status | Tarefa |
|--------|--------|
| [x] | Acumular buyVol/sellVol por nivel no loop de candlesdata |
| [x] | Renderizar "buyVol x sellVol" dentro de cada celula |
| [x] | Cor verde/vermelho proporcional ao ratio |
| [x] | Destaque de borda para celulas com delta >= threshold |

---

## OF-2 -- Stacked Imbalances (N celulas consecutivas)
**Prioridade: ALTA -- detecta presenca de grande participante numa faixa**

Hoje o sistema detecta imbalances isolados (1 nivel com volume X vezes
maior que vizinhos). Falta detectar N imbalances consecutivos -- sinal
muito mais forte que indica posicionamento institucional numa faixa.

### O que muda
- No loop de niveis, apos marcar cada imbalance individual, verificar
  se o nivel anterior tambem foi imbalance.
- Contador stackCount: incrementa a cada imbalance adjacente.
- Se stackCount >= 3 (configuravel via imbalance_stack_min): marcar
  toda a faixa com destaque especial (borda mais grossa, cor diferente).
- Exibir o tamanho do stack: "3S" (3 stacked) no extremo da faixa.

### Arquivos afetados
- js/javas_MOD_vanilla.js -- funcao drawHorizontalVolume, bloco imbalances
- Vamod_Garimpeiro_FK_trader.html -- novo slider imbalance_stack_min

### Status
| Status | Tarefa |
|--------|--------|
| [x] | Adicionar variavel global imbalance_stack_min = 3 |
| [x] | Contador stackCount no loop de niveis |
| [x] | Detectar faixa de stacked imbalances |
| [x] | Renderizar faixa com destaque visual diferenciado |
| [x] | Label com tamanho do stack na borda da faixa |

---

## OF-3 -- Absorcao Real vs Agressao
**Prioridade: ALTA -- muda completamente a leitura do sinal extremo**

Hoje extreme_on detecta volume alto nos extremos mas nao distingue:
- Absorcao genuina: preco tentou romper, volume barrou, voltou
- Agressao: preco rompeu e o volume empurrou o movimento

### O que muda
- No calculo de Extreme Absorption, verificar os N ticks imediatamente
  apos o volume extremo no extremo da vela.
- Se o preco reverteu apos o volume extremo: confirmar como ABSORCAO
  (icone atual mantido).
- Se o preco continuou: reclassificar como AGRESSAO (novo icone ou cor).
- Adicionar campo absorptionType: ABSORPTION | AGGRESSION no snapshot.

### Arquivos afetados
- js/javas_MOD_vanilla.js -- bloco extreme_on, linhas ~1427-1489

### Status
| Status | Tarefa |
|--------|--------|
| [x] | Analisar comportamento dos ticks apos volume extremo |
| [x] | Separar classificacao ABSORCAO vs AGRESSAO |
| [x] | Icone/cor diferente para cada tipo |
| [ ] | Campo absorptionType no snapshot de backteste |

---

## OF-4 -- Press5 Visual na Vela Atual
**Prioridade: MEDIA -- pressao dos ultimos ticks, ja calculada, falta renderizar**

press5 (pressao dos ultimos 5 ticks por variacao de rate) ja e calculado
no signal_logger.py. No JS, o dashboard nao exibe nenhuma indicacao visual
da velocidade/direcao dos ticks recentes.

### O que muda
- Calcular press5 no JS a partir dos ultimos 5 ticks de data[0].tick:
  rate[n] > rate[n-1] = +1, rate[n] < rate[n-1] = -1, igual = 0.
- Exibir como mini barra de pressao ao lado do preco atual na vela i=0.
- Cores: verde forte (+3/+4), verde fraco (+1/+2), branco (0),
  vermelho fraco (-1/-2), vermelho forte (-3/-4).

### Arquivos afetados
- js/javas_MOD_vanilla.js -- bloco de desenho da vela i=0, proximo ao closeFmt

### Status
| Status | Tarefa |
|--------|--------|
| [ ] | Calcular press5 em tempo real a partir de data[0].tick |
| [ ] | Mini barra visual de pressao ao lado do preco atual |
| [ ] | Escala de cores proporcional a intensidade |

---

## OF-5 -- Correcao do Naked POC Y-position
**Prioridade: MEDIA -- posicionamento incorreto e enganoso**

Os Naked POCs tem o Y calculado no momento de criacao com base no
candleRowHeight daquela vela. Quando novas velas chegam e mudam o layout
(numero de ticks por vela muda), o POC aparece numa posicao Y errada.

### O que muda
- Naked POCs passam a armazenar price (valor real) em vez de y (pixel).
- Na renderizacao, recalcular o Y a cada frame usando priceToY(poc.price, c).
- Garantir que POCs se movem junto com o layout quando novos ticks chegam.

### Arquivos afetados
- js/javas_MOD_vanilla.js -- bloco Naked POCs dentro do loop all_cd_info

### Status
| Status | Tarefa |
|--------|--------|
| [ ] | Armazenar price real no POC em vez de y pixel |
| [ ] | Recalcular Y a cada frame via priceToY() |
| [ ] | Testar estabilidade visual com velas de diferentes tamanhos |

---

## OF-6 -- CVD por Nivel no Profile Lateral (Futuro)
**Prioridade: BAIXA -- aguarda OF-1 e OF-2 estarem estaveis**

Cumulative Volume Delta por faixa de preco ao longo de todo o periodo.
Mostraria quanto volume comprador vs vendedor passou por cada faixa de
preco historicamente -- equivalente ao "footprint do profile".

### Status
| Status | Tarefa |
|--------|--------|
| [ ] | Definir estrutura de dados (por bucket, por periodo) |
| [ ] | Integrar com o bucket aggregation existente |
| [ ] | Renderizar como gradiente de intensidade sobre as barras do profile |

---

## Sequencia de Implementacao

  OF-1 (Buy/Sell por celula)        <- implementar primeiro, base de tudo
    -> OF-2 (Stacked Imbalances)    <- depende de OF-1 estar estavel
    -> OF-3 (Absorcao vs Agressao)  <- pode ser paralelo a OF-2
  OF-4 (Press5 visual)              <- independente, pode ser a qualquer hora
  OF-5 (Naked POC Y)                <- fix de bug, pode ser a qualquer hora
  OF-6 (CVD por nivel)              <- so depois de OF-1 e OF-2

---

## Legenda
- [ ] Pendente aprovacao e implementacao
- [x] Implementado e funcionando
- [~] Implementado e revertido
- [!] Bloqueado por dependencia
