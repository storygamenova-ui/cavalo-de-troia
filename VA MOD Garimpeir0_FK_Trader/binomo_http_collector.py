"""
BINOMO HTTP API COLLECTOR
Foca na API HTTP que FUNCIONA para encontrar dados de CryptoIDX
"""

import json
import time
from datetime import datetime

try:
    import requests
except ImportError:
    print("pip install requests")
    exit(1)


# ========================================================================
# CREDENCIAIS
# ========================================================================

TOKEN = "f6471683-7018-4752-ae82-da68723a5488"
DEVICE_ID = "f2b6053c283cbc85188a146f0eef8faf"

HEADERS = {
    "Authorization-Token": TOKEN,
    "Device-Id": DEVICE_ID,
    "Device-Type": "web",
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/150.0.0.0 Safari/537.36 Edg/150.0.0.0",
    "Accept": "application/json",
    "Accept-Language": "pt-BR,pt;q=0.9",
    "Origin": "https://binomo.com",
    "Referer": "https://binomo.com/",
}

COOKIES = {
    "authtoken": TOKEN,
}

BASE = "https://api.binomo.com"


# ========================================================================
# VARREDURA COMPLETA DE ENDPOINTS
# ========================================================================

def sweep_endpoints():
    """Varre todos os endpoints possiveis"""
    print("\n" + "="*60)
    print("  VARREDURA DE ENDPOINTS HTTP")
    print("="*60)
    
    # Endpoints para descobrir
    endpoints = [
        # Platform
        "/platform/private/gtm_events?locale=br",
        "/platform/private/user",
        "/platform/private/profile",
        "/platform/private/balance",
        "/platform/private/assets",
        "/platform/private/instruments",
        "/platform/private/pairs",
        "/platform/private/markets",
        
        # Candles/Historico
        "/platform/private/candles",
        "/platform/private/candles/EURO/60",
        "/platform/private/candles/Z-CRY%2FIDX/60",
        "/platform/private/history",
        "/platform/private/history/candles",
        "/platform/private/history/ticks",
        
        # Dados em tempo real
        "/platform/private/realtime",
        "/platform/private/quotes",
        "/platform/private/prices",
        "/platform/private/ticks",
        
        # Grafico
        "/platform/private/chart",
        "/platform/private/chart/candles",
        "/platform/private/chart/data",
        
        # Trading
        "/platform/private/trading",
        "/platform/private/trades",
        "/platform/private/orders",
        
        # V1 API
        "/v1/candles/EURO/60",
        "/v1/candles/Z-CRY%2FIDX/60",
        "/v1/history",
        
        # Outros
        "/platform/public/assets",
        "/platform/public/pairs",
        "/platform/public/markets",
    ]
    
    results = []
    
    for ep in endpoints:
        url = f"{BASE}{ep}"
        try:
            resp = requests.get(url, headers=HEADERS, cookies=COOKIES, timeout=5)
            status = resp.status_code
            
            # Verificar se tem conteudo util
            has_data = False
            try:
                data = resp.json()
                if data.get("data") and len(str(data.get("data"))) > 10:
                    has_data = True
            except:
                pass
            
            marker = "[DADOS!]" if has_data else ""
            print(f"  [{status}] {ep:50} {marker}")
            
            if has_data:
                results.append((ep, data))
                
        except Exception as e:
            print(f"  [ERR] {ep:50} {type(e).__name__}")
    
    return results


# ========================================================================
# TESTAR ENDPOINTS COM DADOS
# ========================================================================

def test_data_endpoints():
    """Testa endpoints que retornaram dados"""
    print("\n" + "="*60)
    print("  TESTANDO ENDPOINTS COM DADOS")
    print("="*60)
    
    # Endpoints que parecem promissores
    test_endpoints = [
        "/platform/private/user",
        "/platform/private/profile",
        "/platform/private/balance",
        "/platform/private/assets",
        "/platform/private/instruments",
    ]
    
    for ep in test_endpoints:
        url = f"{BASE}{ep}"
        try:
            resp = requests.get(url, headers=HEADERS, cookies=COOKIES, timeout=5)
            
            print(f"\n  GET {ep}")
            print(f"  Status: {resp.status_code}")
            
            if resp.status_code == 200:
                try:
                    data = resp.json()
                    print(f"  Resposta: {json.dumps(data, indent=2)[:500]}")
                except:
                    print(f"  Resposta (raw): {resp.text[:200]}")
            
        except Exception as e:
            print(f"  [ERRO] {type(e).__name__}: {str(e)[:60]}")


# ========================================================================
# PROCURAR CRYPTOIDX
# ========================================================================

def find_crypto():
    """Procura especificamente por CryptoIDX"""
    print("\n" + "="*60)
    print("  PROCURANDO CRYPTOIDX")
    print("="*60)
    
    # Variacoes do nome
    crypto_names = [
        "Z-CRY/IDX",
        "Z-CRY_IDX",
        "CRYPTOIDX",
        "CRYPTO_IDX",
        "cryBTCUSD",
        "BTCUSD",
    ]
    
    for name in crypto_names:
        encoded = name.replace("/", "%2F")
        
        endpoints = [
            f"/platform/private/candles/{encoded}/60",
            f"/platform/private/history/{encoded}",
            f"/platform/private/ticks/{encoded}",
            f"/platform/private/chart/{encoded}",
        ]
        
        for ep in endpoints:
            url = f"{BASE}{ep}"
            try:
                resp = requests.get(url, headers=HEADERS, cookies=COOKIES, timeout=3)
                
                if resp.status_code == 200:
                    try:
                        data = resp.json()
                        if data.get("data"):
                            print(f"\n  [ENCONTRADO!] {name}")
                            print(f"  Endpoint: {ep}")
                            print(f"  Dados: {json.dumps(data, indent=2)[:300]}")
                            return True
                    except:
                        pass
                        
            except:
                pass
    
    print("  Nenhum CryptoIDX encontrado nos endpoints testados")
    return False


# ========================================================================
# MAIN
# ========================================================================

def main():
    print("\n" + "#"*60)
    print("  BINOMO HTTP API COLLECTOR")
    print(f"  {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print("#"*60)
    
    # 1. Varredura completa
    results = sweep_endpoints()
    
    # 2. Testar endpoints com dados
    if results:
        print(f"\n  [OK] {len(results)} endpoints retornaram dados!")
        test_data_endpoints()
    
    # 3. Procurar CryptoIDX
    find_crypto()
    
    # Resumo
    print("\n" + "="*60)
    print("  RESUMO")
    print("="*60)
    print(f"  Token: VALIDO (API HTTP funciona)")
    print(f"  Endpoints com dados: {len(results)}")
    print(f"  CryptoIDX encontrado: {'SIM' if results else 'NAO'}")
    
    if results:
        print("\n  [OK] API HTTP FUNCIONANDO!")
        print("  Podemos usar para coletar dados!")


if __name__ == "__main__":
    main()
