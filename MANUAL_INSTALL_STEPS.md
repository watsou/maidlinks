# Manual Installation Steps

## Method 1: Command Prompt (Recommended)
1. Open Command Prompt (cmd)
2. Navigate to your project directory
3. Run these commands:
```cmd
cd server
npm install
```

## Method 2: PowerShell (if allowed)
1. Open PowerShell as Administrator
2. Run: `Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser`
3. Navigate to your project directory
4. Run:
```powershell
cd server
npm install
```

## Method 3: Using Node.js Command Prompt
1. Open "Node.js command prompt" from Start Menu
2. Navigate to your project directory
3. Run:
```cmd
cd server
npm install
```

## Method 4: Using VS Code Terminal
1. Open VS Code
2. Open Terminal (Ctrl + `)
3. Run:
```bash
cd server
npm install
```

## Verification
After installation, check if these folders exist:
- `server/node_modules/express`
- `server/node_modules/@types/express`
- `server/node_modules/cors`
- `server/node_modules/helmet`

## If Installation Fails
Try these troubleshooting steps:
1. Clear npm cache: `npm cache clean --force`
2. Delete package-lock.json: `del package-lock.json`
3. Try again: `npm install`
4. Use legacy peer deps: `npm install --legacy-peer-deps`

## Expected Result
Once installed successfully:
- TypeScript errors in server files should disappear
- You can run `npm run dev` to start the server
- All import statements should work correctly