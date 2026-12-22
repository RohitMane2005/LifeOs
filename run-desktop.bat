@echo off
setlocal
title LifeOS Desktop

echo ============================================================
echo               Starting LifeOS Desktop Application
echo ============================================================
echo.

cd /d "%~dp0"

:: 1. Terminate any stuck previous frontend instances
powershell -NoProfile -Command "Get-Process -Name 'LifeOS' -ErrorAction SilentlyContinue | Stop-Process -Force"

:: 2. Check if backend port 8080 is already listening
netstat -ano | findstr ":8080 " | findstr "LISTENING" >nul 2>&1
if %errorlevel% equ 0 (
    echo [1/2] Spring Boot backend is already active on port 8080.
) else (
    echo [1/2] Starting Spring Boot backend in background...
    if not exist "backend\target\lifeos-backend-0.1.0.jar" (
        echo Building backend jar...
        cd backend
        call mvnw.cmd package -DskipTests
        cd ..
    )
    start "LifeOS-Backend" /min java -jar "backend\target\lifeos-backend-0.1.0.jar" --spring.profiles.active=dev
    echo Waiting for backend to initialize...
    :wait_loop
    powershell -NoProfile -Command "try { $resp = Invoke-RestMethod -Uri http://127.0.0.1:8080/api/v1/health -TimeoutSec 2; if ($resp.success -and $resp.data.status -eq 'UP') { exit 0 } } catch { }" >nul 2>&1
    if %errorlevel% neq 0 (
      timeout /t 1 >nul
      goto wait_loop
    )
)

:: 3. Launch the desktop application
echo.
echo [2/2] Launching LifeOS Desktop Window...
if exist "LifeOS.exe" (
    start "" "LifeOS.exe"
) else if exist "frontend\src-tauri\target\release\app.exe" (
    start "" "frontend\src-tauri\target\release\app.exe"
) else (
    cd frontend
    call npm.cmd run desktop:dev
)

echo.
echo ============================================================
echo LifeOS Desktop is running!
echo ============================================================
ping 127.0.0.1 -n 4 > nul
