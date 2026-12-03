@echo off
chcp 65001 >nul
echo ============================================================
echo   Diagnostico Completo Uniplus Yoda (Saldos, Imagens, Filiais)
echo   Servidor: https://192.168.15.210:8443
echo ============================================================
echo.
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0diagnostico_yoda.ps1"
echo.
pause
