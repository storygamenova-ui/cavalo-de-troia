# TODO VAMOD

Atualizado em: 2026-11-12 (sessao order flow visual -- CONCLUIDA)

## Status atual

v0.0.5.8 -- Dashboard operacional com Z-CRYPTO IDX.
Order flow completo: buy/sell por celula, stacked imbalances, absorcao vs agressao,
press5 ao vivo, naked POC corrigido, profile com delta por nivel, ODINAK completo.
signal_logger com 8 regras, filtro de horario, classificador de regime, confluencia.

---

## Concluido nesta sessao (2026-11-12) -- Order Flow Visual (OF-1 a OF-5)

- [x] OF-1: Buy/Sell por celula no footprint horizontal (vol verde esq, vol vermelho dir, borda delta)
- [x] OF-2: Stacked Imbalances (N consecutivos = borda laranja grossa + label "3S")
- [x] OF-3: Absorcao Real vs Agressao (ABS verde/vermelho vs AGR laranja, 10% amplitude)
- [x] OF-4: Press5 visual em tempo real (mini barra 9 segmentos abaixo do preco central)
- [x] OF-5: Naked POC Y corrigido (priceToY() a cada frame, sem distorcao com novos ticks)
- [x] Profile lateral com mesmo bucket aggregation do footprint (1 vela = displays identicos)
- [x] Labels permanentes vol + delta + preco absoluto em cada barra do profile
- [x] Delta buy/sell por nivel no profile (tick-a-tick, verde/vermelho)
- [x] ODINAK: fade por idade, badge tendencia, barra BUY/SELL, linha preco flutuante, ordenacao delta
- [x] Governanca: hook PreToolUse + steering file (aprovacao obrigatoria antes de editar)

## Concluido anteriormente (2026-11-12) -- Precisao decimal + signal_logger

- [x] Fix Z-CRYPTO IDX sem barras: sempre adicionar tick ao array
- [x] Fix profile invisivel: bucket aggregation adaptativo ~20 niveis
- [x] Fix precisao decimal na seta grande: i===0 (vela atual, tempo real)
- [x] Fix vamod_rec not defined: restaurar variavel global removida
- [x] signal_logger: R2/R3/R4/R5/R6/R7/R8 + cooldown anti-autocorrelacao + Wilson CI
- [x] signal_logger: Fase1 filtro horario (57.3% bom vs 46.7% ruim)
- [x] signal_logger: Fase2 classificador de regime (TRENDING/RANGING/NORMAL/DEAD/VOLATILE)
- [x] signal_logger: Fase3 R8 delta divergencia + buy_ticks/sell_ticks no CandleBuffer
- [x] signal_logger: Fase4 concurrent_rules (confluencia de regras)

## Concluido anteriormente (pre-2026-11-12)

- [x] Fix String(price): crash no drawVerticalVolume
- [x] Reativar proxy Binomo, migrar credenciais para .env
- [x] Tela de PIN + auto-login sessionStorage + VAMOD.bat
- [x] Fix created_at -> provider_time, fix footprint bugs, fix auditoria JS
- [x] garimpo_out_of_sample.py -- validacao OOS 66/34
- [x] Arquivar scripts experimentais em archive/

---

## Proxima sessao -- Order Flow Visual (pendente)

- [ ] OF-6: CVD por nivel no profile lateral (aguarda OF-1/OF-2 estaveis com dados reais)
- [ ] OF-3: Campo absorptionType no snapshot de backteste (signal_logger.py)

## Proxima sessao -- Estatistica (signal_logger)

- [ ] Rodar signal_logger --report semanalmente
- [ ] Apos 100+ sinais com regime: decidir quais bloquear (DEAD? RANGING?)
- [ ] Apos 50+ sinais R8: avaliar se direcao esta certa (reversao ou continuacao?)
- [ ] Apos 100+ sinais com confluencia: verificar se acerto > solo
- [ ] R2 validado com n >= 200 (atual: 176, IC=[52%,67%])
- [ ] R4 validado com n >= 50  (atual: 35,  IC=[67%,92%] -- promissor)
- [ ] R7 validado com n >= 50  (atual: 23,  IC=[58%,90%] -- promissor)
- [ ] Fase 5: gestao de risco (pausa apos 3 losses, peso dobrado em confluencia)

---

## Criterios de liberacao

- [ ] Nenhum segredo no Git ou nos logs
- [x] .env retorna 404 pelo HTTP
- [x] Proxy autentica e recebe ticks
- [x] Amostra estatistica definida e separada (OOS 34% congelado)
- [x] Sinais validados out-of-sample com taxa > 54.35% (R2, R6)
- [ ] Testes de contrato HTTP/WS/parser passando
- [ ] Paper trading com signal_logger por 30+ dias antes de operacao real

---

## Notas tecnicas -- Z-CRYPTO IDX

A Binomo envia precision:10 no metadado mas rates variam:
- 38% dos ticks: 8 casas decimais | 59%: 9 casas | 3%: 7 casas
O VAMOD exibe os digitos reais via parseFloat().toString() sem padding.

Horarios bons (UTC): 00h-02h, 16h-18h, 22h (57.3% de acerto, n=1.621)
Horarios ruins (UTC): 03h, 14h-15h, 19h-21h (46.7% de acerto, n=875)

---

## Tasks files ativos

- .kiro/tasks/odinak-melhorias.md        -- CONCLUIDO (5/5)
- .kiro/tasks/plano-sistema-vencedor.md  -- EM ANDAMENTO (Fases 1-4 feitas, 5-6 aguardam dados)
- .kiro/tasks/plano-orderflow-visual.md  -- OF-1 a OF-5 CONCLUIDOS, OF-6 futuro
