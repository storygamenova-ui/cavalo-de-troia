# Fase 0 — Diagnóstico Técnico do Synthetic Flow DOM

## Objetivo

Este documento registra o diagnóstico inicial do fluxo de dados e renderização do sistema VA MOD Garimpeir0 FK Trader, como base para o Synthetic Flow DOM.

O objetivo não é criar book real, volume real ou agressor real. O objetivo é medir comportamento observável do preço a partir dos ticks disponíveis do ativo sintético cryptoIDX.

## Arquitetura atual

O sistema é composto por:

- Frontend em `VA MOD Garimpeir0_FK_Trader/js/javas_MOD_vanilla.js`.
- Proxy WebSocket em `VA MOD Garimpeir0_FK_Trader/vamod_server.py`.
- Interface principal em `Vamod_Volume.html`.
- Backtest em `backtest.html`, `backtest_engine.py` e arquivos JSONL.
- Logger de sinais em `signal_logger.py`.
- Persistência opcional em `supabase_save.py`.

O frontend consome ticks via proxy local:

```text
ws://localhost:8889/ws
```

O servidor proxy recebe dados da Binomo, filtra o ativo, faz deduplicação e grava a série em JSONL.

## Origem dos ticks

O servidor define:

```python
BINOMO_WS = "wss://as.binomo.com/"
```

O par de referência é:

```python
Z-CRY/IDX
```

O caminho padrão do log é:

```text
data/cryptoidx_ticks.jsonl
```

Para outros pares, os arquivos são gravados em:

```text
data/ticks/<par>.jsonl
```

## Formato do tick

O payload recebido da Binomo contém:

```json
{
  "data": [
    {
      "assets": []
    }
  ]
}
```

Cada asset contém os campos relevantes:

- `asset`
- `rate`
- `provider_time`
- `created_at`
- `repeat`
- `direction`

O servidor preserva o valor original de `rate` como string, sem conversão para float, para manter a precisão enviada pela Binomo.

## Deduplicação no servidor

O servidor já possui deduplicação:

```python
TICK_DEDUP_WINDOW = 0.7
```

A chave de deduplicação é:

```python
(provider_time, rate)
```

Isso significa que:

- Reenvios do mesmo payload dentro de 0,7s são descartados.
- Ticks legítimos repetidos com intervalo próximo de 0,9s são mantidos.
- O cache de deduplicação é limpo quando ultrapassa 64 entradas.

## Timestamp correto

O sistema já possui dois timestamps:

- `provider_time`: timestamp do provedor.
- `created_at`: timestamp de criação no servidor.

Para o Synthetic Flow DOM, a prioridade deve ser:

```text
provider_time > created_at > Date.now()
```

`Date.now()` deve ser usado apenas como fallback, nunca como fonte primária de lógica de mercado.

## Estrutura usada no frontend

O frontend consome os ticks em uma estrutura do tipo:

```js
data[i].tick[j]
```

Cada tick contém:

- `close`
- `open`
- `high`
- `low`
- `provider_time`
- `created_at`
- `repeat`
- `direction`

A função `computePriceGrid` percorre:

```js
data[i].tick[j].close
```

Isso confirma que o frontend já recebe uma série de ticks por candle.

## Render loop

O render principal é:

```js
window.main.indi
```

Ele é chamado após mudanças de configuração e após atualizações de dados.

O canvas principal é:

```js
document.getElementById('valx')
```

O contexto de desenho é:

```js
ctx = canvas.getContext('2d')
```

## Pontos de integração

O Synthetic Flow DOM deve ser integrado sem quebrar o fluxo atual.

### TickEngine

O `TickEngine` deve receber os ticks brutos e produzir métricas normalizadas.

Entrada:

```js
{
  price,
  provider_time,
  created_at,
  repeat,
  direction
}
```

Saída:

```js
{
  direction,
  run_length,
  velocity_1s,
  velocity_5s,
  velocity_15s,
  acceleration,
  exhaustion,
  regime,
  normalized_pressure
}
```

### LevelEngine

O `LevelEngine` deve consumir a saída do `TickEngine` e medir:

- Zonas de reação.
- Revisitas.
- Tempo no nível.
- Rejeição.
- Clusters.
- Quebra e defesa.

### EventEngine

O `EventEngine` deve detectar eventos como:

- Impulso.
- Exaustão.
- Rejeição.
- Reversão.
- Quebra de nível.
- Falha de continuação.

### ConfluenceEngine

O `ConfluenceEngine` deve combinar:

- Contexto.
- Pressão.
- Confirmação.

Ele não deve emitir CALL ou PUT sem as três camadas.

## Riscos identificados

### Duplicação

O servidor já reduz duplicações, mas o frontend ainda pode receber ticks repetidos em reconexões.

O `TickEngine` deve fazer deduplicação própria.

### Atraso

O uso de `Date.now()` pode distorcer janelas de tempo.

A prioridade deve ser sempre `provider_time`.

### Precisão

O `rate` chega como string e deve ser tratado com cuidado.

O motor deve normalizar para número apenas quando necessário para cálculo.

### Regime de volatilidade

Métricas absolutas não são comparáveis entre momentos de alta e baixa volatilidade.

O sistema precisa normalizar pressão, velocidade e runs pelo regime atual.

## Decisões técnicas

1. Não usar book real, pois o feed não fornece book.
2. Não usar volume real, pois o feed não fornece volume negociado.
3. Não usar tamanho de ordem real, pois o feed não fornece tamanho.
4. Não usar agressor real, pois o feed não fornece lado agressor real.
5. Usar apenas comportamento observável do preço.
6. Usar `provider_time` como fonte primária de tempo.
7. Deduplicar no frontend e no servidor.
8. Normalizar métricas por regime de volatilidade.
9. Exigir contexto, pressão e confirmação para sinal.
10. Não automatizar execução.

## Próxima fase

A Fase 1 deve implementar o `TickEngine` em:

```text
js/modules/synthetic_flow/tick_engine.js
```

Sem alterar visualmente o DOM ainda.

O `TickEngine` deve ser o primeiro módulo isolado do Synthetic Flow DOM.
