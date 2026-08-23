# Como Usar o VAMOD com Dados em Tempo Real

## Opcao 1: HTML Standalone (Mais Simples)

### Passos:

1. **Abra o Binomo no Chrome**
   - Acesse https://binomo.com
   - Faca login na sua conta

2. **Capture os Cookies**
   - Abra DevTools (F12)
   - Va em Application > Cookies > binomo.com
   - Copie:
     - `authtoken` (ex: f6471683-7018-4752-...)
     - `device_id` (ex: f2b6053c283c...)

3. **Abra o VAMOD**
   - Abra `Vamod_Direct.html` no Chrome
   - Cole o `authtoken` no campo "Authorization-Token"
   - Cole o `device_id` no campo "Device-Id"
   - Clique em "CONECTAR"

4. **Pronto!**
   - Selecione "Crypto IDX" no seletor
   - Os dados aparecerao em tempo real!

---

## Opcao 2: Servidor Local (Recomendado)

### Passos:

1. **Inicie o Servidor**
   - Clique duas vezes em `start_vamod.bat`
   - OU execute: `python vamod_server.py`

2. **Abra no Navegador**
   - Acesse: http://localhost:8888

3. **Selecione o Par**
   - Escolha "Z-CRYPTO IDX"
   - Dados em tempo real!

---

## Troubleshooting

### "Nao conecta"

1. Verifique se o token nao expirou
2. Capture um novo token:
   - Abra binomo.com
   - Deslogue e faca login novamente
   - Copie o novo `authtoken`

### "Dados nao aparecem"

1. Verifique se esta no par correto (Z-CRY/IDX)
2. Abra o Console (F12) e veja os erros
3. Tente recarregar a pagina (F5)

### "Spread muito alto"

Isso e normal! O CryptoIDX da Binomo tem spread minimo (2.91e-08).

---

## Pares Disponiveis

| Par | Formato |
|-----|---------|
| Crypto IDX | Z-CRY/IDX |
| Bitcoin | BTCUSD |
| Ethereum | ETHUSD |
| EUR/USD | EURUSD |
| GBP/USD | GBPUSD |
| USD/JPY | USDJPY |

---

## Notas Tecnicas

### Autenticacao

O Binomo usa cookies para autenticacao:
- `authtoken`: Token principal de sessao
- `device_id`: Identificador do dispositivo
- `device_type`: Tipo (web)

### WebSocket

- Endpoint: `wss://as.binomo.com/`
- Subscribe: `subscribe:PAR` (texto puro, NAO JSON)
- Resposta: JSON com `data[].assets[].rate`

---

## Arquivos

| Arquivo | Descricao |
|---------|-----------|
| `Vamod_Direct.html` | HTML standalone (sem servidor) |
| `vamod_server.py` | Servidor local com proxy |
| `start_vamod.bat` | Script para iniciar servidor |

---

**Ultimo update:** 22/08/2026
