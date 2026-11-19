@echo off
title VAMOD - Coleta Continua
echo ========================================
echo   VAMOD - Coleta Continua
echo ========================================
echo.
echo   Sobe o servidor, abre a pagina e inicia o logger.
echo   Os ticks SO sao gravados enquanto a pagina estiver
echo   conectada (PIN + CONECTAR). Deixe a janela aberta.
echo.

:: 1) Servidor (grava os ticks recebidos do WebSocket)
start "VAMOD Server" /min vamod\Scripts\python.exe vamod_server.py

:: Aguarda o servidor subir
timeout /t 3 /nobreak >nul

:: 2) Abre a pagina no navegador -- necessario para o stream de ticks
start http://localhost:8888/Vamod_Garimpeiro_FK_trader.html

:: 3) Logger de sinais em segundo plano, com saida em arquivo
if not exist data mkdir data
start "VAMOD Logger" /min cmd /c "vamod\Scripts\python.exe signal_logger.py > data\logger_console.log 2>&1"

echo.
echo Servidor  : janela "VAMOD Server" (minimizada)
echo Logger    : janela "VAMOD Logger" -- saida em data\logger_console.log
echo.
echo Proximo passo: na pagina aberta, digite o PIN e clique CONECTAR.
echo Depois confira a saude da coleta com:
echo   vamod\Scripts\python.exe signal_logger.py --saude
echo.
timeout /t 6 /nobreak >nul
