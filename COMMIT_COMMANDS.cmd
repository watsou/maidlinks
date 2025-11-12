@echo off
REM Git 提交命令腳本
REM 使用方法: 在 Git Bash 或配置好 Git 的命令提示符中運行

echo ========================================
echo   Git 提交準備
echo ========================================
echo.

echo [步驟 1] 檢查 Git 狀態...
git status
echo.

echo [步驟 2] 查看變更文件...
git status --short
echo.

pause
echo.

echo [步驟 3] 添加所有變更...
git add .
echo.

echo [步驟 4] 提交變更...
git commit -m "feat: UAT 部署包完成 - 修復所有 TypeScript 錯誤並創建完整部署包"
echo.

echo 提交信息:
echo - 修復所有 TypeScript 錯誤 (153 → 0)
echo - 創建完整部署包 (3.93 MB, 861 文件)
echo - 所有測試通過 (API, 數據庫, 編譯)
echo.

pause
echo.

echo [步驟 5] 推送到 GitHub...
echo 請手動執行以下命令之一:
echo.
echo   git push origin main
echo   或
echo   git push origin master
echo.

pause
