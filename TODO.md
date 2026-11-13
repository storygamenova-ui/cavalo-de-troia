# TODO VAMOD

Atualizado em: 2026-11-12 (sessao order flow visual)

## Status atual

v0.0.5.8 -- Dashboard operacional com Z-CRYPTO IDX.
Profile, footprint, buy/sell por celula, delta por nivel, ODINAK completo.
signal_logger com 6 regras, filtro de horario, classificador de regime, R8 delta divergencia.

---

## Concluido nesta sessao (2026-11-12) -- Order Flow Visual

- [x] Profile lateral com mesmo bucket aggregation do footprint (1 vela = displays identicos)
- [x] Labels permanentes vol + delta + preco absoluto em cada barra do profile
- [x] Delta buy/sell por nivel no profile (tick-a-tick, verde/vermelho)
- [x] OF-1: Buy/Sell por celula no footprint horizontal (vol verde esq, vol vermelho dir, borda delta)
- [x] ODINAK: fade por idade, badge tendencia, barra BUY/SELL, linha preco flutuante, ordenacao delta
- [x] Governanca: hook PreToolUse + steering file (aprovacao obrigatoria antes de editar)

## Concluido anteriormente (2026-11-12) -- Precisao decimal + signal_logger

- [x] Fix Z-CRYPTO IDX sem barras: sempre adicionar tick ao array
- [x] Fix profile invisivel: bucket aggregation adaptativo ~20 niveis
- [x] Fix 72 velas iniciais sem tick[]: inicializar com tick:[] unico
- [x] Fix CSS @import validation error
- [x] Fix precisao decimal na seta grande: i===0 (vela atual, tempo real)
- [x] Fix taxa congelada: data[0].tick[0].close
- [x] Fix profile com 8 casas: eliminar slice(obrez,12) -> slice(obrez)
- [x] Fix vamod_rec not defined: restaurar variavel global removida
- [x] signal_logger: R4/R5/R7/R8 + cooldown anti-autocorrelacao + Wilson CI
- [x] signal_logger: Fase1 filtro horario (57.3% bom vs 46.7% ruim)
- [x] signal_logger: Fase2 classificador de regime (TRENDING/RANGING/NORMAL/DEAD/VOLATILE)
- [x] signal_logger: Fase3 R8 delta divergencia + buy_ticks/sell_ticks no CandleBuffer
- [x] signal_logger: Fase4 concurrent_rules (confluencia de regras)

## Concluido anteriormente (pre-2026-11-12)

- [x] Fix String(price): crash no drawVerticalVolume
- [x] Cleanup localStorage legado
- [x] Reativar proxy Binomo, migrar credenciais para .env
- [x] Restringir HTTP/WS a 127.0.0.1
- [x] Tela de PIN + auto-login sessionStorage + VAMOD.bat
- [x] Fix created_at -> provider_time
- [x] Fix footprint 4 bugs (v0.0.3.5)
- [x] Fix auditoria 8 bugs JS (v0.0.3.6)
- [x] garimpo_out_of_sample.py -- validacao OOS 66/34
- [x] signal_logger.py -- Fase 3 log hipotetico ao vivo
- [x] Arquivar scripts experimentais em archive/

---

## Proxima sessao -- Order Flow Visual

- [ ] OF-2: Stacked Imbalances (N celulas consecutivas com imbalance)
- [ ] OF-3: Absorcao Real vs Agressao (comportamento do tick apos volume extremo)
- [ ] OF-4: Press5 visual na vela atual (pressao dos ultimos 5 ticks)
- [ ] OF-5: Correcao Naked POC Y-position (recalcular a cada frame)
- [ ] OF-6: CVD por nivel no profile lateral (Futuro)

## Proxima sessao -- Estatistica

- [ ] Rodar signal_logger --report semanalmente
- [ ] Apos 100+ sinais com regime: decidir quais bloquear
- [ ] Apos 50+ sinais R8: avaliar se direcao esta certa (reversao ou continuacao?)
- [ ] Apos 100+ sinais com confluencia: verificar se acerto > solo
- [ ] R2 validado com n >= 200 (atual: 176)
- [ ] R4 validado com n >= 50 (atual: 35, IC=[67%,92%] promissor)
- [ ] R7 validado com n >= 50 (atual: 23, IC=[58%,90%] promissor)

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
- 38% dos ticks: 8 casas decimais
- 59% dos ticks: 9 casas decimais
- 3% dos ticks: 7 casas decimais

A interface da Binomo exibe 10 casas via interpolacao -- nao sao dados reais extras.
O VAMOD exibe os digitos reais via parseFloat().toString() sem padding.

---

## Tasks files ativos

- .kiro/tasks/odinak-melhorias.md        -- CONCLUIDO (5/5 melhorias aplicadas)
- .kiro/tasks/plano-sistema-vencedor.md  -- EM ANDAMENTO (Fases 1-4 feitas, 5-6 aguardam dados)
- .kiro/tasks/plano-orderflow-visual.md  -- EM ANDAMENTO (OF-1 feito, OF-2 a OF-6 pendentes)
