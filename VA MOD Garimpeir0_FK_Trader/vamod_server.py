"""
VAMOD SERVER - Proxy WebSocket para Binomo (websockets v15 compatible)
======================================================================
Uso: python vamod_server.py
Acesse: http://localhost:8888
"""
import asyncio
import json
import secrets
import websockets
import os
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit
from dotenv import load_dotenv

load_dotenv()

AUTH_TOKEN = os.getenv("BINOMO_AUTH_TOKEN", "")
DEVICE_ID = os.getenv("BINOMO_DEVICE_ID", "")
BINOMO_WS = os.getenv("BINOMO_WS_URL", "wss://as.binomo.com/")
PORT = int(os.getenv("VAMOD_PORT", "8888"))

# Segredo de sessão WS (handshake interno JS↔proxy).
_WS_SECRET_ENV = os.getenv("VAMOD_WS_SECRET", "")
WS_SECRET = _WS_SECRET_ENV if _WS_SECRET_ENV else secrets.token_hex(16)

# PIN de acesso à tela de login (digitado pelo usuário na interface).
# Defina VAMOD_APP_PIN no .env. Se vazio, o PIN não é exigido.
APP_PIN = os.getenv("VAMOD_APP_PIN", "")

# Diagnostico de precisao decimal no caminho quente dos ticks.
# Desligado por padrao: quando ligado imprime varias linhas POR TICK.
# Ligar com VAMOD_DEBUG_TICKS=1 no .env.
DEBUG_TICKS = os.getenv("VAMOD_DEBUG_TICKS", "").strip().lower() in ("1", "true", "yes", "on")

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
TICK_LOG_PATH    = Path(os.getenv("VAMOD_TICK_LOG", os.path.join(BASE_DIR, "data", "cryptoidx_ticks.jsonl")))
BACKTEST_LOG_PATH = Path(os.path.join(BASE_DIR, "data", "vamod_backtest.jsonl"))
PUBLIC_FILES = {
    "Vamod_Proxy.html",
    "Vamod_Garimpeiro_FK_trader.html",
    "Vamod_Direct.html",
    "Vamod_Volume.html",
    "icon.png",
}
PUBLIC_DIRECTORIES = {"css", "js", "img"}


def log_market_message(message):
    """
    Salva ticks com a precisao EXATA que a Binomo envia: o rate e gravado como
    veio no JSON, sem conversao para float. Diagnostico de precisao decimal sob
    demanda: VAMOD_DEBUG_TICKS=1.
    """
    try:
        # json.loads preserva o literal do "rate" -- nenhuma conversao aqui.
        payload = json.loads(message)
        assets = payload.get("data", [{}])[0].get("assets", [])
        if not assets:
            return

        # Diagnostico de precisao: compara o literal "rate" do JSON com o valor
        # apos o parse. Custa uma regex por tick, por isso so roda com
        # VAMOD_DEBUG_TICKS=1.
        if DEBUG_TICKS:
            import re
            rate_match = re.search(r'"rate"\s*:\s*([0-9]+\.?[0-9]*)', message)
            if rate_match:
                rate_string     = rate_match.group(1)
                decimals_json   = len(rate_string.split('.')[1]) if '.' in rate_string else 0
                rate_parsed     = assets[0].get("rate")
                decimals_parsed = (len(str(rate_parsed).split('.')[1])
                                   if '.' in str(rate_parsed) else 0)
                print(f"[DEBUG TICKS] rate no JSON={rate_string} ({decimals_json} dec) | "
                      f"apos parse={rate_parsed!r} ({decimals_parsed} dec)")
                if decimals_json != decimals_parsed:
                    print("[DEBUG TICKS] ATENCAO: precisao alterada no parse")

        TICK_LOG_PATH.parent.mkdir(parents=True, exist_ok=True)
        with TICK_LOG_PATH.open("a", encoding="utf-8") as log_file:
            for asset in assets:
                record = {
                    "received_at": datetime.now(timezone.utc).isoformat(),
                    "pair": asset.get("ric"),
                    "created_at": asset.get("created_at"),
                    "provider_time": asset.get("provider_time"),
                    "rate": asset.get("rate"),  # Mantém como veio do JSON
                    "bid": asset.get("bid"),
                    "ask": asset.get("ask"),
                    "precision": asset.get("precision"),
                    "repeat": asset.get("repeat"),
                }
                # Serializa com separadores compactos, sem espaços
                log_file.write(json.dumps(record, ensure_ascii=True, allow_nan=False, separators=(',', ':')) + "\n")
    except (TypeError, ValueError, OSError, IndexError, KeyError):
        pass


# ========================================================================
# PROXY WEBSOCKET
# ========================================================================
async def proxy_to_binomo(client_ws):
    token = AUTH_TOKEN
    device_id = DEVICE_ID

    # --- Autenticação de sessão local ---
    # O primeiro frame deve ser {"type":"session","secret":"<WS_SECRET>"}
    # opcionalmente seguido de {"type":"auth","token":"...","deviceId":"..."}
    try:
        session_msg = await asyncio.wait_for(client_ws.recv(), timeout=5)
        session_data = json.loads(session_msg)
        if session_data.get("type") == "session":
            if session_data.get("secret") != WS_SECRET:
                print("[WS] Segredo de sessão inválido; encerrando conexão")
                await client_ws.send(json.dumps({"type": "auth_error", "message": "invalid_session_secret"}))
                return
            print("[WS] Sessão autenticada")
        else:
            # Frame não é "session" — rejeitar
            print("[WS] Primeiro frame inesperado; encerrando conexão")
            await client_ws.send(json.dumps({"type": "auth_error", "message": "expected_session_frame"}))
            return
    except Exception:
        print("[WS] Timeout ou erro na autenticação de sessão; encerrando")
        return

    try:
        auth_msg = await asyncio.wait_for(client_ws.recv(), timeout=5)
        auth_data = json.loads(auth_msg)
        if auth_data.get("type") == "auth":
            token = auth_data.get("token") or AUTH_TOKEN
            device_id = auth_data.get("deviceId") or DEVICE_ID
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
                        if label == "<-":
                            log_market_message(msg)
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


HTTP_HEADER_LIMIT = 64 * 1024          # cabecalho maximo aceito
HTTP_BODY_LIMIT   = 8 * 1024 * 1024    # corpo maximo aceito (8 MB)
HTTP_TIMEOUT      = 10                 # segundos por leitura


async def send_json(writer, status, payload, cors=False):
    body = json.dumps(payload).encode()
    cors_header = "Access-Control-Allow-Origin: *\r\n" if cors else ""
    header = (
        f"HTTP/1.1 {status}\r\n"
        f"Content-Type: application/json; charset=utf-8\r\n"
        f"Content-Length: {len(body)}\r\n"
        f"{cors_header}"
        f"Connection: close\r\n\r\n"
    )
    writer.write(header.encode() + body)
    await writer.drain()
    writer.close()


async def read_http_request(reader):
    """
    Le o request inteiro: cabecalho ate CRLFCRLF e depois exatamente
    Content-Length bytes de corpo.

    Um read() unico truncava corpos maiores que o buffer; o JSON truncado
    falhava e, em /api/login, o erro aparecia como "PIN incorreto" em vez de
    erro de protocolo.
    """
    buffer = b""
    while b"\r\n\r\n" not in buffer:
        chunk = await asyncio.wait_for(reader.read(4096), timeout=HTTP_TIMEOUT)
        if not chunk:
            break
        buffer += chunk
        if len(buffer) > HTTP_HEADER_LIMIT:
            raise ValueError("cabecalho HTTP grande demais")

    if b"\r\n\r\n" not in buffer:
        raise ValueError("request HTTP incompleto")

    head, body = buffer.split(b"\r\n\r\n", 1)
    header_text = head.decode(errors="ignore")

    content_length = 0
    for line in header_text.split("\r\n")[1:]:
        if line.lower().startswith("content-length:"):
            try:
                content_length = int(line.split(":", 1)[1].strip())
            except ValueError:
                raise ValueError("Content-Length invalido")
            break

    if content_length < 0 or content_length > HTTP_BODY_LIMIT:
        raise ValueError(f"corpo HTTP grande demais ({content_length} bytes)")

    while len(body) < content_length:
        chunk = await asyncio.wait_for(
            reader.read(content_length - len(body)), timeout=HTTP_TIMEOUT
        )
        if not chunk:
            raise ValueError("corpo HTTP truncado")
        body += chunk

    return header_text, body


async def process_http(reader, writer):
    try:
        try:
            header_text, body = await read_http_request(reader)
        except (ValueError, asyncio.TimeoutError) as exc:
            print(f"[HTTP] Request invalido: {exc}")
            await send_json(writer, "400 Bad Request", {"ok": False, "error": str(exc)})
            return

        request_line = header_text.split("\r\n")[0]
        parts = request_line.split(" ", 2)
        if len(parts) < 2:
            writer.close()
            return
        method, path, _ = parts
        print(f"[HTTP] {method} {path}")
        file_path_url = urlsplit(path).path

        # ── API: POST /api/login ──────────────────────────────────────────
        if method == "POST" and file_path_url == "/api/login":
            try:
                payload = json.loads(body.decode("utf-8", errors="replace") or "{}")
            except ValueError:
                await send_json(writer, "400 Bad Request",
                                {"ok": False, "message": "corpo JSON invalido"})
                return
            pin_submitted = payload.get("pin", "")

            if APP_PIN and pin_submitted != APP_PIN:
                resp_body = json.dumps({"ok": False, "message": "PIN incorreto"}).encode()
                header = (
                    f"HTTP/1.1 401 Unauthorized\r\n"
                    f"Content-Type: application/json\r\n"
                    f"Content-Length: {len(resp_body)}\r\n"
                    f"Connection: close\r\n\r\n"
                )
                writer.write(header.encode() + resp_body)
            else:
                # PIN correto (ou PIN não configurado) → devolve o WS_SECRET
                resp_body = json.dumps({"ok": True, "secret": WS_SECRET}).encode()
                header = (
                    f"HTTP/1.1 200 OK\r\n"
                    f"Content-Type: application/json\r\n"
                    f"Content-Length: {len(resp_body)}\r\n"
                    f"Connection: close\r\n\r\n"
                )
                writer.write(header.encode() + resp_body)
            await writer.drain()
            writer.close()
            return
        # ── API: POST /api/save-tick ──────────────────────────────────────
        if method == "POST" and file_path_url == "/api/save-tick":
            try:
                payload = json.loads(body.decode("utf-8", errors="replace"))
                BACKTEST_LOG_PATH.parent.mkdir(parents=True, exist_ok=True)
                with BACKTEST_LOG_PATH.open("a", encoding="utf-8") as f:
                    f.write(json.dumps(payload, ensure_ascii=True) + "\n")
                resp_body = json.dumps({"ok": True}).encode()
                status = "200 OK"
            except Exception as e:
                resp_body = json.dumps({"ok": False, "error": str(e)}).encode()
                status = "400 Bad Request"
            header = (
                f"HTTP/1.1 {status}\r\n"
                f"Content-Type: application/json\r\n"
                f"Content-Length: {len(resp_body)}\r\n"
                f"Access-Control-Allow-Origin: *\r\n"
                f"Connection: close\r\n\r\n"
            )
            writer.write(header.encode() + resp_body)
            await writer.drain()
            writer.close()
            return
        # ─────────────────────────────────────────────────────────────────

        if file_path_url == "/":
            file_path_url = "/Vamod_Proxy.html"

        requested_path = os.path.normpath(file_path_url.lstrip("/"))
        path_parts = requested_path.replace("\\", "/").split("/")
        is_public = (
            requested_path in PUBLIC_FILES
            or (len(path_parts) == 2 and path_parts[0] in PUBLIC_DIRECTORIES)
        )
        file_path = os.path.join(BASE_DIR, requested_path)

        if is_public and os.path.isfile(file_path):
            with open(file_path, "rb") as f:
                content = f.read()
            ct = get_content_type(file_path_url)
            header = f"HTTP/1.1 200 OK\r\nContent-Type: {ct}\r\nContent-Length: {len(content)}\r\nConnection: close\r\nAccess-Control-Allow-Origin: *\r\n\r\n"
            writer.write(header.encode() + content)
        elif is_public and os.path.isdir(file_path):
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
    if not _WS_SECRET_ENV:
        print(f"  WS_SECRET (gerado): {WS_SECRET}")
        print("  Dica: defina VAMOD_WS_SECRET no .env para fixar o segredo")
    print("=" * 60)
    print("  1. Abra http://localhost:8888")
    print("  2. Clique Vamod_Proxy.html")
    print("  3. Cole tokens -> CONECTAR")
    print("=" * 60)

    # HTTP server
    http_server = await asyncio.start_server(process_http, "127.0.0.1", PORT)
    print(f"[HTTP] OK em http://localhost:{PORT}")

    # WebSocket server com process_request para rejeitar HTTP
    ws_server = await websockets.serve(
        proxy_to_binomo,
        "127.0.0.1",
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
