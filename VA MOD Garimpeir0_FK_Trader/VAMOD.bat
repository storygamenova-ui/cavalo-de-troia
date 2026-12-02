@echo off
title VAMOD - Servidor Local
echo ========================================
echo   VAMOD Garimpeiro FK Trader
echo ========================================
echo.

:: Inicia o servidor Python em janela separada minimizada
start "VAMOD Server" /min vamod\Scripts\python.exe vamod_server.py

:: Aguarda 2 segundos para o servidor subir
echo Iniciando servidor...
timeout /t 2 /nobreak >nul

:: Abre o Garimpeiro no navegador padrao
echo Abrindo Garimpeiro...
start http://localhost:17432/Vamod_Garimpeiro_FK_trader.html

echo.
echo Servidor rodando em segundo plano.
echo Para encerrar: feche a janela VAMOD Server na barra de tarefas.
echo ========================================
timeout /t 4 /nobreak >nul
