"""
BINOMO CRYPTOIDX COLLECTOR - VERSAO DEFINITIVA
Engenharia reversa completa do WebSocket Binomo
"""

import asyncio
import json
import time
import sys
from datetime import datetime

try:
    import websockets
except ImportError:
    print("pip install websockets")
    exit(1)


# ========================================================================
# CONFIGURACAO - ENDPOINTS E TOKENS
# ========================================================================

# Endpoints descobertos via DevTools
ENDPOINTS = [
    "wss://ws.binomo.com/stream",
    "wss://as.binomo.com/",
    "wss://ws.binomo.com/",
    "wss://as.binomo.com/stream",
]

# Headers obrigatorios
HEADERS = {
    "Authorization-Token": "COLE_SEU_TOKEN_AQUI",
    "Device-Id": "COLE_SEU_DEVICE_ID_AQUI",
    "Device-Type": "web",
    "Origin": "https://binomo.com",
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
}

# CryptoIDX
CRYPTO_IDX = "Z-CRY/IDX"


# ========================================================================
# TESTE 1: VARREDURA COMPLETA DE ENDPOINTS
# ========================================================================

async def sweep_endpoints():
    """Testa todos os endpoints possiveis"""
    print("\n" + "="*60)
    print("  [1/4] VARREDURA DE ENDPOINTS")
    print("="*60)
    
    working = []
    
    for endpoint in ENDPOINTS:
        print(f"\n  Testando: {endpoint}")
        
        # Testar com headers completos
        try:
            async with websockets.connect(
                endpoint,
                additional_headers=HEADERS,
                ping_interval=None,
                open_timeout=5,
                close_timeout=3
            ) as ws:
                print(f"    [OK] Conectou!")
                
                # Coletar mensagens iniciais
                msgs = []
                for _ in range(3):
                    try:
                        msg = await asyncio.wait_for(ws.recv(), timeout=2)
                        msgs.append(msg)
                        print(f"    [<] {msg[:100]}")
                    except asyncio.TimeoutError:
                        break
                
                working.append((endpoint, msgs))
                
        except Exception as e:
            err = str(e)
            if "401" in err:
                print(f"    [401] Nao autenticado")
            elif "403" in err:
                print(f"    [403] Proibido")
            elif "502" in err:
                print(f"    [502] Bad Gateway")
            elif "404" in err:
                print(f"    [404] Nao encontrado")
            elif "timed out" in err.lower() or "Timeout" in err:
                print(f"    [TIMEOUT]")
            else:
                print(f"    [ERRO] {type(e).__name__}: {err[:60]}")
    
    return working


# ========================================================================
# TESTE 2: FORMATOS DE SUBSCRIBE
# ========================================================================

async def test_subscribe_formats(endpoint):
    """Testa diferentes formatos de mensagem"""
    print("\n" + "="*60)
    print("  [2/4] FORMATOS DE SUBSCRIBE")
    print("="*60)
    
    formats = [
        # Formato 1: Texto simples (original do JS)
        f"subscribe:{CRYPTO_IDX}",
        
        # Formato 2: JSON basico
        json.dumps({"action": "subscribe", "instrument": CRYPTO_IDX}),
        
        # Formato 3: JSON com type
        json.dumps({"type": "subscribe", "pair": CRYPTO_IDX}),
        
        # Formato 4: JSON com command
        json.dumps({"command": "subscribe", "symbol": CRYPTO_IDX}),
        
        # Formato 5: JSON com channel
        json.dumps({"channel": "subscribe", "data": CRYPTO_IDX}),
        
        # Formato 6: Apenas o nome do ativo
        CRYPTO_IDX,
        
        # Formato 7: Formato Binomo API
        json.dumps({"t": 2, "e": 4, "d": [{"p": CRYPTO_IDX, "tf": 60}]}),
        
        # Formato 8: Outro formato Binomo
        json.dumps({"event": "subscribe", "data": {"instrument": CRYPTO_IDX}}),
    ]
    
    try:
        async with websockets.connect(
            endpoint,
            additional_headers=HEADERS,
            ping_interval=None,
            open_timeout=5,
            close_timeout=3
        ) as ws:
            print(f"  Conectado a {endpoint}")
            
            for fmt in formats:
                print(f"\n  Tentando: {fmt[:80]}")
                
                try:
                    await ws.send(fmt)
                    
                    # Aguardar resposta
                    start = time.time()
                    while time.time() - start < 2:
                        try:
                            resp = await asyncio.wait_for(ws.recv(), timeout=1)
                            print(f"    [<] {resp[:150]}")
                            
                            # Se receber dados de preco, SUCCESS!
                            if "rate" in resp or "price" in resp or "quote" in resp:
                                print(f"    *** DADOS DE PRECO RECEBIDOS! ***")
                                return True, resp
                            
                        except asyncio.TimeoutError:
                            break
                            
                except Exception as e:
                    print(f"    [ERRO] {type(e).__name__}: {str(e)[:60]}")
            
            return False, None
            
    except Exception as e:
        print(f"  [FALHA] {type(e).__name__}: {e}")
        return False, None


# ========================================================================
# TESTE 3: COLETA DE DADOS EM TEMPO REAL
# ========================================================================

async def collect_data(endpoint, duration=30):
    """Coleta dados em tempo real"""
    print("\n" + "="*60)
    print(f"  [3/4] COLETA DE DADOS ({duration}s)")
    print("="*60)
    
    try:
        async with websockets.connect(
            endpoint,
            additional_headers=HEADERS,
            ping_interval=20,
            ping_timeout=10
        ) as ws:
            print(f"  Conectado a {endpoint}")
            
            # Subscribe
            msg = f"subscribe:{CRYPTO_IDX}"
            await ws.send(msg)
            print(f"  Enviado: {msg}")
            
            # Coletar dados
            print(f"\n  Coletando por {duration} segundos...\n")
            messages = []
            start = time.time()
            
            while time.time() - start < duration:
                try:
                    resp = await asyncio.wait_for(ws.recv(), timeout=2)
                    messages.append(resp)
                    
                    # Parsear e formatar
                    try:
                        data = json.loads(resp)
                        
                        # Formato Binomo: {data: {assets: [{rate, created_at, ric}]}}
                        if "data" in data and isinstance(data["data"], dict):
                            assets = data["data"].get("assets", [])
                            if assets:
                                a = assets[0]
                                rate = a.get("rate", "?")
                                ric = a.get("ric", "?")
                                ts = a.get("created_at", "?")
                                print(f"  [{datetime.now().strftime('%H:%M:%S')}] {ric}: {rate} @ {ts}")
                                continue
                        
                        # Formato tick simples
                        if "rate" in data:
                            print(f"  [{datetime.now().strftime('%H:%M:%S')}] Rate: {data['rate']}")
                            continue
                        
                        # Formato com price
                        if "price" in data:
                            print(f"  [{datetime.now().strftime('%H:%M:%S')}] Price: {data['price']}")
                            continue
                        
                        # Outro formato
                        print(f"  [<] {resp[:120]}")
                        
                    except json.JSONDecodeError:
                        print(f"  [<] {resp[:120]}")
                        
                except asyncio.TimeoutError:
                    continue
            
            # Estatisticas
            print(f"\n  --- ESTATISTICAS ---")
            print(f"  Total de mensagens: {len(messages)}")
            
            if messages:
                # Contar tipos de mensagem
                tipos = {}
                for m in messages:
                    try:
                        d = json.loads(m)
                        t = d.get("msg_type", d.get("type", "unknown"))
                        tipos[t] = tipos.get(t, 0) + 1
                    except:
                        tipos["raw"] = tipos.get("raw", 0) + 1
                
                print(f"  Tipos: {tipos}")
                
                # Mostrar primeira e ultima mensagem
                print(f"\n  Primeira: {messages[0][:150]}")
                print(f"  Ultima: {messages[-1][:150]}")
            
            return messages
            
    except Exception as e:
        print(f"  [FALHA] {type(e).__name__}: {e}")
        return []


# ========================================================================
# TESTE 4: LISTAR ATIVOS BINOMO
# ========================================================================

async def list_binomo_assets(endpoint):
    """Tenta listar ativos disponiveis"""
    print("\n" + "="*60)
    print("  [4/4] LISTAR ATIVOS")
    print("="*60)
    
    commands = [
        "assets",
        json.dumps({"action": "get_assets"}),
        json.dumps({"command": "assets"}),
        json.dumps({"type": "get_instruments"}),
    ]
    
    try:
        async with websockets.connect(
            endpoint,
            additional_headers=HEADERS,
            ping_interval=None,
            open_timeout=5,
            close_timeout=3
        ) as ws:
            for cmd in commands:
                print(f"\n  Enviando: {cmd}")
                await ws.send(str(cmd))
                
                try:
                    resp = await asyncio.wait_for(ws.recv(), timeout=2)
                    print(f"  [<] {resp[:300]}")
                except asyncio.TimeoutError:
                    print("  [TIMEOUT]")
            
            return True
            
    except Exception as e:
        print(f"  [FALHA] {type(e).__name__}: {e}")
        return False


# ========================================================================
# MAIN
# ========================================================================

async def main():
    print("\n" + "#"*60)
    print("  BINOMO CRYPTOIDX COLLECTOR")
    print(f"  {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print("#"*60)
    
    # Verificar token
    if "COLE_" in HEADERS["Authorization-Token"]:
        print("\n" + "="*60)
        print("  [!] TOKEN NAO CONFIGURADO!")
        print("="*60)
        print("""
  Para usar este script:

  1. Abra https://binomo.com no Chrome
  2. Faca LOGIN
  3. Pressione F12 (DevTools)
  4. Va em Network -> WS (WebSockets)
  5. Clique em CryptoIDX no grafico
  6. Clique na conexao WebSocket
  7. Va em Headers
  8. Copie Authorization-Token
  9. Copie Device-Id
  10. Cole neste script

  Depois execute novamente:
  python binomo_collector.py
        """)
        return
    
    # Teste 1: Varredura de endpoints
    working = await sweep_endpoints()
    
    if not working:
        print("\n  Nenhum endpoint funcionou com os headers atuais.")
        print("  Token pode estar expirado. Gere um novo.")
        return
    
    # Teste 2: Formatos de subscribe
    best_endpoint = working[0][0]
    ok, data = await test_subscribe_formats(best_endpoint)
    
    if ok:
        print(f"\n  *** SUCESSO! Formato de subscribe encontrado! ***")
    
    # Teste 3: Coleta de dados
    messages = await collect_data(best_endpoint, duration=20)
    
    # Teste 4: Listar ativos
    await list_binomo_assets(best_endpoint)
    
    # Resumo final
    print("\n" + "="*60)
    print("  RESUMO FINAL")
    print("="*60)
    
    if messages:
        print(f"  [OK] {len(messages)} mensagens recebidas!")
        print(f"  [OK] Endpoint: {best_endpoint}")
        print(f"\n  PROXIMO PASSO:")
        print(f"  -> Integrar este coletor no indicador HTML")
        print(f"  -> Ou criar dashboard de monitoramento")
    else:
        print(f"  [!] Nenhuma mensagem de dados recebida")
        print(f"  Verifique se o token ainda e valido")


if __name__ == "__main__":
    asyncio.run(main())
