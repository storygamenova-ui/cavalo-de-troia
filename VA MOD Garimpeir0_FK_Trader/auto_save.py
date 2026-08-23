"""
AUTO SAVE - Salva dados CryptoIDX automaticamente
===================================================
Coleta dados em tempo real e salva em JSON a cada X minutos.

Uso: python auto_save.py [minutos] [par]
Exemplo: python auto_save.py 5 Z-CRY/IDX
"""
import asyncio
import json
import websockets
import os
import sys
from datetime import datetime, timedelta

# Config
AUTH_TOKEN = "f6471683-7018-4752-ae82-da68723a5488"
DEVICE_ID = "f2b6053c283cbc85188a146f0eef8faf"
BINOMO_WS = "wss://as.binomo.com/"
DATA_DIR = "data/saves"

class AutoSaver:
    def __init__(self, pair="Z-CRY/IDX", interval_minutes=5):
        self.pair = pair
        self.interval = interval_minutes * 60  # em segundos
        self.data = []
        self.buy_count = 0
        self.sell_count = 0
        self.last_price = 0
        self.horizontal_volume = {}
        self.start_time = None
        self.save_count = 0
        
        # Cria diretorio
        os.makedirs(DATA_DIR, exist_ok=True)
        
    async def collect(self):
        """Coleta dados continuamente"""
        headers = {
            "Host": "as.binomo.com",
            "Origin": "https://binomo.com",
            "User-Agent": "Mozilla/5.0",
            "Cookie": f"authtoken={AUTH_TOKEN}; device_id={DEVICE_ID}; device_type=web",
            "Authorization-Token": AUTH_TOKEN,
            "Authorization-Version": "2",
            "Device-Id": DEVICE_ID,
            "Device-Type": "web",
        }
        
        print(f"\n{'='*60}")
        print(f"  AUTO SAVE - {self.pair}")
        print(f"  Intervalo: {self.interval // 60} minutos")
        print(f"  Diretorio: {DATA_DIR}")
        print(f"{'='*60}\n")
        
        async with websockets.connect(BINOMO_WS, additional_headers=headers) as ws:
            await ws.send(f"subscribe:{self.pair}")
            resp = await asyncio.wait_for(ws.recv(), timeout=5)
            print("[OK] Conectado e subscrito!")
            
            self.start_time = datetime.now()
            last_save = datetime.now()
            
            print(f"[*] Coletando dados... (salva a cada {self.interval // 60} min)")
            print(f"[*] Pressione Ctrl+C para parar\n")
            
            while True:
                try:
                    msg = await asyncio.wait_for(ws.recv(), timeout=2)
                    data = json.loads(msg)
                    
                    if "data" in data and data["data"]:
                        for item in data["data"]:
                            if "assets" in item:
                                for asset in item["assets"]:
                                    self.process_tick(asset)
                                    
                except asyncio.TimeoutError:
                    pass
                
                # Verifica se e hora de salvar
                now = datetime.now()
                if (now - last_save).total_seconds() >= self.interval:
                    self.save_data()
                    last_save = now
                    
    def process_tick(self, asset):
        """Processa um tick"""
        price = asset.get("rate")
        bid = asset.get("bid")
        ask = asset.get("ask")
        
        if not price:
            return
            
        # Determina direcao
        direction = "neutral"
        if self.last_price > 0:
            if price > self.last_price:
                self.buy_count += 1
                direction = "buy"
            elif price < self.last_price:
                self.sell_count += 1
                direction = "sell"
        
        # Salva tick
        tick = {
            "timestamp": datetime.now().isoformat(),
            "price": price,
            "bid": bid,
            "ask": ask,
            "direction": direction
        }
        self.data.append(tick)
        
        # Volume horizontal
        self.update_horizontal_volume(price, direction)
        
        self.last_price = price
        
        # Mostra progresso
        elapsed = (datetime.now() - self.start_time).total_seconds()
        ticks = len(self.data)
        if ticks % 50 == 0:
            print(f"  [{elapsed:.0f}s] Ticks: {ticks} | Preco: {price}")
            
    def update_horizontal_volume(self, price, direction):
        """Atualiza volume horizontal"""
        if len(self.data) < 10:
            return
            
        prices = [t["price"] for t in self.data[-100:]]
        min_p = min(prices)
        max_p = max(prices)
        range_p = max_p - min_p
        
        if range_p == 0:
            return
            
        # Cria 20 niveis
        num_levels = 20
        level_size = range_p / num_levels
        level_idx = int((price - min_p) / level_size)
        level_idx = min(level_idx, num_levels - 1)
        level_price = min_p + (level_idx * level_size)
        key = f"{level_price:.10f}"
        
        if key not in self.horizontal_volume:
            self.horizontal_volume[key] = {"price": level_price, "buy": 0, "sell": 0, "total": 0}
            
        self.horizontal_volume[key]["total"] += 1
        if direction == "buy":
            self.horizontal_volume[key]["buy"] += 1
        elif direction == "sell":
            self.horizontal_volume[key]["sell"] += 1
            
    def save_data(self):
        """Salva dados em JSON"""
        if not self.data:
            return
            
        self.save_count += 1
        
        # Calcula estatisticas
        prices = [t["price"] for t in self.data]
        
        # POC
        poc_price = 0
        poc_vol = 0
        for key, vol in self.horizontal_volume.items():
            if vol["total"] > poc_vol:
                poc_vol = vol["total"]
                poc_price = vol["price"]
        
        # Delta
        total = self.buy_count + self.sell_count
        delta_pct = (self.buy_count - self.sell_count) / total * 100 if total > 0 else 0
        
        report = {
            "metadata": {
                "pair": self.pair,
                "saved_at": datetime.now().isoformat(),
                "save_number": self.save_count,
                "duration_seconds": (datetime.now() - self.start_time).total_seconds(),
                "total_ticks": len(self.data),
                "buy_count": self.buy_count,
                "sell_count": self.sell_count,
                "delta_pct": round(delta_pct, 2)
            },
            "price_stats": {
                "open": prices[0] if prices else 0,
                "close": prices[-1] if prices else 0,
                "high": max(prices) if prices else 0,
                "low": min(prices) if prices else 0,
                "mean": sum(prices) / len(prices) if prices else 0
            },
            "poc": {
                "price": poc_price,
                "volume": poc_vol
            },
            "horizontal_volume": dict(sorted(
                self.horizontal_volume.items(),
                key=lambda x: x[1]["total"],
                reverse=True
            )[:10]),  # Top 10 niveis
            "price_history": self.data[-200:]  # Ultimos 200 ticks
        }
        
        # Salva arquivo
        pair_safe = self.pair.replace("/", "_")
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        filename = os.path.join(DATA_DIR, f"auto_{pair_safe}_{timestamp}.json")
        
        with open(filename, "w", encoding="utf-8") as f:
            json.dump(report, f, indent=2, ensure_ascii=False)
            
        print(f"\n[SALVO #{self.save_count}] {filename}")
        print(f"  Ticks: {len(self.data)} | Delta: {delta_pct:+.1f}% | POC: {poc_price:.10f}")
        print(f"  Preco: {prices[-1] if prices else '--'}")
        
        # Limpa dados antigos (mantem ultimos 100)
        self.data = self.data[-100:]
        
async def main():
    # Parse argumentos
    minutes = int(sys.argv[1]) if len(sys.argv) > 1 else 5
    pair = sys.argv[2] if len(sys.argv) > 2 else "Z-CRY/IDX"
    
    saver = AutoSaver(pair, minutes)
    
    try:
        await saver.collect()
    except KeyboardInterrupt:
        print("\n\n[*] Encerrado")
        if saver.data:
            print("[*] Salvando dados finais...")
            saver.save_data()
        print(f"[*] Total de saves: {saver.save_count}")
        print(f"[*] Arquivos em: {DATA_DIR}/")

if __name__ == "__main__":
    asyncio.run(main())
