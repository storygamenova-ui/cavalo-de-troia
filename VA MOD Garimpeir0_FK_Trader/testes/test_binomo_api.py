"""
BINOMO API TESTER
Testa API HTTP e WebSocket com credenciais reais
"""

import asyncio
import json
import time
from datetime import datetime

try:
    import websockets
except ImportError:
    print("pip install websockets")
    exit(1)

try:
    import requests
    import os
    HAS_REQUESTS = True
except ImportError:
    HAS_REQUESTS = False
    print("pip install requests (opcional, para testes HTTP)")


# ========================================================================
# CREDENCIAIS CAPTURADAS DO DEVTOOLS
# ========================================================================

TOKEN = os.getenv("BINOMO_AUTH_TOKEN", "")
DEVICE_ID = os.getenv("BINOMO_DEVICE_ID", "")

HEADERS = {
    "Authorization-Token": TOKEN,
    "Device-Id": DEVICE_ID,
    "Device-Type": "web",
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/150.0.0.0 Safari/537.36 Edg/150.0.0.0",
}

COOKIES = {
    "authtoken": TOKEN,
}

WS_URL = "wss://ws.binomo.com/stream"


# ========================================================================
# TESTE 1: API HTTP - GTM EVENTS
# ========================================================================

def test_http_api():
    """Testa a API HTTP encontrada"""
    print("\n" + "="*60)
    print("  [1/4] API HTTP - GTM EVENTS")
    print("="*60)
    
    if not HAS_REQUESTS:
        print("  [!] requests nao instalado. pip install requests")
        return False
    
    url = "https://api.binomo.com/platform/private/gtm_events?locale=br"
    
    try:
        print(f"  GET {url}")
        response = requests.get(url, headers=HEADERS, cookies=COOKIES, timeout=10)
        print(f"  Status: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print(f"  Resposta: {json.dumps(data, indent=2)[:500]}")
            return True
        else:
            print(f"  Erro: {response.text[:200]}")
            return False
            
    except Exception as e:
        print(f"  [ERRO] {type(e).__name__}: {e}")
        return False


# ========================================================================
# TESTE 2: API HTTP - LISTAR ATIVOS
# ========================================================================

def test_list_assets():
    """Tenta listar ativos via API HTTP"""
    print("\n" + "="*60)
    print("  [2/4] API HTTP - LISTAR ATIVOS")
    print("="*60)
    
    if not HAS_REQUESTS:
        print("  [!] requests nao instalado")
        return False
    
    # Endpoints possiveis
    endpoints = [
        "https://api.binomo.com/platform/private/assets",
        "https://api.binomo.com/platform/private/instruments",
        "https://api.binomo.com/platform/private/pairs",
        "https://api.binomo.com/platform/private/candles/EURO/60",
        "https://api.binomo.com/platform/private/history",
    ]
    
    for url in endpoints:
        try:
            print(f"\n  GET {url}")
            response = requests.get(url, headers=HEADERS, cookies=COOKIES, timeout=5)
            print(f"  Status: {response.status_code}")
            
            if response.status_code == 200:
                data = response.json()
                print(f"  [OK] Resposta: {json.dumps(data, indent=2)[:300]}")
            elif response.status_code == 404:
                print(f"  [404] Endpoint nao encontrado")
            else:
                print(f"  Resposta: {response.text[:100]}")
                
        except Exception as e:
            print(f"  [ERRO] {type(e).__name__}: {str(e)[:60]}")
    
    return True


# ========================================================================
# TESTE 3: WEBSOCKET - CONEXAO REAL
# ========================================================================

async def test_websocket():
    """Testa WebSocket com credenciais reais"""
    print("\n" + "="*60)
    print("  [3/4] WEBSOCKET - CONEXAO REAL")
    print("="*60)
    
    try:
        print(f"  Conectando a {WS_URL}...")
        
        async with websockets.connect(
            WS_URL,
            additional_headers=HEADERS,
            ping_interval=20,
            ping_timeout=10
        ) as ws:
            print("  [CONECTADO!]")
            
            # Coletar mensagens iniciais
            print("\n  Mensagens iniciais:")
            start = time.time()
            while time.time() - start < 3:
                try:
                    msg = await asyncio.wait_for(ws.recv(), timeout=1)
                    print(f"  [<] {msg[:200]}")
                except asyncio.TimeoutError:
                    break
            
            # Subscribe CryptoIDX
            print("\n  Enviando subscribe...")
            msg = "subscribe:Z-CRY/IDX"
            await ws.send(msg)
            print(f"  [>] {msg}")
            
            # Aguardar resposta
            start = time.time()
            while time.time() - start < 3:
                try:
                    resp = await asyncio.wait_for(ws.recv(), timeout=1)
                    print(f"  [<] {resp[:200]}")
                except asyncio.TimeoutError:
                    break
            
            return True
            
    except Exception as e:
        print(f"  [FALHA] {type(e).__name__}: {e}")
        return False


# ========================================================================
# TESTE 4: WEBSOCKET - VARREDURA DE SUBSCRIBE
# ========================================================================

async def test_subscribe_sweep():
    """Varre diferentes formatos de subscribe"""
    print("\n" + "="*60)
    print("  [4/4] WEBSOCKET - VARREDURA SUBSCRIBE")
    print("="*60)
    
    formats = [
        "subscribe:Z-CRY/IDX",
        "subscribe:Z-CRY/IDX",
        json.dumps({"action": "subscribe", "instrument": "Z-CRY/IDX"}),
        json.dumps({"type": "subscribe", "pair": "Z-CRY/IDX"}),
        json.dumps({"command": "subscribe", "symbol": "Z-CRY/IDX"}),
        "subscribe:EURO",
        "subscribe:frxEURUSD",
    ]
    
    try:
        async with websockets.connect(
            WS_URL,
            additional_headers=HEADERS,
            ping_interval=None,
            open_timeout=5,
            close_timeout=3
        ) as ws:
            print(f"  Conectado a {WS_URL}")
            
            for fmt in formats:
                print(f"\n  Tentando: {fmt[:60]}")
                await ws.send(fmt)
                
                start = time.time()
                while time.time() - start < 2:
                    try:
                        resp = await asyncio.wait_for(ws.recv(), timeout=1)
                        print(f"    [<] {resp[:150]}")
                        
                        # Detectar dados de preco
                        if "rate" in resp or "price" in resp:
                            print(f"    *** DADOS DE PRECO! ***")
                            return True
                    except asyncio.TimeoutError:
                        break
            
            return False
            
    except Exception as e:
        print(f"  [FALHA] {type(e).__name__}: {e}")
        return False


# ========================================================================
# MAIN
# ========================================================================

async def main():
    print("\n" + "#"*60)
    print("  BINOMO API TESTER")
    print(f"  {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print("#"*60)
    
    # Teste 1: API HTTP
    http_ok = test_http_api()
    
    # Teste 2: Listar ativos
    test_list_assets()
    
    # Teste 3: WebSocket
    ws_ok = await test_websocket()
    
    # Teste 4: Subscribe
    sub_ok = await test_subscribe_sweep()
    
    # Resumo
    print("\n" + "="*60)
    print("  RESUMO FINAL")
    print("="*60)
    
    print(f"  API HTTP (GTM Events):  {'OK' if http_ok else 'FALHOU'}")
    print(f"  WebSocket Conexao:      {'OK' if ws_ok else 'FALHOU'}")
    print(f"  Subscribe Dados:        {'OK' if sub_ok else 'FALHOU'}")
    
    if http_ok or ws_ok:
        print("\n  [OK] BINOMO ACESSIVEL!")
        print("  Agora podemos coletar dados de CryptoIDX!")
    else:
        print("\n  [!] Token pode estar expirado")
        print("  Faca login novamente e capture novo token")


if __name__ == "__main__":
    asyncio.run(main())
