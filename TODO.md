# TODO VAMOD

Atualizado em: 2026-11-12 (sessao de precisao decimal — Z-CRYPTO IDX)

## Status atual

v0.0.5.8 — Dashboard operacional com Z-CRYPTO IDX. Profile/footprint visíveis.
Taxa ao vivo exibida com precisão decimal completa.

## Concluido nesta sessao (2026-11-12)

- [x] Fix Z-CRYPTO IDX sem barras: sempre adicionar tick ao array (remover condição close !== prev).
- [x] Fix profile invisível: implementar bucket aggregation adaptativo (~20 níveis por amplitude).
- [x] Fix 72 velas iniciais sem tick[]: inicializar cada vela com tick:[] único.
- [x] Fix CSS @import validation error: mover @import para o topo do stylesheet.
- [x] Fix precisão decimal na seta grande: trocar i===1 por i===0 (vela atual, tempo real).
- [x] Fix taxa congelada: usar data[0].tick[0].close (tick mais recente por unshift).
- [x] Fix taxa com zeros à direita: usar parseFloat(toPrecision(13)).toString() — sem padding.
- [x] Fix profile com apenas 8 casas decimais: eliminar todos os slice(obrez, 12) — agora slice(obrez).
- [x] Fix bucket keys com zeros extras: trocar toFixed(10) por parseFloat(toPrecision(13)).toString().
- [x] Adicionar logs de debug de precisão no Python (DEBUG RAW JSON, PARSED) e JS ([Tick Binomo]).
- [x] Investigar precisão real da Binomo: JSON envia 8-9 casas, interface exibe até 10 via interpolação.

## Concluido anteriormente

- [x] Fix String(price): crash "split is not a function" no drawVerticalVolume (v0.0.3.7).
- [x] Cleanup localStorage['data'] legado na inicializacao de Sign() — evita QuotaExceededError.
- [x] Reativar proxy Binomo e migrar credenciais para .env.
- [x] Restringir HTTP/WS a 127.0.0.1, bloquear .env no servidor HTTP.
- [x] Tela de PIN no Garimpeiro + auto-login sessionStorage + VAMOD.bat.
- [x] Fix created_at -> provider_time (v0.0.3.4).
- [x] Fix footprint 4 bugs (v0.0.3.5).
- [x] Fix auditoria 8 bugs JS (v0.0.3.6).
- [x] garimpo_out_of_sample.py — validacao OOS 66/34 com regras congeladas.
- [x] signal_logger.py — Fase 3 log hipotetico ao vivo.
- [x] Arquivar scripts experimentais em archive/scripts_experimentais/.

## Proxima sessao

- [ ] Verificar se profile lateral esquerdo (drawVerticalVolume) também exibe precisão completa.
- [ ] Verificar painel Odinak com preços de 9+ decimais — layout pode ficar largo.
- [ ] Continuar coletando ticks (meta: 30+ dias / 400.000+ ticks).
- [ ] Rodar `python signal_logger.py --report` periodicamente.
- [ ] Criar testes de contrato para HTTP, WebSocket, parser e logger.
- [ ] Publicar tag v0.3.0.
- [ ] Rotacionar credenciais expostas no histórico de conversa/terminal.

## Criterios de liberacao

- [ ] Nenhum segredo no Git ou nos logs.
- [x] .env retorna 404 pelo HTTP.
- [x] Proxy autentica e recebe ticks.
- [x] Amostra estatistica definida e separada (OOS 34% congelado).
- [x] Sinais validados out-of-sample com taxa > 54.35% (R2, R3, R6).
- [ ] Testes de contrato HTTP/WS/parser passando.
- [ ] Paper trading com signal_logger.py por 30+ dias antes de qualquer operacao real.

## Notas técnicas — Precisão decimal Z-CRYPTO IDX

A Binomo envia `"precision": 10` no metadado mas os valores reais do campo `rate` variam:
- 38% dos ticks: 8 casas decimais (ex: `641.86728014`)
- 59% dos ticks: 9 casas decimais (ex: `641.867280125`)
- 3% dos ticks: 7 casas decimais

A interface da Binomo exibe 10 casas via interpolação — não são dados reais extras.
O VAMOD exibe os dígitos reais sem padding (8 ou 9 casas conforme o tick).
