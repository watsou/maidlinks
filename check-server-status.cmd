@echo off
echo Checking server status...
echo.

cd server

echo 1. Checking package.json...
if exist "package.json" (
    echo ✓ package.json exists
) else (
    echo ✗ package.json missing
    goto :end
)

echo.
echo 2. Checking node_modules...
if exist "node_modules" (
    echo ✓ node_modules exists
    
    echo.
    echo 3. Checking key dependencies...
    if exist "node_modules\express" (
        echo ✓ express installed
    ) else (
        echo ✗ express missing - NEED TO INSTALL
    )
    
    if exist "node_modules\@types\express" (
        echo ✓ @types/express installed
    ) else (
        echo ✗ @types/express missing - NEED TO INSTALL
    )
    
    if exist "node_modules\cors" (
        echo ✓ cors installed
    ) else (
        echo ✗ cors missing - NEED TO INSTALL
    )
    
) else (
    echo ✗ node_modules missing - NEED TO RUN: npm install
)

:end
cd ..
echo.
echo Status check complete.
pause