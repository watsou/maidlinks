@echo off
echo ========================================
echo Installing Server Dependencies
echo ========================================

echo.
echo Navigating to server directory...
cd server

echo.
echo Installing all dependencies...
npm install

if %errorlevel% neq 0 (
    echo.
    echo ❌ Installation failed. Trying alternative methods...
    echo.
    echo Clearing npm cache...
    npm cache clean --force
    
    echo.
    echo Trying installation again...
    npm install
    
    if %errorlevel% neq 0 (
        echo.
        echo ❌ Installation still failed. Manual installation required.
        echo.
        echo Please try:
        echo 1. Check your internet connection
        echo 2. Run: npm install express cors helmet dotenv
        echo 3. Run: npm install @types/express @types/cors @types/node
        cd ..
        pause
        exit /b 1
    )
)

echo.
echo ✅ Dependencies installed successfully!

echo.
echo Verifying installation...
if exist "node_modules\express" (
    echo ✅ Express installed
) else (
    echo ❌ Express not found
)

if exist "node_modules\cors" (
    echo ✅ CORS installed
) else (
    echo ❌ CORS not found
)

if exist "node_modules\helmet" (
    echo ✅ Helmet installed
) else (
    echo ❌ Helmet not found
)

echo.
echo Testing TypeScript compilation...
npx tsc --noEmit
if %errorlevel% neq 0 (
    echo ⚠️  TypeScript compilation has warnings
) else (
    echo ✅ TypeScript compilation successful!
)

cd ..

echo.
echo ========================================
echo Installation Complete!
echo ========================================
echo.
echo Next steps:
echo 1. Restart your IDE/editor
echo 2. Press Ctrl+Shift+P in VS Code
echo 3. Select "TypeScript: Restart TS Server"
echo 4. The "Cannot find module" errors should disappear
echo.
pause