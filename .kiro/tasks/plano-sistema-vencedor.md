# Tasks — Plano Sistema Vencedor VAMOD

Baseado em analise de 2.672 sinais historicos do Z-CRYPTO IDX.
Objetivo: edge estatistico sustentavel com n >= 200 por regra.

---

## FASE 1 -- Filtro de Horario
Resultado da analise: horarios bons = 57.3% (n=1.621) vs ruins = 46.7% (n=875)

| Status | Tarefa | Commit |
|--------|--------|--------|
| [x] | Implementar ALLOWED_HOURS = {0,1,2,16,17,18,22} UTC | 0d7d7cb |
| [x] | Flag HOUR_FILTER_ON para ligar/desligar sem perder config | 0d7d7cb |
| [x] | Log de startup mostrando estado do filtro | 0d7d7cb |
| [ ] | Apos 500+ sinais novos: validar se acerto >= 57% se mantem | -- |

---

## FASE 2 -- Classificador de Regime
Insight inicial: NORMAL = 64.1% (n=348), UNKNOWN = 53.3% (n=2495)

| Status | Tarefa | Commit |
|--------|--------|--------|
| [x] | Funcao classify_regime() -- TRENDING/RANGING/VOLATILE/DEAD/NORMAL | 78cabfe |
| [x] | Campo "regime" em cada sinal gravado | 78cabfe |
| [x] | Secao "DESEMPENHO POR REGIME" no --report | 78cabfe |
| [ ] | Apos 100+ sinais por regime: decidir quais bloquear (DEAD? RANGING?) | -- |
| [ ] | Implementar REGIME_FILTER quando dados confirmarem regime ruim | -- |

---

## FASE 3 -- R8 Delta Divergencia
Conceito: vela bull + delta negativo = venda oculta -> PUT | vela bear + delta positivo = compra oculta -> CALL

| Status | Tarefa | Commit |
|--------|--------|--------|
| [x] | buy_ticks / sell_ticks calculados no CandleBuffer | 5184617 |
| [x] | Regra R8 -- delta divergencia M1 | 5184617 |
| [x] | Campo "delta" / "buy_ticks" / "sell_ticks" em cada sinal | 5184617 |
| [ ] | Apos 50+ sinais R8: avaliar se direcao esta certa (reversao ou continuacao?) | -- |
| [ ] | Se R8 invertida funcionar melhor, ajustar direcao | -- |

---

## FASE 4 -- Confluencia de Regras
Conceito: quando 2+ regras disparam na mesma janela, registrar para medir edge da confluencia

| Status | Tarefa | Commit |
|--------|--------|--------|
| [x] | Campo "concurrent_rules" em cada sinal | 9a5e9d1 |
| [x] | _register_pending() atualiza regras concorrentes bidirecionalmente | 9a5e9d1 |
| [x] | Secao "DESEMPENHO POR CONFLUENCIA" no --report | 9a5e9d1 |
| [ ] | Apos 100+ sinais com confluencia: verificar se acerto > solo | -- |
| [ ] | Se confluencia confirmar edge, implementar peso maior para sinais confluentes | -- |

---

## FASE 5 -- Gestao de Risco (proxima)
Dependencia: aguarda dados suficientes das fases anteriores

| Status | Tarefa | Commit |
|--------|--------|--------|
| [ ] | Pausa automatica apos 3 losses consecutivos da mesma regra | -- |
| [ ] | Peso dobrado quando 2+ regras confirmam mesma direcao | -- |
| [ ] | Reducao de tamanho em horarios com acerto historico < 55% | -- |

---

## FASE 6 -- Validacao Final (longo prazo)
Criterio de entrada: n >= 200 por regra, IC95 lower bound > 54.35%

| Status | Tarefa | Commit |
|--------|--------|--------|
| [ ] | R2 validado com n >= 200 (atual: 176, IC=[52.3%,66.6%]) | -- |
| [ ] | R4 validado com n >= 50  (atual: 35,  IC=[67%,92%] -- promissor) | -- |
| [ ] | R7 validado com n >= 50  (atual: 23,  IC=[58%,90%] -- promissor) | -- |
| [ ] | Descartar ou inverter R8 baseado em dados | -- |
| [ ] | Decisao final sobre R3 e R6 (atual: abaixo do break-even com n alto) | -- |

---

## Monitoramento Continuo

Rodar semanalmente:
  python signal_logger.py --history   # reprocessa historico
  python signal_logger.py --report    # ver metricas atualizadas

Alertas de atencao:
- Qualquer regra com acerto < 50% e n > 50 -> revisar
- Regime DEAD ou RANGING com acerto < 50% -> candidato a bloqueio
- Confluencia com acerto >= 60% e n >= 50 -> priorizar esses sinais

---

## Regras Ativas por Status

| Regra | Status        | Acerto | n    | Decisao                              |
|-------|---------------|--------|------|--------------------------------------|
| R2    | OOS validada  | 59.7%  |  176 | manter -- IC ok                      |
| R3    | OOS validada  | 53.7%  | 1188 | monitorar -- abaixo break-even       |
| R4    | Candidata     | 82.9%  |   35 | promissora -- coletar mais           |
| R5    | Candidata     | 16.7%  |    6 | inconclusiva -- coletar mais         |
| R6    | OOS validada  | 54.4%  | 1533 | monitorar -- no limite               |
| R7    | Candidata     | 78.3%  |   23 | promissora -- coletar mais           |
| R8    | Candidata     | 35.7%  |   14 | inconclusiva -- pode estar invertida |
