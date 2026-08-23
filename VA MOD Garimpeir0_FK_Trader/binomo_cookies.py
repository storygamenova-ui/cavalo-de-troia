"""
Binomo WebSocket Collector - Captura via Cookies
"""
import asyncio
import json
import websockets
from selenium import webdriver
from selenium.webdriver.chrome.service import Service
from selenium.webdriver.chrome.options import Options
from webdriver_manager.chrome import ChromeDriverManager

# Configura Chrome para modo headless
chrome_options = Options()
chrome_options.add_argument("--headless")
chrome_options.add_argument("--disable-gpu")
chrome_options.add_argument("--no-sandbox")

print("[*] Iniciando Chrome...")
service = Service(ChromeDriverManager().install())
driver = webdriver.Chrome(service=service, options=chrome_options)

try:
    print("[*] Acessando Binomo...")
    driver.get("https://binomo.com/trading")
    
    # Espera carregar
    import time
    time.sleep(5)
    
    # Captura cookies
    cookies = driver.get_cookies()
    print(f"[*] Capturados {len(cookies)} cookies")
    
    # Monta string de cookies para WebSocket
    cookie_str = "; ".join([f"{c['name']}={c['value']}" for c in cookies])
    print(f"[*] Cookies: {cookie_str[:100]}...")
    
    # Captura token via JavaScript
    token = driver.execute_script("""
        return document.cookie.match(/auth_token=([^;]+)/)?.[1] || 
               localStorage.getItem('auth_token') ||
               sessionStorage.getItem('auth_token');
    """)
    print(f"[*] Token: {token}")
    
    # Captura device_id
    device_id = driver.execute_script("""
        return localStorage.getItem('device_id') || 
               document.cookie.match(/device_id=([^;]+)/)?.[1];
    """)
    print(f"[*] Device ID: {device_id}")
    
finally:
    driver.quit()

# Agora tenta conectar ao WebSocket com os cookies
async def connect_ws():
    url = "wss://as.binomo.com/"
    
    headers = {
        "Origin": "https://binomo.com",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36 Edg/150.0.0.0",
        "Accept-Language": "pt-BR,pt;q=0.9,en;q=0.8",
        "Cache-Control": "no-cache",
        "Pragma": "no-cache",
        "Cookie": cookie_str  # cookies capturados
    }
    
    if token:
        headers["Authorization-Token"] = token
    if device_id:
        headers["Device-Id"] = device_id
        headers["Authorization-Version"] = "2"
        headers["Device-Type"] = "web"
    
    print(f"\n[*] Conectando ao WebSocket...")
    print(f"[*] Headers: {json.dumps(headers, indent=2)}")
    
    try:
        async with websockets.connect(url, extra_headers=headers) as ws:
            print("[+] CONECTOU AO WEBSOCKET!")
            
            # Tenta subscrever ao CryptoIDX
            subscribe_msg = json.dumps({"subscribe": "Z-CRY/IDX"})
            await ws.send(subscribe_msg)
            print(f"[>] Enviou: {subscribe_msg}")
            
            # Escuta por 10 segundos
            for i in range(10):
                try:
                    msg = await asyncio.wait_for(ws.recv(), timeout=2)
                    print(f"[<] Recebeu: {msg}")
                except asyncio.TimeoutError:
                    print(f"[...] Aguardando dados... ({i+1}/10)")
                    
    except Exception as e:
        print(f"[-] Erro: {e}")

print("\n[*] Iniciando teste WebSocket...")
asyncio.run(connect_ws())
