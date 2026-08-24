from binomoapi import BinomoAPI
import time
import logging
import os

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')

email = os.getenv("BINOMO_EMAIL", "")
password = os.getenv("BINOMO_PASSWORD", "")

def test_connection():
    logging.info("Initializing BinomoAPI...")
    api = BinomoAPI(email, password)
    
    logging.info("Attempting to connect...")
    can_connect = api.connect()
    
    if can_connect:
        logging.info("Connected successfully!")
        logging.info(f"Balance: {api.get_balance()}")
        
        # Test data subscription
        logging.info("Subscribing to EURUSD...")
        api.subscribe_candle("EURUSD", 60)
        
        time.sleep(5)
        candles = api.get_candles("EURUSD", 60)
        logging.info(f"Received {len(candles)} candles.")
        logging.info("-" * 30)
        logging.info("SUCCESS: BinomoAPI is working.")
        logging.info("-" * 30)
    else:
        logging.error("Connection failed.")
        # Check if 2FA is the issue (this is speculative based on library behavior)
        if api.error:
             logging.error(f"API Error: {api.error}")
             if "2fa" in str(api.error).lower():
                 print("2FA Code required. (This simple script might not handle interactive 2FA yet)")

if __name__ == "__main__":
    test_connection()
