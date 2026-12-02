$project = $PSScriptRoot

Write-Host "Starting WISE School Management System..." -ForegroundColor Cyan

Start-Process powershell.exe -ArgumentList @(
    '-NoExit',
    '-Command',
    "Set-Location -LiteralPath '$project'; npm.cmd run start"
)

Start-Process powershell.exe -ArgumentList @(
    '-NoExit',
    '-Command',
    "Set-Location -LiteralPath '$project'; npx.cmd prisma studio"
)

Start-Process powershell.exe -ArgumentList @(
    '-NoExit',
    '-Command',
    "Set-Location -LiteralPath '$project'; cloudflared tunnel --url http://localhost:3000"
)

Write-Host "WISE startup commands launched." -ForegroundColor Green
