"""
BINOMO WEBSOCKET CONNECTOR - Cookie-Based Auth
================================================
Cookies extraidos do DevTools (Application > Cookies > binomo.com)
"""
import asyncio
import json
import websockets
import os

# ============================================================
# COOKIES CAPTURADOS DO DEVTOOLS
# ============================================================
AUTH_TOKEN = os.getenv("BINOMO_AUTH_TOKEN", "")
DEVICE_ID = os.getenv("BINOMO_DEVICE_ID", "")
DEVICE_TYPE = "web"

# Cookie string completa (todos os cookies do binomo.com)
COOKIE_STR = (
    f"authtoken={AUTH_TOKEN}; "
    f"device_id={DEVICE_ID}; "
    f"device_type={DEVICE_TYPE}; "
    "tarLang=default=pt; "
    "ANON=A%3DFA17644770A58056B2D018A1FFFFFFFF; "
    "_ga=GA1.1.610163330.1787427386; "
    "_fbp=fb.1.1787427386132.545971523192161666; "
    "_gcl_au=1.1.1225597639.1787427385; "
    "home_page_geo=pt"
)

# ============================================================
# ENDPOINTS DO BINOMO (descobertos via engenharia reversa)
# ============================================================
ENDPOINTS = [
    "wss://as.binomo.com/",
    "wss://ws.binomo.com/",
    "wss://prediction-streams.binomo.com/",
]

# Formatos de subscribe para CryptoIDX
SUBSCRIBE_FORMATS = [
    {"subscribe": "Z-CRY/IDX"},
    {"action": "subscribe", "symbol": "Z-CRY/IDX"},
    {"cmd": "subscribe", "instrument_id": "Z-CRY/IDX"},
    {"type": "subscribe", "channel": "quotes", "symbols": ["Z-CRY/IDX"]},
    {"event": "subscribe", "data": {"symbol": "Z-CRY/IDX"}},
    {"subscribe": "CryptoIDX"},
    {"subscribe": "cryBTCUSD"},
    {"instrument_id": "Z-CRY/IDX"},
]

async def test_endpoint(url):
    """Testa um endpoint WebSocket com todos os headers"""
    
    headers = {
        "Host": url.replace("wss://", "").replace("/", ""),
        "Origin": "https://binomo.com",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36 Edg/150.0.0.0",
        "Accept-Language": "pt-BR,pt;q=0.9,en;q=0.8",
        "Accept-Encoding": "gzip, deflate, br, zstd",
        "Cache-Control": "no-cache",
        "Pragma": "no-cache",
        "Connection": "Upgrade",
        "Upgrade": "websocket",
        "Sec-WebSocket-Version": "13",
        "Sec-WebSocket-Extensions": "permessage-deflate; client_max_window_bits",
        # Auth cookies e headers
        "Cookie": COOKIE_STR,
        "Authorization-Token": AUTH_TOKEN,
        "Authorization-Version": "2",
        "Device-Id": DEVICE_ID,
        "Device-Type": DEVICE_TYPE,
    }
    
    print(f"\n{'='*60}")
    print(f"TESTANDO: {url}")
    print(f"{'='*60}")
    
    try:
        async with websockets.connect(
            url,
            additional_headers=headers,
            close_timeout=5,
            open_timeout=10,
        ) as ws:
            print(f"[OK] CONECTOU! WebSocket aberto!")
            
            # Testa cada formato de subscribe
            for i, sub_msg in enumerate(SUBSCRIBE_FORMATS):
                try:
                    msg_str = json.dumps(sub_msg)
                    await ws.send(msg_str)
                    print(f"\n[>] Subscribe #{i+1}: {msg_str}")
                    
                    try:
                        resp = await asyncio.wait_for(ws.recv(), timeout=3)
                        print(f"[<] Resposta: {resp[:500]}")
                        
                        # Se recebeu dados de preco, escuta mais
                        if any(k in resp.lower() for k in ["price", "candle", "tick", "bid", "ask", "close", "open"]):
                            print(f"\n{'*'*60}")
                            print(f"DADOS DE PRECO ENCONTRADOS!")
                            print(f"{'*'*60}")
                            
                            for j in range(10):
                                try:
                                    extra = await asyncio.wait_for(ws.recv(), timeout=2)
                                    print(f"[<] Dado #{j+1}: {extra[:500]}")
                                except asyncio.TimeoutError:
                                    break
                            return True
                            
                    except asyncio.TimeoutError:
                        print(f"[...] Sem resposta")
                        
                except Exception as e:
                    print(f"[!] Erro: {e}")
            
            # Testa ping
            try:
                await ws.send(json.dumps({"cmd": "ping"}))
                resp = await asyncio.wait_for(ws.recv(), timeout=3)
                print(f"\n[PING] Resposta: {resp}")
            except:
                pass
                
            return False
            
    except websockets.exceptions.InvalidStatusCode as e:
        print(f"[ERRO] HTTP {e.status_code}")
        if hasattr(e, 'headers'):
            print(f"Headers: {dict(e.headers)}")
        return False
    except ConnectionRefusedError:
        print(f"[ERRO] Conexao recusada")
        return False
    except asyncio.TimeoutError:
        print(f"[ERRO] Timeout")
        return False
    except Exception as e:
        print(f"[ERRO] {type(e).__name__}: {e}")
        return False

async def main():
    print("="*60)
    print("BINOMO WEBSOCKET CONNECTOR")
    print("Cookies: authtoken + device_id + device_type")
    print("="*60)
    print(f"Auth Token: {AUTH_TOKEN[:8]}...")
    print(f"Device ID:  {DEVICE_ID[:8]}...")
    
    for endpoint in ENDPOINTS:
        sucesso = await test_endpoint(endpoint)
        if sucesso:
            print(f"\n{'#'*60}")
            print(f"ENDPOINT FUNCIONAL: {endpoint}")
            print(f"{'#'*60}")
            break
    else:
        print("\n" + "="*60)
        print("NENHUM ENDPOINT FUNCIONOU COM COOKIES")
        print("")
        print("Proximo passo: usar o script binomo_capture.js")
        print("no Console do DevTools para interceptar os dados")
        print("direto no navegador!")
        print("="*60)

if __name__ == "__main__":
    asyncio.run(main())
