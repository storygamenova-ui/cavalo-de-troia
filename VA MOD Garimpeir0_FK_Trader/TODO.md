# TODO VAMOD

Atualizado em: 2026-08-30 (revisado apos investigacao do relogio)

## Status atual

O proxy local esta ativo, autenticado e seguro. A interface do proxy foi redesenhada com tela de login por PIN. O indicador principal (javas_MOD_vanilla.js) esta na versao 0.0.3.2 com todos os analiticos institucionais implementados. O estudo do CryptoIDX esta na fase de coleta e validacao descritiva.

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
- [x] Corrigir logica cronologica do Cumulative Delta.
- [x] Implementar Analiticos Avancados no Canvas (Divergencia, Decay, Bid/Ask VWAP, Naked POCs).
- [x] Documentar analiticos no `manual_institucional_order_flow.md`.
- [x] Implementar Imbalance Tracker (fase 1 order flow).
- [x] Implementar Value Area 70% (fase 2 order flow).
- [x] Implementar Absorcao de Extremidade / Delta Extremes (fase 3 order flow).
- [x] Iniciar coleta passiva pelo proxy.
- [x] Executar analise inicial com 5.888 ticks.
- [x] Verificar gaps, duplicatas, latencia aproximada e frequencia do feed.
- [x] Remover eval() e substituir variaveis sequenciais por arrays (javas_MOD_vanilla.js).
- [x] Substituir selection sort O(n2) por Array.sort nativo (javas_MOD_vanilla.js).
- [x] Corrigir resize listener (dois addEventListener separados).
- [x] Adicionar suporte a devicePixelRatio no canvas (HiDPI/Retina).
- [x] Extrair Menu() do loop de ticks — chamado uma unica vez na inicializacao.
- [x] Implementar backoff exponencial na reconexao WebSocket.
- [x] Adicionar indicador visual de status da conexao WS.
- [x] Adicionar autenticacao de sessao ao WebSocket (VAMOD_WS_SECRET no .env).
- [x] Adicionar tela de login por PIN ao proxy (VAMOD_APP_PIN no .env).
- [x] Substituir formulario de token Binomo por PIN local no Vamod_Proxy.html.
- [x] Testar e validar os tres cenarios de autenticacao WS (sem segredo, certo, errado).
- [x] Remover VAMOD_WS_SECRET hardcoded do javas_MOD_vanilla.js (era P0 de seguranca).
- [x] Adicionar tela de login por PIN ao Vamod_Garimpeiro_FK_trader.html (fluxo POST /api/login -> secret -> connectWebSocket).
- [x] Versao atualizada para 0.0.3.3.
- [x] Substituir created_at por provider_time no preprocessData e onmessage Binomo (v0.0.3.4).
- [x] Implementar fase1_report.py — relatorio de qualidade do feed com latencia, gaps e Tick Pressure.
- [x] Investigar dessincronismo de relogio da Binomo (investigate_clock.py).
- [x] Confirmar que created_at e timestamp sintetico — usar provider_time como referencia.
- [x] Confirmar estrutura interna do feed: 5 ticks/segundo em clusters de 200ms (sintetico).

## Proxima sessao

- [ ] Deixar o proxy coletando ticks por uma sessao longa (minimo 2h).
- [x] Medir latencia do provedor separadamente da latencia local (provider_time->received_at p50=67ms, p95=1083ms).
- [ ] Definir formalmente as metricas de Tick Pressure e persistencia.
- [ ] Criar registro de sinais hipoteticos, sem ordens reais (Fase 3 Roadmap).
- [ ] Separar dados de desenvolvimento e teste fora da amostra.
- [ ] Calcular expectativa usando o payout observado de 84%.

## Seguranca e manutencao

- [ ] Rotacionar credenciais que foram expostas em conversas, terminal ou historico.
- [ ] Criar testes de contrato para HTTP, WebSocket, parser e logger.
- [ ] Atualizar dependencias dos scripts auxiliares ou arquiva-los em `archive/`.
- [ ] Publicar alteracoes pos-v0.2.0 em nova tag (v0.3.0).

## Criterios de liberacao

- [ ] Nenhum segredo no Git ou nos logs.
- [x] `.env` retorna `404` pelo HTTP.
- [x] Proxy autentica e recebe ticks.
- [ ] Parser suporta reconexao e ativo invalido.
- [ ] Amostra estatistica definida e separada.
- [ ] Paper trading validado antes de qualquer operacao real.