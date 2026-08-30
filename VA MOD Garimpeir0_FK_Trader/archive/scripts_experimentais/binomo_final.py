"""
BINOMO FINAL - Aguarda headers do DevTools
Cole os Headers capturados abaixo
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


# ========================================================================
# COLE AQUI OS HEADERS DO DEVTOOLS
# ========================================================================
# Clique na conexao WebSocket (as.binomo.com)
# Va na aba Headers
# Copie os Request Headers
# ========================================================================

WS_URL = "wss://as.binomo.com/"

# Headers que o ENVIOUR serve ver
HEADERS = {
    # Cole aqui os headers exatos que aparecerem
    "Authorization-Token": "COLE_AQUI",
    "Device-Id": "COLE_AQUI",
    "Device-Type": "web",
    "Authorization-Version": "COLE_AQUI",  # se aparecer
    "Origin": "https://binomo.com",
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
}

# CryptoIDX
CRYPTO_IDX = "Z-CRY/IDX"


# ========================================================================
# TESTE
# ========================================================================

async def test():
    print("="*60)
    print("  BINOMO - TESTE COM HEADERS DO DEVTOOLS")
    print(f"  {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print("="*60)
    
    if "COLE_AQUI" in str(HEADERS.values()):
        print("\n  [!] Cole os headers do DevTools neste script!")
        print("  1. Clique na conexao WebSocket (as.binomo.com)")
        print("  2. Va na aba Headers")
        print("  3. Copie os Request Headers")
        print("  4. Cole nas variaveis HEADERS acima")
        return
    
    print(f"\n  URL: {WS_URL}")
    print(f"  Headers: {list(HEADERS.keys())}")
    
    try:
        print("\n  Conectando...")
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
            print(f"\n  Enviando: subscribe:{CRYPTO_IDX}")
            await ws.send(f"subscribe:{CRYPTO_IDX}")
            
            # Coletar dados por 20 segundos
            print("  Coletando dados por 20 segundos...\n")
            messages = []
            start = time.time()
            
            while time.time() - start < 20:
                try:
                    resp = await asyncio.wait_for(ws.recv(), timeout=2)
                    messages.append(resp)
                    
                    try:
                        data = json.loads(resp)
                        if "data" in data and "assets" in data["data"]:
                            asset = data["data"]["assets"][0]
                            rate = asset.get("rate", "?")
                            ric = asset.get("ric", "?")
                            ts = asset.get("created_at", "?")
                            print(f"  [{datetime.now().strftime('%H:%M:%S')}] {ric}: {rate} @ {ts}")
                        else:
                            print(f"  [<] {resp[:150]}")
                    except:
                        print(f"  [<] {resp[:150]}")
                        
                except asyncio.TimeoutError:
                    continue
            
            print(f"\n  Total: {len(messages)} mensagens")
            
            if messages:
                print("\n  [OK] DADOS RECEBIDOS!")
                print("  Podemos integrar no indicador!")
            
    except Exception as e:
        print(f"  [FALHA] {type(e).__name__}: {e}")


if __name__ == "__main__":
    asyncio.run(test())
