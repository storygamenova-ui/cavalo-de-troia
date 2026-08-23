# Relatorio de Auditoria VAMOD

Data: 2026-08-23
Versao de referencia: v0.2.0
Escopo: proxy local, interfaces HTML, motor JavaScript, ambiente Python e scripts auxiliares.

## Resumo executivo

O caminho principal do VAMOD esta operacional: o proxy inicia, a interface e o motor legado carregam, a autenticacao pelo `.env` foi validada e o proxy recebe ticks reais do ativo `Z-CRY/IDX`.

## Estado apos correcoes

- O servidor HTTP agora bloqueia `.env`, scripts Python e arquivos fora da lista publica.
- HTTP e WebSocket agora escutam somente em `127.0.0.1`.
- Credenciais antigas foram removidas dos scripts auxiliares e da documentacao.
- Acesso ao WebSocket continua protegido pelo limite ao localhost; uma autenticacao de sessao adicional permanece recomendada para uso fora desta maquina.

A auditoria encontrou riscos importantes de seguranca e manutencao fora do fluxo visual principal. O mais urgente e que o servidor HTTP atual entrega o arquivo `.env` por HTTP. Tambem existem credenciais antigas embutidas em scripts e o WebSocket local nao possui uma camada propria de autenticacao.

## Verificacoes executadas

| Verificacao | Resultado |
|---|---|
| Compilacao de 25 arquivos Python fora da venv | OK, 0 falhas |
| Sintaxe do `js/javas_MOD_vanilla.js` | OK |
| Diagnosticos do JavaScript | Nenhum erro encontrado |
| `pip check` na venv | OK |
| `websockets` | 15.0.1 |
| `python-dotenv` | Importacao OK |
| HTML do indicador legado | HTTP 200 |
| JavaScript versionado | HTTP 200 |
| Autenticacao upstream Binomo | OK durante o teste |
| Autenticacao pelo proxy usando `.env` | OK durante o teste |
| Portas locais | 8888 e 8889 ouvindo |

## Pontos positivos

- O proxy usa `additional_headers`, compativel com `websockets` 15.
- As credenciais do caminho ativo sao carregadas por `.env`.
- O `.gitignore` impede o versionamento de `.env`.
- O indicador legado foi adaptado para usar `ws://localhost:8889/ws`.
- O servidor trata query strings, permitindo cache-busting do JavaScript.
- O fluxo de autenticacao so envia `auth_ok` depois do handshake upstream.
- O projeto possui `.env.example` e `requirements.txt`.

## Achados por severidade

### Critico: `.env` acessivel pelo servidor HTTP

Evidencia: uma requisicao para `http://127.0.0.1:8888/.env` retornou HTTP 200.

Impacto: qualquer processo ou usuario com acesso a essa porta pode obter credenciais da Binomo e outras configuracoes locais.

Correcao recomendada: bloquear arquivos ocultos e extensoes sensiveis no servidor HTTP, especialmente `.env`, `.git`, `.py` de configuracao e arquivos de credenciais. Tambem e recomendado escutar somente em `127.0.0.1`.

### Critico: credenciais antigas em scripts auxiliares

Evidencia: foram encontradas 38 linhas com padroes de credenciais em 15 arquivos fora da venv. Ha scripts de coleta, testes e documentacao com valores antigos.

Impacto: risco de vazamento no Git, uso acidental de sessao expirada e dificuldade para saber qual fluxo e oficial.

Correcao recomendada: revogar tokens expostos, substituir valores por variaveis de ambiente e remover ou arquivar scripts experimentais que nao fazem parte do caminho ativo.

### Alto: WebSocket local sem autenticacao propria

Evidencia: qualquer cliente que alcance a porta 8889 pode abrir um WebSocket e solicitar o uso das credenciais do `.env` por meio de credenciais vazias.

Impacto: outro processo local ou dispositivo na rede pode consumir a sessao Binomo ou acompanhar o fluxo de dados.

Correcao recomendada: vincular o listener a `127.0.0.1` e usar um segredo de sessao local, gerado no startup ou armazenado no `.env`, para autorizar clientes.

### Alto: servidor HTTP sem validacao de caminho e sem lista de arquivos permitidos

Evidencia: o caminho recebido e concatenado ao `BASE_DIR` e qualquer arquivo existente pode ser servido.

Impacto: alem do `.env`, arquivos Python, bancos locais ou configuracoes podem ficar acessiveis.

Correcao recomendada: usar uma lista de extensoes/arquivos publicos permitidos, normalizar o caminho com `resolve()` e rejeitar qualquer caminho fora da raiz publica.

### Medio: `localStorage` pode manter tokens no navegador

Evidencia: a interface proxy salva `vamod_token` e `vamod_device` quando o modo manual e usado.

Impacto: extensoes, perfis compartilhados ou qualquer script executado na mesma origem podem ler a sessao.

Correcao recomendada: priorizar o modo `.env`, remover o armazenamento persistente manual ou oferecer somente armazenamento em memoria durante a aba atual.

### Medio: dependencias de scripts auxiliares nao estao centralizadas

Evidencia: `requirements.txt` cobre o caminho ativo, mas scripts auxiliares usam bibliotecas adicionais como Selenium, webdriver-manager, requests e aiohttp.

Impacto: uma instalacao limpa pode falhar ao executar esses scripts.

Correcao recomendada: separar dependencias do caminho ativo das dependencias experimentais ou declarar todas em arquivos de requirements distintos.

### Medio: scripts auxiliares possuem incompatibilidades potenciais

Evidencia: alguns auxiliares usam `extra_headers`, enquanto `websockets 15` usa `additional_headers`.

Impacto: testes antigos podem falhar mesmo que o proxy principal funcione.

Correcao recomendada: atualizar os auxiliares usados ou marcar scripts nao suportados como arquivados.

## Limites da auditoria

- Nao foram executados coletores experimentais que acessam varios brokers.
- Nao foram executados scripts que possam abrir operacoes financeiras.
- A autenticacao Binomo foi testada, mas a disponibilidade do servico pode mudar com a expiracao da sessao.
- Nao ha testes unitarios formais cobrindo o parser de mensagens e o calculo do indicador.

## Plano recomendado

1. Corrigir imediatamente a exposicao de `.env` e limitar o servidor a `127.0.0.1`.
2. Revogar tokens que apareceram em codigo, documentacao, terminal ou historico.
3. Remover credenciais hardcoded dos scripts auxiliares.
4. Adicionar testes de contrato para HTTP, WebSocket, autenticacao e recebimento de ticks.
5. Separar o caminho oficial dos experimentos e publicar uma nova versao apos as correcoes.

## Conclusao

O caminho principal esta funcional para uso local, mas ainda nao deve ser tratado como seguro para rede ou distribuicao. A prioridade tecnica e bloquear imediatamente o acesso HTTP ao `.env`, restringir os listeners ao localhost e limpar credenciais antigas antes da proxima publicacao.
