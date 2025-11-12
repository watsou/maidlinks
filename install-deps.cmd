@echo off
echo Installing server dependencies...
cd server
npm install
if %errorlevel% neq 0 (
    echo Failed to install server dependencies
    pause
    exit /b 1
)
echo Server dependencies installed successfully!
cd ..

echo Installing client dependencies...
cd client
npm install
if %errorlevel% neq 0 (
    echo Failed to install client dependencies
    pause
    exit /b 1
)
echo Client dependencies installed successfully!
cd ..

echo All dependencies installed!
echo.
echo Next steps:
echo 1. Restart your IDE/editor
echo 2. TypeScript errors should now be resolved
pause