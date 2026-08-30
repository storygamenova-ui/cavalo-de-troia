# TODO VAMOD

Atualizado em: 2026-08-30 (sessao de evolucao — continuacao)

## Status atual

v0.0.3.7 — Proxy seguro + operacional. Garimpeiro com PIN + auto-login. VAMOD.bat (1 clique).
Validacao OOS concluida: R2 70.0%, R3 59.3%, R6 59.4%. Fase 3 signal_logger.py rodando (358 sinais, 58.9% acerto, E/op=+0.093).
Raiz do projeto organizada: scripts experimentais em archive/, docs de sessao em docs/.

## Concluido nesta sessao (2026-08-30 continuacao)

- [x] Fix String(price): crash "split is not a function" no drawVerticalVolume (v0.0.3.7).
- [x] Cleanup localStorage['data'] legado na inicializacao de Sign() — evita QuotaExceededError.
- [x] Atualizar tag ?v= no HTML para 0.0.3.7 — forca recarga do JS em browsers com cache antigo.
- [x] Arquivar 18 scripts experimentais (binomo_*.py, analyze_*.py, garimpo_poc/timeframes/etc.) em archive/scripts_experimentais/.
- [x] Mover documentos de sessao (SESSAO_*.md, roadmap_institucional.md, manual_institucional_order_flow.md) para docs/.

## Concluido anteriormente

- [x] Reativar proxy Binomo e migrar credenciais para .env.
- [x] Restringir HTTP/WS a 127.0.0.1, bloquear .env no servidor HTTP.
- [x] Tela de PIN no Garimpeiro + auto-login sessionStorage + VAMOD.bat.
- [x] Fix created_at -> provider_time (v0.0.3.4).
- [x] Fix footprint 4 bugs (v0.0.3.5).
- [x] Fix auditoria 8 bugs JS (v0.0.3.6): open[] conflito, hora <10h, priceCounts, lineWidth, etc.
- [x] garimpo_out_of_sample.py — validacao OOS 66/34 com regras congeladas.
- [x] signal_logger.py — Fase 3 log hipotetico ao vivo.
- [x] fase1_report.py + investigate_clock.py — qualidade do feed confirmada.

## Proxima sessao

- [ ] Continuar coletando ticks (meta: 30+ dias / 400.000+ ticks) para ampliar n OOS.
- [ ] Rodar `python signal_logger.py --report` periodicamente para acompanhar acerto ao vivo.
- [ ] Criar testes de contrato para HTTP, WebSocket, parser e logger.
- [ ] Publicar tag v0.3.0.
- [ ] Rotacionar credenciais que foram expostas em historico de conversa/terminal.

## Criterios de liberacao

- [ ] Nenhum segredo no Git ou nos logs.
- [x] .env retorna 404 pelo HTTP.
- [x] Proxy autentica e recebe ticks.
- [x] Amostra estatistica definida e separada (OOS 34% congelado).
- [x] Sinais validados out-of-sample com taxa > 54.35% (R2, R3, R6).
- [ ] Testes de contrato HTTP/WS/parser passando.
- [ ] Paper trading com signal_logger.py por 30+ dias antes de qualquer operacao real.