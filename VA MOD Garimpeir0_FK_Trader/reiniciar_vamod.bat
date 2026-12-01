@echo off
setlocal
cd /d "%~dp0"
title VAMOD - Reiniciar

echo ========================================
echo   VAMOD - Reiniciar servidor e logger
echo ========================================
echo.

echo [1/4] Encerrando servidor e signal_logger (arvore de processos)...
powershell -NoProfile -Command "$alvo = Get-CimInstance Win32_Process -Filter \"name='python.exe'\" | Where-Object { $_.CommandLine -like '*vamod_server.py*' -or $_.CommandLine -like '*signal_logger.py*' }; $ids = @($alvo.ProcessId); $alvo | Where-Object { $ids -notcontains $_.ParentProcessId } | ForEach-Object { Write-Host ('  matando pid ' + $_.ProcessId + ' (arvore)'); taskkill /PID $_.ProcessId /T /F | Out-Null }; if ($ids.Count -eq 0) { Write-Host '  nenhum processo do VAMOD rodando' }"
del /q data\collector.info.json data\logger.info.json 2>nul
echo   info.json obsoletos removidos
echo.

echo [2/4] Subindo o servidor (sem janela, saida em data\server.log)...
python -c "import subprocess,sys; f=open('data/server.log','ab',buffering=0); p=subprocess.Popen([sys.executable,'vamod_server.py'],stdout=f,stderr=subprocess.STDOUT,creationflags=0x00000008); print('  pid novo: ' + str(p.pid))"
if errorlevel 1 goto :erro
echo.

echo [3/4] Aguardando a pagina reconectar...
powershell -NoProfile -Command "Start-Sleep -Seconds 8"
powershell -NoProfile -Command "try{ $c=New-Object Net.Sockets.TcpClient; $c.Connect('127.0.0.1',8888); Write-Host '  porta 8888: OK'; $c.Close() } catch { Write-Host '  porta 8888: FALHOU -- veja data\server.log' }"
echo.

echo [4/4] Estado da coleta e do logger:
if exist data\collector.info.json (echo   collector.info.json: & type data\collector.info.json & echo.) else (echo   collector.info.json: ausente)
if exist data\logger.info.json (echo   logger.info.json: & type data\logger.info.json & echo.) else (echo   logger.info.json: ausente)
echo collector.info ausente = a pagina ainda nao reconectou.
echo logger.info ausente    = o signal_logger ainda nao assumiu a trava.
goto :fim

:erro
echo.
echo ERRO ao subir o servidor. Veja data\server.log

:fim
echo ========================================
if /i not "%~1"=="--auto" pause
