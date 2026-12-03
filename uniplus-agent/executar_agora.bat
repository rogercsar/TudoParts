@echo off
chcp 65001 >nul
echo ============================================================
echo   TudoParts ^& Cia - Sincronizador Local Uniplus Yoda
echo   Servidor Yoda: https://192.168.15.210:8443
echo ============================================================
echo.
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0sync_yoda.ps1"
echo.
pause
