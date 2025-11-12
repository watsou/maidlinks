@echo off
echo Installing server dependencies...
echo.

cd server

echo Checking package.json...
if not exist "package.json" (
    echo ERROR: package.json not found!
    pause
    exit /b 1
)

echo Installing dependencies with npm...
call npm install

if %errorlevel% neq 0 (
    echo.
    echo Installation failed. Trying alternative methods...
    echo.
    
    echo Clearing npm cache...
    call npm cache clean --force
    
    echo Trying installation again...
    call npm install
    
    if %errorlevel% neq 0 (
        echo.
        echo Still failed. Trying with --legacy-peer-deps...
        call npm install --legacy-peer-deps
    )
)

echo.
if exist "node_modules" (
    echo SUCCESS: Dependencies installed!
    echo.
    echo Checking key modules...
    if exist "node_modules\express" (
        echo ✓ express installed
    ) else (
        echo ✗ express missing
    )
    
    if exist "node_modules\@types\express" (
        echo ✓ @types/express installed
    ) else (
        echo ✗ @types/express missing
    )
) else (
    echo FAILED: node_modules directory not created
)

cd ..
echo.
echo Done! Please restart your editor and check if TypeScript errors are resolved.
pause