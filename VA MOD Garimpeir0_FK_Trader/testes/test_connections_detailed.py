"""
Teste Detalhado de Conexões WebSocket
Testa as 3 plataformas: OlympTrade, Binary, Binomo
"""

import asyncio
import json
import logging
import ssl
import time
from datetime import datetime

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s'
)

try:
    import websockets
except ImportError:
    logging.error("Instale websockets: pip install websockets")
    exit(1)


# ========================================================================
# TESTE 1: OlympTrade
# ========================================================================

async def test_olymptrade():
    """Testa conexão WebSocket com OlympTrade"""
    print("\n" + "="*60)
    print("[WS] TESTANDO: OlympTrade")
    print("="*60)
    
    uri = "wss://olymptrade.com/ds/v4"
    
    # Tentar com diferentes configurações
    configs = [
        {"name": "Sem headers", "headers": {}},
        {"name": "Com Origin", "headers": {"Origin": "https://olymptrade.com"}},
        {"name": "Com User-Agent", "headers": {
            "Origin": "https://olymptrade.com",
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
        }},
    ]
    
    for config in configs:
        try:
            print(f"\n  Tentativa: {config['name']}")
            print(f"  URI: {uri}")
            
            extra_headers = config["headers"] if config["headers"] else None
            
            async with websockets.connect(
                uri,
                additional_headers=extra_headers,
                ping_interval=20,
                ping_timeout=10
            ) as websocket:
                print(f"  [OK] Conectado!")
                
                # Enviar mensagem de inscrição
                msg = '[{"t":2,"e":4,"d":[{"p":"EURUSD","tf":60}]}]'
                await websocket.send(msg)
                print(f"  [>] Enviado: {msg}")
                
                # Aguardar resposta
                try:
                    response = await asyncio.wait_for(websocket.recv(), timeout=5)
                    print(f"  [<] Recebido: {response[:200]}...")
                    
                    # Analisar dados
                    try:
                        data = json.loads(response)
                        print(f"  [DATA] Dados JSON válidos: {len(data)} elementos")
                        if len(data) > 0:
                            print(f"  [DATA] Primeiro elemento: {json.dumps(data[0], indent=2)[:300]}")
                    except json.JSONDecodeError:
                        print(f"  [!] Dados não são JSON válido")
                    
                    return True, response
                    
                except asyncio.TimeoutError:
                    print(f"  [TIME] Timeout aguardando resposta")
                    return False, None
                    
        except Exception as e:
            print(f"  [FAIL] Falhou: {type(e).__name__}: {e}")
            continue
    
    return False, None


# ========================================================================
# TESTE 2: Binary.com
# ========================================================================

async def test_binary():
    """Testa conexão WebSocket com Binary.com"""
    print("\n" + "="*60)
    print("[WS] TESTANDO: Binary.com")
    print("="*60)
    
    uri = "wss://blue.binaryws.com/websockets/v3?app_id=1&l=RU"
    
    configs = [
        {"name": "Sem headers", "headers": {}},
        {"name": "Com Origin", "headers": {"Origin": "https://binary.com"}},
        {"name": "Com User-Agent", "headers": {
            "Origin": "https://binary.com",
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
        }},
    ]
    
    for config in configs:
        try:
            print(f"\n  Tentativa: {config['name']}")
            print(f"  URI: {uri}")
            
            extra_headers = config["headers"] if config["headers"] else None
            
            async with websockets.connect(
                uri,
                additional_headers=extra_headers,
                ping_interval=20,
                ping_timeout=10
            ) as websocket:
                print(f"  [OK] Conectado!")
                
                # Enviar solicitação de ticks
                msg = json.dumps({
                    "ticks_history": "frxEURUSD",
                    "style": "ticks",
                    "end": "latest",
                    "count": 20,
                    "subscribe": 1,
                    "req_id": 1,
                    "passthrough": {}
                })
                await websocket.send(msg)
                print(f"  [>] Enviado: {msg[:100]}...")
                
                # Aguardar resposta
                try:
                    response = await asyncio.wait_for(websocket.recv(), timeout=5)
                    print(f"  [<] Recebido: {response[:200]}...")
                    
                    # Analisar dados
                    try:
                        data = json.loads(response)
                        print(f"  [DATA] Dados JSON válidos")
                        if "tick" in data:
                            print(f"  [DATA] Tick: {json.dumps(data['tick'], indent=2)[:200]}")
                        elif "history" in data:
                            print(f"  [DATA] History: {len(data['history'].get('ticks', []))} ticks")
                        else:
                            print(f"  [DATA] Chaves: {list(data.keys())}")
                    except json.JSONDecodeError:
                        print(f"  [!] Dados não são JSON válido")
                    
                    return True, response
                    
                except asyncio.TimeoutError:
                    print(f"  [TIME] Timeout aguardando resposta")
                    return False, None
                    
        except Exception as e:
            print(f"  [FAIL] Falhou: {type(e).__name__}: {e}")
            continue
    
    return False, None


# ========================================================================
# TESTE 3: Binomo
# ========================================================================

async def test_binomo():
    """Testa conexão WebSocket com Binomo"""
    print("\n" + "="*60)
    print("[WS] TESTANDO: Binomo")
    print("="*60)
    
    uri = "wss://as.binomo.com/"
    
    configs = [
        {"name": "Com Origin básico", "headers": {
            "Origin": "https://binomo.com",
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
        }},
        {"name": "Com Accept-Language", "headers": {
            "Origin": "https://binomo.com",
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            "Accept-Language": "pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7"
        }},
    ]
    
    for config in configs:
        try:
            print(f"\n  Tentativa: {config['name']}")
            print(f"  URI: {uri}")
            
            async with websockets.connect(
                uri,
                additional_headers=config["headers"],
                ping_interval=20,
                ping_timeout=10
            ) as websocket:
                print(f"  [OK] Conectado!")
                
                # Enviar inscrição para EURUSD
                msg = "subscribe:EURO"
                await websocket.send(msg)
                print(f"  [>] Enviado: {msg}")
                
                # Aguardar resposta
                try:
                    response = await asyncio.wait_for(websocket.recv(), timeout=5)
                    print(f"  [<] Recebido: {response[:200]}...")
                    
                    # Analisar dados
                    try:
                        data = json.loads(response)
                        print(f"  [DATA] Dados JSON válidos")
                        if "data" in data and "assets" in data["data"]:
                            asset = data["data"]["assets"][0]
                            print(f"  [DATA] Ativo: {asset.get('ric', 'N/A')}")
                            print(f"  [DATA] Preço: {asset.get('rate', 'N/A')}")
                            print(f"  [DATA] Timestamp: {asset.get('created_at', 'N/A')}")
                        else:
                            print(f"  [DATA] Chaves: {list(data.keys())}")
                    except json.JSONDecodeError:
                        print(f"  [!] Dados não são JSON válido")
                    
                    return True, response
                    
                except asyncio.TimeoutError:
                    print(f"  [TIME] Timeout aguardando resposta")
                    return False, None
                    
        except Exception as e:
            print(f"  [FAIL] Falhou: {type(e).__name__}: {e}")
            continue
    
    return False, None


# ========================================================================
# TESTE HTTP (verificar se os servidores estão respondendo)
# ========================================================================

async def test_http_endpoints():
    """Testa se os endpoints HTTP estão respondendo"""
    print("\n" + "="*60)
    print("[HTTP] TESTANDO: Endpoints HTTP")
    print("="*60)
    
    endpoints = [
        ("OlympTrade", "https://olymptrade.com"),
        ("Binary", "https://binary.com"),
        ("Binomo", "https://binomo.com"),
    ]
    
    try:
        import aiohttp
        has_aiohttp = True
    except ImportError:
        has_aiohttp = False
        print("  [!] aiohttp não instalado (pip install aiohttp)")
        print("  Usando websockets para teste HTTP básico...")
    
    for name, url in endpoints:
        try:
            print(f"\n  Testando: {name} ({url})")
            
            if has_aiohttp:
                async with aiohttp.ClientSession() as session:
                    async with session.get(url, timeout=aiohttp.ClientTimeout(total=5)) as resp:
                        print(f"  [DATA] Status: {resp.status}")
                        print(f"  [DATA] Headers: {dict(list(resp.headers.items())[:5])}")
            else:
                # Usar websockets para verificar se o host responde
                import socket
                host = url.replace("https://", "").replace("http://", "")
                try:
                    socket.create_connection((host, 443), timeout=5)
                    print(f"  [OK] Porta 443 acessível")
                except Exception as e:
                    print(f"  [FAIL] Porta 443 inacessível: {e}")
                    
        except Exception as e:
            print(f"  [FAIL] Falhou: {e}")


# ========================================================================
# MAIN
# ========================================================================

async def main():
    print("\n" + "="*60)
    print("   TESTE DE CONEXÕES - VA MOD Garimpeiro FK Trader")
    print("   Data/Hora:", datetime.now().strftime("%Y-%m-%d %H:%M:%S"))
    print("="*60)
    
    results = {}
    
    # Testar cada plataforma
    ot_ok, ot_data = await test_olymptrade()
    results["OlympTrade"] = ot_ok
    
    bin_ok, bin_data = await test_binary()
    results["Binary"] = bin_ok
    
    binomo_ok, binomo_data = await test_binomo()
    results["Binomo"] = binomo_ok
    
    # Testar endpoints HTTP
    await test_http_endpoints()
    
    # Resumo
    print("\n" + "="*60)
    print("[DATA] RESUMO DOS TESTES")
    print("="*60)
    
    for platform, success in results.items():
        status = "OK" if success else "FALHOU"
        print(f"  {platform:15} : {status}")
    
    print("\n[INFO] ANÁLISE:")
    
    if all(results.values()):
        print("  OK - Todas as plataformas estao acessiveis!")
        print("  O indicador pode buscar dados de todas as fontes.")
    elif any(results.values()):
        working = [k for k, v in results.items() if v]
        print(f"  AVISO - Apenas {', '.join(working)} esta acessivel.")
        print("  O indicador pode funcionar parcialmente.")
    else:
        print("  FALHA - Nenhuma plataforma acessivel via WebSocket direto.")
        print("  Possiveis causas:")
        print("     - Restricoes geograficas/IP")
        print("     - Necessidade de contexto de navegador")
        print("     - Autenticacao necessaria")
        print("     - Servidores fora do ar")
    
    print("\nNOTA: O indicador HTML funciona em navegador porque:")
    print("   - Tem contexto de seguranca do navegador (Origin)")
    print("   - Pode usar cookies de sessao")
    print("   - Nao tem restricoes CORS no WebSocket")


if __name__ == "__main__":
    asyncio.run(main())
