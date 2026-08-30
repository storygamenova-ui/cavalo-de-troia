# TODO VAMOD

Atualizado em: 2026-08-30 (sessao de evolucao completa)

## Status atual

Proxy seguro e operacional. Garimpeiro v0.0.3.4 com tela de PIN + auto-login por sessionStorage + VAMOD.bat (1 clique para iniciar tudo). Validacao out-of-sample concluida: 3 sinais validados (R2, R3, R6). Fase 3 implementada com signal_logger.py (358 sinais historicos, acerto 58.9%, E/op=+0.093). Fix de timing: created_at substituido por provider_time no JS.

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
- [x] Criar garimpo_out_of_sample.py — validacao OOS com divisao cronologica 66/34 e regras congeladas.
- [x] Validar 7 sinais OOS: R2 (70.0%), R3 (59.3%), R6 (59.4%) aprovados; 4 inconclusivos por n<20.
- [x] Criar signal_logger.py — Fase 3: log hipotetico ao vivo (358 sinais, acerto 58.9%, E/op=+0.093).
- [x] Auto-login por sessionStorage no Garimpeiro (digita PIN 1x, F5 entra direto).
- [x] Criar VAMOD.bat — 1 clique inicia servidor + abre Garimpeiro no navegador.

## Proxima sessao

- [ ] Continuar coletando ticks (meta: 30+ dias / 400.000+ ticks) para ampliar n OOS.
- [ ] Rodar `python signal_logger.py --report` periodicamente para acompanhar acerto ao vivo.
- [ ] Criar testes de contrato para HTTP, WebSocket, parser e logger.
- [ ] Publicar tag v0.3.0.
- [ ] Rotacionar credenciais que foram expostas em historico de conversa/terminal.
- [ ] Arquivar scripts experimentais antigos em `archive/` (binomo_*.py, capture_*.py).

## Criterios de liberacao

- [ ] Nenhum segredo no Git ou nos logs.
- [x] `.env` retorna `404` pelo HTTP.
- [x] Proxy autentica e recebe ticks.
- [x] Amostra estatistica definida e separada (OOS 34% congelado).
- [x] Sinais validados out-of-sample com taxa > 54.35% (R2, R3, R6).
- [ ] Testes de contrato HTTP/WS/parser passando.
- [ ] Paper trading com signal_logger.py por 30+ dias antes de qualquer operacao real.