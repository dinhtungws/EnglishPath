# Khởi chạy EnglishPath bằng Node.js portable đi kèm trong dự án
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$nodeDir = Join-Path $root ".tools\node"

if (Test-Path (Join-Path $nodeDir "node.exe")) {
    $env:Path = "$nodeDir;" + $env:Path
}

Set-Location $root
Write-Host "Khoi chay EnglishPath tai http://localhost:3000 ..." -ForegroundColor Green
npm run dev
