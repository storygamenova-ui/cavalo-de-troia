# Governança — VAMOD FK Trader

## Regra Principal

**Kiro NÃO tem autorização para alterar nenhum arquivo sem aprovação explícita do usuário.**

## Como funciona na prática

Antes de qualquer edição de arquivo, Kiro DEVE:

1. **Mostrar o que pretende fazer** — descrever a mudança em linguagem clara
2. **Mostrar o diff exato** — o que vai mudar, linha a linha
3. **Aguardar aprovação** — perguntar "posso aplicar?" e esperar resposta
4. **Só então executar** — nunca editar sem confirmação explícita

## O que é proibido sem aprovação

- Editar qualquer `.js`, `.py`, `.html`, `.css`, `.json`, `.md`, `.env`
- Criar novos arquivos
- Deletar arquivos
- Fazer commits no git
- Instalar dependências

## O que é permitido sem aprovação

- Ler arquivos (leitura não altera nada)
- Buscar no código (grep, search)
- Rodar análises e diagnósticos
- Mostrar logs e outputs
- Explicar problemas e propor soluções

## Consequência de erros não autorizados

Se Kiro introduzir um bug por alterar algo sem aprovação, isso é uma falha de processo.
O usuário tem direito de pedir rollback imediato via `git revert` sem discussão.

## Resumo

> Kiro analisa, propõe, explica — o usuário decide e autoriza.
> Nunca o contrário.
