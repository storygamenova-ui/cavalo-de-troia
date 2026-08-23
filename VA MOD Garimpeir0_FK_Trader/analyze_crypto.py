"""
CRYPTOIDX DEEP ANALYSIS - Vascular os dados!
==============================================
Coleta dados em tempo real e faz analise completa:
- Estatistica basica
- Spread bid/ask
- Delta/compra-venda
- Padroes de preco
- Distribuicao
"""
import asyncio
import json
import websockets
import statistics
import math
from datetime import datetime, timedelta
from collections import Counter, defaultdict
import os

# Config Binomo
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

class CryptoIDXAnalyzer:
    def __init__(self):
        self.data = []
        self.ticks_per_second = []
        self.spreads = []
        self.price_changes = []
        self.bid_history = []
        self.ask_history = []
        self.rate_history = []
        
    async def collect(self, duration=120):
        """Coleta dados por X segundos"""
        headers = {
            "Host": "as.binomo.com",
            "Origin": "https://binomo.com",
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
            "Cookie": COOKIE_STR,
            "Authorization-Token": AUTH_TOKEN,
            "Authorization-Version": "2",
            "Device-Id": DEVICE_ID,
            "Device-Type": "web",
        }
        
        print(f"\n{'='*70}")
        print(f"  CRYPTOIDX DEEP ANALYSIS - Coletando {duration}s de dados...")
        print(f"{'='*70}\n")
        
        async with websockets.connect(ENDPOINT, additional_headers=headers) as ws:
            await ws.send("subscribe:Z-CRY/IDX")
            resp = await asyncio.wait_for(ws.recv(), timeout=5)
            print(f"[OK] Conectado e subscrito!")
            print(f"[*] Coletando dados...\n")
            
            start = datetime.now()
            tick_count = 0
            last_second = None
            ticks_this_second = 0
            
            while (datetime.now() - start).total_seconds() < duration:
                try:
                    msg = await asyncio.wait_for(ws.recv(), timeout=2)
                    data = json.loads(msg)
                    
                    if "data" in data and data["data"]:
                        for item in data["data"]:
                            if "assets" in item:
                                for asset in item["assets"]:
                                    rate = asset.get("rate")
                                    bid = asset.get("bid")
                                    ask = asset.get("ask")
                                    created = asset.get("created_at")
                                    
                                    if rate and bid and ask:
                                        tick = {
                                            "timestamp": datetime.now().isoformat(),
                                            "server_time": created,
                                            "rate": rate,
                                            "bid": bid,
                                            "ask": ask,
                                            "spread": round(ask - bid, 10),
                                            "spread_pct": round(((ask - bid) / rate) * 100, 8),
                                        }
                                        self.data.append(tick)
                                        self.rate_history.append(rate)
                                        self.bid_history.append(bid)
                                        self.ask_history.append(ask)
                                        self.spreads.append(tick["spread"])
                                        
                                        tick_count += 1
                                        elapsed = (datetime.now() - start).total_seconds()
                                        
                                        # Mostra a cada 10 ticks
                                        if tick_count % 10 == 0:
                                            print(f"  [{elapsed:.0f}s] Ticks: {tick_count} | Preco: {rate} | Spread: {tick['spread']}")
                                            
                except asyncio.TimeoutError:
                    continue
                    
        print(f"\n[OK] Coleta finalizada! {tick_count} ticks em {duration}s")
        return self.data
        
    def analyze(self):
        """Analise completa dos dados"""
        if not self.data:
            print("Nenhum dado para analisar!")
            return
            
        rates = [d["rate"] for d in self.data]
        bids = [d["bid"] for d in self.data]
        asks = [d["ask"] for d in self.data]
        spreads = [d["spread"] for d in self.data]
        
        # Calcular mudancas de preco
        for i in range(1, len(rates)):
            change = rates[i] - rates[i-1]
            self.price_changes.append(change)
        
        print(f"\n{'='*70}")
        print(f"  ANALISE COMPLETA - CRYPTOIDX (Z-CRY/IDX)")
        print(f"{'='*70}")
        
        # 1. ESTATISTICA BASICA
        print(f"\n{'-'*70}")
        print(f"  1. ESTATISTICA BASICA")
        print(f"{'-'*70}")
        print(f"  Total de ticks:      {len(self.data)}")
        print(f"  Preco atual:         {rates[-1]}")
        print(f"  Preco minimo:        {min(rates)}")
        print(f"  Preco maximo:        {max(rates)}")
        print(f"  Amplitude:           {max(rates) - min(rates)}")
        print(f"  Media:               {statistics.mean(rates)}")
        print(f"  Mediana:             {statistics.median(rates)}")
        if len(rates) > 1:
            print(f"  Desvio padrao:       {statistics.stdev(rates)}")
            print(f"  Variancia:           {statistics.variance(rates)}")
        
        # 2. ANALISE DE SPREAD
        print(f"\n{'-'*70}")
        print(f"  2. ANALISE DE SPREAD (BID/ASK)")
        print(f"{'-'*70}")
        print(f"  Spread medio:        {statistics.mean(spreads)}")
        print(f"  Spread minimo:       {min(spreads)}")
        print(f"  Spread maximo:       {max(spreads)}")
        if len(spreads) > 1:
            print(f"  Desvio do spread:    {statistics.stdev(spreads)}")
        
        # Distribuicao de spread
        spread_ranges = Counter()
        for s in spreads:
            if s < 0.000001:
                spread_ranges["< 0.000001"] += 1
            elif s < 0.00001:
                spread_ranges["0.000001-0.00001"] += 1
            elif s < 0.0001:
                spread_ranges["0.00001-0.0001"] += 1
            else:
                spread_ranges["> 0.0001"] += 1
        
        print(f"\n  Distribuicao de Spread:")
        for range_name, count in sorted(spread_ranges.items()):
            pct = (count / len(spreads)) * 100
            bar = "#" * int(pct / 2)
            print(f"    {range_name:20s} | {count:5d} ({pct:5.1f}%) {bar}")
        
        # 3. ANALISE DE DELTA (COMPRADORES vs VENDEDORES)
        print(f"\n{'-'*70}")
        print(f"  3. ANALISE DE DELTA (COMPRADORES vs VENDEDORES)")
        print(f"{'-'*70}")
        
        # Delta = bid - ask (quando bid > ask = pressao compradora)
        # Usamos mudanca de preco como proxy
        up_moves = sum(1 for c in self.price_changes if c > 0)
        down_moves = sum(1 for c in self.price_changes if c < 0)
        flat_moves = sum(1 for c in self.price_changes if c == 0)
        
        total_moves = len(self.price_changes)
        if total_moves > 0:
            print(f"  Movimentos para cima:    {up_moves} ({(up_moves/total_moves)*100:.1f}%)")
            print(f"  Movimentos para baixo:   {down_moves} ({(down_moves/total_moves)*100:.1f}%)")
            print(f"  Sem movimento:           {flat_moves} ({(flat_moves/total_moves)*100:.1f}%)")
            
            delta = up_moves - down_moves
            print(f"  DELTA:                   {'COMPRADORES' if delta > 0 else 'VENDEDORES'} ({abs(delta)})")
            
            # Forca do delta
            if total_moves > 0:
                delta_pct = (delta / total_moves) * 100
                print(f"  Forca do delta:          {delta_pct:+.1f}%")
        
        # 4. ANALISE DE VOLATILIDADE
        print(f"\n{'-'*70}")
        print(f"  4. ANALISE DE VOLATILIDADE")
        print(f"{'-'*70}")
        
        if len(self.price_changes) > 1:
            # Volatilidade por periodo (a cada 10 ticks)
            vol_chunks = []
            chunk_size = min(10, len(rates))
            for i in range(0, len(rates) - chunk_size, chunk_size):
                chunk = rates[i:i+chunk_size]
                vol = statistics.stdev(chunk) if len(chunk) > 1 else 0
                vol_chunks.append(vol)
            
            if vol_chunks:
                print(f"  Volatilidade media:      {statistics.mean(vol_chunks)}")
                print(f"  Volatilidade maxima:     {max(vol_chunks)}")
                print(f"  Volatilidade minima:     {min(vol_chunks)}")
            
            # ATR (Average True Range) simplificado
            true_ranges = []
            for i in range(1, len(rates)):
                tr = abs(rates[i] - rates[i-1])
                true_ranges.append(tr)
            
            if true_ranges:
                print(f"  ATR medio:               {statistics.mean(true_ranges)}")
                print(f"  ATR maximo:              {max(true_ranges)}")
        
        # 5. DISTRIBUICAO DE PRECOS
        print(f"\n{'-'*70}")
        print(f"  5. DISTRIBUICAO DE PRECOS (HISTOGRAMA)")
        print(f"{'-'*70}")
        
        min_rate = min(rates)
        max_rate = max(rates)
        range_size = max_rate - min_rate
        
        if range_size > 0:
            # Criar 10 faixas
            num_bins = min(10, len(set(rates)))
            bin_size = range_size / num_bins
            bins = Counter()
            
            for r in rates:
                bin_idx = int((r - min_rate) / bin_size)
                bin_idx = min(bin_idx, num_bins - 1)
                bin_start = min_rate + (bin_idx * bin_size)
                bins[f"{bin_start:.6f}"] += 1
            
            print(f"  Faixa min: {min_rate} | Faixa max: {max_rate}")
            print(f"  Range: {range_size} | Bins: {num_bins}")
            print()
            
            max_count = max(bins.values()) if bins else 1
            for bin_name, count in sorted(bins.items()):
                pct = (count / len(rates)) * 100
                bar_len = int((count / max_count) * 30)
                bar = "#" * bar_len
                print(f"    {bin_name} | {count:4d} ({pct:4.1f}%) {bar}")
        
        # 6. PADROES DE MOMENTUM
        print(f"\n{'-'*70}")
        print(f"  6. PADROES DE MOMENTUM")
        print(f"{'-'*70}")
        
        # Sequencias de alta/baixa
        max_up_seq = 0
        max_down_seq = 0
        current_up = 0
        current_down = 0
        
        for c in self.price_changes:
            if c > 0:
                current_up += 1
                current_down = 0
                max_up_seq = max(max_up_seq, current_up)
            elif c < 0:
                current_down += 1
                current_up = 0
                max_down_seq = max(max_down_seq, current_down)
            else:
                current_up = 0
                current_down = 0
        
        print(f"  Maior sequencia de alta:  {max_up_seq} ticks")
        print(f"  Maior sequencia de baixa: {max_down_seq} ticks")
        
        # 7. VELOCIDADE DE MUDANCA
        print(f"\n{'-'*70}")
        print(f"  7. VELOCIDADE DE MUDANCA")
        print(f"{'-'*70}")
        
        if len(self.data) >= 2:
            first_time = datetime.fromisoformat(self.data[0]["timestamp"])
            last_time = datetime.fromisoformat(self.data[-1]["timestamp"])
            total_time = (last_time - first_time).total_seconds()
            
            if total_time > 0:
                ticks_per_sec = len(self.data) / total_time
                print(f"  Tempo total:             {total_time:.1f}s")
                print(f"  Ticks por segundo:       {ticks_per_sec:.1f}")
                print(f"  Preco por segundo:       {statistics.mean(true_ranges) * ticks_per_sec if true_ranges else 0:.6f}")
        
        # 8. RESUMO FINAL
        print(f"\n{'='*70}")
        print(f"  RESUMO FINAL")
        print(f"{'='*70}")
        print(f"  Preco: {rates[-1]} | Spread: {spreads[-1]} | Ticks: {len(self.data)}")
        if total_moves > 0:
            print(f"  Delta: {'COMPRADORES' if delta > 0 else 'VENDEDORES'} | Forca: {abs(delta_pct):.1f}%")
        print(f"  Volatilidade: {statistics.mean(vol_chunks) if vol_chunks else 'N/A'}")
        print(f"{'='*70}\n")
        
        return {
            "rates": rates,
            "spreads": spreads,
            "price_changes": self.price_changes,
            "delta": delta if total_moves > 0 else 0,
        }
        
    def save_report(self, filename="crypto_report.json"):
        """Salva relatorio completo"""
        report = {
            "metadata": {
                "pair": "Z-CRY/IDX",
                "collected_at": datetime.now().isoformat(),
                "total_ticks": len(self.data),
            },
            "data": self.data,
            "stats": {
                "min": min([d["rate"] for d in self.data]) if self.data else 0,
                "max": max([d["rate"] for d in self.data]) if self.data else 0,
                "mean": statistics.mean([d["rate"] for d in self.data]) if self.data else 0,
                "spread_mean": statistics.mean([d["spread"] for d in self.data]) if self.data else 0,
            }
        }
        
        with open(filename, "w", encoding="utf-8") as f:
            json.dump(report, f, indent=2, ensure_ascii=False)
            
        print(f"[OK] Relatorio salvo em: {filename}")

async def main():
    analyzer = CryptoIDXAnalyzer()
    
    # Coleta 120 segundos de dados
    await analyzer.collect(duration=120)
    
    # Analise completa
    analyzer.analyze()
    
    # Salva relatorio
    analyzer.save_report("data/crypto_report.json")

if __name__ == "__main__":
    asyncio.run(main())
