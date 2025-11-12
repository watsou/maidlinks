# PowerShell script to install server dependencies
Write-Host "Installing server dependencies..." -ForegroundColor Green

Set-Location server

if (-not (Test-Path "package.json")) {
    Write-Host "ERROR: package.json not found!" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}

Write-Host "Running npm install..." -ForegroundColor Yellow
try {
    & npm install
    
    if (Test-Path "node_modules") {
        Write-Host "SUCCESS: Dependencies installed!" -ForegroundColor Green
        
        # Check key modules
        if (Test-Path "node_modules\express") {
            Write-Host "✓ express installed" -ForegroundColor Green
        }
        if (Test-Path "node_modules\@types\express") {
            Write-Host "✓ @types/express installed" -ForegroundColor Green
        }
    } else {
        Write-Host "WARNING: node_modules not created" -ForegroundColor Yellow
    }
} catch {
    Write-Host "ERROR: Installation failed - $($_.Exception.Message)" -ForegroundColor Red
}

Set-Location ..
Write-Host "Done! Please restart your editor." -ForegroundColor Green
Read-Host "Press Enter to exit"