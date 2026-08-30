/**
 * BINOMO WEBSOCKET CAPTURE - Cole este codigo no Console do DevTools
 * 
 * Como usar:
 * 1. Abra binomo.com no Chrome
 * 2. Pressione F12
 * 3. Va na aba Console
 * 4. Cole este codigo inteiro
 * 5. Pressione Enter
 * 6. O script vai capturar todos os dados do WebSocket automaticamente
 * 7. Para parar, digite: window.__binomoStop = true
 */

(function() {
    console.log("=== BINOMO WS CAPTURE ===");
    console.log("Capturando WebSocket...");
    
    // Intercepta TODAS as conexoes WebSocket
    const OriginalWebSocket = window.WebSocket;
    window.__binomoData = [];
    window.__binomoStop = false;
    
    window.WebSocket = function(url, protocols) {
        console.log("[WS] Nova conexao:", url);
        
        const ws = protocols ? new OriginalWebSocket(url, protocols) : new OriginalWebSocket(url);
        
        // Intercepta mensagens recebidas
        const originalOnMessage = ws.onmessage;
        ws.addEventListener('message', function(event) {
            if (!window.__binomoStop) {
                try {
                    const data = JSON.parse(event.data);
                    window.__binomoData.push({
                        time: new Date().toISOString(),
                        url: url,
                        data: data
                    });
                    
                    // Mostra dados relevantes
                    if (data.price || data.candle || data.tick || data.subscribe) {
                        console.log("[DADO]", JSON.stringify(data).substring(0, 500));
                    }
                } catch(e) {
                    // Mensagem nao e JSON
                    console.log("[MSG]", String(event.data).substring(0, 200));
                }
            }
        });
        
        // Intercepta erros
        ws.addEventListener('error', function(event) {
            console.log("[ERRO]", event);
        });
        
        // Intercepta abertura
        ws.addEventListener('open', function(event) {
            console.log("[CONECTOU]", url);
            
            // Tenta subscrever ao CryptoIDX
            try {
                ws.send(JSON.stringify({"subscribe": "Z-CRY/IDX"}));
                console.log("[>] Subscribe enviado: Z-CRY/IDX");
            } catch(e) {}
        });
        
        return ws;
    };
    
    // Mantem o prototype
    window.WebSocket.prototype = OriginalWebSocket.prototype;
    window.WebSocket.CONNECTING = OriginalWebSocket.CONNECTING;
    window.WebSocket.OPEN = OriginalWebSocket.OPEN;
    window.WebSocket.CLOSING = OriginalWebSocket.CLOSING;
    window.WebSocket.CLOSED = OriginalWebSocket.CLOSED;
    
    // Funcao para exportar dados
    window.__binomoExport = function() {
        const data = window.__binomoData;
        const blob = new Blob([JSON.stringify(data, null, 2)], {type: 'application/json'});
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'binomo_data_' + Date.now() + '.json';
        a.click();
        console.log("Exportado " + data.length + " mensagens!");
    };
    
    // Funcao para mostrar status
    window.__binomoStatus = function() {
        console.log("=== STATUS ===");
        console.log("Mensagens capturadas:", window.__binomoData.length);
        console.log("Para exportar: __binomoExport()");
        console.log("Para parar: window.__binomoStop = true");
        if (window.__binomoData.length > 0) {
            console.log("Ultima mensagem:", JSON.stringify(window.__binomoData[window.__binomoData.length - 1]).substring(0, 500));
        }
    };
    
    console.log("");
    console.log("COMANDOS DISPONIVEIS:");
    console.log("  __binomoStatus()  - Ver status da captura");
    console.log("  __binomoExport()  - Exportar dados em JSON");
    console.log("  window.__binomoStop = true  - Parar captura");
    console.log("");
    console.log("AGUARDANDO DADOS...");
    console.log("Navegue pelo Binomo (mude de ativo, etc) para gerar trafego");
    console.log("");
})();
