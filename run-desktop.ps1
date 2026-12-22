$ErrorActionPreference = "Stop"

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "              Starting LifeOS Desktop Application           " -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host ""

$rootDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $rootDir

# 1. Check Backend Jar
$jarPath = Join-Path $rootDir "backend\target\lifeos-backend-0.1.0.jar"
if (-not (Test-Path $jarPath)) {
    Write-Host "[1/3] Building backend executable JAR..." -ForegroundColor Yellow
    Set-Location (Join-Path $rootDir "backend")
    & .\mvnw.cmd package -DskipTests
    Set-Location $rootDir
} else {
    Write-Host "[1/3] Backend JAR verified." -ForegroundColor Green
}

# 2. Check if Backend is Running
Write-Host "[2/3] Checking LifeOS Backend service (port 8080)..." -ForegroundColor Yellow
$isPortOpen = $false
try {
    $tcp = New-Object System.Net.Sockets.TcpClient
    $iar = $tcp.BeginConnect("127.0.0.1", 8080, $null, $null)
    $success = $iar.AsyncWaitHandle.WaitOne(800, $false)
    if ($success -and $tcp.Connected) {
        $tcp.EndConnect($iar)
        $isPortOpen = $true
    }
    $tcp.Close()
} catch {
    $isPortOpen = $false
}

if ($isPortOpen) {
    Write-Host "      Backend is already active on port 8080." -ForegroundColor Green
} else {
    Write-Host "      Starting Spring Boot backend in background..." -ForegroundColor Yellow
    Start-Process -FilePath "java" `
        -ArgumentList "-jar", "`"$jarPath`"", "--spring.profiles.active=dev" `
        -WorkingDirectory (Join-Path $rootDir "backend") `
        -WindowStyle Hidden

    Write-Host "      Waiting for backend to initialize" -NoNewline -ForegroundColor Yellow
    $ready = $false
    for ($i = 0; $i -lt 40; $i++) {
        Start-Sleep -Seconds 1
        Write-Host "." -NoNewline -ForegroundColor Yellow
        try {
            $req = [System.Net.WebRequest]::Create("http://127.0.0.1:8080/api/v1/health")
            $req.Timeout = 1500
            $resp = $req.GetResponse()
            if ($resp.StatusCode -eq 200) {
                $ready = $true
                $resp.Close()
                break
            }
            $resp.Close()
        } catch {
            # Still booting up
        }
    }
    Write-Host ""
    if ($ready) {
        Write-Host "      Backend successfully connected!" -ForegroundColor Green
    } else {
        Write-Host "      [Notice] Proceeding to open desktop window..." -ForegroundColor Yellow
    }
}

# 3. Launch Desktop App
Write-Host ""
Write-Host "[3/3] Launching LifeOS Desktop Window (Tauri v2)..." -ForegroundColor Cyan
Set-Location (Join-Path $rootDir "frontend")
& npm.cmd run desktop:dev
