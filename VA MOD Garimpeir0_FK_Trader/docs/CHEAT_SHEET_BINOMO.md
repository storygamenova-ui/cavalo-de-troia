# CHEAT SHEET: Binomo WebSocket

## Conexao Rapida

```python
import asyncio
import json
import websockets

# 1. CONFIGURAR AUTH
AUTH_TOKEN = "SEU_TOKEN_AQUI"
DEVICE_ID = "SEU_DEVICE_ID_AQUI"

headers = {
    "Origin": "https://binomo.com",
    "Cookie": f"authtoken={AUTH_TOKEN}; device_id={DEVICE_ID}; device_type=web",
    "Authorization-Token": AUTH_TOKEN,
    "Authorization-Version": "2",
    "Device-Id": DEVICE_ID,
    "Device-Type": "web",
}

# 2. CONECTAR
async def connect():
    async with websockets.connect(
        "wss://as.binomo.com/",
        additional_headers=headers
    ) as ws:
        # 3. SUBSCRIBE (TEXTO PURO!)
        await ws.send("subscribe:Z-CRY/IDX")
        
        # 4. RECEBER DADOS
        while True:
            msg = await ws.recv()
            data = json.loads(msg)
            rate = data["data"][0]["assets"][0]["rate"]
            print(f"Preco: {rate}")

asyncio.run(connect())
```

## Endpoints

| Endpoint | Status |
|----------|--------|
| `wss://as.binomo.com/` | ✅ FUNCIONA |
| `wss://ws.binomo.com/` | ❌ 403 |
| `wss://prediction-streams.binomo.com/` | ❌ DNS |

## Headers Obrigatorios

```
Origin: https://binomo.com
Cookie: authtoken=TOKEN; device_id=ID; device_type=web
Authorization-Token: TOKEN
Authorization-Version: 2
Device-Id: DEVICE_ID
Device-Type: web
```

## Formato de Subscribe

```
subscribe:PAR_NAME

Exemplos:
- subscribe:Z-CRY/IDX
- subscribe:BTCUSD
- subscribe:EURUSD
```

**NAO USAR JSON!**

## Formato da Resposta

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

## Pares Disponiveis

| Categoria | Pares |
|-----------|-------|
| Crypto | `Z-CRY/IDX`, `BTCUSD`, `ETHUSD` |
| Forex | `EURUSD`, `GBPUSD`, `USDJPY`, `AUDUSD`, `USDCAD`, `EURJPY`, `GBPJPY`, `NZDUSD`, `USDCHF` |
| OTC | `OTC_EURUSD`, `OTC_GBPUSD` |

## Como Pegar Token

1. Abrir `https://binomo.com` no Chrome
2. Fazer login
3. Abrir DevTools (F12)
4. Ir em `Application → Cookies → binomo.com`
5. Copiar valores de `authtoken` e `device_id`

## Erros Comuns

| Erro | Causa | Solucao |
|------|-------|---------|
| 401 | Token invalido | Pegar token novo |
| 403 | Headers errados | Verificar todos |
| Timeout | Subscribe errado | Usar texto puro |
| Sem dados | Par inexistente | Verificar lista |

## Template para Outras Plataformas

```python
# 1. Descobrir endpoint
#    curl -o page.html https://plataforma.com
#    grep -i "wss://" page*.js

# 2. Capturar auth
#    DevTools → Network → Socket → Headers
#    DevTools → Application → Cookies

# 3. Descobrir formato
#    DevTools → Console → buscar websocket.send()

# 4. Testar
async with websockets.connect(url, additional_headers=headers) as ws:
    await ws.send(subscribe_msg)
    msg = await ws.recv()
```

## Arquivos Importantes

- `binomo_collector_final.py` - Coletor completo
- `binomo_correct.py` - Script de teste
- `ENGENHARIA_REVERSA_BINOMO.md` - Documentacao completa

---

**Ultimo update:** 22/08/2026
