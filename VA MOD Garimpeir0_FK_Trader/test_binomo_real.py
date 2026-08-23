"""
BINOMO - Endpoint Real Descoberto!
wss://ws.binomo.com/stream com Authorization-Token
"""

import asyncio
import json
import time
import os
from datetime import datetime

try:
    import websockets
except ImportError:
    print("pip install websockets")
    exit(1)


# ========================================================================
# CREDENCIAIS CAPTURADAS DO DEVTOOLS
# ========================================================================

BINOMO_WS_URL = "wss://ws.binomo.com/stream"

HEADERS = {
    "Authorization-Token": os.getenv("BINOMO_AUTH_TOKEN", ""),
    "Device-Id": os.getenv("BINOMO_DEVICE_ID", ""),
    "Device-Type": "web",
    "Origin": "https://binomo.com",
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
}

# CryptoIDX identifier
CRYPTO_IDX = "Z-CRY/IDX"


# ========================================================================
# TESTE 1: CONEXAO BASICA
# ========================================================================

async def test_basic_connection():
    """Testa conexao basica com o endpoint real"""
    print("\n" + "="*60)
    print("  TESTE 1: CONEXAO BASICA")
    print("="*60)
    print(f"  URL: {BINOMO_WS_URL}")
    print(f"  Token: {HEADERS['Authorization-Token'][:20]}...")
    
    try:
        async with websockets.connect(
            BINOMO_WS_URL,
            additional_headers=HEADERS,
            ping_interval=20,
            ping_timeout=10
        ) as ws:
            print("  [CONECTADO!]")
            
            # Coletar mensagens iniciais
            start = time.time()
            while time.time() - start < 5:
                try:
                    msg = await asyncio.wait_for(ws.recv(), timeout=2)
                    print(f"  [<] {msg[:300]}")
                except asyncio.TimeoutError:
                    break
            
            return True
            
    except Exception as e:
        print(f"  [FALHA] {type(e).__name__}: {e}")
        return False


# ========================================================================
# TESTE 2: SUBSCRIBE CRYPTO IDX
# ========================================================================

async def test_subscribe_crypto():
    """Testa subscribe para CryptoIDX"""
    print("\n" + "="*60)
    print("  TESTE 2: SUBSCRIBE CRYPTO IDX")
    print("="*60)
    
    try:
        async with websockets.connect(
            BINOMO_WS_URL,
            additional_headers=HEADERS,
            ping_interval=20,
            ping_timeout=10
        ) as ws:
            print("  [CONECTADO!]")
            
            # Diferentes formatos de subscribe
            subscribe_formats = [
                f"subscribe:{CRYPTO_IDX}",
                json.dumps({"action": "subscribe", "instrument": CRYPTO_IDX}),
                json.dumps({"type": "subscribe", "pair": CRYPTO_IDX}),
                json.dumps({"command": "subscribe", "symbol": CRYPTO_IDX}),
                f"subscribe:Z-CRY/IDX",
            ]
            
            for msg in subscribe_formats:
                print(f"\n  Tentando: {msg}")
                await ws.send(msg)
                
                # Aguardar resposta
                start = time.time()
                while time.time() - start < 3:
                    try:
                        resp = await asyncio.wait_for(ws.recv(), timeout=1)
                        print(f"  [<] {resp[:300]}")
                    except asyncio.TimeoutError:
                        break
            
            return True
            
    except Exception as e:
        print(f"  [FALHA] {type(e).__name__}: {e}")
        return False


# ========================================================================
# TESTE 3: COLETAR DADOS EM TEMPO REAL
# ========================================================================

async def collect_realtime_data():
    """Coleta dados de CryptoIDX em tempo real"""
    print("\n" + "="*60)
    print("  TESTE 3: DADOS EM TEMPO REAL")
    print("="*60)
    
    try:
        async with websockets.connect(
            BINOMO_WS_URL,
            additional_headers=HEADERS,
            ping_interval=20,
            ping_timeout=10
        ) as ws:
            print("  [CONECTADO!]")
            
            # Subscribe para CryptoIDX
            msg = f"subscribe:{CRYPTO_IDX}"
            await ws.send(msg)
            print(f"  Enviado: {msg}")
            
            # Coletar dados por 30 segundos
            print("  Coletando dados por 30 segundos...\n")
            messages = []
            start = time.time()
            
            while time.time() - start < 30:
                try:
                    resp = await asyncio.wait_for(ws.recv(), timeout=2)
                    messages.append(resp)
                    
                    # Parsear e mostrar dados
                    try:
                        data = json.loads(resp)
                        
                        # Formato de tick do Binomo
                        if "data" in data and "assets" in data["data"]:
                            asset = data["data"]["assets"][0]
                            rate = asset.get("rate", "N/A")
                            created = asset.get("created_at", "")
                            ric = asset.get("ric", "")
                            print(f"  [{datetime.now().strftime('%H:%M:%S')}] {ric}: {rate}")
                        
                        # Outro formato possivel
                        elif "rate" in data:
                            print(f"  [{datetime.now().strftime('%H:%M:%S')}] Rate: {data['rate']}")
                        
                        # Formato desconhecido
                        else:
                            print(f"  [<] {resp[:200]}")
                            
                    except json.JSONDecodeError:
                        print(f"  [<] {resp[:200]}")
                        
                except asyncio.TimeoutError:
                    continue
            
            # Resumo
            print(f"\n  Total de mensagens: {len(messages)}")
            
            if messages:
                print("\n  Primeiras 5 mensagens:")
                for i, m in enumerate(messages[:5]):
                    print(f"    {i+1}. {m[:150]}")
            
            return messages
            
    except Exception as e:
        print(f"  [FALHA] {type(e).__name__}: {e}")
        return []


# ========================================================================
# TESTE 4: LISTAR ATIVOS DISPONIVEIS
# ========================================================================

async def list_available_assets():
    """Lista ativos disponiveis"""
    print("\n" + "="*60)
    print("  TESTE 4: ATIVOS DISPONIVEIS")
    print("="*60)
    
    try:
        async with websockets.connect(
            BINOMO_WS_URL,
            additional_headers=HEADERS,
            ping_interval=20,
            ping_timeout=10
        ) as ws:
            print("  [CONECTADO!]")
            
            # Tentar diferentes comandos para listar ativos
            commands = [
                "assets",
                "instruments",
                "pairs",
                "symbols",
                "list",
                "get_assets",
                json.dumps({"action": "get_assets"}),
                json.dumps({"command": "assets"}),
            ]
            
            for cmd in commands:
                print(f"\n  Enviando: {cmd}")
                await ws.send(str(cmd))
                
                try:
                    resp = await asyncio.wait_for(ws.recv(), timeout=2)
                    print(f"  [<] {resp[:300]}")
                except asyncio.TimeoutError:
                    print("  [TIMEOUT]")
            
            return True
            
    except Exception as e:
        print(f"  [FALHA] {type(e).__name__}: {e}")
        return False


# ========================================================================
# MAIN
# ========================================================================

async def main():
    print("\n" + "#"*60)
    print("  BINOMO - TESTE COM ENDPOINT REAL")
    print(f"  {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print("#"*60)
    
    # Teste 1: Conexao basica
    ok = await test_basic_connection()
    
    if ok:
        # Teste 2: Subscribe CryptoIDX
        await test_subscribe_crypto()
        
        # Teste 3: Dados em tempo real
        messages = await collect_realtime_data()
        
        # Teste 4: Listar ativos
        await list_available_assets()
    
    # Resumo final
    print("\n" + "="*60)
    print("  RESUMO FINAL")
    print("="*60)
    
    if ok:
        print("  [OK] Conexao com Binomo funcionando!")
        print(f"  [OK] Endpoint: {BINOMO_WS_URL}")
        print(f"  [OK] Token: {HEADERS['Authorization-Token'][:20]}...")
        
        if messages:
            print(f"  [OK] {len(messages)} mensagens recebidas!")
            print("\n  PROXIMO PASSO:")
            print("  -> Integrar este coletor no indicador HTML")
            print("  -> Ou criar um backend Python para processar dados")
    else:
        print("  [FALHA] Nao foi possivel conectar")
        print("  Verifique se o token ainda e valido")
        print("  Faca login novamente no Binomo e copie um novo token")


if __name__ == "__main__":
    asyncio.run(main())
