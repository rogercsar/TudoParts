@echo off
chcp 65001 >nul
echo ============================================================
echo   Instalador de Sincronizacao Automatica (a cada 10 min)
echo   TudoParts ^& Cia <-> Uniplus Desktop (Yoda 192.168.15.210)
echo ============================================================
echo.

set "SCRIPT_PATH=%~dp0sync_yoda.ps1"
set "TASK_NAME=TudoParts_Sync_Uniplus_Yoda"

echo Registrando tarefa no Agendador de Tarefas do Windows...
schtasks /Create /TN "%TASK_NAME%" /SC MINUTE /MO 10 /TR "powershell.exe -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File \"%SCRIPT_PATH%\"" /RU SYSTEM /F

if %errorlevel% equ 0 (
    echo.
    echo [OK] Tarefa "%TASK_NAME%" criada com sucesso!
    echo      O catalogo e os estoques serao sincronizados automaticamente a cada 10 minutos.
    echo.
    echo Executando a primeira sincronizacao de teste agora...
    powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%SCRIPT_PATH%"
) else (
    echo.
    echo [ERRO] Nao foi possivel criar a tarefa. Clique com o botao direito neste arquivo
    echo        e escolha "Executar como administrador".
)

echo.
pause
