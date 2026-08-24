# TODO VAMOD

Atualizado em: 2026-08-23

## Status atual

O proxy local esta ativo e o estudo do CryptoIDX esta na fase de coleta e validacao descritiva. A Fita de Ticks funciona, mas nao representa Time & Sales de negocios executados nem volume real.

## Concluido

- [x] Reativar proxy Binomo.
- [x] Migrar credenciais do caminho ativo para `.env`.
- [x] Bloquear `.env` e scripts no servidor HTTP.
- [x] Restringir HTTP/WS a `127.0.0.1`.
- [x] Adaptar indicador legado ao proxy.
- [x] Corrigir menu, selecao de ativos e persistencia.
- [x] Adicionar acessibilidade basica ao menu.
- [x] Remover XAUUSD.
- [x] Remover credenciais hardcoded conhecidas.
- [x] Criar logger sanitizado de ticks.
- [x] Criar analisador offline de ticks.
- [x] Criar Fita de Ticks descritiva.
- [x] Corrigir contadores UP/DOWN da Fita de Ticks.
- [x] Criar auditoria tecnica e copia na raiz.
- [x] Criar release `v0.2.0` com a primeira configuracao `.env`.
- [x] Otimizar layout UI do menu e do seletor superior.
- [x] Corrigir lógica cronológica do Cumulative Delta.
- [x] Implementar Analíticos Avançados no Canvas (Divergência, Decay, Bid/Ask VWAP, Naked POCs).
- [x] Documentar analíticos no `manual_institucional_order_flow.md`.

## Proxima sessao

- [x] Iniciar coleta passiva pelo proxy.
- [x] Executar analise inicial com 5.888 ticks.
- [ ] Deixar o proxy coletando ticks por uma sessao longa.
- [x] Verificar inicialmente gaps indiretos, duplicatas, latencia aproximada e frequencia do feed.
- [ ] Medir latencia do provedor separadamente da latencia local.
- [ ] Definir formalmente as metricas de Tick Pressure e persistencia.
- [ ] Criar registro de sinais hipoteticos, sem ordens reais.
- [ ] Separar dados de desenvolvimento e teste fora da amostra.
- [ ] Calcular expectativa usando o payout observado de 84%.

## Seguranca e manutencao

- [ ] Rotacionar credenciais que foram expostas em conversas, terminal ou historico.
- [ ] Adicionar autenticacao de sessao ao WebSocket, mesmo limitado ao localhost.
- [ ] Criar testes de contrato para HTTP, WebSocket, parser e logger.
- [ ] Atualizar dependencias dos scripts auxiliares ou arquiva-los.
- [ ] Remover listeners inline restantes e melhorar semantica HTML.
- [ ] Publicar as alteracoes locais posteriores a `v0.2.0` em nova tag.

## Criterios de liberacao

- [ ] Nenhum segredo no Git ou nos logs.
- [ ] `.env` retorna `404` pelo HTTP.
- [ ] Proxy autentica e recebe ticks.
- [ ] Parser suporta reconexao e ativo invalido.
- [ ] Amostra estatistica definida e separada.
- [ ] Paper trading validado antes de qualquer operacao real.
