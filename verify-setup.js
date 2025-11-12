#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('🔍 驗證外傭中介平台設定...\n');

// 檢查 Node.js 版本
function checkNodeVersion() {
  const version = process.version;
  const majorVersion = parseInt(version.slice(1).split('.')[0]);
  
  if (majorVersion >= 16) {
    console.log('✅ Node.js 版本:', version);
    return true;
  } else {
    console.log('❌ Node.js 版本過舊:', version, '(需要 16+)');
    return false;
  }
}

// 檢查檔案是否存在
function checkFileExists(filePath, description) {
  if (fs.existsSync(filePath)) {
    console.log(`✅ ${description}: ${filePath}`);
    return true;
  } else {
    console.log(`❌ ${description} 不存在: ${filePath}`);
    return false;
  }
}

// 檢查 package.json 依賴
function checkDependencies(packagePath, description) {
  try {
    const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
    const deps = { ...packageJson.dependencies, ...packageJson.devDependencies };
    const depCount = Object.keys(deps).length;
    
    console.log(`✅ ${description}: ${depCount} 個依賴項目`);
    return true;
  } catch (error) {
    console.log(`❌ ${description} 讀取失敗:`, error.message);
    return false;
  }
}

// 檢查 node_modules
function checkNodeModules(modulesPath, description) {
  if (fs.existsSync(modulesPath)) {
    const moduleCount = fs.readdirSync(modulesPath).length;
    console.log(`✅ ${description}: ${moduleCount} 個模組已安裝`);
    return true;
  } else {
    console.log(`❌ ${description} 不存在，請執行 npm install`);
    return false;
  }
}

// 檢查環境變數檔案
function checkEnvFile(envPath, description) {
  if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, 'utf8');
    const lines = content.split('\n').filter(line => line.trim() && !line.startsWith('#'));
    console.log(`✅ ${description}: ${lines.length} 個環境變數`);
    return true;
  } else {
    console.log(`❌ ${description} 不存在，請複製 .env.example`);
    return false;
  }
}

// 主要檢查函數
function runChecks() {
  let allPassed = true;
  
  console.log('📋 基本環境檢查:');
  allPassed &= checkNodeVersion();
  
  console.log('\n📁 專案結構檢查:');
  allPassed &= checkFileExists('package.json', '根目錄 package.json');
  allPassed &= checkFileExists('client/package.json', '前端 package.json');
  allPassed &= checkFileExists('server/package.json', '後端 package.json');
  allPassed &= checkFileExists('shared/types/index.ts', '共享類型定義');
  
  console.log('\n📦 依賴項目檢查:');
  allPassed &= checkDependencies('client/package.json', '前端依賴項目');
  allPassed &= checkDependencies('server/package.json', '後端依賴項目');
  
  console.log('\n🔧 安裝狀態檢查:');
  allPassed &= checkNodeModules('client/node_modules', '前端模組');
  allPassed &= checkNodeModules('server/node_modules', '後端模組');
  
  console.log('\n⚙️  環境配置檢查:');
  allPassed &= checkEnvFile('server/.env', '後端環境變數');
  allPassed &= checkEnvFile('client/.env', '前端環境變數');
  
  console.log('\n📄 重要檔案檢查:');
  allPassed &= checkFileExists('client/src/index.tsx', '前端入口點');
  allPassed &= checkFileExists('server/src/index.ts', '後端入口點');
  allPassed &= checkFileExists('client/tailwind.config.js', 'Tailwind 配置');
  allPassed &= checkFileExists('client/postcss.config.js', 'PostCSS 配置');
  
  console.log('\n' + '='.repeat(50));
  
  if (allPassed) {
    console.log('🎉 所有檢查通過！您可以開始開發了。');
    console.log('\n📝 下一步:');
    console.log('1. 確保 PostgreSQL 和 Redis 服務正在運行');
    console.log('2. 執行 npm run dev 啟動開發伺服器');
    console.log('3. 訪問 http://localhost:3000 查看應用');
  } else {
    console.log('⚠️  發現一些問題，請根據上述提示進行修復。');
    console.log('\n🔧 常見解決方案:');
    console.log('- 執行 npm install 安裝依賴項目');
    console.log('- 複製 .env.example 到 .env 並填入配置');
    console.log('- 檢查 Node.js 版本是否為 16+');
  }
  
  return allPassed;
}

// 執行檢查
const success = runChecks();
process.exit(success ? 0 : 1);