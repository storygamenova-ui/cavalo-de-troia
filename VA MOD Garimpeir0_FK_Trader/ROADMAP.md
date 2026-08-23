# Roadmap VAMOD CryptoIDX

## Visao
Construir um laboratorio confiavel para estudar o comportamento do CryptoIDX da Binomo com dados observaveis, metricas reproduziveis e paper trading. O objetivo nao e prometer lucro, mas verificar se existe alguma vantagem estatistica liquida apos payout, latencia e erros de execucao.

## Status atual

Fases 0 e 1 estao parcialmente concluidas. O proxy esta funcional, a coleta sanitizada esta implementada e a Fita de Ticks descritiva foi adicionada. Ainda nao existe evidencia de vantagem estatistica.

## Fase 0 - Fundacao e seguranca

Status: parcialmente concluida, com os riscos criticos do servidor corrigidos.

- Manter credenciais somente em `.env`.
- Bloquear `.env`, scripts e arquivos sensiveis no HTTP.
- Escutar somente em `127.0.0.1`.
- Rotacionar credenciais que foram expostas anteriormente.
- Manter logs sem token, cookie ou senha.
- Publicar somente codigo, `.env.example` e documentacao.

Criterio de conclusao: auditoria HTTP/WS sem exposicao sensivel e `git check-ignore .env` confirmado.

## Fase 1 - Qualidade do feed

Status: iniciada, com amostra inicial de 5.888 ticks.

- Coletar `rate`, `bid`, `ask`, `created_at`, `provider_time`, `precision` e `repeat`.
- Medir atraso entre `provider_time`, `created_at` e recebimento local.
- Detectar gaps, duplicatas, mensagens fora de ordem e reconexoes.
- Medir frequencia de ticks por minuto e por sessao.
- Confirmar se o ativo e OTC/sintetico ou se possui referencia publica comparavel.

Criterio de conclusao: relatorio de qualidade com amostra minima de 1.000 ticks e timestamps validos.

## Fase 2 - Motor de metricas

Status: iniciada com metricas descritivas e Fita de Ticks.

- Calcular Tick Pressure, sem chamar de volume real.
- Calcular persistencia direcional.
- Medir amplitude e aceleracao dos ticks.
- Calcular volatilidade realizada dos retornos.
- Medir spread absoluto e relativo.
- Classificar regimes: tendencia, congestao, compressao e expansao.
- Marcar rejeicoes e reversoes curtas.

Criterio de conclusao: cada metrica tem definicao, formula, unidade, janela e teste com dados conhecidos.

## Fase 3 - Sinais hipoteticos

- Definir condicoes de entrada somente para estudo.
- Registrar horario, ativo, direcao hipotetica, expiracao, payout e motivo.
- Registrar tambem sinais descartados.
- Evitar look-ahead e usar somente dados disponiveis no instante do sinal.
- Nao enviar ordens automaticamente nesta fase.

Criterio de conclusao: dataset de sinais reproduzivel, com regra congelada antes do teste fora da amostra.

## Fase 4 - Estatistica e robustez

- Separar desenvolvimento, validacao e teste fora da amostra.
- Usar walk-forward.
- Avaliar por horario, dia e regime.
- Calcular expectativa liquida com payout observado.
- Para payout de 84%, break-even teorico: 54,35% de acerto.
- Medir intervalo de confianca e sensibilidade a pequenas mudancas.
- Verificar overfitting, data snooping e multiplas comparacoes.

Criterio de conclusao: resultado fora da amostra com margem sobre 54,35%, estabilidade por regime e amostra suficiente.

## Fase 5 - Paper trading

- Executar sinais apenas em simulacao.
- Medir latencia entre sinal e cotacao observada.
- Registrar divergencia entre preco observado e preco de referencia.
- Testar quedas, reconexoes, payout alterado e sessao expirada.
- Definir limites diarios e kill switch operacional.

Criterio de conclusao: periodo continuo de paper trading sem falhas criticas e com expectativa liquida documentada.

## Fase 6 - Revisao operacional

- Revisar dependencias e scripts experimentais.
- Separar caminho oficial de coletores antigos.
- Criar testes de contrato para HTTP, WS, parser e logger.
- Atualizar auditoria e versionar uma nova release.
- Operacao real somente apos revisao independente e autorizacao consciente do risco.

## Regras de interpretacao

- Tick nao e volume negociado.
- Bid/ask do feed nao e Level 2 completo.
- Nao inferir intencao institucional sem dados apropriados.
- Nenhum backtest garante resultado futuro.
- Resultado positivo curto pode ser variancia.
- A corretora pode alterar feed, payout, regras ou disponibilidade.
