# Plano Sistema Vencedor VAMOD

Baseado em analise continua dos sinais do Z-CRYPTO IDX.
Ultima atualizacao: 2026-11-19 -- numeros refeitos apos a correcao de duplicatas
Config atual: `rules_version=bf5a4177`. A janela forward esta em **n=0** (nenhum
sinal ao vivo resolvido com a config atual).

> **Correcao de 2026-11-19 -- leia antes de qualquer numero antigo.** Cada
> reinicio do logger reprocessava o tick log inteiro e regravava os mesmos
> sinais. O arquivo tinha 8.822 linhas para **2.625 signal_id unicos**: o
> `--report` contava cada copia como uma operacao independente, inflando n em
> ~3,4x e estreitando o IC. O que este documento chamava de "8.615 resolvidos"
> era o mesmo conjunto contado varias vezes.
>
> Correcoes aplicadas em `signal_logger.py`:
> - `carregar_sinais()` colapsa duplicatas por `signal_id` (ultima linha vence);
>   `--report` e `--saude` usam essa leitura.
> - Sinal agora carrega `replay: true|false`; `run()` marca replay quando o
>   `provider_time` do tick e anterior ao inicio da execucao (>300s).
> - FORWARD exige `replay is False`. Sinais antigos (sem o campo) nunca contam
>   como forward.
> - Reinicio nao regrava `signal_id` ja presente no log.
>
> Os 21 sinais `bf5a4177` que apareciam como "forward n=334" eram **replay dos
> ticks de 23/08** (16:21-17:11), nao coleta ao vivo -- e por isso sairam do
> bloco forward.

---

## Estado atual das regras (n=2.583 resolvidos unicos, todos in-sample)

| Regra | Status | Acerto | IC95%           | n    | PnL/op | OOS declarado | dif   | Filtros ativos                          |
|-------|--------|--------|-----------------|------|--------|---------------|-------|-----------------------------------------|
| R2    | [IS]   | 61.8%  | [53.0%, 69.9%]  |  123 | +0.137 | 70.0%         | -8.2  | horario {0,1,2,16,17,18,22}             |
| R3    | [IS]   | 53.6%  | [50.0%, 57.2%]  |  754 | -0.013 | 59.3%         | -5.7  | horario + regime==NORMAL                |
| R4    | [X]    | 46.4%  | [34.0%, 59.3%]  |   56 | -0.146 | --            | --    | DESCARTADA                              |
| R5    | [X]    | 45.8%  | [27.9%, 64.9%]  |   24 | -0.157 | --            | --    | DESCARTADA -- edge negativo confirmado  |
| R6    | [IS]   | 53.0%  | [49.9%, 56.1%]  |  991 | -0.024 | 59.4%         | -6.4  | horario                                 |
| R7    | [IS]   | 67.9%  | [54.5%, 78.9%]  |   53 | +0.250 | 71.6%         | -3.7  | horario + bloquear 16h UTC              |
| R8    | [IS]   | 48.1%  | [43.9%, 52.3%]  |  540 | -0.116 | --            | --    | invertida (continuacao) -- sem edge     |
| R9    | [IS]   | 64.3%  | [49.2%, 77.0%]  |   42 | +0.183 | 66.7%         | -2.4  | alta atividade de ticks, lag+2          |

Nenhuma regra cumpre o criterio da Fase 6 (n>=200 **e** IC lower > 54.35%):
R2/R7/R9 tem acerto bom mas amostra pequena; R3/R6 tem amostra grande e acerto
abaixo do break-even. O total do sistema e **52.9% (n=2.583, IC=[50.9%, 54.8%],
PnL/op=-0.027)** -- negativo. Os numeros anteriores (R6 55.8% com n=3.455,
R3 58.2% com n=1.473) eram artefato das duplicatas e nao se sustentam.

**Como ler Status e dif.** `[IS]` = in-sample (nenhuma regra e forward ainda;
`[C]` = forward em coleta, `[F]` = forward com n>=200). `OOS declarado` e uma
constante gravada em cada sinal (`RULE_DECLARED` no `signal_logger.py`), vinda
do teste original com amostra pequena -- **nao** e medida no log. `dif` e o
acerto medido menos essa constante: em todas as regras o realizado ficou
abaixo do declarado (R2 perdeu 8,2 p.p.).

O rotulo `[V]` desta tabela vinha de `validated_oos`, lido do **primeiro**
registro da regra no arquivo -- nao do conjunto. Por isso R9 saia `[V]` e
R2/R3/R6/R7 saiam `[C]` sem que houvesse diferenca de validacao entre elas.
O campo nao e mais gravado em sinais novos e o `--report` calcula o status a
partir dos dados.

**Sistema total (com R5):** 55.0% IC=[53.9%, 56.0%] PnL/op=+0.0115 -- PnL acumulado +98.92 unidades
**Sistema total (sem R5):** 55.0% IC=[54.0%, 56.1%] PnL/op=+0.0126
**Confluencia:** 52.7% (n=357, IC=[47.5%, 57.8%], PnL/op=-0.031) vs solo 55.1% (n=8.258, +0.013)
-- INVERTEU: confluencia hoje rende menos que operar sozinho.

---

## FASE 1 -- Filtro de Horario [CONCLUIDA]

| Status | Tarefa | Commit |
|--------|--------|--------|
| [x] | ALLOWED_HOURS = {0,1,2,16,17,18,22} UTC | 0d7d7cb |
| [x] | HOUR_FILTER_ON para ligar/desligar | 0d7d7cb |
| [x] | Log de startup mostrando estado | 0d7d7cb |
| [x] | Validado: horarios bons=56.0% (n=7.563) vs ruins=47.8% (n=1.052) | -- |
| [ ] | Limpar do log os 1.052 resolvidos (12,2%) emitidos fora da janela | -- |

---

## FASE 2 -- Classificador de Regime [CONCLUIDA]

| Status | Tarefa | Commit |
|--------|--------|--------|
| [x] | classify_regime() TRENDING/RANGING/VOLATILE/DEAD/NORMAL | 78cabfe |
| [x] | Campo "regime" em cada sinal gravado | 78cabfe |
| [x] | Secao REGIME no --report | 78cabfe |
| [x] | NORMAL=55.8% (n=6.549) vs UNKNOWN=52.6% (n=1.895) -- regime importa | -- |
| [x] | R3 filtrada para regime NORMAL (58.2% vs 56.0% geral) | 5814ea0 |
| [ ] | Apos 100+ sinais RANGING/VOLATILE: decidir filtrar (hoje 52.4% n=103 e 40.7% n=54) | -- |

O bloco UNKNOWN do relatorio mistura sinais antigos que nao tinham o campo
`regime`; so 51 resolvidos tem `regime=="UNKNOWN"` de fato.

---

## FASE 3 -- R8 Delta Confirmacao [EM ANDAMENTO]

| Status | Tarefa | Commit |
|--------|--------|--------|
| [x] | buy_ticks/sell_ticks no CandleBuffer | 5184617 |
| [x] | R8 implementada como divergencia (reversao) | 5184617 |
| [x] | Dados confirmaram: divergencia nao tem edge (47.1% n=85) | -- |
| [x] | R8 invertida para confirmacao (continuacao) | cc1b70d |
| [x] | Placar atual: 47.8% (n=1.734, IC=[45.4%, 50.1%], PnL/op=-0.121) | -- |
| [x] | Recorte pos-validacao (out+nov, replay de ago excluido): 61.9% n=84 IC=[51.2%, 71.6%] -- IC lower < 54.35%, nao cumpre o criterio | -- |
| [ ] | Decidir com a janela forward: o log nao separa antes/depois da inversao | -- |

O n=1.734 mistura os dois sentidos da regra, porque nenhum campo registra
quando a inversao entrou. Para decidir descarte ou manutencao, contar apenas
sinais com `rules_version=338408f4`.

---

## FASE 4 -- Confluencia de Regras [EM ANDAMENTO]

| Status | Tarefa | Commit |
|--------|--------|--------|
| [x] | Campo concurrent_rules em cada sinal | 9a5e9d1 |
| [x] | Secao CONFLUENCIA no --report | 9a5e9d1 |
| [x] | Destaque *** CONFLUENCIA *** no terminal ao vivo | 42add79 |
| [x] | Amostra atingida: confluencia=52.7% (n=357) vs solo=55.1% (n=8.258) | -- |
| [x] | Recorte NORMAL: 53.2% (n=331, IC=[47.8%, 58.5%]) -- tambem abaixo do solo | -- |
| [X] | Peso dobrado descartado: confluencia nao supera operar sozinho | -- |

Os 62.8% (n=191) que este plano trazia eram anteriores ao ajuste de duplicata
R9+R9 (commit f64a05f) e nao se sustentaram quando a amostra cresceu.

---

## FASE 5 -- Gestao de Risco [EM ANDAMENTO]

Dependencia: Fase 4 decidida (confluencia nao confirmou edge -- rever escopo)

| Status | Tarefa | Commit |
|--------|--------|--------|
| [x] | Pausa automatica apos 3 losses consecutivos da mesma regra | -- |
| [X] | Reducao de tamanho em horarios ruins -- nao aplicavel: o logger so registra sinais hipoteticos, nao existe stake/sizing no codigo | -- |
| [X] | Peso dobrado quando 2+ regras confirmam mesma direcao -- sem base estatistica | -- |
| [ ] | Reavaliar a pausa quando a janela forward tiver n>=100 com ela ativa | -- |

### Como a pausa funciona

`PAUSE_AFTER_LOSSES = 3`, `PAUSE_CANDLES = 30` (candles do proprio TF da regra:
30s = 15min, M1 = 30min, M2 = 1h). O contador e por regra, alimentado na
resolucao do sinal: vitoria zera, TIE e EXPIRADO nao contam, loss decisivo
(`pnl = -1.0`) soma. No 3o seguido, `_is_paused()` bloqueia a regra ate o candle
`resolved_cid + 30` e o logger imprime `[PAUSA]`; ao expirar, a sequencia zera e
a regra volta a emitir.

Limitacao: o estado vive so em memoria. Reiniciar o `signal_logger.py` zera
sequencia e pausa -- os 3 losses precisam ser reconhecidos na mesma execucao.
A config entra no hash de `rules_version` (`pause=3:30`), entao ligar/desligar a
pausa abre janela forward nova.

---

## FASE 6 -- Validacao Final [EM ANDAMENTO]

Criterio: n >= 200 por regra, IC95 lower bound > 54.35% (break-even com payout 84%).
Todos os numeros abaixo sao in-sample: o criterio confirma "vale coletar
forward", nao "edge provado".

| Status | Tarefa | Commit |
|--------|--------|--------|
| [x] | R2 passa o criterio (61.8%, IC lower=56.3%, n=304) | -- |
| [x] | R6 passa o criterio (55.8%, IC lower=54.1%, n=3455) | -- |
| [x] | R7 passa o criterio (69.7%, IC lower=64.5%, n=327) | c26292a |
| [x] | R3 passa o criterio no subset NORMAL (58.2%, IC lower=55.6%, n=1.473) | -- |
| [x] | R5 descartada (41.0%, IC lower=27.1%, n=39) | ee8571d |
| [X] | R4 falhou com amostra cheia (53.0%, IC lower=47.0%, n=270) -- abaixo do break-even | -- |
| [ ] | R8 pendente: separar janela forward da inversao antes de decidir | -- |
| [ ] | Re-rodar o criterio sobre o bloco FORWARD quando houver n>=200 por regra | -- |
| [ ] | Medir o efeito da pausa por losses (Fase 5) no bloco FORWARD | -- |

---

## Otimizacoes por regra aplicadas

| Regra | Otimizacao aplicada | Impacto |
|-------|--------------------|---------|
| R3    | regime==NORMAL     | 58.2% (n=1.473) vs 56.0% (n=2.284) geral |
| R7    | bloquear 16h UTC   | remove 0% (n=8) destrutivo |
| R5    | descartada         | limpa n total, sem distorcao |
| R8    | invertida logica   | 47.8% (n=1.734) -- sem confirmacao |

---

## Alertas de monitoramento

- R4: amostra cheia (n=270) e acerto caiu para 53.0% com IC lower 47.0% -> candidata a descarte, nao a validacao
- R8: 47.8% esta abaixo de 50%, mas o n mistura antes/depois da inversao -> decidir so pela janela forward
- Confluencia: amostra atingida (n=357) e acerto abaixo do solo -> nao usar para peso dobrado
- Filtro de horario: 1.052 resolvidos (12,2%) foram emitidos fora da janela e rendem 47.8% -- puxam a media geral para baixo
- Qualquer regra com n > 100 cair abaixo de 54% -> revisar filtros
- Pausa por losses: so entra em acao em execucoes continuas (estado em memoria) e ainda nao tem medicao -- comparar acerto com/sem ela quando houver n>=100
- So tratar numero como evidencia quando vier do bloco FORWARD do --report
- Rodar diariamente: python signal_logger.py --saude (tick recente, horas cobertas hoje, n forward por regra, sequencia de losses)
- Rodar semanalmente: python signal_logger.py --history && python signal_logger.py --report
- Subir a coleta com VAMOD_Coleta.bat (servidor + logger); os ticks so entram com a pagina conectada (PIN + CONECTAR)
- Lock de coleta: headless e pagina nunca gravam juntos (`data/collector.lock`); se a pagina exibir `collector_busy`, pare o outro coletor antes
- Uma instancia do logger por vez (`data/logger.lock`); a segunda e recusada com o pid da primeira. `--report`/`--saude` sao leitura e rodam sempre
- Alternativa 24/7 sem navegador: `python vamod_server.py --headless` (grava ticks sozinho; falha com HTTP 401 quando o token do .env expira -- renovar com --token/--device-id)

---

## Legenda
- [IS] in-sample: filtros escolhidos olhando estes mesmos sinais -- nao e evidencia
- [F] forward (config atual) com n>=200 -- unico numero tratavel como resultado
- [C] forward em coleta (n<200)
- [X] descartada
- [x] tarefa concluida
- [ ] tarefa pendente
