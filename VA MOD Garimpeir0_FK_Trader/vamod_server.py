"""
VAMOD SERVER - Proxy WebSocket para Binomo (websockets v15 compatible)
======================================================================
Uso: python vamod_server.py
Acesse: http://localhost:8888
"""
import asyncio
import json
import websockets
import os
from dotenv import load_dotenv

load_dotenv()

AUTH_TOKEN = os.getenv("BINOMO_AUTH_TOKEN", "")
DEVICE_ID = os.getenv("BINOMO_DEVICE_ID", "")
BINOMO_WS = os.getenv("BINOMO_WS_URL", "wss://as.binomo.com/")
PORT = int(os.getenv("VAMOD_PORT", "8888"))
BASE_DIR = os.path.dirname(os.path.abspath(__file__))


# ========================================================================
# PROXY WEBSOCKET
# ========================================================================
async def proxy_to_binomo(client_ws):
    token = AUTH_TOKEN
    device_id = DEVICE_ID

    try:
        auth_msg = await asyncio.wait_for(client_ws.recv(), timeout=5)
        auth_data = json.loads(auth_msg)
        if auth_data.get("type") == "auth":
            token = auth_data.get("token", AUTH_TOKEN)
            device_id = auth_data.get("deviceId", DEVICE_ID)
            print("[WS] Credenciais recebidas; validando na Binomo...")
    except Exception:
        print("[WS] Sem auth recebido; usando credenciais do ambiente")

    headers = {
        "Host": "as.binomo.com",
        "Origin": "https://binomo.com",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        "Cookie": f"authtoken={token}; device_id={device_id}; device_type=web",
        "Authorization-Token": token,
        "Authorization-Version": "2",
        "Device-Id": device_id,
        "Device-Type": "web",
    }

    try:
        print("[WS] Conectando ao Binomo...")
        async with websockets.connect(BINOMO_WS, additional_headers=headers) as binomo_ws:
            print("[WS] Binomo conectado!")
            await client_ws.send(json.dumps({"type": "auth_ok"}))
            async def fwd(src, dst, label):
                try:
                    async for msg in src:
                        print(f"[WS] {label}: {str(msg)[:80]}")
                        await dst.send(msg)
                except Exception:
                    pass
            done, pending = await asyncio.wait(
                [
                    asyncio.create_task(fwd(client_ws, binomo_ws, "->")),
                    asyncio.create_task(fwd(binomo_ws, client_ws, "<-")),
                ],
                return_when=asyncio.FIRST_COMPLETED,
            )
            for t in pending:
                t.cancel()
    except Exception as e:
        print(f"[WS] Erro: {e}")
        try:
            await client_ws.send(json.dumps({"type": "auth_error", "message": str(e)}))
        except Exception:
            pass


# ========================================================================
# WEBSOCKET HANDLER - rejeita HTTP, aceita so WS
# ========================================================================
def process_request(connection, request):
    """Rejeita requests HTTP normais, so aceita WebSocket upgrade"""
    # Se NAO for upgrade para WebSocket, retorna pagina de erro
    if request.headers.get("Upgrade", "").lower() != "websocket":
        # Retorna pagina HTML simples
        body = b"<html><body><h1>Use ws://localhost:8889/ws</h1></body></html>"
        return connection.respond(426, "Upgrade Required", body)
    # Se for WebSocket, retorna None (aceita)
    return None


# ========================================================================
# HTTP SERVER (simples, sem threads)
# ========================================================================
def get_content_type(path):
    ext = os.path.splitext(path)[1].lower()
    return {
        ".html": "text/html; charset=utf-8",
        ".js": "application/javascript; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".png": "image/png",
        ".jpg": "image/jpeg",
        ".json": "application/json",
        ".mp4": "video/mp4",
    }.get(ext, "application/octet-stream")


async def process_http(reader, writer):
    try:
        data = await reader.read(4096)
        request_line = data.decode(errors="ignore").split("\r\n")[0]
        parts = request_line.split(" ", 2)
        if len(parts) < 2:
            writer.close()
            return
        method, path, _ = parts
        print(f"[HTTP] {method} {path}")

        if path == "/":
            path = "/Vamod_Proxy.html"

        file_path = os.path.join(BASE_DIR, path.lstrip("/"))

        if os.path.isfile(file_path):
            with open(file_path, "rb") as f:
                content = f.read()
            ct = get_content_type(path)
            header = f"HTTP/1.1 200 OK\r\nContent-Type: {ct}\r\nContent-Length: {len(content)}\r\nConnection: close\r\nAccess-Control-Allow-Origin: *\r\n\r\n"
            writer.write(header.encode() + content)
        elif os.path.isdir(file_path):
            items = sorted(os.listdir(file_path))
            html = f"<html><body><h1>{path}</h1><ul>"
            for item in items:
                slash = "/" if os.path.isdir(os.path.join(file_path, item)) else ""
                html += f'<li><a href="{path.rstrip("/")}/{item}{slash}">{item}{slash}</a></li>'
            html += "</ul></body></html>"
            body = html.encode()
            header = f"HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: {len(body)}\r\nConnection: close\r\n\r\n"
            writer.write(header.encode() + body)
        else:
            body = b"404"
            header = "HTTP/1.1 404 Not Found\r\nContent-Length: 3\r\nConnection: close\r\n\r\n404"
            writer.write(header.encode())

        await writer.drain()
        writer.close()
    except Exception as e:
        print(f"[HTTP] Erro: {e}")
        try:
            writer.close()
        except Exception:
            pass


# ========================================================================
# MAIN
# ========================================================================
async def main():
    print("=" * 60)
    print("  VAMOD SERVER - Proxy para Binomo")
    print("=" * 60)
    print(f"  HTTP:    http://localhost:{PORT}")
    print(f"  WS:      ws://localhost:{PORT + 1}/ws")
    print("=" * 60)
    print("  1. Abra http://localhost:8888")
    print("  2. Clique Vamod_Proxy.html")
    print("  3. Cole tokens -> CONECTAR")
    print("=" * 60)

    # HTTP server
    http_server = await asyncio.start_server(process_http, "0.0.0.0", PORT)
    print(f"[HTTP] OK em http://localhost:{PORT}")

    # WebSocket server com process_request para rejeitar HTTP
    ws_server = await websockets.serve(
        proxy_to_binomo,
        "0.0.0.0",
        PORT + 1,
        process_request=process_request,
    )
    print(f"[WS] OK em ws://localhost:{PORT + 1}/ws")
    print("\n[*] Rodando... (Ctrl+C para parar)\n")

    async with http_server:
        await http_server.serve_forever()


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\n[*] Encerrado")
