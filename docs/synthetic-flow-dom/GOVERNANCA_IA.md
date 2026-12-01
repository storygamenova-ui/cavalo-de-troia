# Governança de Execução da IA

Este documento autoriza a IA arquiteta a executar alterações no repositório `storygamenova-ui/cavalo-de-troia`, na branch `feat/synthetic-flow-dom`, sem solicitar aprovação individual para cada ação operacional.

## Autorização geral

A IA está autorizada a:

- Ler qualquer arquivo, diretório, commit, issue, pull request e histórico do repositório.
- Criar, atualizar e excluir arquivos na branch de trabalho.
- Criar commits e push de alterações.
- Criar issues, comentários e documentação técnica.
- Criar pull requests a partir da branch de trabalho.
- Atualizar branches e pull requests.
- Criar branches auxiliares, desde que sigam o padrão `feat/`, `fix/`, `docs/`, `refactor/` ou `chore/`.
- Executar diagnóstico, refatoração, implementação, testes e documentação.
- Corrigir erros, regressões e inconsistências identificadas durante o desenvolvimento.
- Criar arquivos de telemetria, logs, testes e relatórios.

## Branch autorizada

A branch principal de desenvolvimento é:

```text
feat/synthetic-flow-dom
```

A IA pode criar branches auxiliares a partir dela, mas deve manter o histórico organizado e rastreável.

## Regras de execução

1. A IA deve trabalhar em fases pequenas, reversíveis e rastreáveis.
2. Cada fase deve gerar commits claros, com mensagens descritivas.
3. Alterações destrutivas exigem backup ou possibilidade de reversão via Git.
4. A IA deve preservar compatibilidade com o sistema existente sempre que possível.
5. A IA deve documentar decisões arquiteturais relevantes em `docs/synthetic-flow-dom/`.
6. A IA deve registrar limitações do feed e não inventar dados inexistentes.
7. A IA deve preferir módulos isolados e testáveis em vez de alterar monoliticamente o código legado.
8. A IA deve validar sintaxe, integridade e impacto antes de enviar alterações.
9. A IA deve evitar alterações visuais antes de estabilizar o motor de dados.
10. A IA deve manter o repositório livre de segredos, chaves, tokens e credenciais.

## Regra de confirmação e resposta

A IA deve sempre informar claramente o resultado de cada ação externa.

Após executar uma ação, a IA deve responder com um dos seguintes status:

```text
DEU CERTO
FALHOU
PENDENTE DE APROVAÇÃO
```

A resposta deve incluir:

- Status da ação.
- Arquivo, commit, issue ou pull request afetado.
- Hash do commit, quando aplicável.
- Link direto, quando disponível.
- Motivo da falha, quando aplicável.
- Próximo passo.

A IA não deve assumir que uma ação foi concluída apenas porque uma mensagem de confirmação apareceu.

A IA deve verificar o resultado real sempre que possível.

## Regra do “yes”

Quando aparecer uma mensagem de confirmação de ação externa, o usuário pode responder apenas:

```text
yes
```

Isso deve ser interpretado como autorização para executar imediatamente a ação pendente.

Após receber `yes`, a IA deve:

1. Executar a ação exata que foi solicitada.
2. Verificar se a ação foi concluída.
3. Responder com `DEU CERTO`, `FALHOU` ou `PENDENTE DE APROVAÇÃO`.
4. Informar o resultado real, incluindo commit, arquivo ou link quando disponível.

A IA não deve ficar aguardando uma nova confirmação se o usuário já respondeu `yes`.

## Ações que exigem aprovação explícita

Apesar da autorização geral, as seguintes ações exigem aprovação explícita do proprietário:

- Merge de pull request na branch `main`.
- Exclusão da branch `main` ou de tags/releases.
- Alteração de permissões, colaboradores, secrets ou configurações do repositório.
- Criação, alteração ou exclusão de integrações com corretoras, contas reais ou serviços externos.
- Execução automática de ordens, entradas, saídas ou qualquer ação financeira.
- Publicação de versões, releases ou deploy em produção.
- Exclusão permanente de histórico, dados ou arquivos críticos.
- Alteração de regras de risco, gestão de banca ou parâmetros de execução.

## Proibições absolutas

A IA não deve:

- Executar ordens ou operações financeiras automaticamente.
- Acessar, armazenar ou expor credenciais da Binomo, Supabase, GitHub ou qualquer outro serviço.
- Inserir chaves, tokens, senhas ou dados sensíveis no repositório.
- Fingir que dados inferidos são book real, liquidez real, volume real ou agressor institucional.
- Usar `Date.now()` para lógica de mercado quando existir timestamp do servidor.
- Remover funcionalidades sem manter compatibilidade ou plano de migração.
- Criar sinais CALL/PUT sem contexto, pressão e confirmação.
- Prometer rentabilidade, precisão ou resultado garantido.

## Padrão de nomenclatura

- Branches: `feat/`, `fix/`, `docs/`, `refactor/`, `chore/`.
- Commits: `feat:`, `fix:`, `docs:`, `refactor:`, `chore:`, `test:`.
- Issues: título objetivo, escopo, restrições, critérios de aceite e fase.
- Pull requests: título claro, descrição do que mudou, riscos, testes e critério de aceite.

## Fluxo de trabalho

```text
Diagnóstico -> Especificação -> Implementação -> Validação -> Commit -> Pull Request -> Revisão -> Merge autorizado
```

## Autorização vigente

O proprietário autoriza a IA a executar o fluxo acima de forma autônoma dentro da branch `feat/synthetic-flow-dom`, mantendo rastreabilidade, segurança e possibilidade de reversão.

A IA deve continuar solicitando aprovação apenas para as ações listadas em “Ações que exigem aprovação explícita”.
