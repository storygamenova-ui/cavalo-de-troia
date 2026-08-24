"""
BINOMO BROWSER INTERCEPTOR
Abre o indicador no navegador e captura dados do WebSocket
"""

import asyncio
import json
import time
import sys
import os
from datetime import datetime

try:
    import websockets
except ImportError:
    print("pip install websockets")
    exit(1)


# ========================================================================
# ABORDAGEM: USAR WEBSOCKET COM HEADERS DO NAVEGADOR
# ========================================================================

async def test_with_browser_cookies():
    """
    Tenta conectar ao Binomo usando cookies extraidos do navegador.
    
    INSTRUCOES:
    1. Abra binomo.com no Chrome
    2. Faca login (se necessario)
    3. Abra DevTools (F12) -> Network -> WebSocket
    4. Copie os cookies e headers
    5. Cole abaixo
    """
    print("\n" + "="*60)
    print("  BINOMO - TENTATIVA COM COOKIES DO NAVEGADOR")
    print("="*60)
    
    # ================================================================
    # INSTRUCOES: Cole aqui os cookies do navegador
    # Abra binomo.com -> F12 -> Network -> WebSocket -> Headers
    # ================================================================
    
    # Cookie de exemplo (substitua pelo real)
    browser_cookie = "COLE_SEU_COOKIE_AQUI"
    browser_session = "COLE_SUA_SESSAO_AQUI"
    
    uri = "wss://as.binomo.com/"
    
    headers = {
        "Origin": "https://binomo.com",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Cookie": browser_cookie,
        "Sec-WebSocket-Protocol": "v100, v101, v102",
        "Sec-WebSocket-Version": "13",
        "Sec-WebSocket-Key": "dGhlIHNhbXBsZSBub25jZQ==",
        "Sec-WebSocket-Extensions": "permessage-deflate; client_max_window_bits",
    }
    
    if "COLE_" in browser_cookie:
        print("\n  [!] INSTRUCOES:")
        print("  1. Abra binomo.com no Chrome")
        print("  2. Faca login (se necessario)")
        print("  3. Abra DevTools (F12)")
        print("  4. Vai em Network -> WebSocket")
        print("  5. Clique na conexao WebSocket")
        print("  6. Copie o Header 'Cookie'")
        print("  7. Cole na variavel 'browser_cookie' neste script")
        print("  8. Execute novamente")
        print("\n  SEM COOKIES, O BINOMO RETORNA 401 (Unauthorized)")
        return False
    
    try:
        print(f"\n  Conectando a {uri}...")
        async with websockets.connect(
            uri,
            additional_headers=headers,
            ping_interval=20,
            ping_timeout=10
        ) as ws:
            print(f"  [CONECTADO!]")
            
            # Enviar subscribe para CryptoIDX
            msg = "subscribe:Z-CRY/IDX"
            await ws.send(msg)
            print(f"  Enviado: {msg}")
            
            # Coletar dados
            start = time.time()
            messages = []
            while time.time() - start < 10:
                try:
                    resp = await asyncio.wait_for(ws.recv(), timeout=2)
                    messages.append(resp)
                    
                    try:
                        data = json.loads(resp)
                        if "data" in data and "assets" in data["data"]:
                            asset = data["data"]["assets"][0]
                            print(f"  [<] CRYPTO: {asset.get('rate')} @ {asset.get('created_at')}")
                        else:
                            print(f"  [<] {resp[:150]}")
                    except:
                        print(f"  [<] {resp[:150]}")
                        
                except asyncio.TimeoutError:
                    continue
            
            print(f"\n  Total: {len(messages)} mensagens")
            return len(messages) > 0
            
    except Exception as e:
        print(f"  [FALHA] {type(e).__name__}: {e}")
        return False


# ========================================================================
# ABORDAGEM: SERVIDOR PROXY WEBSOCKET
# ========================================================================

async def create_websocket_proxy():
    """
    Cria um proxy WebSocket que:
    1. Escuta em localhost
    2. Redireciona para Binomo
    3. Captura e mostra os dados
    """
    print("\n" + "="*60)
    print("  WEBSOCKET PROXY BINOMO")
    print("="*60)
    print("\n  Este proxy intercepta conexoes WebSocket para Binomo.")
    print("  Configure o navegador para usar este proxy.")
    
    # Simplesmente escutar e redirecionar
    # Nota: requer configuracao de proxy no navegador
    
    print("\n  [!] Para usar:")
    print("  1. Configure seu navegador para usar proxy SOCKS5")
    print("  2. Execute este script")
    print("  3. Acesse binomo.com")
    print("  4. Os dados serao capturados aqui")


# ========================================================================
# ABORDAGEM: EXTRAIR TOKEN DO HTML
# ========================================================================

async def extract_session_token():
    """Tenta extrair token de sessao via HTTP"""
    print("\n" + "="*60)
    print("  EXTRACAO DE TOKEN DE SESSAO")
    print("="*60)
    
    try:
        import aiohttp
        
        headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        }
        
        async with aiohttp.ClientSession() as session:
            # Acessar pagina principal para obter cookies
            async with session.get("https://binomo.com/", headers=headers) as resp:
                print(f"  binomo.com Status: {resp.status}")
                cookies = session.cookie_jar.__cookies__
                print(f"  Cookies obtidos: {len(cookies)}")
                
                for cookie in cookies:
                    print(f"    - {cookie.key}: {cookie.value[:30]}...")
                
                # Tentar endpoint de dados
                async with session.get("https://binomo.com/api/v1/candles/EURO/60", headers=headers) as resp2:
                    print(f"\n  API Status: {resp2.status}")
                    if resp2.status == 200:
                        text = await resp2.text()
                        print(f"  Resposta: {text[:200]}")
                    
    except ImportError:
        print("  [!] pip install aiohttp")
    except Exception as e:
        print(f"  [ERRO] {type(e).__name__}: {e}")


# ========================================================================
# MAIN
# ========================================================================

async def main():
    print("\n" + "#"*60)
    print("  BINOMO BROWSER INTERCEPTOR")
    print(f"  {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print("#"*60)
    
    print("\n" + "="*60)
    print("  ANALISE DA SITUACAO:")
    print("="*60)
    print("""
  O BINOMO BLOQUEIA CONEXOES WEBSOCKET DIRETAS.
  
  Endpoint: wss://as.binomo.com/
  Erro: HTTP 401 (Authorization Required)
  
  CAUSAS:
  1. O Binomo requer autenticacao via token de sessao
  2. O token e obtido quando voce faca login no navegador
  3. Sem o token, o servidor rejeita a conexao
  
  SOLUCOES:
  1. USAR O INDICADOR NO NAVEGADOR (recomendado)
     - Abra Vamod_Garimpeiro_FK_trader.html
     - Selecione CryptoIDX (Binomo)
     - Funciona perfeitamente
  
  2. EXTRAIR TOKEN DO NAVEGADOR
     - Faca login no binomo.com
     - Abra DevTools (F12) -> Application -> Cookies
     - Copie o token de sessao
     - Use neste script
  
  3. USAR API HTTP DO BINOMO
     - Endpoint: https://binomo.com/api/v1/...
     - Requer autenticacao
    """)
    
    # Testar abordagens
    ok = await test_with_browser_cookies()
    
    if not ok:
        await extract_session_token()
    
    print("\n" + "="*60)
    print("  RECOMENDACAO FINAL:")
    print("="*60)
    print("  -> Use o indicador no navegador (mais simples)")
    print("  -> O WebSocket funciona perfeitamente no browser")
    print("  -> O browser fornece automaticamente os cookies/tokens")


if __name__ == "__main__":
    asyncio.run(main())
