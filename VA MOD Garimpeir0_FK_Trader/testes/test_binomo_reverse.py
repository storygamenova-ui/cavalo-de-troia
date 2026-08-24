"""
BINOMO REVERSE ENGINEERING - CryptoIDX
Testa multiplos endpoints, headers e protocolos
"""

import asyncio
import json
import ssl
import socket
import time
import struct
from datetime import datetime

try:
    import websockets
except ImportError:
    print("pip install websockets")
    exit(1)


# ========================================================================
# CRYPTO IDX IDENTIFIERS
# ========================================================================

CRYPTO_IDX_VAL = "Z-CRY/IDX"
CRYPTO_IDX_ID = "Z-CRY_IDX"

# ========================================================================
# TESTE 1: DNS E CONECTIVIDADE BASICA
# ========================================================================

def test_dns():
    """Verifica resolucao DNS de todos os subdominios Binomo"""
    print("\n" + "="*60)
    print("  TESTE 1: DNS E CONECTIVIDADE")
    print("="*60)
    
    hosts = [
        ("as.binomo.com", 443),
        ("binomo.com", 443),
        ("www.binomo.com", 443),
        ("api.binomo.com", 443),
        ("app.binomo.com", 443),
        ("cdn.binomo.com", 443),
        ("ws.binomo.com", 443),
        ("socket.binomo.com", 443),
        ("stream.binomo.com", 443),
        ("feed.binomo.com", 443),
        ("data.binomo.com", 443),
        ("quotes.binomo.com", 443),
    ]
    
    for host, port in hosts:
        try:
            ip = socket.gethostbyname(host)
            # Testar conexao TCP
            sock = socket.create_connection((host, port), timeout=3)
            sock.close()
            print(f"  [OK] {host:30} -> {ip:15} (porta {port} aberta)")
        except socket.gaierror:
            print(f"  [DNS FAIL] {host:30} -> Nao resolvido")
        except socket.timeout:
            print(f"  [TIMEOUT] {host:30} -> Timeout na conexao")
        except ConnectionRefusedError:
            print(f"  [REFUSED] {host:30} -> Conexao recusada")
        except Exception as e:
            print(f"  [ERROR] {host:30} -> {type(e).__name__}")


# ========================================================================
# TESTE 2: DIFERENTES ENDPOINTS WEBSOCKET
# ========================================================================

async def test_websocket_endpoints():
    """Testa todos os endpoints WebSocket possiveis"""
    print("\n" + "="*60)
    print("  TESTE 2: ENDPOINTS WEBSOCKET")
    print("="*60)
    
    endpoints = [
        "wss://as.binomo.com/",
        "wss://binomo.com/ws",
        "wss://www.binomo.com/ws",
        "wss://api.binomo.com/ws",
        "wss://app.binomo.com/ws",
        "wss://ws.binomo.com/",
        "wss://socket.binomo.com/",
        "wss://stream.binomo.com/",
        "wss://feed.binomo.com/",
        "wss://data.binomo.com/ws",
        "wss://quotes.binomo.com/ws",
        "wss://as.binomo.com/ws",
        "wss://as.binomo.com/socket",
        "wss://as.binomo.com/websocket",
    ]
    
    headers_configs = [
        {
            "name": "Sem headers",
            "headers": {}
        },
        {
            "name": "Origin binomo.com",
            "headers": {"Origin": "https://binomo.com"}
        },
        {
            "name": "Origin + UA",
            "headers": {
                "Origin": "https://binomo.com",
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
            }
        },
        {
            "name": "Full browser headers",
            "headers": {
                "Origin": "https://binomo.com",
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
                "Accept-Language": "pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7",
                "Accept-Encoding": "gzip, deflate, br",
                "Cache-Control": "no-cache",
                "Pragma": "no-cache",
            }
        },
    ]
    
    working = []
    
    for endpoint in endpoints:
        for config in headers_configs:
            try:
                print(f"\n  Tentando: {endpoint}")
                print(f"  Headers: {config['name']}")
                
                extra = config["headers"] if config["headers"] else None
                
                async with websockets.connect(
                    endpoint,
                    additional_headers=extra,
                    ping_interval=None,
                    open_timeout=3,
                    close_timeout=3
                ) as ws:
                    print(f"  [CONECTADO!] Enviando subscribe...")
                    
                    # Tentar diferentes formatos de subscribe
                    subscribe_msgs = [
                        f"subscribe:{CRYPTO_IDX_VAL}",
                        f"subscribe:Z-CRY/IDX",
                        json.dumps({"action": "subscribe", "pair": CRYPTO_IDX_VAL}),
                        json.dumps({"type": "subscribe", "instrument": CRYPTO_IDX_VAL}),
                    ]
                    
                    for msg in subscribe_msgs:
                        try:
                            await ws.send(msg)
                            print(f"  [>] {msg}")
                            
                            response = await asyncio.wait_for(ws.recv(), timeout=3)
                            print(f"  [<] {response[:200]}")
                            working.append((endpoint, config["name"], msg))
                            
                        except asyncio.TimeoutError:
                            print(f"  [TIMEOUT] Sem resposta")
                        except Exception as e:
                            print(f"  [ERRO] {e}")
                    
            except Exception as e:
                err = str(e)[:80]
                if "502" in err or "401" in err or "403" in err:
                    print(f"  [REJEITADO] {err}")
                elif "Timeout" in err or "timed out" in err:
                    print(f"  [TIMEOUT] {err}")
                else:
                    print(f"  [ERRO] {type(e).__name__}: {err}")
    
    return working


# ========================================================================
# TESTE 3: PROTOCOLO BINOMO (análise de pacotes)
# ========================================================================

async def test_binomo_protocol():
    """Testa o protocolo exato do Binomo"""
    print("\n" + "="*60)
    print("  TESTE 3: PROTOCOLO BINOMO DETALHADO")
    print("="*60)
    
    uri = "wss://as.binomo.com/"
    headers = {
        "Origin": "https://binomo.com",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    }
    
    try:
        print(f"  Conectando a {uri}...")
        async with websockets.connect(
            uri,
            additional_headers=headers,
            ping_interval=20,
            ping_timeout=10
        ) as ws:
            print(f"  [CONECTADO!]")
            
            # 1. Enviar subscribe para CryptoIDX
            msg = f"subscribe:{CRYPTO_IDX_VAL}"
            print(f"\n  Enviando: {msg}")
            await ws.send(msg)
            
            # 2. Coletar todas as respostas por 10 segundos
            print(f"  Coletando dados por 10 segundos...")
            messages = []
            start = time.time()
            
            while time.time() - start < 10:
                try:
                    response = await asyncio.wait_for(ws.recv(), timeout=2)
                    messages.append(response)
                    
                    # Tentar parsear JSON
                    try:
                        data = json.loads(response)
                        print(f"  [<] JSON: {json.dumps(data, indent=2)[:300]}")
                    except:
                        print(f"  [<] RAW: {response[:200]}")
                        
                except asyncio.TimeoutError:
                    continue
                except Exception as e:
                    print(f"  [ERRO] {e}")
                    break
            
            print(f"\n  Total de mensagens recebidas: {len(messages)}")
            
            # 3. Analisar dados recebidos
            if messages:
                print(f"\n  Analise das mensagens:")
                for i, msg in enumerate(messages[:5]):
                    print(f"  Msg {i+1}: {msg[:150]}")
            
            return messages
            
    except Exception as e:
        print(f"  [FALHA] {type(e).__name__}: {e}")
        return []


# ========================================================================
# TESTE 4: HTTP API BINOMO
# ========================================================================

async def test_binomo_http():
    """Testa endpoints HTTP da API Binomo"""
    print("\n" + "="*60)
    print("  TESTE 4: HTTP API BINOMO")
    print("="*60)
    
    try:
        import aiohttp
    except ImportError:
        print("  [!] aiohttp nao instalado. pip install aiohttp")
        print("  Tentando com urllib...")
        
        import urllib.request
        import ssl as ssl_mod
        
        urls = [
            "https://binomo.com/",
            "https://as.binomo.com/",
            "https://api.binomo.com/",
        ]
        
        ctx = ssl_mod.create_default_context()
        
        for url in urls:
            try:
                req = urllib.request.Request(url, headers={
                    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
                    "Accept": "text/html,application/json"
                })
                resp = urllib.request.urlopen(req, timeout=5, context=ctx)
                print(f"  [OK] {url} -> Status {resp.status}")
                data = resp.read(500).decode('utf-8', errors='ignore')
                print(f"  Conteudo: {data[:200]}...")
            except Exception as e:
                print(f"  [ERRO] {url} -> {type(e).__name__}")
        
        return
    
    # Com aiohttp
    async with aiohttp.ClientSession() as session:
        urls = [
            "https://binomo.com/",
            "https://as.binomo.com/",
            "https://api.binomo.com/",
        ]
        
        for url in urls:
            try:
                async with session.get(url, timeout=aiohttp.ClientTimeout(total=5)) as resp:
                    print(f"  [OK] {url} -> Status {resp.status}")
                    text = await resp.text()
                    print(f"  Conteudo: {text[:200]}...")
            except Exception as e:
                print(f"  [ERRO] {url} -> {type(e).__name__}")


# ========================================================================
# TESTE 5: WEBSOCKET COM SSL MODERNO
# ========================================================================

async def test_ssl_versions():
    """Testa diferentes versoes SSL"""
    print("\n" + "="*60)
    print("  TESTE 5: VERSIONES SSL/TLS")
    print("="*60)
    
    uri = "wss://as.binomo.com/"
    headers = {
        "Origin": "https://binomo.com",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
    }
    
    ssl_configs = [
        ("SSL padrao", ssl.create_default_context()),
        ("SSL com verify False", None),
    ]
    
    for name, ssl_ctx in ssl_configs:
        try:
            print(f"\n  Config: {name}")
            async with websockets.connect(
                uri,
                additional_headers=headers,
                ssl=ssl_ctx,
                ping_interval=None,
                open_timeout=5
            ) as ws:
                print(f"  [CONECTADO!]")
                
                msg = f"subscribe:{CRYPTO_IDX_VAL}"
                await ws.send(msg)
                print(f"  Enviado: {msg}")
                
                try:
                    resp = await asyncio.wait_for(ws.recv(), timeout=5)
                    print(f"  Recebido: {resp[:200]}")
                except asyncio.TimeoutError:
                    print(f"  Timeout - sem resposta")
                    
        except Exception as e:
            print(f"  [FALHA] {type(e).__name__}: {str(e)[:100]}")


# ========================================================================
# TESTE 6: BINARI.COM (Deriv) - alternativa
# ========================================================================

async def test_deriv_websocket():
    """Testa Deriv (antigo Binary.com) - pode ter CryptoIDX"""
    print("\n" + "="*60)
    print("  TESTE 6: DERIV (BINARY.COM) - CRYPTO IDX")
    print("="*60)
    
    # Deriv usa app_id especifico
    endpoints = [
        "wss://ws.derivws.com/websockets/v3?app_id=1089",
        "wss://ws.derivws.com/websockets/v3?app_id=1638",
        "wss://ws.binaryws.com/websockets/v3?app_id=1",
    ]
    
    for uri in endpoints:
        try:
            print(f"\n  Tentando: {uri}")
            
            async with websockets.connect(
                uri,
                ping_interval=20,
                ping_timeout=10
            ) as ws:
                print(f"  [CONECTADO!]")
                
                # Solicitar lista de pares disponiveis
                msg = json.dumps({
                    "ticks_history": "R_100",
                    "style": "ticks",
                    "end": "latest",
                    "count": 5,
                    "subscribe": 1
                })
                await ws.send(msg)
                print(f"  Enviado: R_100 ticks")
                
                try:
                    resp = await asyncio.wait_for(ws.recv(), timeout=5)
                    data = json.loads(resp)
                    print(f"  [<] Chaves: {list(data.keys())}")
                    
                    if "tick" in data:
                        tick = data["tick"]
                        print(f"  [<] Tick: {tick.get('symbol')} = {tick.get('quote')} @ {tick.get('epoch')}")
                    
                    # Agora tentar pegar crypto
                    msg2 = json.dumps({
                        "ticks_history": "cryBTCUSD",
                        "style": "ticks",
                        "end": "latest",
                        "count": 5,
                        "subscribe": 1
                    })
                    await ws.send(msg2)
                    
                    resp2 = await asyncio.wait_for(ws.recv(), timeout=5)
                    data2 = json.loads(resp2)
                    print(f"\n  Crypto [<] Chaves: {list(data2.keys())}")
                    
                    if "tick" in data2:
                        tick = data2["tick"]
                        print(f"  [<] Crypto: {tick.get('symbol')} = {tick.get('quote')}")
                    
                    return True
                    
                except asyncio.TimeoutError:
                    print(f"  Timeout")
                    
        except Exception as e:
            print(f"  [FALHA] {type(e).__name__}: {str(e)[:100]}")
    
    return False


# ========================================================================
# MAIN
# ========================================================================

async def main():
    print("\n" + "#"*60)
    print("  BINOMO REVERSE ENGINEERING - CryptoIDX")
    print(f"  Data/Hora: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print("#"*60)
    
    # Teste 1: DNS
    test_dns()
    
    # Teste 2: Endpoints WebSocket
    working = await test_websocket_endpoints()
    
    # Teste 3: Protocolo detalhado
    messages = await test_binomo_protocol()
    
    # Teste 4: HTTP API
    await test_binomo_http()
    
    # Teste 5: SSL
    await test_ssl_versions()
    
    # Teste 6: Deriv/Binary como alternativa
    deriv_ok = await test_deriv_websocket()
    
    # Resumo
    print("\n" + "="*60)
    print("  RESUMO FINAL")
    print("="*60)
    
    if working:
        print(f"\n  [OK] Endpoints funcionando:")
        for ep, cfg, msg in working:
            print(f"    - {ep} ({cfg}) com msg: {msg}")
    
    if messages:
        print(f"\n  [OK] Mensagens recebidas do Binomo: {len(messages)}")
    
    if deriv_ok:
        print(f"\n  [OK] Deriv/Binary.com funciona como alternativa!")
    
    print("\n  RECOMENDACAO:")
    if not working and not messages:
        print("  -> Binomo bloqueia conexoes WebSocket diretas.")
        print("  -> Use o indicador no navegador (funciona perfeitamente).")
        print("  -> Considere Deriv/Binary como alternativa para coleta.")
    else:
        print("  -> Binomo acessivel! Configure o coletor.")


if __name__ == "__main__":
    asyncio.run(main())
