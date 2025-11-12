# 內容審核系統實作文件

## 概述

本文件描述了 MaidLinks 平台的訊息內容審核系統實作，包含敏感詞檢測、聯繫方式阻擋、多語言粗言穢語過濾和違規訊息舉報功能。

## 功能特性

### 1. 聯繫方式自動檢測和阻擋

系統自動檢測並阻擋以下類型的聯繫方式：

#### 電話號碼檢測
- 國際格式：`+852 1234 5678`, `+86 138 1234 5678`
- 本地格式：`91234567`, `9123-4567`
- 連續數字：8位以上的連續數字
- 各種分隔符：空格、連字號、括號

#### 電子郵件檢測
- 標準格式：`user@example.com`
- 各種域名：`.com`, `.co.uk`, `.org` 等
- 特殊字符：支援 `.`, `_`, `%`, `+`, `-`

#### Facebook 帳號檢測
- 完整連結：`facebook.com/username`, `fb.com/username`, `fb.me/username`
- @提及格式：`@username`
- 簡寫格式：`fb: username`, `facebook: username`

### 2. 多語言粗言穢語過濾

支援 7 種語言的粗言穢語檢測：

- **繁體中文**：幹、操、靠北、靠腰、三小、媽的、他媽的、屌、雞掰、機掰
- **英文**：fuck, shit, bitch, asshole, damn, bastard, cunt, dick
- **印尼文**：anjing, babi, bangsat, kampret, tolol, goblok, kontol, memek
- **菲律賓文（他加祿語）**：putang, gago, tangina, bobo, tanga, ulol, tarantado
- **泰文**：ไอ้เหี้ย, สัส, ควาย, เชี่ย, เย็ด, หี
- **越南文**：đụ, địt, lồn, cặc, đéo, mẹ, chó, loz
- **緬甸文**：ကောင်, ခွေး, လီး

### 3. 自訂敏感詞管理

管理員可以透過後台管理系統：
- 添加自訂敏感詞
- 移除敏感詞
- 查看敏感詞列表
- 設定敏感詞嚴重程度（low, medium, high, critical）

預設敏感詞包括：
- 詐騙、騙子、假的
- scam, fraud

### 4. 違規訊息舉報系統

用戶可以舉報不當訊息，舉報原因包括：
- **spam**：垃圾訊息
- **harassment**：騷擾
- **inappropriate**：不當內容
- **contact_info**：包含聯繫方式
- **other**：其他原因

管理員可以：
- 查看所有舉報
- 按狀態篩選（pending, reviewed, resolved, dismissed）
- 處理舉報並添加備註
- 追蹤舉報處理歷史

## 資料庫架構

### message_reports 表
```sql
CREATE TABLE message_reports (
  id UUID PRIMARY KEY,
  message_id UUID REFERENCES messages(id),
  reporter_id UUID REFERENCES users(id),
  reason VARCHAR(100),
  description TEXT,
  status VARCHAR(20), -- pending, reviewed, resolved, dismissed
  reviewed_by UUID REFERENCES users(id),
  reviewed_at TIMESTAMP,
  admin_notes TEXT,
  created_at TIMESTAMP,
  updated_at TIMESTAMP
);
```

### moderation_rules 表
```sql
CREATE TABLE moderation_rules (
  id UUID PRIMARY KEY,
  rule_type VARCHAR(50), -- sensitive_word, blocked_pattern, custom_rule
  word_text VARCHAR(255),
  pattern_regex TEXT,
  severity VARCHAR(20), -- low, medium, high, critical
  is_active BOOLEAN,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMP,
  updated_at TIMESTAMP
);
```

### moderation_logs 表
```sql
CREATE TABLE moderation_logs (
  id UUID PRIMARY KEY,
  message_id UUID REFERENCES messages(id),
  user_id UUID REFERENCES users(id),
  action VARCHAR(50), -- blocked, filtered, flagged, allowed
  violation_type VARCHAR(100),
  detected_content TEXT,
  filtered_content TEXT,
  created_at TIMESTAMP
);
```

## API 端點

### 訊息發送（含內容審核）
```
POST /api/messages
```

**請求體：**
```json
{
  "toUserId": "uuid",
  "content": "訊息內容"
}
```

**回應：**
- 成功：返回訊息物件
- 失敗：返回違規類型和錯誤訊息

**內容審核流程：**
1. 檢測聯繫方式（電話、郵箱、Facebook）
2. 檢測粗言穢語（多語言）
3. 檢測自訂敏感詞
4. 記錄審核日誌
5. 如有違規，拒絕發送並返回錯誤
6. 如通過審核，發送訊息

### 舉報訊息
```
POST /api/messages/:messageId/report
```

**請求體：**
```json
{
  "reason": "spam|harassment|inappropriate|contact_info|other",
  "description": "詳細描述（可選）"
}
```

### 獲取舉報列表（管理員）
```
GET /api/messages/reports?status=pending&limit=50&offset=0
```

### 處理舉報（管理員）
```
PUT /api/messages/reports/:reportId
```

**請求體：**
```json
{
  "action": "resolved|dismissed",
  "notes": "處理備註（可選）"
}
```

### 獲取敏感詞列表（管理員）
```
GET /api/messages/moderation/sensitive-words
```

### 添加敏感詞（管理員）
```
POST /api/messages/moderation/sensitive-words
```

**請求體：**
```json
{
  "word": "敏感詞"
}
```

### 移除敏感詞（管理員）
```
DELETE /api/messages/moderation/sensitive-words/:word
```

## 服務類別

### ContentModerationService

主要方法：

#### detectContactInfo(content: string)
檢測訊息中的聯繫方式。

**返回：**
```typescript
{
  hasContactInfo: boolean;
  detectedTypes: string[]; // ['phone', 'email', 'facebook']
  blockedContent: string; // 過濾後的內容
}
```

#### detectProfanity(content: string, languages: string[])
檢測訊息中的粗言穢語。

**返回：**
```typescript
{
  hasProfanity: boolean;
  detectedWords: string[];
  detectedLanguages: string[];
}
```

#### detectSensitiveWords(content: string)
檢測訊息中的自訂敏感詞。

**返回：**
```typescript
{
  hasSensitiveWords: boolean;
  detectedWords: string[];
}
```

#### moderateContent(content: string, languages: string[])
綜合檢查訊息內容。

**返回：**
```typescript
{
  isAllowed: boolean;
  violations: string[];
  filteredContent: string;
  details: {
    contactInfo?: { hasContactInfo: boolean; detectedTypes: string[] };
    profanity?: { hasProfanity: boolean; detectedWords: string[] };
    sensitiveWords?: { hasSensitiveWords: boolean; detectedWords: string[] };
  };
}
```

#### reportMessage(messageId, reporterId, reason, description)
創建訊息舉報記錄。

#### getReports(status, limit, offset)
獲取舉報列表（管理員用）。

#### handleReport(reportId, reviewerId, action, notes)
處理舉報（管理員用）。

#### addSensitiveWord(word, adminId)
添加自訂敏感詞（管理員用）。

#### removeSensitiveWord(word)
移除自訂敏感詞（管理員用）。

#### getSensitiveWords(activeOnly)
獲取敏感詞列表（管理員用）。

## 整合到 MessagingService

`MessagingService.sendMessage()` 方法已整合內容審核：

```typescript
async sendMessage(fromUserId: string, toUserId: string, content: string): Promise<Message> {
  // ... 驗證用戶 ...

  // 內容審核檢查
  const moderationResult = await ContentModerationService.moderateContent(
    content.trim(),
    [fromUser.preferredLanguage || 'zh-TW', 'en']
  );

  // 如果內容違規，拒絕發送
  if (!moderationResult.isAllowed) {
    await this.logModerationAction(/* ... */);
    throw new ValidationError('訊息內容違規', [
      { 
        field: 'content', 
        message: `訊息包含不允許的內容：${moderationResult.violations.join('、')}` 
      }
    ]);
  }

  // 創建訊息（使用過濾後的內容）
  const message = await MessageModel.create({
    fromUserId,
    toUserId,
    content: moderationResult.filteredContent,
    messageType: 'text'
  });

  // 記錄審核日誌
  await this.logModerationAction(/* ... */);

  return message;
}
```

## 部署步驟

### 1. 執行資料庫遷移

```bash
# 編譯 TypeScript
npm run build

# 執行遷移
node server/dist/database/run-content-moderation-migration.js
```

或使用 ts-node：

```bash
npx ts-node server/src/database/run-content-moderation-migration.ts
```

### 2. 驗證功能

執行測試腳本：

```bash
npx ts-node server/src/test-content-moderation.ts
```

### 3. 重啟服務

```bash
npm run dev
```

## 測試案例

### 測試 1: 電話號碼檢測
```typescript
const tests = [
  '我的電話是 +852 1234 5678', // 應被阻擋
  '聯絡我：91234567', // 應被阻擋
  '這是正常訊息' // 應通過
];
```

### 測試 2: 電子郵件檢測
```typescript
const tests = [
  '我的郵箱是 test@example.com', // 應被阻擋
  '這是正常訊息' // 應通過
];
```

### 測試 3: Facebook 帳號檢測
```typescript
const tests = [
  '加我 Facebook: facebook.com/john.doe', // 應被阻擋
  '找我 @john_doe123', // 應被阻擋
  '這是正常訊息' // 應通過
];
```

### 測試 4: 多語言粗言穢語檢測
```typescript
const tests = [
  { text: '你這個幹什麼', lang: ['zh-TW'] }, // 應被阻擋
  { text: 'This is fucking amazing', lang: ['en'] }, // 應被阻擋
  { text: 'Kamu anjing!', lang: ['id'] }, // 應被阻擋
  { text: '這是正常的訊息', lang: ['zh-TW'] } // 應通過
];
```

### 測試 5: 混合違規內容
```typescript
const test = '幹！我的電話是 91234567，加我 FB: facebook.com/test';
// 應檢測到：粗言穢語、電話號碼、Facebook 帳號
```

## 效能考量

1. **快取機制**：敏感詞列表應該快取在記憶體中，避免每次都查詢資料庫
2. **非同步處理**：審核日誌記錄使用非同步方式，不阻塞主流程
3. **正則表達式優化**：使用預編譯的正則表達式提升檢測速度
4. **批次處理**：對於大量訊息，可以考慮批次審核

## 安全性考量

1. **防止繞過**：
   - 檢測各種變體（如：f*ck, f u c k）
   - 檢測同音字和相似字
   - 檢測 Unicode 字符變體

2. **隱私保護**：
   - 審核日誌僅保留必要資訊
   - 定期清理舊日誌
   - 限制管理員存取權限

3. **誤判處理**：
   - 提供申訴機制
   - 人工審核選項
   - 白名單功能

## 未來改進

1. **機器學習整合**：使用 ML 模型提升檢測準確度
2. **圖片內容審核**：整合 OCR 和圖片識別
3. **語音訊息審核**：語音轉文字後審核
4. **即時審核**：WebSocket 即時內容檢查
5. **用戶信譽系統**：根據違規記錄調整審核嚴格度

## 相關需求

本實作滿足以下需求：

- **Requirement 6**：平台內安全通訊系統
  - 自動檢測並阻擋電話號碼、電子郵件和 Facebook 等聯繫方式 ✓
  - 自動檢測並阻擋任何語言的粗言穢語、淫褻或不雅用語 ✓
  - 建立違規訊息舉報和處理系統 ✓

## 總結

內容審核系統已完整實作，包含：

✅ 聯繫方式自動檢測和阻擋（電話、郵箱、Facebook）
✅ 多語言粗言穢語過濾（7 種語言）
✅ 自訂敏感詞管理
✅ 違規訊息舉報系統
✅ 審核日誌記錄
✅ 管理員審核介面
✅ 完整的 API 端點
✅ 測試腳本和文件

系統已整合到訊息發送流程中，所有訊息在發送前都會經過內容審核檢查。
