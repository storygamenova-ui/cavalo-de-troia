"""
DERIV - Teste de Simbolos
Encontra o formato correto para crypto no Deriv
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


async def main():
    print("="*60)
    print("  DERIV - PROCURANDO SIMBOLOS CRYPTO")
    print(f"  {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print("="*60)
    
    uri = "wss://ws.derivws.com/websockets/v3?app_id=1"
    
    async with websockets.connect(uri, ping_interval=20, ping_timeout=10) as ws:
        print("[CONECTADO]\n")
        
        # 1. Testar diferentes metodos de listar simbolos
        print("--- TESTANDO LISTAGEM DE SIMBOLOS ---\n")
        
        list_methods = [
            {"active_symbols": "brief"},
            {"active_symbols": "full"},
            {"available_symbols": 1},
            {"symbols_list": 1},
            {"products": 1},
        ]
        
        for msg_dict in list_methods:
            msg = json.dumps(msg_dict)
            print(f"> {msg}")
            await ws.send(msg)
            
            try:
                resp = await asyncio.wait_for(ws.recv(), timeout=3)
                data = json.loads(resp)
                keys = list(data.keys())
                print(f"< Chaves: {keys}")
                
                # Contar itens em cada chave
                for k in keys:
                    v = data[k]
                    if isinstance(v, list):
                        print(f"  {k}: {len(v)} itens")
                        if len(v) > 0 and isinstance(v[0], dict):
                            print(f"  Exemplo: {json.dumps(v[0], indent=2)[:200]}")
                    elif isinstance(v, dict):
                        print(f"  {k}: {list(v.keys())[:10]}")
                    else:
                        print(f"  {k}: {v}")
            except asyncio.TimeoutError:
                print("< Timeout")
            print()
        
        # 2. Testar simbolos de crypto conhecidos
        print("\n--- TESTANDO SIMBOLOS CRYPTO ---\n")
        
        crypto_symbols = [
            "BTCUSD", "ETHUSD", "LTCUSD", "XRPUSD",
            "BTC", "ETH", "LTC", "XRP",
            "R_100", "R_75", "R_50", "R_25", "R_10",
            "frxBTCUSD", "frxETHUSD",
            "cryBTCUSD", "cryETHUSD",
            "BTCUSDT", "ETHUSDT",
            "volatility_100_index", "volatility_75_index",
            "crash_1000_index", "boom_1000_index",
            "JD100", "JD10", "JD25", "JD50",
            "BOOM1000", "BOOM500", "CRASH1000", "CRASH500",
        ]
        
        working_symbols = []
        
        for symbol in crypto_symbols:
            msg = json.dumps({
                "ticks_history": symbol,
                "style": "ticks",
                "end": "latest",
                "count": 1
            })
            
            await ws.send(msg)
            
            try:
                resp = await asyncio.wait_for(ws.recv(), timeout=2)
                data = json.loads(resp)
                
                if "tick" in data:
                    tick = data["tick"]
                    print(f"  [OK] {symbol:25} = {tick.get('quote')} ({tick.get('symbol', '')})")
                    working_symbols.append(symbol)
                elif "error" in data:
                    err = data["error"].get("code", "")
                    if err != "InvalidSymbol":
                        print(f"  [!]  {symbol:25} -> {data['error'].get('message', '')[:50]}")
                # else: ignore other messages
            except asyncio.TimeoutError:
                pass
        
        # 3. Testar pares forex (que sabemos que funcionam)
        print("\n--- TESTANDO FOREX (REFERENCIA) ---\n")
        
        forex_symbols = ["frxEURUSD", "frxGBPUSD", "frxAUDUSD"]
        
        for symbol in forex_symbols:
            msg = json.dumps({
                "ticks_history": symbol,
                "style": "ticks",
                "end": "latest",
                "count": 1
            })
            
            await ws.send(msg)
            
            try:
                resp = await asyncio.wait_for(ws.recv(), timeout=2)
                data = json.loads(resp)
                
                if "tick" in data:
                    tick = data["tick"]
                    print(f"  [OK] {symbol:25} = {tick.get('quote')}")
                elif "error" in data:
                    print(f"  [!]  {symbol:25} -> {data['error'].get('message', '')[:50]}")
            except asyncio.TimeoutError:
                pass
        
        # 4. Testar indices de volatilidade (populares no Deriv)
        print("\n--- TESTANDO INDICES ---\n")
        
        index_symbols = [
            "volatility_10_index", "volatility_25_index", 
            "volatility_50_index", "volatility_75_index", "volatility_100_index",
            "boom_1000_index", "boom_500_index",
            "crash_1000_index", "crash_500_index",
            "smart_v75", "smart_v50", "smart_v25", "smart_v10",
            "JD100", "JD10", "JD25", "JD50",
            "BOOM1000", "BOOM500", "CRASH1000", "CRASH500",
        ]
        
        for symbol in index_symbols:
            msg = json.dumps({
                "ticks_history": symbol,
                "style": "ticks",
                "end": "latest",
                "count": 1
            })
            
            await ws.send(msg)
            
            try:
                resp = await asyncio.wait_for(ws.recv(), timeout=2)
                data = json.loads(resp)
                
                if "tick" in data:
                    tick = data["tick"]
                    print(f"  [OK] {symbol:25} = {tick.get('quote')}")
                    working_symbols.append(symbol)
                elif "error" in data:
                    err = data["error"].get("code", "")
                    if err != "InvalidSymbol":
                        print(f"  [!]  {symbol:25} -> {data['error'].get('message', '')[:50]}")
            except asyncio.TimeoutError:
                pass
        
        # Resumo
        print("\n" + "="*60)
        print("  SIMBOLOS FUNCIONAIS:")
        print("="*60)
        for s in working_symbols:
            print(f"    - {s}")
        
        print(f"\n  Total: {len(working_symbols)} simbolos")


if __name__ == "__main__":
    asyncio.run(main())
