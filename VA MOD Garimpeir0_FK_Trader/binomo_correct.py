"""
BINOMO WEBSOCKET - Formato Correto
====================================
Descoberto via engenharia reversa do javas_MOD_vanilla.js

Formato Binomo:
- Subscribe: texto puro "subscribe:PAIRNAME" (NAO JSON!)
- Resposta: {"data": [{"assets": [{"created_at": "...", "rate": 641.867}]}]}
"""
import asyncio
import json
import websockets
import os

AUTH_TOKEN = os.getenv("BINOMO_AUTH_TOKEN", "")
DEVICE_ID = os.getenv("BINOMO_DEVICE_ID", "")

COOKIE_STR = (
    f"authtoken={AUTH_TOKEN}; "
    f"device_id={DEVICE_ID}; "
    "device_type=web; "
    "tarLang=default=pt; "
    "home_page_geo=pt"
)

# Pares do Binomo (descobertos no JS original)
BINOMO_PAIRS = [
    "Z-CRY/IDX",
    "EURUSD",
    "GBPUSD",
    "USDJPY",
    "AUDUSD",
    "USDCAD",
    "EURJPY",
    "GBPJPY",
    "NZDUSD",
    "USDCHF",
    "BTCUSD",
    "ETHUSD",
    "OTC_EURUSD",
    "OTC_GBPUSD",
]

async def test():
    url = "wss://as.binomo.com/"
    
    headers = {
        "Host": "as.binomo.com",
        "Origin": "https://binomo.com",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36 Edg/150.0.0.0",
        "Accept-Language": "pt-BR,pt;q=0.9,en;q=0.8",
        "Accept-Encoding": "gzip, deflate, br, zstd",
        "Cache-Control": "no-cache",
        "Pragma": "no-cache",
        "Cookie": COOKIE_STR,
        "Authorization-Token": AUTH_TOKEN,
        "Authorization-Version": "2",
        "Device-Id": DEVICE_ID,
        "Device-Type": "web",
    }
    
    print("="*60)
    print("BINOMO WEBSOCKET - TESTE COM FORMATO CORRETO")
    print("Formato: subscribe:PAIRNAME (texto puro)")
    print("="*60)
    
    try:
        async with websockets.connect(
            url,
            additional_headers=headers,
            close_timeout=5,
            open_timeout=10,
        ) as ws:
            print("[OK] CONECTOU ao WebSocket!")
            print("")
            
            # Testa cada par com o formato correto
            for pair in BINOMO_PAIRS:
                try:
                    msg = f"subscribe:{pair}"
                    await ws.send(msg)
                    print(f"[>] Enviou: {msg}")
                    
                    try:
                        resp = await asyncio.wait_for(ws.recv(), timeout=3)
                        print(f"[<] Resposta: {resp[:300]}")
                        
                        # Verifica se tem dados
                        data = json.loads(resp)
                        if "data" in data:
                            print(f"  >> DADOS ENCONTRADOS para {pair}!")
                            # Escuta mais dados
                            for i in range(5):
                                try:
                                    extra = await asyncio.wait_for(ws.recv(), timeout=2)
                                    extra_data = json.loads(extra)
                                    if "data" in extra_data and extra_data["data"]:
                                        assets = extra_data["data"][0].get("assets", [])
                                        if assets:
                                            rate = assets[0].get("rate", "?")
                                            created = assets[0].get("created_at", "?")
                                            print(f"  >> Preco: {rate} | Hora: {created}")
                                except asyncio.TimeoutError:
                                    break
                            print(f"\n{'*'*60}")
                            print(f"PAR FUNCIONAL: {pair}")
                            print(f"{'*'*60}\n")
                            
                    except asyncio.TimeoutError:
                        print(f"[...] Sem resposta para {pair}")
                        
                except Exception as e:
                    print(f"[!] Erro: {e}")
                    
    except Exception as e:
        print(f"[ERRO] {type(e).__name__}: {e}")

asyncio.run(test())
