# Engenharia Reversa: Conexao WebSocket com Binomo

**Data:** 22 de Agosto de 2026  
**Objetivo:** Conectar ao WebSocket da Binomo para obter dados de precos em tempo real  
**Resultado:** Sucesso total - 38 ticks coletados em 15 segundos

---

## Sumario

1. [Objetivo](#1-objetivo)
2. [Metodologia](#2-metodologia)
3. [Fase 1: Mapeamento de Endpoints](#3-fase-1-mapeamento-de-endpoints)
4. [Fase 2: Descoberta de Autenticacao](#4-fase-2-descoberta-de-autenticacao)
5. [Fase 3: Formato de Mensagens](#5-fase-3-formato-de-mensagens)
6. [Fase 4: Implementacao do Coletor](#6-fase-4-implementacao-do-coletor)
7. [Arquitetura da Solucao](#7-arquitetura-da-solucao)
8. [Referencia Rapida](#8-referencia-rapida)
9. [Aplicando em Outras Plataformas](#9-aplicando-em-outras-plataformas)
10. [Lições Aprendidas](#10-licoes-aprendidas)

---

## 1. Objetivo

Conectar ao WebSocket da Binomo (`wss://as.binomo.com/`) para obter dados de precos do par **CryptoIDX (Z-CRY/IDX)** e outros pares em tempo real, usando Python.

---

## 2. Metodologia

### Ferramentas Utilizadas

| Ferramenta | Uso |
|------------|-----|
| **Chrome DevTools** | Analise de rede, cookies, headers |
| **JavaScript (Console)** | Interceptacao de WebSocket |
| **Python + websockets** | Conexao programatica |
| **Analise de codigo-fonte** | Engenharia reversa do JS da plataforma |

### Fluxo de Trabalho

```
1. Analise do codigo-fonte (JS ofuscado)
   ↓
2. Identificacao do endpoint WebSocket
   ↓
3. Captura de autenticacao (DevTools)
   ↓
4. Descoberta do formato de mensagens
   ↓
5. Implementacao e teste
   ↓
6. Coletor funcional
```

---

## 3. Fase 1: Mapeamento de Endpoints

### 3.1 Analise do JavaScript da Plataforma

O primeiro passo foi analisar o JavaScript da plataforma Binomo para encontrar endpoints WebSocket.

**Metodo:** Baixamos o HTML da pagina e analisamos os scripts carregados.

```bash
# Baixar pagina principal
curl -o binomo.html https://binomo.com/trading

# Extrair URLs de scripts
grep -oP 'src="[^"]*\.js"' binomo.html

# Buscar por endpoints WebSocket
grep -i "wss://" binomo*.js
```

**Descoberta:** O JavaScript continha o dominio generico `platform.com` que era substituido em runtime:

```javascript
// Codigo encontrado no JS da Binomo
const WS_URL = `wss://ws.${platformDomain}/`;
const AS_URL = `wss://as.${platformDomain}/`;
```

Isso significa que os endpoints reais sao:
- `wss://ws.binomo.com/`
- `wss://as.binomo.com/`
- `wss://prediction-streams.binomo.com/`

### 3.2 Teste dos Endpoints

```python
import websockets
import asyncio

endpoints = [
    "wss://as.binomo.com/",
    "wss://ws.binomo.com/", 
    "wss://prediction-streams.binomo.com/",
]

async def test():
    for url in endpoints:
        try:
            async with websockets.connect(url) as ws:
                print(f"OK: {url}")
        except Exception as e:
            print(f"FALHOU: {url} - {e}")

asyncio.run(test())
```

**Resultado:**

| Endpoint | Status | Observacao |
|----------|--------|------------|
| `wss://as.binomo.com/` | ✅ 101 | Conexao WebSocket aceita |
| `wss://ws.binomo.com/` | ❌ 403 | Acesso negado |
| `wss://prediction-streams.binomo.com/` | ❌ DNS | Dominio nao existe |

**Conclusao:** O endpoint correto e `wss://as.binomo.com/`

---

## 4. Fase 2: Descoberta de Autenticacao

### 4.1 Analise dos Headers (DevTools)

Abrimos o Chrome DevTools e capturamos os headers da conexao WebSocket:

```
Network → Socket → as.binomo.com → Headers
```

**Headers Capturados:**

```http
GET / HTTP/1.1
Host: as.binomo.com
Origin: https://binomo.com
Upgrade: websocket
Connection: Upgrade
Sec-WebSocket-Version: 13
Sec-WebSocket-Key: zk/A/0UF8FX1FAK0Vv8/0A==
User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) ...
```

**Observacao Importante:** Nao havia `Authorization-Token` nos headers HTTP visiveis!

### 4.2 Analise dos Cookies (DevTools Application)

Fomos para `Application → Cookies → https://binomo.com`:

**Cookies Essenciais:**

| Cookie | Valor | Descricao |
|--------|-------|-----------|
| `authtoken` | `f6471683-7018-4752-ae82-da68723a5488` | Token de autenticacao |
| `device_id` | `f2b6053c283cbc85188a146f0eef8faf` | Identificador do dispositivo |
| `device_type` | `web` | Tipo de dispositivo |
| `ANON` | `A=FA17644770A58056B2D018A1FFFFFFFF` | Identificador anonimo |
| `_ga` | `GA1.1.610163330.1787427386` | Google Analytics |
| `tarLang` | `default=pt` | Idioma |

### 4.3 Mapeamento de Autenticacao

A autenticacao do WebSocket funciona via:

1. **Cookie `authtoken`** - Token principal de sessao
2. **Cookie `device_id`** - Identificador unico do dispositivo
3. **Header `Authorization-Token`** - Mesmo valor do cookie
4. **Header `Device-Id`** - Mesmo valor do cookie
5. **Header `Authorization-Version`** - Valor fixo: `2`
6. **Header `Device-Type`** - Valor fixo: `web`

### 4.4 Codigo de Autenticacao

```python
AUTH_TOKEN = "f6471683-7018-4752-ae82-da68723a5488"
DEVICE_ID = "f2b6053c283cbc85188a146f0eef8faf"

headers = {
    "Origin": "https://binomo.com",
    "Cookie": f"authtoken={AUTH_TOKEN}; device_id={DEVICE_ID}; device_type=web",
    "Authorization-Token": AUTH_TOKEN,
    "Authorization-Version": "2",
    "Device-Id": DEVICE_ID,
    "Device-Type": "web",
}
```

---

## 5. Fase 3: Formato de Mensagens

### 5.1 Analise do Codigo-Fonte

Voltamos ao JavaScript da plataforma para entender o formato das mensagens:

```javascript
// Encontrado no JS da Binomo (linhas 1474-1476)
if (currentPlatform === 'Binomo') {
    websocket.send('subscribe:' + pairName);
}
```

**Descoberta Chave:** O formato e **texto puro**, NAO JSON!

- Subscribe: `subscribe:Z-CRY/IDX`
- NAO: `{"subscribe": "Z-CRY/IDX"}`

### 5.2 Formato da Resposta

Analisamos o tratamento de mensagens recebidas:

```javascript
// Encontrado no JS (linhas 1484-1510)
websocket.onmessage = function (event) {
    let parsed = JSON.parse(event.data);
    
    if (currentPlatform === 'Binomo') {
        if (parsed.data[0].assets && parsed.data[0].assets[0].created_at) {
            let timer_temp = parsed.data[0].assets[0].created_at;
            let kotirovka = parsed.data[0].assets[0].rate;
            // ...
        }
    }
};
```

**Estrutura da Resposta:**

```json
{
    "data": [{
        "assets": [{
            "rate": 641.86739001,
            "bid": 641.86739,
            "ask": 641.86739002,
            "created_at": "2026-08-22T22:50:43.000000Z",
            "precision": 10,
            "ric": "Z-CRY/IDX"
        }],
        "ac": "Z-CRY/IDX"
    }]
}
```

### 5.3 Tabela de Formatos

| Operacao | Mensagem | Formato |
|----------|----------|---------|
| Subscribe | `subscribe:PAR` | Texto puro |
| Unsubscribe | `unsubscribe:PAR` | Texto puro (inferido) |
| Resposta | JSON | `{data: [{assets: [...]}]}` |

### 5.4 Pares Disponiveis

```python
BINOMO_PAIRS = [
    # Crypto
    "Z-CRY/IDX",    # CryptoIDX
    "BTCUSD",       # Bitcoin
    "ETHUSD",       # Ethereum
    
    # Forex
    "EURUSD", "GBPUSD", "USDJPY", "AUDUSD", 
    "USDCAD", "EURJPY", "GBPJPY", "NZDUSD", "USDCHF",
    
    # OTC
    "OTC_EURUSD", "OTC_GBPUSD",
]
```

---

## 6. Fase 4: Implementacao do Coletor

### 6.1 Script de Teste

Primeiro criamos um script simples para validar a conexao:

```python
import asyncio
import json
import websockets

AUTH_TOKEN = "f6471683-7018-4752-ae82-da68723a5488"
DEVICE_ID = "f2b6053c283cbc85188a146f0eef8faf"

async def test():
    url = "wss://as.binomo.com/"
    headers = {
        "Origin": "https://binomo.com",
        "Cookie": f"authtoken={AUTH_TOKEN}; device_id={DEVICE_ID}; device_type=web",
        "Authorization-Token": AUTH_TOKEN,
        "Authorization-Version": "2",
        "Device-Id": DEVICE_ID,
        "Device-Type": "web",
    }
    
    async with websockets.connect(url, additional_headers=headers) as ws:
        # Subscribe
        await ws.send("subscribe:Z-CRY/IDX")
        
        # Receber dados
        for i in range(10):
            msg = await ws.recv()
            data = json.loads(msg)
            if "data" in data and data["data"]:
                rate = data["data"][0]["assets"][0]["rate"]
                print(f"Preco: {rate}")

asyncio.run(test())
```

### 6.2 Coletor Completo

O coletor final (`binomo_collector_final.py`) inclui:

- Conexao automatica com autenticacao
- Subscribe em pares especificos
- Salvamento em JSON com metadata
- Estatisticas (min, max, media)
- Tratamento de erros

**Uso:**

```bash
# Coletar CryptoIDX por 5 minutos
python binomo_collector_final.py Z-CRY/IDX 300

# Coletar BTCUSD por 1 hora
python binomo_collector_final.py BTCUSD 3600
```

### 6.3 Estrutura do Arquivo de Saida

```json
{
    "metadata": {
        "pair": "Z-CRY/IDX",
        "start_time": "2026-08-22T19:50:45.039763",
        "end_time": "2026-08-22T19:51:00.555388",
        "total_ticks": 38,
        "duration_seconds": 15
    },
    "data": [
        {
            "timestamp": "2026-08-22T19:50:45.071014",
            "pair": "Z-CRY/IDX",
            "rate": 641.86739001,
            "bid": 641.86739,
            "ask": 641.86739002,
            "created_at": "2026-08-22T22:50:43.000000Z",
            "precision": 10,
            "ric": "Z-CRY/IDX"
        }
    ]
}
```

---

## 7. Arquitetura da Solucao

```
┌─────────────────────────────────────────────────────────────┐
│                    BINOMO WEBSOCKET                         │
│                   wss://as.binomo.com/                      │
└─────────────────────────┬───────────────────────────────────┘
                          │
                          │ WebSocket Connection
                          │ Headers: Authorization-Token, Device-Id
                          │ Cookie: authtoken, device_id
                          │
┌─────────────────────────▼───────────────────────────────────┐
│                   binomo_collector_final.py                 │
│                                                             │
│  1. Conecta ao WebSocket                                    │
│  2. Envia "subscribe:Z-CRY/IDX"                            │
│  3. Recebe dados em tempo real                              │
│  4. Salva em JSON                                          │
└─────────────────────────┬───────────────────────────────────┘
                          │
                          │ Salva em disco
                          │
┌─────────────────────────▼───────────────────────────────────┐
│              data/binomo_Z-CRY_IDX_*.json                   │
│                                                             │
│  {                                                          │
│    "metadata": {...},                                       │
│    "data": [                                                │
│      {"rate": 641.867, "bid": 641.866, "ask": 641.868},   │
│      ...                                                    │
│    ]                                                        │
│  }                                                          │
└─────────────────────────────────────────────────────────────┘
```

---

## 8. Referencia Rapida

### Comandos Essenciais

```python
# 1. Conectar
async with websockets.connect(url, additional_headers=headers) as ws:

# 2. Subscribe (formato Binomo - TEXTO PURO!)
await ws.send("subscribe:Z-CRY/IDX")

# 3. Receber dados
msg = await ws.recv()
data = json.loads(msg)
rate = data["data"][0]["assets"][0]["rate"]

# 4. Unsubscribe
await ws.send("unsubscribe:Z-CRY/IDX")
```

### Headers Obrigatorios

```python
headers = {
    "Origin": "https://binomo.com",
    "Cookie": "authtoken=TOKEN; device_id=DEVICE_ID; device_type=web",
    "Authorization-Token": "TOKEN",
    "Authorization-Version": "2",
    "Device-Id": "DEVICE_ID",
    "Device-Type": "web",
}
```

### Formato de Subscribe

```
subscribe:PAR_NAME
```

Nao usar JSON!

---

## 9. Aplicando em Outras Plataformas

### 9.1 Metodologia Generalizada

Para conectar ao WebSocket de qualquer plataforma de trading:

#### Passo 1: Mapear Endpoints

```bash
# Baixar pagina
curl -o platform.html https://plataforma.com/trading

# Extrair scripts
grep -oP 'src="[^"]*\.js"' platform.html

# Buscar WebSocket
grep -i "wss://" platform*.js
```

#### Passo 2: Descobrir Autenticacao

```
1. Abrir DevTools → Network → Socket
2. Conectar ao WebSocket da plataforma
3. Clicar na conexao WebSocket
4. Copiar Request Headers
5. Verificar cookies em Application → Cookies
```

#### Passo 3: Descobrir Formato

```
1. No JS da plataforma, buscar por websocket.send()
2. Verificar formato: JSON ou texto puro?
3. Testar com Python
```

#### Passo 4: Implementar

```python
# Template generico
import websockets
import json
import asyncio

async def connect(platform_url, auth_headers, subscribe_msg):
    async with websockets.connect(
        platform_url, 
        additional_headers=auth_headers
    ) as ws:
        await ws.send(subscribe_msg)
        while True:
            msg = await ws.recv()
            data = json.loads(msg)
            # Processar dados...
```

### 9.2 Tabela Comparativa de Plataformas

| Plataforma | Endpoint | Auth | Formato Subscribe |
|------------|----------|------|-------------------|
| **Binomo** | `wss://as.binomo.com/` | Cookies + Headers | `subscribe:PAR` |
| **Deriv/Binary** | `wss://ws.derivws.com/` | app_id | JSON |
| **OlympTrade** | `wss://olymptrade.com/ds/v4` | Headers | JSON |

### 9.3 Dicas por Plataforma

#### Deriv (Binary.com)

```python
# Endpoint com app_id
url = "wss://ws.derivws.com/websockets/v3?app_id=1&l=RU"

# Subscribe em JSON
subscribe = {
    "ticks_history": "BTCUSD",
    "style": "ticks",
    "end": "latest",
    "count": 20,
    "subscribe": 1
}
await ws.send(json.dumps(subscribe))
```

#### OlympTrade

```python
# Endpoint
url = "wss://olymptrade.com/ds/v4"

# Subscribe em JSON (array)
subscribe = [{"t": 2, "e": 4, "d": [{"p": "EURUSD", "tf": 60}]}]
await ws.send(json.dumps(subscribe))
```

---

## 10. Lições Aprendidas

### 10.1 O que Funcionou

1. **Analise de codigo-fonte** - Encontrar endpoints e formatos
2. **DevTools Network** - Capturar headers e cookies
3. **DevTools Application** - Ver cookies de autenticacao
4. **Teste iterativo** - Testar cada variavel separadamente

### 10.2 Erros Comuns

| Erro | Causa | Solucao |
|------|-------|---------|
| 401 Unauthorized | Token expirado ou invalido | Capturar token novo |
| 403 Forbidden | Headers incorretos | Verificar todos os headers |
| Timeout | Formato de subscribe errado | Verificar formato no JS |
| Dados vazios | Subscribe nao encontrado | Testar nomes de pares |

### 10.3 Tokens Expiram!

O `authtoken` da Binomo expira apos algum tempo. Para manter a conexao:

1. **Monitorar erros 401/403**
2. **Recapturar token periodicamente**
3. **Ou usar refresh token** (se disponivel)

### 10.4 Nao Dependa de Libraries Python

Nao use bibliotecas como `binomo-api` ou `python-binance` sem verificar:
- Se o WebSocket funciona
- Se a autenticacao e a mesma
- Se o formato de mensagens e compativel

### 10.5 Documente Tudo!

Cada plataforma tem particularidades:
- Endpoints diferentes
- Formatos de mensagem diferentes
- Autenticacao diferente

Documentar economiza horas de trabalho futuro.

---

## Arquivos de Referencia

| Arquivo | Descricao |
|---------|-----------|
| `binomo_correct.py` | Script de teste com formato correto |
| `binomo_collector_final.py` | Coletor definitivo |
| `binomo_capture.js` | Interceptador para Console do DevTools |
| `javas_MOD_vanilla.js` | Codigo-fonte analisado (referencia) |

---

## Proximos Passos

1. ✅ Conexao WebSocket funcional
2. ✅ Coletor de dados implementado
3. 🔲 Dashboard em tempo real
4. 🔲 Analise de volume e footprint
5. 🔲 Integração com indicador MT4
6. 🔲 Monitoramento automatico de tokens

---

**Documento criado por:** Buffy (Codebuff)  
**Data:** 22 de Agosto de 2026  
**Status:** Conexao WebSocket com Binomo estabelecida com sucesso
