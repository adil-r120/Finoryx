<#
.SYNOPSIS
    Starts the MidasCore full-stack local development environment (ML service, Incentive service, Spring Boot backend, and React Vite frontend) in one command.
#>
param(
    [switch]$NoDemo,
    [switch]$SkipMl,
    [switch]$SkipIncentive
)

$ErrorActionPreference = "Stop"
$RootDir = Split-Path -Parent $MyInvocation.MyCommand.Path

# 0. Load local .env file if present (gitignored)
$dotEnvPath = Join-Path $RootDir ".env"
if (Test-Path $dotEnvPath) {
    Get-Content $dotEnvPath | ForEach-Object {
        $line = $_.Trim()
        if ($line -and -not $line.StartsWith("#") -and $line -match "^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$") {
            $key = $matches[1]
            $val = $matches[2].Trim().Trim('"').Trim("'")
            if ($val -ne "" -and [string]::IsNullOrEmpty([Environment]::GetEnvironmentVariable($key))) {
                [Environment]::SetEnvironmentVariable($key, $val, "Process")
            }
        }
    }
}

# Ensure port 33400 is not already occupied by an older backend instance
$existingBackend = Get-NetTCPConnection -LocalPort 33400 -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
if ($existingBackend) {
    Write-Error "Port 33400 is already in use by PID $($existingBackend.OwningProcess). Stop the previous backend first, then re-run .\start-dev.ps1."
    exit 1
}

# 1. Resolve Java 17+ JDK
if (-not $env:JAVA_HOME) {
    $detectedJdk = "C:\Users\mdadi\.p2\pool\plugins\org.eclipse.justj.openjdk.hotspot.jre.full.win32.x86_64_25.0.4.v20260826-0822\jre"
    if (Test-Path "$detectedJdk\bin\java.exe") {
        $env:JAVA_HOME = $detectedJdk
    }
}
if (-not $env:JAVA_HOME -or -not (Test-Path "$env:JAVA_HOME\bin\java.exe")) {
    Write-Error "JAVA_HOME is not set or java.exe was not found. Set `$env:JAVA_HOME to a Java 17+ JDK and retry."
    exit 1
}

# 2. Configure session-only JWT secret and optional synthetic demo credentials
if (-not $env:JWT_SECRET) {
    $env:JWT_SECRET = [Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Minimum 0 -Maximum 256 }))
}
if (-not $env:GEMINI_ENABLED) {
    $env:GEMINI_ENABLED = "false"
}

if (-not $NoDemo) {
    $env:SPRING_PROFILES_ACTIVE = "analytics-demo"
    $env:SECURITY_DEMO_ENABLED = "true"
    if (-not $env:DEMO_ADMIN_PASSWORD)    { $env:DEMO_ADMIN_PASSWORD    = "Adm!" + (Get-Random -Minimum 10000 -Maximum 99999) }
    if (-not $env:DEMO_ANALYST_PASSWORD)  { $env:DEMO_ANALYST_PASSWORD  = "Anl!" + (Get-Random -Minimum 10000 -Maximum 99999) }
    if (-not $env:DEMO_CUSTOMER_PASSWORD) { $env:DEMO_CUSTOMER_PASSWORD = "Cus!" + (Get-Random -Minimum 10000 -Maximum 99999) }
}

$procs = @()

try {
    # 3. Start Python ML Service (port 8001)
    $pyExe = Join-Path $RootDir "machine-learning\.venv\Scripts\python.exe"
    if (-not $SkipMl -and (Test-Path $pyExe)) {
        Write-Host "[1/4] Starting ML Fraud Detection API on http://127.0.0.1:8001 ..." -ForegroundColor Cyan
        $procs += Start-Process -FilePath $pyExe `
            -ArgumentList "-m", "uvicorn", "api.main:app", "--host", "127.0.0.1", "--port", "8001" `
            -WorkingDirectory (Join-Path $RootDir "machine-learning") `
            -PassThru -NoNewWindow
    }

    # 4. Start Incentive Microservice (port 8080)
    $incJar = Join-Path $RootDir "services\transaction-incentive-api.jar"
    if (-not $SkipIncentive -and (Test-Path $incJar)) {
        Write-Host "[2/4] Starting Incentive Microservice on http://127.0.0.1:8080 ..." -ForegroundColor Cyan
        $procs += Start-Process -FilePath "$env:JAVA_HOME\bin\java.exe" `
            -ArgumentList "-jar", $incJar `
            -WorkingDirectory $RootDir `
            -PassThru -NoNewWindow
    }

    # 5. Start Spring Boot Backend (port 33400)
    Write-Host "[3/4] Starting Spring Boot Backend on http://localhost:33400 ..." -ForegroundColor Cyan
    $procs += Start-Process -FilePath "cmd.exe" `
        -ArgumentList "/c", "mvnw.cmd spring-boot:run" `
        -WorkingDirectory (Join-Path $RootDir "backend") `
        -PassThru -NoNewWindow

    # 6. Start React Vite Frontend (port 5173)
    Write-Host "[4/4] Starting React Frontend on http://localhost:5173 ..." -ForegroundColor Cyan
    $procs += Start-Process -FilePath "cmd.exe" `
        -ArgumentList "/c", "npm run dev" `
        -WorkingDirectory (Join-Path $RootDir "frontend") `
        -PassThru -NoNewWindow

    Write-Host ""
    Write-Host "MidasCore is starting up!" -ForegroundColor Green
    Write-Host "  Frontend : http://localhost:5173"
    Write-Host "  Backend  : http://localhost:33400"
    if (-not $NoDemo) {
        Write-Host "  Demo Accounts (session-generated):" -ForegroundColor Yellow
        Write-Host "    Admin    : demo_admin       / $($env:DEMO_ADMIN_PASSWORD)"
        Write-Host "    Analyst  : demo_analyst     / $($env:DEMO_ANALYST_PASSWORD)"
        Write-Host "    Customer : demo_customer_01 / $($env:DEMO_CUSTOMER_PASSWORD)"
    }
    Write-Host ""
    Write-Host "Press Ctrl+C to stop all services." -ForegroundColor DarkGray

    while ($true) {
        Start-Sleep -Seconds 2
    }
}
finally {
    Write-Host "`nStopping MidasCore services..." -ForegroundColor Yellow
    foreach ($p in $procs) {
        if ($p -and -not $p.HasExited) {
            Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
        }
    }
}
