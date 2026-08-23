# Template: Engenharia Reversa de WebSocket

Use este template para conectar ao WebSocket de qualquer plataforma de trading.

---

## Checklist

- [ ] Mapear endpoints WebSocket
- [ ] Descobrir autenticacao
- [ ] Identificar formato de mensagens
- [ ] Implementar e testar
- [ ] Documentar

---

## Passo 1: Mapear Endpoints

### 1.1 Baixar HTML da Plataforma

```bash
curl -o plataforma.html https://plataforma.com/trading
```

### 1.2 Extrair Scripts JavaScript

```bash
grep -oP 'src="[^"]*\.js"' plataforma.html > scripts.txt
```

### 1.3 Buscar Endpoints WebSocket

```bash
# Baixar cada script
while read script; do
    url=$(echo $script | grep -oP '"[^"]*"' | tr -d '"')
    curl -o "js_$RANDOM.js" "https://plataforma.com$url"
done < scripts.txt

# Buscar endpoints
grep -i "wss://" js_*.js
```

### 1.4 Testar Endpoints

```python
import websockets
import asyncio

endpoints = [
    "wss://ws.plataforma.com/",
    "wss://as.plataforma.com/",
    # Adicionar mais endpoints encontrados
]

async def test():
    for url in endpoints:
        try:
            async with websockets.connect(url, open_timeout=5) as ws:
                print(f"OK: {url}")
        except Exception as e:
            print(f"FALHOU: {url} - {e}")

asyncio.run(test())
```

### 1.5 Registrar

| Endpoint | Status | Observacao |
|----------|--------|------------|
| `wss://xxx/` | | |
| `wss://yyy/` | | |

---

## Passo 2: Descobrir Autenticacao

### 2.1 Capturar Headers (DevTools Network)

1. Abrir `https://plataforma.com` no Chrome
2. Fazer login
3. Abrir DevTools (F12)
4. Ir em `Network → Socket`
5. Conectar ao WebSocket (trocar de ativo)
6. Clicar na conexao WebSocket
7. Copiar **Request Headers**

### 2.2 Capturar Cookies (DevTools Application)

1. Ir em `Application → Cookies → https://plataforma.com`
2. Copiar todos os cookies relevantes:
   - Tokens de autenticacao
   - Device IDs
   - Session IDs

### 2.3 Testar Autenticacao

```python
headers = {
    "Origin": "https://plataforma.com",
    # Adicionar headers encontrados
    "Authorization-Token": "TOKEN",
    "Device-Id": "DEVICE_ID",
    # ...
}

cookies = "cookie1=valor1; cookie2=valor2"
headers["Cookie"] = cookies

async with websockets.connect(url, additional_headers=headers) as ws:
    print("Conectou!")
```

### 2.4 Registrar

```python
# Headers encontrados
HEADERS = {
    "Origin": "https://plataforma.com",
    "Authorization-Token": "",
    "Device-Id": "",
    # ...
}

# Cookies encontrados
COOKIES = {
    "auth_token": "",
    "device_id": "",
    # ...
}
```

---

## Passo 3: Formato de Mensagens

### 3.1 Analisar Codigo-Fonte

Buscar por `websocket.send()` no JavaScript:

```bash
grep -i "websocket.send\|ws.send" js_*.js
```

### 3.2 Identificar Formato

**Opcoes comuns:**

1. **Texto puro:**
```python
await ws.send("subscribe:PAR")
```

2. **JSON simples:**
```python
await ws.send(json.dumps({"subscribe": "PAR"}))
```

3. **JSON com acoes:**
```python
await ws.send(json.dumps({"action": "subscribe", "symbol": "PAR"}))
```

4. **Array JSON:**
```python
await ws.send(json.dumps([{"t": 2, "e": 4, "d": [{"p": "PAR"}]}]))
```

### 3.3 Testar Formatos

```python
formats = [
    "subscribe:PAR",
    '{"subscribe": "PAR"}',
    '{"action": "subscribe", "symbol": "PAR"}',
    '[{"t": 2, "e": 4, "d": [{"p": "PAR"}]}]',
]

for fmt in formats:
    try:
        await ws.send(fmt)
        resp = await asyncio.wait_for(ws.recv(), timeout=3)
        print(f"OK: {fmt}")
        print(f"Resp: {resp}")
        break
    except:
        print(f"FALHOU: {fmt}")
```

### 3.4 Registrar

```python
# Formato de subscribe
SUBSCRIBE_FORMAT = ""  # ex: "subscribe:PAR"

# Formato da resposta
RESPONSE_FORMAT = """
{
    "data": [{
        "assets": [{
            "rate": 0.0,
            "bid": 0.0,
            "ask": 0.0
        }]
    }]
}
"""
```

---

## Passo 4: Implementar Coletor

### 4.1 Template Basico

```python
import asyncio
import json
import websockets
from datetime import datetime

class PlatformCollector:
    def __init__(self, pair, duration=60):
        self.pair = pair
        self.duration = duration
        self.data = []
        
    async def collect(self):
        headers = {
            # Configurar headers
        }
        
        async with websockets.connect(
            "WSS_URL",
            additional_headers=headers
        ) as ws:
            # Subscribe
            await ws.send(f"subscribe:{self.pair}")
            
            # Coletar dados
            start = datetime.now()
            while (datetime.now() - start).total_seconds() < self.duration:
                msg = await ws.recv()
                data = json.loads(msg)
                
                # Extrair dados (ajustar conforme formato)
                if "data" in data:
                    for item in data["data"]:
                        if "assets" in item:
                            for asset in item["assets"]:
                                self.data.append({
                                    "timestamp": datetime.now().isoformat(),
                                    "rate": asset.get("rate"),
                                    "bid": asset.get("bid"),
                                    "ask": asset.get("ask"),
                                })
                                
    def save(self, filename):
        with open(filename, "w") as f:
            json.dump(self.data, f, indent=2)

# Uso
collector = PlatformCollector("PAR", 300)
asyncio.run(collector.collect())
collector.save("dados.json")
```

### 4.2 Funcionalidades Adicionais

```python
# Reconexao automatica
async def connect_with_retry(url, headers, max_retries=3):
    for i in range(max_retries):
        try:
            return await websockets.connect(url, additional_headers=headers)
        except Exception as e:
            print(f"Tentativa {i+1} falhou: {e}")
            await asyncio.sleep(2 ** i)
    raise Exception("Maximo de tentativas atingido")

# Tratamento de erros
async def safe_recv(ws, timeout=5):
    try:
        return await asyncio.wait_for(ws.recv(), timeout=timeout)
    except asyncio.TimeoutError:
        return None

# Callback para dados
async def on_data(data):
    print(f"Novo dado: {data}")
```

---

## Passo 5: Documentar

### 5.1 Informacoes para Documentar

- [ ] Endpoint WebSocket
- [ ] Headers de autenticacao
- [ ] Cookies necessarios
- [ ] Formato de subscribe
- [ ] Formato da resposta
- [ ] Pares disponiveis
- [ ] Tokens de expiracao

### 5.2 Salvar em

```
docs/
├── PLATAFORMA_ENGENHARIA_REVERSA.md
├── PLATAFORMA_CHEAT_SHEET.md
```

---

## Exemplo Completo: Binomo

Veja `ENGENHARIA_REVERSA_BINOMO.md` para um exemplo completo de documentacao.

---

## Referencia Rapida

| Plataforma | Endpoint | Subscribe | Auth |
|------------|----------|-----------|------|
| Binomo | `wss://as.binomo.com/` | `subscribe:PAR` | Cookie + Header |
| Deriv | `wss://ws.derivws.com/` | JSON | app_id |
| OlympTrade | `wss://olymptrade.com/ds/v4` | JSON Array | Header |

---

**Template criado:** 22/08/2026
**Ultimo uso:** Binomo (sucesso)
