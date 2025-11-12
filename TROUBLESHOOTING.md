# React 模組問題疑難排解

## 問題：Cannot find module 'react' or its corresponding type declarations

### 🔧 快速修復步驟

1. **清理並重新安裝依賴項目**：
```bash
# 刪除所有 node_modules 和 lock 檔案
rm -rf client/node_modules client/package-lock.json
rm -rf server/node_modules server/package-lock.json
rm -rf node_modules package-lock.json

# 重新安裝
cd client && npm install
cd ../server && npm install
cd .. && npm install
```

2. **確認 package.json 配置正確**：

檢查 `client/package.json` 是否包含：
```json
{
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-router-dom": "^6.8.0",
    "react-scripts": "5.0.1",
    "typescript": "^4.9.0"
  },
  "devDependencies": {
    "@types/node": "^16.18.0",
    "@types/react": "^18.2.0",
    "@types/react-dom": "^18.2.0"
  }
}
```

3. **建立必要的 TypeScript 檔案**：

建立 `client/src/react-app-env.d.ts`：
```typescript
/// <reference types="react-scripts" />
```

4. **檢查 tsconfig.json**：

確保 `client/tsconfig.json` 包含：
```json
{
  "compilerOptions": {
    "target": "es5",
    "lib": ["dom", "dom.iterable", "es6"],
    "allowJs": true,
    "skipLibCheck": true,
    "esModuleInterop": true,
    "allowSyntheticDefaultImports": true,
    "strict": true,
    "forceConsistentCasingInFileNames": true,
    "noFallthroughCasesInSwitch": true,
    "module": "esnext",
    "moduleResolution": "node",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx"
  },
  "include": ["src"]
}
```

### 🚀 自動修復腳本

如果手動步驟太複雜，可以使用以下命令自動修復：

```bash
# Windows (PowerShell)
cd client
Remove-Item -Recurse -Force node_modules, package-lock.json -ErrorAction SilentlyContinue
npm install

cd ../server  
Remove-Item -Recurse -Force node_modules, package-lock.json -ErrorAction SilentlyContinue
npm install

cd ..
Remove-Item -Recurse -Force node_modules, package-lock.json -ErrorAction SilentlyContinue
npm install
```

```bash
# macOS/Linux
rm -rf client/node_modules client/package-lock.json
rm -rf server/node_modules server/package-lock.json  
rm -rf node_modules package-lock.json

cd client && npm install
cd ../server && npm install
cd .. && npm install
```

### 🔍 驗證修復

執行以下命令驗證修復是否成功：

```bash
# 檢查 React 是否正確安裝
cd client
npm list react react-dom @types/react

# 啟動開發伺服器測試
npm start
```

### 📝 常見問題

**Q: 安裝後仍然顯示模組找不到**
A: 重新啟動您的編輯器/IDE，清除 TypeScript 快取

**Q: npm install 失敗**
A: 檢查網路連接，或嘗試使用 `npm install --legacy-peer-deps`

**Q: TypeScript 錯誤仍然存在**
A: 確保 `client/src/react-app-env.d.ts` 檔案存在

### 🆘 如果問題持續存在

1. 檢查 Node.js 版本（需要 16+）：`node --version`
2. 清除 npm 快取：`npm cache clean --force`
3. 使用 yarn 替代 npm：`yarn install`
4. 檢查防毒軟體是否阻擋檔案

### 📞 獲得幫助

如果以上步驟都無法解決問題，請提供：
- Node.js 版本
- npm 版本  
- 作業系統
- 完整的錯誤訊息
- package.json 內容作業系統資訊
4. 完整的錯誤訊息
5. package.json 內容