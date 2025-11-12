/**
 * 訂閱制訊息限制系統測試
 *
 * 此測試文件驗證以下功能：
 * 1. 未訂閱僱主的 3 次訊息限制
 * 2. 數字內容檢測（阿拉伯、中文、英文、羅馬數字）
 * 3. 訊息內容屏蔽（未訂閱僱主看到的外傭回覆）
 * 4. 已訂閱僱主的無限訊息權益
 * 5. 對話狀態追蹤
 *
 * 使用方法：
 * 1. 確保資料庫正在運行
 * 2. 執行遷移：npx ts-node server/src/database/run-message-limits-migration.ts
 * 3. 執行測試：npx ts-node server/src/test-message-limits.ts
 */
export {};
//# sourceMappingURL=test-message-limits-simple.d.ts.map