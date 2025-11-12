#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

console.log('🧪 測試 React 設定...\n');

function testReactImport() {
  try {
    // 檢查 React 模組是否存在
    const reactPath = path.join('client', 'node_modules', 'react');
    
    if (!fs.existsSync(reactPath)) {
      console.log('❌ React 模組不存在');
      return false;
    }
    
    // 檢查 package.json 中的版本
    const packagePath = path.join('client', 'node_modules', 'react', 'package.json');
    if (fs.existsSync(packagePath)) {
      const pkg = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
      console.log('✅ React 模組存在');
      console.log(`   版本: ${pkg.version}`);
    }
    
    return true;
  } catch (error) {
    console.log('❌ React 檢查失敗:', error.message);
    return false;
  }
}

function testTypeScriptConfig() {
  try {
    const tsconfigPath = path.join('client', 'tsconfig.json');
    const tsconfig = JSON.parse(fs.readFileSync(tsconfigPath, 'utf8'));
    
    console.log('✅ TypeScript 配置正常');
    console.log(`   目標: ${tsconfig.compilerOptions?.target || '未設定'}`);
    console.log(`   JSX: ${tsconfig.compilerOptions?.jsx || '未設定'}`);
    
    return true;
  } catch (error) {
    console.log('❌ TypeScript 配置錯誤:', error.message);
    return false;
  }
}

function testTailwindConfig() {
  try {
    const tailwindPath = path.join('client', 'tailwind.config.js');
    if (fs.existsSync(tailwindPath)) {
      console.log('✅ Tailwind 配置存在');
      return true;
    } else {
      console.log('❌ Tailwind 配置缺失');
      return false;
    }
  } catch (error) {
    console.log('❌ Tailwind 配置錯誤:', error.message);
    return false;
  }
}

function testSourceFiles() {
  const files = [
    'client/src/index.tsx',
    'client/src/App.tsx',
    'client/src/index.css',
    'client/public/index.html'
  ];
  
  let allGood = true;
  
  files.forEach(file => {
    if (fs.existsSync(file)) {
      console.log(`✅ ${file} 存在`);
    } else {
      console.log(`❌ ${file} 缺失`);
      allGood = false;
    }
  });
  
  return allGood;
}

// 執行測試
console.log('1. 測試 React 模組載入:');
const reactOk = testReactImport();

console.log('\n2. 測試 TypeScript 配置:');
const tsOk = testTypeScriptConfig();

console.log('\n3. 測試 Tailwind 配置:');
const tailwindOk = testTailwindConfig();

console.log('\n4. 測試源碼檔案:');
const filesOk = testSourceFiles();

console.log('\n📊 測試結果:');
console.log(`React 模組: ${reactOk ? '✅' : '❌'}`);
console.log(`TypeScript: ${tsOk ? '✅' : '❌'}`);
console.log(`Tailwind: ${tailwindOk ? '✅' : '❌'}`);
console.log(`源碼檔案: ${filesOk ? '✅' : '❌'}`);

if (reactOk && tsOk && tailwindOk && filesOk) {
  console.log('\n🎉 所有測試通過！React 設定正常。');
  console.log('\n💡 如果仍有問題，可能是:');
  console.log('1. IDE/編輯器需要重新啟動');
  console.log('2. TypeScript 語言服務需要重新載入');
  console.log('3. 瀏覽器快取需要清除');
} else {
  console.log('\n⚠️  發現問題，建議執行修復腳本');
}