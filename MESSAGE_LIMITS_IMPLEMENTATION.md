# 訂閱制訊息限制系統實作文件

## 概述

本文件描述了 MaidLinks 平台的訂閱制訊息限制機制實作，該機制限制未訂閱僱主每個對話最多發送 3 次訊息，並屏蔽外傭回覆內容以鼓勵訂閱。

## 功能需求（Requirement 6）

根據 `.kiro/specs/domestic-helper-platform/requirements.md` 的 Requirement 6：

### 核心功能

1. **訊息數量限制**
   - 未訂閱僱主每個對話最多發送 3 次訊息
   - 已訂閱僱主無限制發送訊息

2. **數字內容檢測**
   - 未訂閱僱主不可發送包含數字的訊息
   - 檢測多種數字格式：
     - 阿拉伯數字：0-9
     - 中文數字：零一二三四五六七八九十百千萬億兆壹貳參肆伍陸柒捌玖拾佰仟
     - 英文數字：zero, one, two, three, ..., hundred, thousand, million, billion
     - 羅馬數字：I, II, III, IV, V, ..., M, MM, MMM

3. **訊息內容屏蔽**
   - 外傭回覆未訂閱僱主時，內容自動屏蔽
   - 僱主看到：「🔒 此訊息內容已隱藏。訂閱以查看完整訊息內容。」
   - 外傭回覆已訂閱僱主時，內容正常顯示

4. **訂閱狀態檢查**
   - 發送訊息前檢查訂閱狀態
   - 實時驗證訂閱有效期
   - 訂閱到期後自動恢復限制

5. **訂閱引導 UI**
   - 顯示剩餘訊息數量
   - 達到限制後顯示訂閱方案
   - 提供一鍵訂閱按鈕

## 技術實作

### 1. 資料庫結構

#### 新增表：conversations

```sql
CREATE TABLE conversations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    employer_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    helper_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    employer_message_count INTEGER DEFAULT 0,
    last_message_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(employer_id, helper_id)
);
```

**用途**：追蹤每個對話的訊息數量和狀態

#### messages 表新增欄位

```sql
ALTER TABLE messages ADD COLUMN conversation_id UUID REFERENCES conversations(id);
ALTER TABLE messages ADD COLUMN is_content_masked BOOLEAN DEFAULT FALSE;
ALTER TABLE messages ADD COLUMN masked_content TEXT;
ALTER TABLE messages ADD COLUMN contains_numbers BOOLEAN DEFAULT FALSE;
```

**用途**：
- `conversation_id`: 關聯到對話記錄
- `is_content_masked`: 標記內容是否被屏蔽
- `masked_content`: 存儲屏蔽後的內容
- `contains_numbers`: 標記是否包含數字

### 2. 資料庫函數

#### get_or_create_conversation

```sql
CREATE OR REPLACE FUNCTION get_or_create_conversation(
    p_employer_id UUID,
    p_helper_id UUID
) RETURNS UUID
```

**功能**：獲取或創建對話記錄，確保每對用戶只有一個對話

#### can_employer_send_message

```sql
CREATE OR REPLACE FUNCTION can_employer_send_message(
    p_employer_id UUID,
    p_helper_id UUID
) RETURNS TABLE(
    can_send BOOLEAN,
    message_count INTEGER,
    has_subscription BOOLEAN,
    reason TEXT
)
```

**功能**：檢查僱主是否可以發送訊息，返回詳細狀態

#### update_conversation_message_count (觸發器)

```sql
CREATE TRIGGER trigger_update_conversation_count
    BEFORE INSERT ON messages
    FOR EACH ROW
    EXECUTE FUNCTION update_conversation_message_count();
```

**功能**：在插入訊息時自動更新對話計數

### 3. 後端服務

#### MessagingService 新增方法

```typescript
// 檢測內容是否包含數字
private containsNumbers(content: string): boolean

// 屏蔽訊息內容
private maskMessageContent(content: string): string

// 檢查訊息限制
async checkMessageLimit(employerId: string, helperId: string): Promise<MessageLimitStatus>

// 獲取對話狀態
async getConversationStatus(employerId: string, helperId: string): Promise<ConversationStatus>
```

#### 發送訊息流程

```typescript
async sendMessage(fromUserId: string, toUserId: string, content: string): Promise<Message> {
  // 1. 驗證用戶
  // 2. 如果是僱主，檢查訊息限制
  // 3. 如果沒有訂閱，檢查內容是否包含數字
  // 4. 內容審核（粗言穢語、聯繫方式等）
  // 5. 如果是外傭回覆未訂閱僱主，屏蔽內容
  // 6. 創建訊息
  // 7. 更新回覆率
}
```

### 4. API 端點

#### POST /api/messages

發送訊息（自動檢查限制）

**請求**：
```json
{
  "toUserId": "uuid",
  "content": "message content"
}
```

**成功回應**：
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "fromUserId": "uuid",
    "toUserId": "uuid",
    "content": "message content",
    "isContentMasked": false,
    "containsNumbers": false,
    "sentAt": "2024-01-01T00:00:00Z"
  }
}
```

**錯誤回應**：
```json
{
  "success": false,
  "error": "已達到免費訊息限制（3次）",
  "code": "MESSAGE_LIMIT_REACHED"
}
```

或

```json
{
  "success": false,
  "error": "未訂閱用戶不能發送包含數字的訊息",
  "code": "NUMBERS_NOT_ALLOWED"
}
```

#### GET /api/messages/limit-status/:helperId

檢查訊息限制狀態

**回應**：
```json
{
  "success": true,
  "data": {
    "canSend": true,
    "messageCount": 2,
    "hasSubscription": false,
    "reason": "免費訊息額度內"
  }
}
```

#### GET /api/messages/conversation-status/:helperId

獲取對話狀態

**回應**：
```json
{
  "success": true,
  "data": {
    "messageCount": 2,
    "hasSubscription": false,
    "canSendMore": true,
    "remainingMessages": 1
  }
}
```

#### GET /api/messages/conversation/:userId

獲取對話訊息（自動處理內容屏蔽）

**回應**：
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "fromUserId": "helper-uuid",
      "toUserId": "employer-uuid",
      "content": "🔒 此訊息內容已隱藏。訂閱以查看完整訊息內容。",
      "isContentMasked": true,
      "sentAt": "2024-01-01T00:00:00Z"
    }
  ]
}
```

### 5. 前端組件

#### MessageLimitPrompt

顯示訊息限制提示和訂閱引導

**Props**：
```typescript
interface MessageLimitPromptProps {
  messageCount: number;      // 已發送訊息數
  remainingMessages: number; // 剩餘訊息數（-1 表示無限制）
  onClose?: () => void;
}
```

**顯示邏輯**：
- `remainingMessages > 0`: 顯示黃色提示（還有剩餘額度）
- `remainingMessages === 0`: 顯示紅色警告（已達限制）
- `remainingMessages === -1`: 不顯示（有訂閱）

#### ChatRoom（已更新）

整合訊息限制功能

**新增狀態**：
```typescript
const [conversationStatus, setConversationStatus] = useState<ConversationStatus | null>(null);
```

**新增功能**：
1. 載入對話時獲取狀態
2. 發送訊息後更新狀態
3. 顯示 MessageLimitPrompt
4. 處理限制錯誤
5. 顯示屏蔽訊息標記

**屏蔽訊息顯示**：
```tsx
{message.isContentMasked && !isMyMessage(message) && (
  <div className="mt-2 flex items-center text-xs text-gray-500">
    <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
      <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2..." />
    </svg>
    <span>訂閱以查看完整內容</span>
  </div>
)}
```

### 6. 客戶端服務

#### messagingService 新增方法

```typescript
// 檢查訊息限制
async checkMessageLimit(helperId: string): Promise<MessageLimitStatus>

// 獲取對話狀態
async getConversationStatus(helperId: string): Promise<ConversationStatus>
```

## 測試場景

### 場景 1：未訂閱僱主發送訊息

1. 僱主發送第 1 條訊息（不含數字）✅
2. 僱主發送第 2 條訊息（不含數字）✅
3. 僱主發送第 3 條訊息（不含數字）✅
4. 僱主嘗試發送第 4 條訊息 ❌ 錯誤：MESSAGE_LIMIT_REACHED

### 場景 2：未訂閱僱主發送包含數字的訊息

1. 僱主發送「My phone is 12345678」❌ 錯誤：NUMBERS_NOT_ALLOWED
2. 僱主發送「我的電話是九龍一二三四」❌ 錯誤：NUMBERS_NOT_ALLOWED
3. 僱主發送「Call me at ten thirty」❌ 錯誤：NUMBERS_NOT_ALLOWED
4. 僱主發送「Room number is IV」❌ 錯誤：NUMBERS_NOT_ALLOWED

### 場景 3：外傭回覆未訂閱僱主

1. 外傭發送回覆 ✅
2. 訊息內容自動屏蔽 ✅
3. 僱主看到：「🔒 此訊息內容已隱藏...」✅
4. 實際內容保存在資料庫 ✅

### 場景 4：僱主訂閱後

1. 僱主購買訂閱 ✅
2. 僱主發送包含數字的訊息 ✅
3. 僱主發送第 4、5、6... 條訊息 ✅
4. 僱主查看外傭回覆的完整內容 ✅

### 場景 5：訂閱到期後

1. 訂閱到期 ✅
2. 自動恢復 3 次訊息限制 ✅
3. 新的外傭回覆內容屏蔽 ✅
4. 歷史訊息仍然可見 ✅

## 部署步驟

### 1. 執行資料庫遷移

```bash
npx ts-node server/src/database/run-message-limits-migration.ts
```

### 2. 重啟後端服務

```bash
npm run dev
```

### 3. 重新編譯前端

```bash
cd client
npm run build
```

### 4. 執行測試

```bash
npx ts-node server/src/test-message-limits.ts
```

## 監控和維護

### 關鍵指標

1. **訊息限制觸發率**
   - 查詢達到 3 次限制的對話數量
   - 監控訂閱轉換率

2. **數字檢測準確性**
   - 記錄被拒絕的訊息
   - 分析誤判情況

3. **內容屏蔽效果**
   - 統計屏蔽訊息數量
   - 追蹤訂閱後的查看率

### SQL 查詢範例

```sql
-- 查詢達到限制的對話
SELECT COUNT(*) 
FROM conversations 
WHERE employer_message_count >= 3
AND employer_id NOT IN (
  SELECT user_id FROM user_subscriptions 
  WHERE status = 'active' AND end_date > NOW()
);

-- 查詢屏蔽訊息數量
SELECT COUNT(*) 
FROM messages 
WHERE is_content_masked = true;

-- 查詢包含數字的訊息
SELECT COUNT(*) 
FROM messages 
WHERE contains_numbers = true;
```

## 安全考量

1. **後端驗證**
   - 所有限制檢查在後端執行
   - 前端無法繞過限制

2. **資料庫完整性**
   - 使用觸發器確保計數準確
   - 使用函數確保邏輯一致

3. **訂閱驗證**
   - 實時檢查訂閱狀態
   - 驗證訂閱有效期

4. **內容保護**
   - 屏蔽內容存儲在資料庫
   - 根據查看者決定顯示內容

## 未來改進

1. **智能檢測**
   - 使用 AI 檢測變形數字（如：1oo、tw0）
   - 檢測圖片中的數字

2. **個性化限制**
   - 根據用戶行為調整限制
   - VIP 用戶特殊額度

3. **分析報表**
   - 訊息限制效果分析
   - 訂閱轉換漏斗分析

4. **A/B 測試**
   - 測試不同限制次數（2次 vs 3次 vs 5次）
   - 測試不同屏蔽文案

## 相關文件

- 需求文件：`.kiro/specs/domestic-helper-platform/requirements.md` (Requirement 6)
- 設計文件：`.kiro/specs/domestic-helper-platform/design.md`
- 任務列表：`.kiro/specs/domestic-helper-platform/tasks.md` (Task 8.6)
- 資料庫遷移：`server/src/database/migrations/009_message_limits_schema.sql`
- 測試文件：`server/src/test-message-limits.ts`

## 總結

訂閱制訊息限制系統已完整實作，包含：

✅ 訊息數量追蹤系統
✅ 未訂閱僱主 3 次訊息限制
✅ 數字內容檢測功能（多種格式）
✅ 訊息內容屏蔽機制
✅ 訂閱狀態檢查和權限驗證
✅ 訂閱引導 UI
✅ 訊息發送前的權限檢查和錯誤提示

系統已準備好進行測試和部署。
