#!/usr/bin/env node

const { spawn } = require('child_process');
const path = require('path');

console.log('🚀 啟動模擬伺服器...\n');

// 啟動 server
const serverPath = path.join(__dirname, 'server', 'src', 'index.ts');
console.log('啟動後端伺服器...');

const serverProcess = spawn('node', ['-r', 'ts-node/register', serverPath], {
  cwd: path.join(__dirname, 'server'),
  stdio: 'inherit'
});

serverProcess.on('error', (error) => {
  console.error('❌ 伺服器啟動失敗:', error.message);
  
  // 如果 ts-node 不可用，嘗試直接執行
  console.log('嘗試直接執行 TypeScript 檔案...');
  
  try {
    require(serverPath);
  } catch (err) {
    console.error('❌ 直接執行也失敗:', err.message);
    console.log('\n💡 建議解決方案:');
    console.log('1. 安裝 ts-node: cd server && npm install ts-node');
    console.log('2. 或者編譯後執行: cd server && npx tsc && node dist/index.js');
  }
});

serverProcess.on('close', (code) => {
  console.log(`伺服器進程結束，退出碼: ${code}`);
});

// 優雅關閉
process.on('SIGINT', () => {
  console.log('\n正在關閉伺服器...');
  serverProcess.kill('SIGINT');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n正在關閉伺服器...');
  serverProcess.kill('SIGTERM');
  process.exit(0);
});