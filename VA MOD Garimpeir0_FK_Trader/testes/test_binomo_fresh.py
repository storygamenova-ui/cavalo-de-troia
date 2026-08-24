"""
BINOMO - Teste com Token Fresco
Cole as credenciais capturadas do DevTools abaixo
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
# INSTRUÇÕES PARA CAPTURAR CREDENCIAIS:
# ========================================================================
#
# 1. Abra https://binomo.com no Chrome
# 2. Faca LOGIN na sua conta
# 3. Abra DevTools (F12)
# 4. Va em Network (Rede)
# 5. Marque "WS" para filtrar WebSockets
# 6. No grafico, clique em CryptoIDX ou qualquer ativo
# 7. Veja a conexao WebSocket aparecer na lista
# 8. Clique nela
# 9. Va na aba "Headers"
# 10. Copie:
#     - Request URL (endpoint)
#     - Authorization-Token
#     - Device-Id
#
# Cole abaixo:
# ========================================================================

# ENDPOINT REAL (capturado do DevTools)
WS_URL = "wss://ws.binomo.com/stream"

# HEADERS REAIS (capturados do DevTools)
HEADERS = {
    "Authorization-Token": "FACA_LOGIN_E_COLE_AQUI",
    "Device-Id": "FACA_LOGIN_E_COLE_AQUI",
    "Device-Type": "web",
    "Origin": "https://binomo.com",
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
}

# ========================================================================


async def test_connection():
    print("="*60)
    print("  BINOMO - TESTE COM TOKEN FRESCO")
    print(f"  {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print("="*60)
    
    if "FACA_LOGIN" in HEADERS["Authorization-Token"]:
        print("\n  [!] VOCE PRECISA COLETAR AS CREDENCIAIS!")
        print("\n  PASSO A PASSO:")
        print("  1. Abra https://binomo.com no Chrome")
        print("  2. Faca LOGIN")
        print("  3. Abra DevTools (F12)")
        print("  4. Va em Network -> WS")
        print("  5. Clique em algum ativo (ex: CryptoIDX)")
        print("  6. Clique na conexao WebSocket que aparecer")
        print("  7. Va em Headers")
        print("  8. Copie o 'Authorization-Token'")
        print("  9. Copie o 'Device-Id'")
        print("  10. Cole neste script nas variaveis HEADERS")
        print("  11. Execute novamente")
        
        print("\n  Exemplo de como ficará:")
        print('  HEADERS = {')
        print('      "Authorization-Token": "abc123-def456-...",')
        print('      "Device-Id": "xyz789-...",')
        print('      "Device-Type": "web",')
        print('  }')
        return
    
    print(f"\n  URL: {WS_URL}")
    print(f"  Token: {HEADERS['Authorization-Token'][:20]}...")
    print(f"  Device: {HEADERS['Device-Id'][:20]}...")
    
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
            print("\n  Enviando subscribe para CryptoIDX...")
            msg = "subscribe:Z-CRY/IDX"
            await ws.send(msg)
            print(f"  [>] {msg}")
            
            # Coletar dados por 20 segundos
            print("\n  Coletando dados por 20 segundos...\n")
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
                            rate = asset.get("rate", "N/A")
                            ric = asset.get("ric", "")
                            ts = asset.get("created_at", "")
                            print(f"  [{datetime.now().strftime('%H:%M:%S')}] {ric}: {rate} @ {ts}")
                        else:
                            print(f"  [<] {resp[:150]}")
                    except:
                        print(f"  [<] {resp[:150]}")
                        
                except asyncio.TimeoutError:
                    continue
            
            # Resumo
            print(f"\n  Total: {len(messages)} mensagens")
            
            if messages:
                print("\n  [OK] DADOS RECEBIDOS COM SUCESSO!")
                print("  Agora podemos integrar no indicador!")
            
            return messages
            
    except Exception as e:
        print(f"  [FALHA] {type(e).__name__}: {e}")
        
        if "401" in str(e):
            print("\n  Token invalido ou expirado!")
            print("  Faca login novamente e capture um novo token.")
        
        return []


async def main():
    await test_connection()


if __name__ == "__main__":
    asyncio.run(main())
