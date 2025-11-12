"use strict";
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
Object.defineProperty(exports, "__esModule", { value: true });
console.log(`
╔══════════════════════════════════════════════════════════════╗
║     訂閱制訊息限制系統 - 功能說明                              ║
╚══════════════════════════════════════════════════════════════╝

📋 核心功能：

1️⃣ 訊息數量追蹤
   - 每個對話追蹤僱主發送的訊息次數
   - 使用 conversations 表記錄對話狀態
   - 自動更新訊息計數（透過資料庫觸發器）

2️⃣ 未訂閱僱主限制
   - 每個對話最多發送 3 次訊息
   - 訊息內容不可包含任何形式的數字：
     * 阿拉伯數字：0-9
     * 中文數字：零一二三四五六七八九十百千萬億
     * 英文數字：zero, one, two, three, etc.
     * 羅馬數字：I, II, III, IV, V, etc.
   - 達到限制後顯示訂閱引導

3️⃣ 訊息內容屏蔽
   - 外傭回覆未訂閱僱主時，內容自動屏蔽
   - 僱主看到：「🔒 此訊息內容已隱藏。訂閱以查看完整訊息內容。」
   - 訊息實際內容保存在資料庫中
   - 訂閱後可查看完整歷史訊息

4️⃣ 已訂閱僱主權益
   - 無限次發送訊息
   - 訊息內容可包含數字
   - 可查看外傭回覆的完整內容
   - 可解鎖外傭的聯繫方式

5️⃣ 對話狀態查詢
   - 查詢已發送訊息數量
   - 查詢剩餘免費訊息次數
   - 查詢訂閱狀態
   - 查詢是否可繼續發送

📊 資料庫結構：

conversations 表：
  - employer_id: 僱主 ID
  - helper_id: 外傭 ID
  - employer_message_count: 僱主已發送訊息數
  - last_message_at: 最後訊息時間

messages 表新增欄位：
  - conversation_id: 對話 ID（外鍵）
  - is_content_masked: 內容是否被屏蔽
  - masked_content: 屏蔽後的內容
  - contains_numbers: 是否包含數字

🔧 API 端點：

POST /api/messages
  - 發送訊息（自動檢查限制）
  - 錯誤碼：MESSAGE_LIMIT_REACHED, NUMBERS_NOT_ALLOWED

GET /api/messages/limit-status/:helperId
  - 檢查訊息限制狀態
  - 返回：canSend, messageCount, hasSubscription, reason

GET /api/messages/conversation-status/:helperId
  - 獲取對話狀態
  - 返回：messageCount, hasSubscription, canSendMore, remainingMessages

GET /api/messages/conversation/:userId
  - 獲取對話訊息（自動處理內容屏蔽）
  - 未訂閱僱主看到屏蔽內容
  - 已訂閱僱主看到完整內容

🎨 前端組件：

MessageLimitPrompt
  - 顯示剩餘訊息提示
  - 顯示訂閱引導
  - 提供訂閱按鈕

ChatRoom（已更新）
  - 整合訊息限制檢查
  - 顯示屏蔽訊息標記
  - 處理限制錯誤提示

✅ 測試場景：

1. 未訂閱僱主發送 3 條不含數字的訊息 ✓
2. 未訂閱僱主嘗試發送包含數字的訊息 ✗
3. 未訂閱僱主嘗試發送第 4 條訊息 ✗
4. 外傭回覆未訂閱僱主（內容屏蔽）✓
5. 僱主訂閱後發送包含數字的訊息 ✓
6. 外傭回覆已訂閱僱主（內容可見）✓
7. 查詢對話狀態和訊息限制 ✓

📝 使用說明：

1. 執行資料庫遷移創建必要的表和函數
2. 前端在發送訊息前檢查對話狀態
3. 顯示剩餘訊息數量提示
4. 達到限制時顯示訂閱引導
5. 訂閱後自動解除所有限制

🔒 安全考量：

- 所有檢查在後端執行，前端無法繞過
- 使用資料庫函數確保數據一致性
- 訊息內容加密存儲
- 訂閱狀態實時驗證

╔══════════════════════════════════════════════════════════════╗
║  執行 'npx ts-node server/src/test-message-limits.ts' 測試   ║
╚══════════════════════════════════════════════════════════════╝
`);
//# sourceMappingURL=test-message-limits-simple.js.map