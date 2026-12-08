param(
    [int]$Port = 3000,
    [switch]$Dev,
    [switch]$Rebuild,
    [int]$TimeoutSeconds = 45
)

# Khoi chay EnglishPath + Cloudflare Quick Tunnel (khong sua file .env.local)
$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$nodeDir = Join-Path $root ".tools\node"
$cfDir = Join-Path $root ".tools\cloudflared"
$cfLocal = Join-Path $cfDir "cloudflared.exe"

if (Test-Path (Join-Path $nodeDir "node.exe")) {
    $env:Path = "$nodeDir;" + $env:Path
}

$nodeCmd = Get-Command node -ErrorAction SilentlyContinue
if (-not $nodeCmd) {
    throw "Khong tim thay Node.js (.tools\node\node.exe hoac trong PATH)."
}

$cfExe = if (Test-Path $cfLocal) {
    $cfLocal
} else {
    $found = Get-Command cloudflared -ErrorAction SilentlyContinue
    if ($found) { $found.Source } else { $null }
}
if (-not $cfExe) {
    throw "Khong tim thay cloudflared.exe trong .tools\cloudflared\."
}

$nextBin = Join-Path $root "node_modules\next\dist\bin\next"
if (-not (Test-Path $nextBin)) {
    throw "Chua cai dependencies. Hay chay 'npm install' truoc."
}

function Test-PortInUse([int]$p) {
    try {
        $conn = Get-NetTCPConnection -LocalPort $p -State Listen -ErrorAction SilentlyContinue
        if ($conn) { return $true }
    } catch {
        # Fallback neu khong goi duoc Get-NetTCPConnection
    }
    $client = New-Object System.Net.Sockets.TcpClient
    try {
        $iar = $client.BeginConnect("127.0.0.1", $p, $null, $null)
        $connected = $iar.AsyncWaitHandle.WaitOne(150, $false)
        if ($connected -and $client.Connected) {
            $client.EndConnect($iar)
            return $true
        }
        return $false
    } catch {
        return $false
    } finally {
        $client.Close()
    }
}

function Find-FreePort([int]$startPort) {
    for ($p = $startPort; $p -le ($startPort + 20); $p++) {
        if (-not (Test-PortInUse $p)) {
            return $p
        }
    }
    throw "Khong tim thay cong trong tu $startPort den $($startPort + 20)."
}

Set-Location $root

if (-not $Dev) {
    $buildId = Join-Path $root ".next\BUILD_ID"
    if ($Rebuild -or -not (Test-Path $buildId)) {
        Write-Host "[1/3] Dang build ban production (npm run build)..." -ForegroundColor Cyan
        & npm run build
        if ($LASTEXITCODE -ne 0) {
            throw "Build that bai (exit code $LASTEXITCODE)."
        }
    }
}

$listenPort = Find-FreePort $Port
if ($listenPort -ne $Port) {
    Write-Host "Cong $Port dang ban, tu dong dung cong $listenPort cho phien tunnel nay." -ForegroundColor Yellow
}

New-Item -ItemType Directory -Force -Path $cfDir | Out-Null
$logOut = Join-Path $cfDir "tunnel.out.log"
$logErr = Join-Path $cfDir "tunnel.err.log"
$urlFile = Join-Path $cfDir "current-url.txt"
Remove-Item -Force -ErrorAction SilentlyContinue $logOut, $logErr, $urlFile

$tunnelProc = $null
$nextProc = $null

try {
    Write-Host "[2/3] Dang mo Cloudflare Quick Tunnel toi http://127.0.0.1:$listenPort ..." -ForegroundColor Cyan
    $cfArgs = @("tunnel", "--no-autoupdate", "--url", "http://127.0.0.1:$listenPort")
    $tunnelProc = Start-Process -FilePath $cfExe `
        -ArgumentList $cfArgs `
        -RedirectStandardOutput $logOut `
        -RedirectStandardError $logErr `
        -WindowStyle Hidden `
        -PassThru

    $tunnelUrl = $null
    $deadline = (Get-Date).AddSeconds($TimeoutSeconds)
    while ((Get-Date) -lt $deadline) {
        if ($tunnelProc.HasExited) {
            $errText = if (Test-Path $logErr) { Get-Content $logErr -Raw } else { "" }
            throw "cloudflared da thoat som (exit $($tunnelProc.ExitCode)).`n$errText"
        }
        $combined = ""
        if (Test-Path $logErr) { $combined += (Get-Content $logErr -Raw -ErrorAction SilentlyContinue) }
        if (Test-Path $logOut) { $combined += "`n" + (Get-Content $logOut -Raw -ErrorAction SilentlyContinue) }

        $urlMatches = [regex]::Matches($combined, 'https://([a-z0-9-]+)\.trycloudflare\.com')
        foreach ($m in $urlMatches) {
            if ($m.Groups[1].Value -ne "api") {
                $tunnelUrl = $m.Value
                break
            }
        }
        if ($tunnelUrl) { break }
        Start-Sleep -Milliseconds 400
    }

    if (-not $tunnelUrl) {
        $errText = if (Test-Path $logErr) { Get-Content $logErr -Raw } else { "" }
        throw "Het thoi gian cho link trycloudflare.com ($TimeoutSeconds giay).`n$errText"
    }

    # Ghi de NEXTAUTH_URL trong bo nho cua phien nay (khong lam hong .env.local)
    $env:NEXTAUTH_URL = $tunnelUrl
    Set-Content -Path $urlFile -Value $tunnelUrl -Encoding ASCII

    $mode = if ($Dev) { "dev" } else { "start" }
    Write-Host "[3/3] Dang khoi chay EnglishPath ($mode) tai cong $listenPort voi NEXTAUTH_URL=$tunnelUrl ..." -ForegroundColor Cyan
    $nextLogOut = Join-Path $cfDir "next.out.log"
    $nextLogErr = Join-Path $cfDir "next.err.log"
    Remove-Item -Force -ErrorAction SilentlyContinue $nextLogOut, $nextLogErr

    $nextProc = Start-Process -FilePath $nodeCmd.Source `
        -ArgumentList @($nextBin, $mode, "-H", "127.0.0.1", "-p", "$listenPort") `
        -WorkingDirectory $root `
        -RedirectStandardOutput $nextLogOut `
        -RedirectStandardError $nextLogErr `
        -WindowStyle Hidden `
        -PassThru

    $healthReady = $false
    $storageMode = "unknown"
    $healthDeadline = (Get-Date).AddSeconds(30)
    while ((Get-Date) -lt $healthDeadline) {
        if ($nextProc.HasExited) {
            $nextErr = if (Test-Path $nextLogErr) { Get-Content $nextLogErr -Raw } else { "" }
            throw "Next.js da thoat som (exit $($nextProc.ExitCode)).`n$nextErr"
        }
        try {
            $resp = Invoke-RestMethod -Uri "http://127.0.0.1:$listenPort/api/health" -TimeoutSec 2
            if ($resp.ok) {
                $healthReady = $true
                $storageMode = $resp.storage
                break
            }
        } catch {
            # Cho server san sang
        }
        Start-Sleep -Milliseconds 400
    }

    if (-not $healthReady) {
        throw "Server Next.js khong phan hoi tai http://127.0.0.1:$listenPort/api/health."
    }

    $copiedNote = ""
    try {
        Set-Clipboard -Value $tunnelUrl
        $copiedNote = " (da copy san vao clipboard!)"
    } catch {
        # Bo qua neu khong co clipboard
    }

    Write-Host ""
    Write-Host "==================================================================" -ForegroundColor Green
    Write-Host "  ENGLISHPATH DA SAN SANG ONLINE (CLOUDFLARE QUICK TUNNEL)!" -ForegroundColor Green
    Write-Host "==================================================================" -ForegroundColor Green
    Write-Host ""
    Write-Host "  Link gui ban be : $tunnelUrl$copiedNote" -ForegroundColor Yellow
    Write-Host "  Kiem tra health : $tunnelUrl/api/health" -ForegroundColor Gray
    Write-Host "  Luu tru hien tai: $storageMode (port noi bo: 127.0.0.1:$listenPort)" -ForegroundColor Gray
    Write-Host ""
    Write-Host "  --- Neu muon test DANG NHAP GMAIL, dan 2 dong nay vao ---" -ForegroundColor Cyan
    Write-Host "  Google Cloud Console -> APIs & Services -> Credentials -> OAuth client ID:" -ForegroundColor White
    Write-Host "  1) Authorized JavaScript origins :" -ForegroundColor White
    Write-Host "     $tunnelUrl" -ForegroundColor Yellow
    Write-Host "  2) Authorized redirect URIs      :" -ForegroundColor White
    Write-Host "     $tunnelUrl/api/auth/callback/google" -ForegroundColor Yellow
    Write-Host "  (Bam Save xong doi khoang 30-60 giay roi thu dang nhap nhe)" -ForegroundColor Gray
    Write-Host ""
    Write-Host "  Giu cua so nay MO trong luc test. Nhan Ctrl + C de tat an toan." -ForegroundColor DarkYellow
    Write-Host "==================================================================" -ForegroundColor Green
    Write-Host ""

    while (-not $tunnelProc.HasExited -and -not $nextProc.HasExited) {
        Start-Sleep -Milliseconds 500
    }

    if ($tunnelProc.HasExited) {
        Write-Host "Tunnel da dung (exit $($tunnelProc.ExitCode)). Xem log: $logErr" -ForegroundColor Red
    }
    if ($nextProc.HasExited) {
        Write-Host "Server Next.js da dung (exit $($nextProc.ExitCode)). Xem log: $nextLogErr" -ForegroundColor Red
    }
} finally {
    Write-Host "`nDang tat server va Cloudflare Tunnel..." -ForegroundColor Yellow
    if ($nextProc -and -not $nextProc.HasExited) {
        Stop-Process -Id $nextProc.Id -Force -ErrorAction SilentlyContinue
    }
    if ($tunnelProc -and -not $tunnelProc.HasExited) {
        Stop-Process -Id $tunnelProc.Id -Force -ErrorAction SilentlyContinue
    }
    Remove-Item -Force -ErrorAction SilentlyContinue $urlFile
    Write-Host "Da tat xong." -ForegroundColor Green
}
