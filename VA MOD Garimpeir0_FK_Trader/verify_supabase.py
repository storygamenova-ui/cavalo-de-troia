"""
VERIFICAR SUPABASE - Checa se dados estao sendo salvos
=======================================================
Uso: python verify_supabase.py
"""
import urllib.request
import json
from datetime import datetime, timezone

SUPABASE_URL = "https://pijcvbknzptiipehpiuw.supabase.co"
SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBpamN2YmtuenB0aWlwZWhwaXV3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODc0NDYxNDcsImV4cCI6MjEwMzAyMjE0N30.s3dEcQra7lgPH15GbWI5HNNhOo4XZbOKvbrQfwjoPzc"

def check():
    url = f"{SUPABASE_URL}/rest/v1/crypto_ticks?order=created_at.desc&limit=10"
    headers = {
        "apikey": SUPABASE_KEY,
        "Authorization": f"Bearer {SUPABASE_KEY}",
    }
    
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req) as resp:
        data = json.loads(resp.read())
        
        print()
        print("=" * 70)
        print("  SUPABASE - STATUS DO SALVAMENTO")
        print("=" * 70)
        print()
        
        if not data:
            print("  [X] NENHUM DADO ENCONTRADO!")
            print("      Execute: python supabase_save.py")
        else:
            print(f"  Total de registros: {len(data)}")
            print()
            print("  ULTIMOS 5 REGISTROS:")
            print("  " + "-" * 66)
            print(f"  {'ID':>4} | {'Preco':>14} | {'Delta':>8} | {'Dir':>5} | {'Hora'}")
            print("  " + "-" * 66)
            
            for r in data[:5]:
                hora = r['created_at'][:19].replace('T', ' ')
                print(f"  {r['id']:>4} | {r['price']:>14.10f} | {r['delta_pct']:>+7.1f}% | {r['direction']:>5} | {hora}")
            
            print("  " + "-" * 66)
            print()
            
            # Verifica frescor dos dados
            ultima = datetime.fromisoformat(data[0]['created_at'].replace('Z', '+00:00'))
            agora = datetime.now(timezone.utc)
            diff = (agora - ultima).total_seconds()
            
            if diff < 60:
                print(f"  [OK] Ultimo registro ha {diff:.0f}s - SALVANDO ATIVAMENTE!")
            elif diff < 180:
                print(f"  [!] Ultimo registro ha {diff:.0f}s - Pode estar lento")
            else:
                print(f"  [X] Ultimo registro ha {diff:.0f}s - SCRIPT PARADO!")
                print("      Para reiniciar: python supabase_save.py")
        
        print()
        print("=" * 70)
        print()
        print("  COMO VER NO DASHBOARD:")
        print("  1. Abra https://supabase.com/dashboard")
        print("  2. Va em Table Editor > crypto_ticks")
        print("  3. Os dados aparecem em tempo real!")
        print()

if __name__ == "__main__":
    check()
