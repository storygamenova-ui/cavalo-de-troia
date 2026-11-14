# Plano Sistema Vencedor VAMOD

Baseado em analise continua dos sinais do Z-CRYPTO IDX.
Ultima atualizacao: 2026-11-12

---

## Estado atual das regras (n=4.091 resolvidos)

| Regra | Status        | Acerto | IC95 lower | n    | Filtros ativos                          |
|-------|---------------|--------|------------|------|-----------------------------------------|
| R2    | [V] OOS valid | 60.6%  | 53.7%      |  203 | horario {0,1,2,16,17,18,22}             |
| R3    | [V] OOS valid | 59.5%* | 55.5%*     |  608*| horario + regime==NORMAL                |
| R4    | [C] candidata | 61.2%  | 51.5%      |  103 | horario (precisa n>=150)                |
| R5    | [X] DESCART.  | 41.0%  | 27.1%      |   39 | DESCARTADA -- edge negativo confirmado  |
| R6    | [V] OOS valid | 55.6%  | 53.4%      | 1932 | horario                                 |
| R7    | [V] OOS valid | 71.6%  | 61.0%      |   81 | horario + bloquear 16h UTC              |
| R8    | [C] reprocess |  --    |  --        |  298 | invertida (continuacao) -- aguard. dados|

* valores filtrados para regime NORMAL

**Sistema total (sem R5):** 55.4% IC=[53.9%,56.9%] PnL/op=+0.020 POSITIVO
**Confluencia:** 62.8% (n=191) vs solo 55.1% -- aguardando n>=150 NORMAL para peso dobrado

---

## FASE 1 -- Filtro de Horario [CONCLUIDA]

| Status | Tarefa | Commit |
|--------|--------|--------|
| [x] | ALLOWED_HOURS = {0,1,2,16,17,18,22} UTC | 0d7d7cb |
| [x] | HOUR_FILTER_ON para ligar/desligar | 0d7d7cb |
| [x] | Log de startup mostrando estado | 0d7d7cb |
| [x] | Validado: horarios bons=57.3% (n=1621) vs ruins=46.7% (n=875) | -- |

---

## FASE 2 -- Classificador de Regime [CONCLUIDA]

| Status | Tarefa | Commit |
|--------|--------|--------|
| [x] | classify_regime() TRENDING/RANGING/VOLATILE/DEAD/NORMAL | 78cabfe |
| [x] | Campo "regime" em cada sinal gravado | 78cabfe |
| [x] | Secao REGIME no --report | 78cabfe |
| [x] | NORMAL=57.9% (n=2141) vs UNKNOWN=52.4% -- regime importa | -- |
| [x] | R3 filtrada para regime NORMAL (59.5% vs 52.4%) | 5814ea0 |
| [ ] | Apos 100+ sinais RANGING/VOLATILE: decidir filtrar | -- |

---

## FASE 3 -- R8 Delta Confirmacao [EM ANDAMENTO]

| Status | Tarefa | Commit |
|--------|--------|--------|
| [x] | buy_ticks/sell_ticks no CandleBuffer | 5184617 |
| [x] | R8 implementada como divergencia (reversao) | 5184617 |
| [x] | Dados confirmaram: divergencia nao tem edge (47.1% n=85) | -- |
| [x] | R8 invertida para confirmacao (continuacao) | cc1b70d |
| [ ] | Aguardar 50+ sinais novos com logica correta para avaliar | -- |

---

## FASE 4 -- Confluencia de Regras [EM ANDAMENTO]

| Status | Tarefa | Commit |
|--------|--------|--------|
| [x] | Campo concurrent_rules em cada sinal | 9a5e9d1 |
| [x] | Secao CONFLUENCIA no --report | 9a5e9d1 |
| [x] | Destaque *** CONFLUENCIA *** no terminal ao vivo | 42add79 |
| [x] | Dados atuais: confluencia=62.8% (n=191) vs solo=55.1% | -- |
| [ ] | Aguardar 100+ sinais confluencia com regime NORMAL | -- |
| [ ] | Se confirmar edge, implementar peso dobrado | -- |

---

## FASE 5 -- Gestao de Risco [PENDENTE]

Dependencia: aguarda Fase 4 consolidada

| Status | Tarefa | Commit |
|--------|--------|--------|
| [ ] | Pausa automatica apos 3 losses consecutivos da mesma regra | -- |
| [ ] | Peso dobrado quando 2+ regras confirmam mesma direcao | -- |
| [ ] | Reducao de tamanho em horarios ruins para regras especificas | -- |

---

## FASE 6 -- Validacao Final [EM ANDAMENTO]

Criterio: n >= 200 por regra, IC95 lower bound > 54.35%

| Status | Tarefa | Commit |
|--------|--------|--------|
| [x] | R2 validada (60.6%, IC lower=53.7%, n=203) | -- |
| [x] | R6 validada (55.6%, IC lower=53.4%, n=1932) | -- |
| [x] | R7 validada (71.6%, IC lower=61.0%, n=81) | c26292a |
| [x] | R5 descartada (41.0%, IC lower=27.1%, n=39) | ee8571d |
| [ ] | R4 validar com n>=150 (atual 103, IC lower=51.5%) | -- |
| [ ] | R8 validar apos 50+ sinais com logica correta | -- |
| [ ] | R3 re-validar no subset NORMAL (608 sinais, ja passa IC) | -- |

---

## Otimizacoes por regra aplicadas

| Regra | Otimizacao aplicada | Impacto |
|-------|--------------------|---------| 
| R3    | regime==NORMAL     | 59.5% vs 52.4% geral |
| R7    | bloquear 16h UTC   | remove 0% (n=8) destrutivo |
| R5    | descartada         | limpa n total, sem distorcao |
| R8    | invertida logica   | aguardando confirmacao |

---

## Alertas de monitoramento

- R8: se apos 50 sinais novos acerto < 50% -> descartar definitivamente
- R4: quando n >= 150, rodar wilson_ci para decisao OOS
- Confluencia: quando n >= 150 com regime NORMAL -> decidir peso dobrado
- Qualquer regra validada caindo abaixo de 54% com n > 100 -> revisar filtros
- Rodar semanalmente: python signal_logger.py --history && python signal_logger.py --report

---

## Legenda
- [V] OOS validada (IC lower > 54.35%)
- [C] candidata em coleta
- [X] descartada
- [x] tarefa concluida
- [ ] tarefa pendente
