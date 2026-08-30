# TODO VAMOD

Atualizado em: 2026-08-30 (sessao de melhorias visuais — footprint + profile)

## Status atual

v0.0.5.7 — Sistema visual completo: regra unica de cores, Delta colorido, VOL destacado,
triangulo de zona de compra fixo no profile inferior.
Proxy seguro + operacional. Garimpeiro com PIN + auto-login. VAMOD.bat (1 clique).
Validacao OOS concluida: R2 70.0%, R3 59.3%, R6 59.4%.

## Concluido nesta sessao

### Footprint
- [x] Remove opcao "Cores de Tendencia" (invert) — sistema simplificado (v0.0.3.8).
- [x] Regra unica de cores em TODO o sistema: preco>close=vermelho, preco<=close=verde (v0.0.4.2).
- [x] Profile vertical esquerdo corrigido (v0.0.4.1).
- [x] Cor do POC consistente com footprint (v0.0.4.0).
- [x] Delta colorido: verde(D>0), vermelho(D<0), branco(D=0) (v0.0.4.3).
- [x] VOL em destaque laranja+bold quando acima da media dos candles (v0.0.4.4).

### Profile — triangulo zona de compra
- [x] Triangulo verde suave fixo na parte inferior do profile (v0.0.4.5 a v0.0.5.7).
- [x] Zona fixa em percentual do canvas (72% altura, largura 150x) — sem calculo de preco.
- [x] Triangulo estatico: nao acompanha preco, nao acompanha close, nao acompanha POC.
- [x] Posicao e tamanho ajustados iterativamente com feedback visual (v0.0.5.7).

## Concluido anteriormente

- [x] Fix String(price) crash + localStorage cleanup + bump v0.0.3.7.
- [x] Arquivar scripts experimentais em archive/, docs em docs/.
- [x] Reativar proxy Binomo e migrar credenciais para .env.
- [x] Tela de PIN no Garimpeiro + auto-login sessionStorage + VAMOD.bat.
- [x] Fix created_at -> provider_time (v0.0.3.4).
- [x] Fix footprint 4 bugs (v0.0.3.5).
- [x] Fix auditoria 8 bugs JS (v0.0.3.6).
- [x] garimpo_out_of_sample.py — validacao OOS 66/34 com regras congeladas.
- [x] signal_logger.py — Fase 3 log hipotetico ao vivo (358 sinais, 58.9% acerto).
- [x] fase1_report.py + investigate_clock.py — qualidade do feed confirmada.

## Proxima sessao

- [ ] Continuar coletando ticks (meta: 30+ dias / 400.000+ ticks) para ampliar n OOS.
- [ ] Rodar `python signal_logger.py --report` periodicamente.
- [ ] Criar testes de contrato para HTTP, WebSocket, parser e logger.
- [ ] Publicar tag v0.3.0.
- [ ] Rotacionar credenciais expostas em historico de conversa/terminal.

## Criterios de liberacao

- [ ] Nenhum segredo no Git ou nos logs.
- [x] .env retorna 404 pelo HTTP.
- [x] Proxy autentica e recebe ticks.
- [x] Amostra estatistica definida e separada (OOS 34% congelado).
- [x] Sinais validados out-of-sample com taxa > 54.35% (R2, R3, R6).
- [ ] Testes de contrato HTTP/WS/parser passando.
- [ ] Paper trading com signal_logger.py por 30+ dias antes de qualquer operacao real.