"""
CAPTURA DE TOKEN BINOMO
Execute este script apos fazer login no Binomo
Ele tentara capturar o token automaticamente
"""

import asyncio
import json
import time
import subprocess
import os
from datetime import datetime

try:
    import websockets
except ImportError:
    print("pip install websockets")
    exit(1)


# ========================================================================
# TENTAR CAPTURAR TOKEN VIA CHROME DEVTOOLS
# ========================================================================

async def try_chrome_devtools():
    """Tenta capturar token via Chrome DevTools Protocol"""
    print("\n" + "="*60)
    print("  TENTANDO CAPTURAR TOKEN VIA CHROME DEVTOOLS")
    print("="*60)
    
    # Portas padrao do Chrome DevTools
    ports = [9222, 9223, 9224]
    
    for port in ports:
        try:
            import urllib.request
            url = f"http://localhost:{port}/json"
            req = urllib.request.Request(url)
            resp = urllib.request.urlopen(req, timeout=2)
            data = json.loads(resp.read())
            
            print(f"  [OK] Chrome DevTools encontrado na porta {port}")
            print(f"  Abas abertas: {len(data)}")
            
            for tab in data:
                if "binomo" in tab.get("url", "").lower():
                    print(f"  [BINOMO] {tab.get('title', '')}")
                    print(f"  URL: {tab.get('url', '')}")
                    
            return True
            
        except Exception:
            continue
    
    print("  [!] Chrome DevTools nao encontrado")
    print("  Para ativar:")
    print("  1. Feche todos os Chromes")
    print("  2. Abra Chrome com: chrome --remote-debugging-port=9222")
    print("  3. Faca login no Binomo")
    print("  4. Execute este script novamente")
    
    return False


# ========================================================================
# GUIA VISUAL PARA CAPTURA MANUAL
# ========================================================================

def show_manual_guide():
    """Mostra guia visual para captura manual"""
    print("\n" + "="*60)
    print("  GUIA PARA CAPTURAR TOKEN BINOMO")
    print("="*60)
    
    guide = """
    ┌─────────────────────────────────────────────────────────┐
    │  PASSO 1: ABRA O BINOMO                                │
    │  -> https://binomo.com                                  │
    │  -> Faca LOGIN na sua conta                             │
    └─────────────────────────────────────────────────────────┘
    
    ┌─────────────────────────────────────────────────────────┐
    │  PASSO 2: ABRA O DEVTOOLS                               │
    │  -> Pressione F12                                       │
    │  -> Ou clique direito -> Inspecionar                    │
    └─────────────────────────────────────────────────────────┘
    
    ┌─────────────────────────────────────────────────────────┐
    │  PASSO 3: FILTRE WEBSOCKETS                             │
    │  -> Va na aba "Network" (Rede)                          │
    │  -> Clique no filtro "WS"                               │
    │  -> OU use o filtro: ws://ws.binomo.com                 │
    └─────────────────────────────────────────────────────────┘
    
    ┌─────────────────────────────────────────────────────────┐
    │  PASSO 4: GERE TRAFEGO                                  │
    │  -> No grafico, clique em "Z-CRYPTO IDX"               │
    │  -> Ou mude de ativo                                    │
    │  -> Uma conexao WebSocket deve aparecer                 │
    └─────────────────────────────────────────────────────────┘
    
    ┌─────────────────────────────────────────────────────────┐
    │  PASSO 5: COPIE OS HEADERS                              │
    │  -> Clique na conexao WebSocket                         │
    │  -> Va na aba "Headers"                                 │
    │  -> Procure por:                                        │
    │     - Authorization-Token: xxxxxxxx-xxxx-xxxx-xxxx     │
    │     - Device-Id: xxxxxxxx                               │
    │  -> Copie esses valores                                 │
    └─────────────────────────────────────────────────────────┘
    
    ┌─────────────────────────────────────────────────────────┐
    │  PASSO 6: COLE NO SCRIPT                                │
    │  -> Abra o arquivo: test_binomo_fresh.py                │
    │  -> Cole os valores nas variaveis HEADERS               │
    │  -> Execute: python test_binomo_fresh.py                │
    └─────────────────────────────────────────────────────────┘
    """
    
    print(guide)


# ========================================================================
# MAIN
# ========================================================================

async def main():
    print("\n" + "#"*60)
    print("  CAPTURA DE TOKEN BINOMO")
    print(f"  {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print("#"*60)
    
    # Tentar DevTools automatico
    devtools_ok = await try_chrome_devtools()
    
    if not devtools_ok:
        # Mostrar guia manual
        show_manual_guide()
    
    # Resumo
    print("\n" + "="*60)
    print("  PROXIMO PASSO:")
    print("="*60)
    print("  1. Capture o token conforme o guia acima")
    print("  2. Cole no arquivo test_binomo_fresh.py")
    print("  3. Execute: python test_binomo_fresh.py")
    print("  4. Se funcionar, integramos no indicador!")


if __name__ == "__main__":
    asyncio.run(main())
