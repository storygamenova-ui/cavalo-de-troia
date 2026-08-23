"""
BINOMO DATA COLLECTOR - Coletor Definitivo
=============================================
Conecta ao WebSocket da Binomo e salva dados em tempo real.

Uso: python binomo_collector_final.py [PAR] [DURACAO_SEGUNDOS]
Exemplo: python binomo_collector_final.py Z-CRY/IDX 300
"""
import asyncio
import json
import websockets
import sys
import os
from datetime import datetime

# Configuracoes
AUTH_TOKEN = "f6471683-7018-4752-ae82-da68723a5488"
DEVICE_ID = "f2b6053c283cbc85188a146f0eef8faf"

COOKIE_STR = (
    f"authtoken={AUTH_TOKEN}; "
    f"device_id={DEVICE_ID}; "
    "device_type=web; "
    "tarLang=default=pt; "
    "home_page_geo=pt"
)

ENDPOINT = "wss://as.binomo.com/"

# Pares disponiveis
AVAILABLE_PAIRS = [
    "Z-CRY/IDX", "BTCUSD", "ETHUSD",
    "EURUSD", "GBPUSD", "USDJPY", "AUDUSD", "USDCAD",
    "EURJPY", "GBPJPY", "NZDUSD", "USDCHF",
    "OTC_EURUSD", "OTC_GBPUSD",
]

class BinomoCollector:
    def __init__(self, pair="Z-CRY/IDX", duration=60):
        self.pair = pair
        self.duration = duration
        self.data = []
        self.start_time = None
        self.output_dir = "data"
        
    def create_output_dir(self):
        """Cria diretorio de saida"""
        if not os.path.exists(self.output_dir):
            os.makedirs(self.output_dir)
            
    def get_filename(self):
        """Gera nome do arquivo de saida"""
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        pair_safe = self.pair.replace("/", "_")
        return os.path.join(self.output_dir, f"binomo_{pair_safe}_{timestamp}.json")
    
    async def collect(self):
        """Coleta dados do WebSocket"""
        self.create_output_dir()
        
        headers = {
            "Host": "as.binomo.com",
            "Origin": "https://binomo.com",
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36 Edg/150.0.0.0",
            "Accept-Language": "pt-BR,pt;q=0.9,en;q=0.8",
            "Cache-Control": "no-cache",
            "Pragma": "no-cache",
            "Cookie": COOKIE_STR,
            "Authorization-Token": AUTH_TOKEN,
            "Authorization-Version": "2",
            "Device-Id": DEVICE_ID,
            "Device-Type": "web",
        }
        
        print(f"\n{'='*60}")
        print(f"BINOMO DATA COLLECTOR")
        print(f"{'='*60}")
        print(f"Par: {self.pair}")
        print(f"Duracao: {self.duration} segundos")
        print(f"Endpoint: {ENDPOINT}")
        print(f"{'='*60}\n")
        
        try:
            async with websockets.connect(
                ENDPOINT,
                additional_headers=headers,
                close_timeout=5,
                open_timeout=10,
            ) as ws:
                print("[OK] Conectado ao WebSocket!")
                
                # Subscribe no par
                subscribe_msg = f"subscribe:{self.pair}"
                await ws.send(subscribe_msg)
                print(f"[>] Subscribe: {subscribe_msg}")
                
                # Espera confirmacao
                resp = await asyncio.wait_for(ws.recv(), timeout=5)
                print(f"[<] Confirmacao: {resp[:100]}")
                
                self.start_time = datetime.now()
                print(f"\n[*] Coletando dados por {self.duration} segundos...")
                print(f"[*] Pressione Ctrl+C para parar\n")
                
                # Coleta dados
                while True:
                    elapsed = (datetime.now() - self.start_time).total_seconds()
                    
                    if elapsed >= self.duration:
                        print(f"\n[*] Tempo esgotado ({self.duration}s)")
                        break
                    
                    try:
                        msg = await asyncio.wait_for(ws.recv(), timeout=1)
                        data = json.loads(msg)
                        
                        if "data" in data and data["data"]:
                            for item in data["data"]:
                                if "assets" in item:
                                    for asset in item["assets"]:
                                        record = {
                                            "timestamp": datetime.now().isoformat(),
                                            "pair": self.pair,
                                            "rate": asset.get("rate"),
                                            "bid": asset.get("bid"),
                                            "ask": asset.get("ask"),
                                            "created_at": asset.get("created_at"),
                                            "precision": asset.get("precision"),
                                            "ric": asset.get("ric"),
                                        }
                                        self.data.append(record)
                                        
                                        # Mostra dados em tempo real
                                        rate = asset.get("rate", "?")
                                        bid = asset.get("bid", "?")
                                        ask = asset.get("ask", "?")
                                        print(f"[{elapsed:.0f}s] {self.pair}: {rate} | Bid: {bid} | Ask: {ask}")
                                        
                    except asyncio.TimeoutError:
                        continue
                        
        except Exception as e:
            print(f"\n[ERRO] {type(e).__name__}: {e}")
            
        # Salva dados
        self.save_data()
        
    def save_data(self):
        """Salva dados coletados em JSON"""
        if not self.data:
            print("\n[AVISO] Nenhum dado coletado!")
            return
            
        filename = self.get_filename()
        
        output = {
            "metadata": {
                "pair": self.pair,
                "start_time": self.start_time.isoformat() if self.start_time else None,
                "end_time": datetime.now().isoformat(),
                "total_ticks": len(self.data),
                "duration_seconds": self.duration,
            },
            "data": self.data,
        }
        
        with open(filename, "w", encoding="utf-8") as f:
            json.dump(output, f, indent=2, ensure_ascii=False)
            
        print(f"\n[*] Dados salvos em: {filename}")
        print(f"[*] Total de ticks: {len(self.data)}")
        
        # Estatisticas
        if self.data:
            rates = [d["rate"] for d in self.data if d.get("rate")]
            if rates:
                print(f"[*] Preco min: {min(rates)}")
                print(f"[*] Preco max: {max(rates)}")
                print(f"[*] Preco medio: {sum(rates)/len(rates):.6f}")

async def main():
    # Parse argumentos
    pair = sys.argv[1] if len(sys.argv) > 1 else "Z-CRY/IDX"
    duration = int(sys.argv[2]) if len(sys.argv) > 2 else 60
    
    if pair not in AVAILABLE_PAIRS:
        print(f"[ERRO] Par '{pair}' nao encontrado!")
        print(f"Pares disponiveis: {', '.join(AVAILABLE_PAIRS)}")
        return
    
    collector = BinomoCollector(pair, duration)
    await collector.collect()

if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\n[*] Coletor interrompido pelo usuario")
