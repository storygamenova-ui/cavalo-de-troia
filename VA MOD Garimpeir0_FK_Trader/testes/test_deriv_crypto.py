"""
DERIV (BINARY.COM) - CryptoIDX Collector
Encontra o app_id correto e coleta dados de criptomoedas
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
# APP IDS CONHECIDOS DO DERIV
# ========================================================================

KNOWN_APP_IDS = [
    1, 1638, 1089, 1167, 1195, 1212, 1264, 1306, 1337, 1384, 1433,
    1447, 1482, 1515, 1576, 1607, 1633, 1637, 1681, 1718, 1755, 1799,
    1863, 1901, 1931, 1986, 2017, 2041, 2090, 2125, 2154, 2179, 2214,
]

# Endpoints do Deriv
DERIV_ENDPOINTS = [
    "wss://ws.derivws.com/websockets/v3",
    "wss://ws.binaryws.com/websockets/v3",
    "wss://ws2.derivws.com/websockets/v3",
    "wss://ws3.derivws.com/websockets/v3",
]

# Instrumentos de criptomoedas disponiveis no Deriv
CRYPTO_INSTRUMENTS = [
    "cryBTCUSD",    # Bitcoin
    "cryETHUSD",    # Ethereum
    "cryLTCUSD",    # Litecoin
    "cryBTCUSD",    # Bitcoin Cash
    "WLDAUD",       # Worldcoin AUD
    "WLDEUR",       # Worldcoin EUR
    "WLDGBP",       # Worldcoin GBP
    "WLDUSD",       # Worldcoin USD
]


# ========================================================================
# TESTE: ENCONTRAR APP_ID VALIDO
# ========================================================================

async def find_working_app_id():
    """Encontra um app_id que funcione"""
    print("\n" + "="*60)
    print("  PROCURANDO APP_ID VALIDO")
    print("="*60)
    
    uri = "wss://ws.derivws.com/websockets/v3"
    
    for app_id in [1, 1638, 1089, 1167, 1195]:
        try:
            url = f"{uri}?app_id={app_id}"
            print(f"\n  Tentando app_id={app_id}...")
            
            async with websockets.connect(
                url,
                ping_interval=20,
                ping_timeout=10
            ) as ws:
                print(f"  [CONECTADO!]")
                
                # Testar ping
                msg = json.dumps({"ping": 1})
                await ws.send(msg)
                
                resp = await asyncio.wait_for(ws.recv(), timeout=3)
                data = json.loads(resp)
                
                if data.get("ping"):
                    print(f"  [OK] Ping funciona! app_id={app_id} VALIDO")
                    return app_id, ws
                
                print(f"  Resposta: {resp[:100]}")
                
        except Exception as e:
            print(f"  [FALHA] {type(e).__name__}: {str(e)[:80]}")
    
    return None, None


# ========================================================================
# TESTE: COLETAR DADOS CRYPTO
# ========================================================================

async def collect_crypto_data(app_id):
    """Coleta dados de criptomoedas do Deriv"""
    print("\n" + "="*60)
    print(f"  COLETANDO DADOS CRYPTO (app_id={app_id})")
    print("="*60)
    
    uri = f"wss://ws.derivws.com/websockets/v3?app_id={app_id}"
    
    try:
        async with websockets.connect(
            uri,
            ping_interval=20,
            ping_timeout=10
        ) as ws:
            print(f"  [CONECTADO!]")
            
            # 1. Listar pares disponiveis
            print("\n  1. Listando pares disponiveis...")
            msg = json.dumps({"active_symbols": "brief"})
            await ws.send(msg)
            
            resp = await asyncio.wait_for(ws.recv(), timeout=5)
            data = json.loads(resp)
            
            if "active_symbols" in data:
                symbols = data["active_symbols"]
                print(f"  Total de pares: {len(symbols)}")
                
                # Filtrar criptomoedas
                cryptos = [s for s in symbols if s.get("submarket") == "cryptocurrencies" or 
                          any(x in s.get("symbol", "").upper() for x in ["BTC", "ETH", "LTC", "XRP", "WLD"])]
                
                print(f"\n  Criptomoedas encontradas: {len(cryptos)}")
                for c in cryptos[:10]:
                    print(f"    - {c.get('symbol'):15} {c.get('display_name', '')}")
            
            # 2. Solicitar ticks de BTC
            print("\n  2. Solicitando ticks de Bitcoin...")
            msg = json.dumps({
                "ticks_history": "cryBTCUSD",
                "style": "ticks",
                "end": "latest",
                "count": 10,
                "subscribe": 1
            })
            await ws.send(msg)
            print(f"  Enviado: cryBTCUSD ticks")
            
            # Coletar respostas
            start = time.time()
            messages = []
            while time.time() - start < 8:
                try:
                    resp = await asyncio.wait_for(ws.recv(), timeout=2)
                    data = json.loads(resp)
                    messages.append(data)
                    
                    if "tick" in data:
                        tick = data["tick"]
                        print(f"  [<] BTC: {tick.get('quote')} @ {datetime.fromtimestamp(tick.get('epoch', 0)).strftime('%H:%M:%S')}")
                    elif "error" in data:
                        print(f"  [<] ERRO: {data['error'].get('message', '')}")
                    else:
                        print(f"  [<] {list(data.keys())}")
                        
                except asyncio.TimeoutError:
                    continue
                except Exception as e:
                    print(f"  [ERRO] {e}")
                    break
            
            print(f"\n  Total mensagens: {len(messages)}")
            
            # 3. Solicitar candles de BTC
            print("\n  3. Solicitando candles de BTC...")
            msg = json.dumps({
                "ticks_history": "cryBTCUSD",
                "style": "candles",
                "end": "latest",
                "count": 5,
                "granularity": 60,
                "subscribe": 1
            })
            await ws.send(msg)
            
            start = time.time()
            while time.time() - start < 5:
                try:
                    resp = await asyncio.wait_for(ws.recv(), timeout=2)
                    data = json.loads(resp)
                    
                    if "candles" in data:
                        candles = data["candles"]
                        print(f"  [OK] {len(candles)} candles recebidos!")
                        for c in candles[:3]:
                            print(f"    O:{c.get('open')} H:{c.get('high')} L:{c.get('low')} C:{c.get('close')}")
                    elif "error" in data:
                        print(f"  [<] ERRO: {data['error'].get('message', '')}")
                    else:
                        print(f"  [<] {list(data.keys())}")
                        
                except asyncio.TimeoutError:
                    continue
            
            return True
            
    except Exception as e:
        print(f"  [FALHA] {type(e).__name__}: {e}")
        return False


# ========================================================================
# TESTE: CRYPTO IDX ESPECIFICO
# ========================================================================

async def test_crypto_idx(app_id):
    """Testa especificamente o CryptoIDX"""
    print("\n" + "="*60)
    print("  TESTE: CRYPTO IDX ESPECIFICO")
    print("="*60)
    
    uri = f"wss://ws.derivws.com/websockets/v3?app_id={app_id}"
    
    try:
        async with websockets.connect(uri, ping_interval=20, ping_timeout=10) as ws:
            print(f"  [CONECTADO!]")
            
            # Buscar instrumentos com "IDX" no nome
            msg = json.dumps({"active_symbols": "brief"})
            await ws.send(msg)
            
            resp = await asyncio.wait_for(ws.recv(), timeout=5)
            data = json.loads(resp)
            
            if "active_symbols" in data:
                symbols = data["active_symbols"]
                
                # Procurar por IDX
                idx_symbols = [s for s in symbols if "IDX" in s.get("symbol", "").upper() or 
                              "IDX" in s.get("display_name", "").upper() or
                              "CRYPTO" in s.get("submarket", "").upper()]
                
                print(f"\n  Simbolos com IDX/CRYPTO: {len(idx_symbols)}")
                for s in idx_symbols:
                    print(f"    {s.get('symbol'):20} {s.get('display_name', '')}")
                
                # Tambem listar todos os cryptos
                cryptos = [s for s in symbols if s.get("submarket") == "cryptocurrencies"]
                print(f"\n  Todos os cryptos disponiveis: {len(cryptos)}")
                for c in cryptos[:15]:
                    print(f"    {c.get('symbol'):20} {c.get('display_name', '')}")
            
            return True
            
    except Exception as e:
        print(f"  [FALHA] {type(e).__name__}: {e}")
        return False


# ========================================================================
# MAIN
# ========================================================================

async def main():
    print("\n" + "#"*60)
    print("  DERIV CRYPTO COLLECTOR")
    print(f"  Data/Hora: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print("#"*60)
    
    # 1. Encontrar app_id
    app_id, ws = await find_working_app_id()
    
    if not app_id:
        print("\n  Nenhum app_id encontrado. Tentando com 1...")
        app_id = 1
    
    # 2. Coletar dados crypto
    ok = await collect_crypto_data(app_id)
    
    # 3. Testar CryptoIDX
    await test_crypto_idx(app_id)
    
    # Resumo
    print("\n" + "="*60)
    print("  RESUMO")
    print("="*60)
    print(f"  App ID util: {app_id}")
    print(f"  Conexao: {'OK' if ok else 'FALHOU'}")
    print(f"\n  Para usar no indicador:")
    print(f"  -> Deriv funciona via WebSocket")
    print(f"  -> app_id={app_id}")
    print(f"  -> Endpoint: wss://ws.derivws.com/websockets/v3?app_id={app_id}")
    print(f"\n  Para Binomo:")
    print(f"  -> Requer autenticacao (login no navegador)")
    print(f"  -> Nao funciona via Python direto")


if __name__ == "__main__":
    asyncio.run(main())
