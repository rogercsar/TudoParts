@echo off
chcp 65001 >nul
echo ============================================================
echo   Diagnostico de Saldo em Estoque - Uniplus Yoda
echo   Servidor: https://192.168.15.210:8443
echo ============================================================
echo.
powershell.exe -NoProfile -ExecutionPolicy Bypass -Command ^
  "[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12; " ^
  "Add-Type 'using System.Net; using System.Security.Cryptography.X509Certificates; public class T : ICertificatePolicy { public bool CheckValidationResult(ServicePoint a, X509Certificate b, WebRequest c, int d) { return true; } }'; " ^
  "[System.Net.ServicePointManager]::CertificatePolicy = New-Object T; " ^
  "$tok = (Invoke-RestMethod -Uri 'https://192.168.15.210:8443/oauth/token' -Method Post -Headers @{Authorization='Basic dW5pcGx1czpsNGd0cjFjazJyc3ByM25nY2wzZW50';'Content-Type'='application/x-www-form-urlencoded'} -Body 'grant_type=client_credentials&scope=public-api').access_token; " ^
  "Write-Host '=== 1) GET /public-api/v2/saldo-estoque?offset=0&limit=3 ==='; " ^
  "try { (Invoke-WebRequest -Uri 'https://192.168.15.210:8443/public-api/v2/saldo-estoque?offset=0&limit=3' -Headers @{Authorization=\"Bearer $tok\"} -UseBasicParsing).Content } catch { Write-Host $_.Exception.Message }; " ^
  "Write-Host ''; Write-Host '=== 2) GET /public-api/v2/saldo-estoque?offset=1&limit=3 ==='; " ^
  "try { (Invoke-WebRequest -Uri 'https://192.168.15.210:8443/public-api/v2/saldo-estoque?offset=1&limit=3' -Headers @{Authorization=\"Bearer $tok\"} -UseBasicParsing).Content } catch { Write-Host $_.Exception.Message }; " ^
  "Write-Host ''; Write-Host '=== 3) GET /public-api/v1/produtos?offset=0&limit=1 ==='; " ^
  "try { (Invoke-WebRequest -Uri 'https://192.168.15.210:8443/public-api/v1/produtos?offset=0&limit=1' -Headers @{Authorization=\"Bearer $tok\"} -UseBasicParsing).Content } catch { Write-Host $_.Exception.Message }"
echo.
pause
