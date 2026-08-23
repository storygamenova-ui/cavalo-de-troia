"""
Binomo WebSocket Collector - Versao Final
==========================================
Uso: python binomo_ws.py
"""
import asyncio
import json
import websockets
import sys

# ============================================================
# COLE AQUI OS COOKIES CAPTURADOS DO DEVTOOLS
# Opcao 1: Cole o resultado de "document.cookie" do Console
# Opcao 2: Copie os cookies manualmente da aba Application > Cookies
# ============================================================
COOKIES_DO_USUARIO = """
# COLE AQUI O RESULTADO DE document.cookie
# Exemplo:
# auth_token=abc123; session=xyz789; _ga=GA1.2...
"""

# ============================================================
# OPCIONAL: Token e Device-ID (se encontrou nos Headers)
# ============================================================
AUTH_TOKEN = ""  # ex: f6471683-7018-4752-ae82-da68723a5488
DEVICE_ID = ""   # ex: f2b6053c283cbc85188a146f0eef8faf

# ============================================================
# ENDPOINTS PARA TESTAR (um de cada vez)
# ============================================================
ENDPOINTS = [
    "wss://as.binomo.com/",
    "wss://ws.binomo.com/",
    "wss://prediction-streams.binomo.com/",
]

# Pares CryptoIDX para testar
SYMBOLS = [
    "Z-CRY/IDX",
    "CryptoIDX",
    "CRY/IDX",
    "Z-CRYIDX",
    "crypto_idx",
]

async def test_connection(url, cookies_str, auth_token="", device_id=""):
    """Testa conexao com um endpoint especifico"""
    
    headers = {
        "Origin": "https://binomo.com",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36 Edg/150.0.0.0",
        "Accept-Language": "pt-BR,pt;q=0.9,en;q=0.8",
        "Cache-Control": "no-cache",
        "Pragma": "no-cache",
    }
    
    # Adiciona cookies
    if cookies_str and cookies_str.strip():
        headers["Cookie"] = cookies_str.strip()
    
    # Adiciona token de auth se fornecido
    if auth_token:
        headers["Authorization-Token"] = auth_token
    
    if device_id:
        headers["Device-Id"] = device_id
        headers["Authorization-Version"] = "2"
        headers["Device-Type"] = "web"
    
    print(f"\n{'='*60}")
    print(f"Testando: {url}")
    print(f"Cookies: {'SIM' if cookies_str.strip() else 'NAO'}")
    print(f"Token: {'SIM' if auth_token else 'NAO'}")
    print(f"{'='*60}")
    
    try:
        async with websockets.connect(
            url, 
            extra_headers=headers,
            close_timeout=5,
            open_timeout=10
        ) as ws:
            print(f"[OK] CONECTOU! Status: 101")
            
            # Testa cada simbolo
            for symbol in SYMBOLS:
                try:
                    msg = json.dumps({"subscribe": symbol})
                    await ws.send(msg)
                    print(f"[>] Enviou subscribe: {symbol}")
                    
                    try:
                        resp = await asyncio.wait_for(ws.recv(), timeout=3)
                        print(f"[<] Resposta: {resp[:200]}")
                        
                        # Se recebeu dados, continua escutando
                        if "price" in resp.lower() or "candle" in resp.lower() or "tick" in resp.lower():
                            print(f"\n[SUCESSO] Dados encontrados para {symbol}!")
                            print(f"Mensagem completa: {resp}")
                            
                            # Escuta mais dados por 5 segundos
                            for i in range(5):
                                try:
                                    extra = await asyncio.wait_for(ws.recv(), timeout=2)
                                    print(f"[<] Dado adicional: {extra[:200]}")
                                except asyncio.TimeoutError:
                                    break
                            return True
                            
                    except asyncio.TimeoutError:
                        print(f"[...] Sem resposta para {symbol}")
                        
                except Exception as e:
                    print(f"[!] Erro enviando {symbol}: {e}")
            
            # Se nenhum symbol funcionou, tenta mensagens genericas
            print("\nTentando mensagens genericas...")
            generic_msgs = [
                '{"cmd": "ping"}',
                '{"action": "subscribe", "channel": "quotes"}',
                '{"type": "subscribe", "symbols": ["Z-CRY/IDX"]}',
                '{"event": "subscribe", "data": {"symbol": "Z-CRY/IDX"}}',
            ]
            
            for msg in generic_msgs:
                try:
                    await ws.send(msg)
                    print(f"[>] Generic: {msg}")
                    resp = await asyncio.wait_for(ws.recv(), timeout=2)
                    print(f"[<] Resposta: {resp[:200]}")
                except asyncio.TimeoutError:
                    print(f"[...] Sem resposta")
                except Exception as e:
                    print(f"[!] Erro: {e}")
                    
    except websockets.exceptions.InvalidStatusCode as e:
        print(f"[ERRO] HTTP {e.status_code}")
        return False
    except ConnectionRefusedError:
        print(f"[ERRO] Conexao recusada")
        return False
    except asyncio.TimeoutError:
        print(f"[ERRO] Timeout na conexao")
        return False
    except Exception as e:
        print(f"[ERRO] {type(e).__name__}: {e}")
        return False
    
    return False

async def main():
    cookies = COOKIES_DO_USUARIO.replace("\n", " ").strip()
    
    if not cookies and not AUTH_TOKEN:
        print("="*60)
        print("ERRO: Preciso dos cookies ou token!")
        print("")
        print("1. Abra binomo.com no Chrome")
        print("2. Abra DevTools (F12)")
        print("3. Va na aba Console")
        print("4. Digite: document.cookie")
        print("5. Copie o resultado")
        print("6. Cole na variavel COOKIES_DO_USUARIO deste script")
        print("="*60)
        return
    
    print("="*60)
    print("BINOMO WEBSOCKET COLLECTOR")
    print("="*60)
    
    resultados = []
    
    for endpoint in ENDPOINTS:
        sucesso = await test_connection(endpoint, cookies, AUTH_TOKEN, DEVICE_ID)
        resultados.append((endpoint, sucesso))
        
        if sucesso:
            print(f"\n{'*'*60}")
            print(f"*** ENDPOINT FUNCIONAL: {endpoint} ***")
            print(f"{'*'*60}")
            break
    
    print("\n" + "="*60)
    print("RESUMO:")
    for endpoint, sucesso in resultados:
        status = "FUNCIONA" if sucesso else "FALHOU"
        print(f"  {endpoint}: {status}")

if __name__ == "__main__":
    asyncio.run(main())
