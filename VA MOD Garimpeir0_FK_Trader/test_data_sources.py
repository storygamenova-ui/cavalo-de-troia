import asyncio
import json
import logging

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')

try:
    import websockets
except ImportError:
    logging.error("'websockets' library not found. Please run 'pip install websockets'")
    exit(1)

async def test_olymptrade():
    uri = "wss://olymptrade.com/ds/v4"
    try:
        async with websockets.connect(uri) as websocket:
            logging.info(f"[OlympTrade] Connected to {uri}")
            # Message from JS: [{"t":2,"e":4,"d":[{"p":"EURUSD","tf":60}]}]
            msg = '[{"t":2,"e":4,"d":[{"p":"EURUSD","tf":60}]}]'
            await websocket.send(msg)
            logging.info(f"[OlympTrade] Sent: {msg}")
            
            # Wait for response
            try:
                response = await asyncio.wait_for(websocket.recv(), timeout=5)
                logging.info(f"[OlympTrade] Received: {response[:100]}...")
                return True
            except asyncio.TimeoutError:
                logging.warning("[OlympTrade] Timeout waiting for response")
                return False
                
    except Exception as e:
        logging.error(f"[OlympTrade] Failed: {e}")
        return False

async def test_binary():
    # JS: wss://blue.binaryws.com/websockets/v3?app_id=1&l=RU
    uri = "wss://blue.binaryws.com/websockets/v3?app_id=1&l=RU"
    try:
        async with websockets.connect(uri) as websocket:
            logging.info(f"[Binary] Connected to {uri}")
            # JS: {"ticks_history":"frxEURUSD","style":"ticks","end":"latest","count":20,"subscribe":1,"req_id":1,"passthrough":{}}
            msg = json.dumps({
                "ticks_history": "frxEURUSD",
                "style": "ticks",
                "end": "latest",
                "count": 20,
                "subscribe": 1,
                "req_id": 1,
                "passthrough": {}
            })
            await websocket.send(msg)
            logging.info(f"[Binary] Sent: {msg}")
            
            try:
                response = await asyncio.wait_for(websocket.recv(), timeout=5)
                logging.info(f"[Binary] Received: {response[:100]}...")
                return True
            except asyncio.TimeoutError:
                logging.warning("[Binary] Timeout waiting for response")
                return False

    except Exception as e:
        logging.error(f"[Binary] Failed: {e}")
        return False

async def test_binomo():
    uri = "wss://as.binomo.com/"
    headers = {
        "Origin": "https://binomo.com",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    }
    try:
        async with websockets.connect(uri, additional_headers=headers) as websocket:
            logging.info(f"[Binomo] Connected to {uri}")
            # JS: subscribe:EURO
            # Note: based on analysis, for EURUSD val is "EURO". 
            msg = "subscribe:EURO"
            await websocket.send(msg)
            logging.info(f"[Binomo] Sent: {msg}")
            
            try:
                response = await asyncio.wait_for(websocket.recv(), timeout=5)
                logging.info(f"[Binomo] Received: {response[:100]}...")
                return True
            except asyncio.TimeoutError:
                logging.warning("[Binomo] Timeout waiting for response")
                return False

    except Exception as e:
        logging.error(f"[Binomo] Failed: {e}")
        return False

async def main():
    print("Testing Data Sources...")
    print("-" * 50)
    
    ot_res = await test_olymptrade()
    print("-" * 50)
    
    bin_res = await test_binary()
    print("-" * 50)
    
    binomo_res = await test_binomo()
    print("-" * 50)
    
    print("Summary:")
    print(f"OlympTrade: {'Success' if ot_res else 'Failure'}")
    print(f"Binary:     {'Success' if bin_res else 'Failure'}")
    print(f"Binomo:     {'Success' if binomo_res else 'Failure'}")

if __name__ == "__main__":
    asyncio.run(main())
