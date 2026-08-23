"""
CRYPTOIDX ADVANCED ANALYSIS - Order Flow & Footprint
======================================================
Analise avancada com:
- Order Flow (fluxo de ordens)
- Footprint (pegada digital)
- Niveis de suporte/resistencia
- Indicadores de momentum
- Deteccao de padroes
"""
import asyncio
import json
import websockets
import statistics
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

class AdvancedAnalyzer:
    def __init__(self):
        self.data = []
        self.bid_ask_flow = []
        self.price_levels = defaultdict(int)
        self.momentum_data = []
        
    async def collect(self, duration=180):
        """Coleta dados para analise avancada"""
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
        print(f"  CRYPTOIDX ADVANCED ANALYSIS - Coletando {duration}s...")
        print(f"{'='*70}\n")
        
        async with websockets.connect(ENDPOINT, additional_headers=headers) as ws:
            await ws.send("subscribe:Z-CRY/IDX")
            resp = await asyncio.wait_for(ws.recv(), timeout=5)
            print(f"[OK] Conectado!")
            
            start = datetime.now()
            tick_count = 0
            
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
                                            "mid": (bid + ask) / 2,
                                            "spread": ask - bid,
                                        }
                                        self.data.append(tick)
                                        tick_count += 1
                                        
                                        # Rastrear niveis de preco
                                        price_level = round(rate, 6)
                                        self.price_levels[price_level] += 1
                                        
                                        elapsed = (datetime.now() - start).total_seconds()
                                        if tick_count % 20 == 0:
                                            print(f"  [{elapsed:.0f}s] Ticks: {tick_count} | Preco: {rate}")
                                            
                except asyncio.TimeoutError:
                    continue
                    
        print(f"\n[OK] {tick_count} ticks coletados!")
        return self.data
        
    def analyze_order_flow(self):
        """Analise de fluxo de ordens"""
        print(f"\n{'='*70}")
        print(f"  ORDER FLOW ANALYSIS")
        print(f"{'='*70}")
        
        if len(self.data) < 2:
            print("Dados insuficientes!")
            return
            
        # Classificar cada tick como compra ou venda
        buy_pressure = 0
        sell_pressure = 0
        neutral = 0
        
        for i in range(1, len(self.data)):
            prev = self.data[i-1]
            curr = self.data[i]
            
            # Se preco subiu = pressao compradora
            if curr["rate"] > prev["rate"]:
                buy_pressure += 1
            # Se preco caiu = pressao vendedora
            elif curr["rate"] < prev["rate"]:
                sell_pressure += 1
            else:
                neutral += 1
        
        total = buy_pressure + sell_pressure + neutral
        
        print(f"\n  Fluxo de Ordens:")
        print(f"  ----------------")
        print(f"  Compradores:    {buy_pressure:5d} ({(buy_pressure/total)*100:5.1f}%) {'#' * int((buy_pressure/total)*50)}")
        print(f"  Vendedores:     {sell_pressure:5d} ({(sell_pressure/total)*100:5.1f}%) {'#' * int((sell_pressure/total)*50)}")
        print(f"  Neutro:         {neutral:5d} ({(neutral/total)*100:5.1f}%)")
        
        delta = buy_pressure - sell_pressure
        delta_pct = (delta / total) * 100
        
        print(f"\n  Delta:           {delta:+d} ({delta_pct:+.1f}%)")
        print(f"  Direcao:         {'COMPRADORES' if delta > 0 else 'VENDEDORES' if delta < 0 else 'EQUILIBRIO'}")
        
        # Forca do delta
        strength = abs(delta_pct)
        if strength > 10:
            print(f"  Forca:           FORTE")
        elif strength > 5:
            print(f"  Forca:           MODERADA")
        else:
            print(f"  Forca:           FRACA")
            
        return {
            "buy_pressure": buy_pressure,
            "sell_pressure": sell_pressure,
            "delta": delta,
            "delta_pct": delta_pct,
        }
        
    def analyze_footprint(self):
        """Analise de footprint (pegada digital)"""
        print(f"\n{'='*70}")
        print(f"  FOOTPRINT ANALYSIS")
        print(f"{'='*70}")
        
        if not self.data:
            return
            
        # Criar footprint por nivel de preco
        rates = [d["rate"] for d in self.data]
        min_rate = min(rates)
        max_rate = max(rates)
        
        # Criar faixas de preco
        num_levels = 10
        range_size = (max_rate - min_rate) / num_levels
        
        print(f"\n  Niveis de Preco (Footprint):")
        print(f"  ----------------------------")
        print(f"  Preco Min: {min_rate}")
        print(f"  Preco Max: {max_rate}")
        print(f"  Range: {max_rate - min_rate}")
        print(f"  Niveis: {num_levels}")
        print()
        
        # Contar ticks por nivel
        level_counts = Counter()
        level_buys = Counter()
        level_sells = Counter()
        
        for i, d in enumerate(self.data):
            level_idx = int((d["rate"] - min_rate) / range_size)
            level_idx = min(level_idx, num_levels - 1)
            level_price = min_rate + (level_idx * range_size)
            
            level_counts[level_price] += 1
            
            # Determinar se e compra ou venda
            if i > 0:
                if d["rate"] > self.data[i-1]["rate"]:
                    level_buys[level_price] += 1
                elif d["rate"] < self.data[i-1]["rate"]:
                    level_sells[level_price] += 1
        
        # Mostrar footprint
        max_count = max(level_counts.values()) if level_counts else 1
        
        for level in sorted(level_counts.keys()):
            count = level_counts[level]
            buys = level_buys.get(level, 0)
            sells = level_sells.get(level, 0)
            pct = (count / len(self.data)) * 100
            bar_len = int((count / max_count) * 30)
            
            # Cor baseada na direcao
            if buys > sells:
                marker = "+"
            elif sells > buys:
                marker = "-"
            else:
                marker = "="
                
            print(f"  {level:.6f} | {count:4d} ({pct:4.1f}%) | B:{buys:3d} S:{sells:3d} | {marker} {'#' * bar_len}")
            
    def analyze_support_resistance(self):
        """Analise de suporte e resistencia"""
        print(f"\n{'='*70}")
        print(f"  SUPORTE & RESISTENCIA")
        print(f"{'='*70}")
        
        if len(self.data) < 10:
            print("Dados insuficientes!")
            return
            
        rates = [d["rate"] for d in self.data]
        
        # Encontrar picos e vales locais
        peaks = []
        valleys = []
        
        window = 5
        for i in range(window, len(rates) - window):
            # Pico: maior que vizinhos
            if rates[i] > max(rates[i-window:i]) and rates[i] > max(rates[i+1:i+window+1]):
                peaks.append(rates[i])
            # Vale: menor que vizinhos
            if rates[i] < min(rates[i-window:i]) and rates[i] < min(rates[i+1:i+window+1]):
                valleys.append(rates[i])
        
        print(f"\n  Picos Encontrados (Resistencia): {len(peaks)}")
        if peaks:
            # Agrupar picos proximos
            peak_groups = self._group_levels(peaks)
            for level, count in sorted(peak_groups.items(), key=lambda x: -x[1])[:5]:
                print(f"    {level:.6f} (toques: {count})")
        
        print(f"\n  Vales Encontrados (Suporte): {len(valleys)}")
        if valleys:
            valley_groups = self._group_levels(valleys)
            for level, count in sorted(valley_groups.items(), key=lambda x: -x[1])[:5]:
                print(f"    {level:.6f} (toques: {count})")
        
        # Nivel atual
        current = rates[-1]
        print(f"\n  Preco Atual: {current}")
        
        # Determinar posicao
        if peaks and valleys:
            nearest_resistance = min([p for p in peaks if p > current], default=None)
            nearest_support = max([v for v in valleys if v < current], default=None)
            
            if nearest_resistance:
                dist_to_resistance = ((nearest_resistance - current) / current) * 100
                print(f"  Resistencia mais proxima: {nearest_resistance:.6f} ({dist_to_resistance:+.6f}%)")
            if nearest_support:
                dist_to_support = ((current - nearest_support) / current) * 100
                print(f"  Suporte mais proximo: {nearest_support:.6f} ({dist_to_support:+.6f}%)")
                
    def _group_levels(self, levels, tolerance=0.000001):
        """Agrupa niveis proximos"""
        grouped = {}
        for level in levels:
            found = False
            for grouped_level in grouped:
                if abs(level - grouped_level) < tolerance:
                    grouped[grouped_level] += 1
                    found = True
                    break
            if not found:
                grouped[level] = 1
        return grouped
        
    def analyze_momentum(self):
        """Analise de momentum"""
        print(f"\n{'='*70}")
        print(f"  MOMENTUM ANALYSIS")
        print(f"{'='*70}")
        
        if len(self.data) < 20:
            print("Dados insuficientes!")
            return
            
        rates = [d["rate"] for d in self.data]
        
        # RSI simplificado (14 periodos)
        period = 14
        if len(rates) > period:
            gains = []
            losses = []
            
            for i in range(1, len(rates)):
                change = rates[i] - rates[i-1]
                if change > 0:
                    gains.append(change)
                    losses.append(0)
                else:
                    gains.append(0)
                    losses.append(abs(change))
            
            # RSI
            avg_gain = sum(gains[-period:]) / period
            avg_loss = sum(losses[-period:]) / period
            
            if avg_loss == 0:
                rsi = 100
            else:
                rs = avg_gain / avg_loss
                rsi = 100 - (100 / (1 + rs))
            
            print(f"\n  RSI (14 periodos): {rsi:.2f}")
            
            if rsi > 70:
                print(f"  Sinal: SOBRECOMPRADO (cuidado!)")
            elif rsi < 30:
                print(f"  Sinal: SOBREVENDIDO (oportunidade?)")
            else:
                print(f"  Sinal: NEUTRO")
        
        # Media movel
        if len(rates) >= 20:
            ma20 = sum(rates[-20:]) / 20
            print(f"\n  Media Movel 20:   {ma20:.6f}")
            print(f"  Preco Atual:      {rates[-1]:.6f}")
            
            if rates[-1] > ma20:
                print(f"  Tendencia:        ALTA (preco acima da MM20)")
            else:
                print(f"  Tendencia:        BAIXA (preco abaixo da MM20)")
        
        # MACD simplificado
        if len(rates) >= 26:
            ema12 = self._ema(rates, 12)
            ema26 = self._ema(rates, 26)
            macd = ema12 - ema26
            
            print(f"\n  MACD:             {macd:.8f}")
            if macd > 0:
                print(f"  Sinal MACD:       ALCISTA")
            else:
                print(f"  Sinal MACD:       BEARISTA")
                
    def _ema(self, data, period):
        """Calcula EMA"""
        if len(data) < period:
            return sum(data) / len(data)
        
        multiplier = 2 / (period + 1)
        ema = sum(data[:period]) / period
        
        for price in data[period:]:
            ema = (price - ema) * multiplier + ema
            
        return ema
        
    def generate_report(self):
        """Gera relatorio final"""
        print(f"\n{'='*70}")
        print(f"  RELATORIO FINAL - CRYPTOIDX")
        print(f"{'='*70}")
        
        rates = [d["rate"] for d in self.data]
        spreads = [d["spread"] for d in self.data]
        
        print(f"\n  Dados Coletados:")
        print(f"  ----------------")
        print(f"  Total de ticks:    {len(self.data)}")
        print(f"  Preco inicial:     {rates[0]}")
        print(f"  Preco final:       {rates[-1]}")
        print(f"  Mudanca:           {rates[-1] - rates[0]:+.8f}")
        print(f"  Mudanca %:         {((rates[-1] - rates[0]) / rates[0]) * 100:+.6f}%")
        
        print(f"\n  Metricas:")
        print(f"  ---------")
        print(f"  Spread medio:      {statistics.mean(spreads):.2e}")
        print(f"  Volatilidade:      {statistics.stdev(rates) if len(rates) > 1 else 0:.2e}")
        print(f"  Ticks/segundo:     {len(self.data) / 120:.1f}")
        
        print(f"\n  {'='*70}")
        print(f"  FIM DO RELATORIO")
        print(f"  {'='*70}\n")
        
    def save_full_report(self, filename="data/advanced_report.json"):
        """Salva relatorio completo"""
        report = {
            "metadata": {
                "pair": "Z-CRY/IDX",
                "collected_at": datetime.now().isoformat(),
                "total_ticks": len(self.data),
            },
            "data": self.data[:100],  # Primeiros 100 ticks
            "analysis": {
                "price_levels": dict(sorted(self.price_levels.items(), key=lambda x: -x[1])[:20]),
            }
        }
        
        os.makedirs("data", exist_ok=True)
        with open(filename, "w", encoding="utf-8") as f:
            json.dump(report, f, indent=2, ensure_ascii=False)
            
        print(f"[OK] Relatorio salvo em: {filename}")

async def main():
    analyzer = AdvancedAnalyzer()
    
    # Coleta 180 segundos (3 minutos)
    await analyzer.collect(duration=180)
    
    # Analises
    analyzer.analyze_order_flow()
    analyzer.analyze_footprint()
    analyzer.analyze_support_resistance()
    analyzer.analyze_momentum()
    analyzer.generate_report()
    analyzer.save_full_report()

if __name__ == "__main__":
    asyncio.run(main())
