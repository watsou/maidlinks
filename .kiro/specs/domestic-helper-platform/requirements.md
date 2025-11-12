# Requirements Document

## Introduction

本文件定義了外傭中介平台 (MaidLinks) 的需求，該平台提供無密碼登入系統，使用 WhatsApp 驗證碼進行身份驗證，並支援僱主搜尋外傭和外傭管理個人檔案的功能。平台採用訂閱付費模式，提供平台內安全通訊，並具備完整的檔案管理和認證系統。

## Glossary

- **Platform**: 外傭中介平台系統 (MaidLinks)，提供僱主與外傭配對服務的網頁應用程式
- **Employer**: 僱主用戶，尋找外傭服務的人員
- **Domestic_Helper**: 外傭用戶，提供家庭服務的工作人員
- **WhatsApp_Verification**: 透過 WhatsApp Business API 發送驗證碼的身份驗證機制
- **Verification_Code**: 6位數字驗證碼，用於身份驗證，有效期5分鐘
- **User_Session**: 用戶登入後的安全會話狀態，使用 JWT token 管理
- **Profile_Page**: 外傭的詳細個人資料頁面，包含照片、工作經驗和認證狀態
- **OCR_System**: 光學字符識別系統，用於自動識別和驗證上傳文件
- **Reply_Rate**: 外傭回覆僱主訊息的統計比率，以百分比表示，影響搜尋排序
- **Subscription_Plan**: 訂閱付費方案，提供有限期內無限次搜尋和聯繫方式取得
- **Platform_Messaging**: 平台內安全通訊系統，具備內容過濾和聯繫方式阻擋功能，並根據訂閱狀態限制訊息數量
- **Free_Message_Limit**: 未訂閱僱主的免費訊息限制，每個對話最多發送 3 次訊息
- **Profanity_Filter**: 多語言粗言穢語過濾系統，檢測並阻擋任何語言的粗言穢語、淫褻或不雅用語
- **Verification_Status**: 外傭認證狀態，包含身份、工作經驗、推薦信和背景調查的驗證結果
- **Match_Score**: 基於僱主偏好和外傭資料計算的匹配分數，範圍為0-100分
- **Contact_Info**: 聯繫資訊，包含電話號碼和電子郵件地址
- **Admin_User**: 系統管理員用戶，負責平台營運和內容審核
- **MBTI_Assessment**: Myers-Briggs Type Indicator 性格測驗，用於分析用戶性格類型
- **Dynamic_Form**: 動態表單，可由管理員自訂欄位和選項的資料收集表單
- **Geolocation_Data**: 地理定位資料，包含 IP 位址、國家、城市和座標資訊
- **Open_To_Work**: 外傭的工作狀態標記，決定其個人檔案是否對僱主可見

## Requirements

### Requirement 1 - 統一電話號碼註冊和登入系統 ✅ **已實作**

**User Story:** 作為平台用戶，我想要使用國際電話號碼統一註冊和登入，透過 WhatsApp 驗證碼進行身份驗證，以便安全便利地使用平台服務

#### Acceptance Criteria

1. WHEN 用戶輸入國際電話號碼進行註冊，THE Platform SHALL 驗證電話號碼格式符合國際標準 E.164 格式
2. WHEN 電話號碼格式驗證通過，THE Platform SHALL 透過 WhatsApp_Verification 發送 6 位數 Verification_Code 至該電話號碼
3. WHEN 用戶輸入 Verification_Code，THE Platform SHALL 驗證該驗證碼的正確性和 5 分鐘時效性
4. IF 驗證碼錯誤或過期，THEN THE Platform SHALL 提供重新發送驗證碼的選項，並限制每個電話號碼每分鐘最多發送 1 次
5. WHEN 驗證碼驗證成功，THE Platform SHALL 建立 User_Session 並根據用戶類型導向對應的儀表板介面

### Requirement 2 - Facebook 快速註冊選項 ✅ **已實作**

**User Story:** 作為外傭，我想要選擇使用 Facebook 快速註冊或電話號碼註冊，但仍使用電話號碼作為主要登入方式，以便快速建立帳戶

#### Acceptance Criteria

1. WHEN Domestic_Helper 選擇 Facebook 快速註冊選項，THE Platform SHALL 整合 Facebook OAuth 2.0 獲取基本資料
2. WHEN Facebook 驗證成功，THE Platform SHALL 要求用戶提供電話號碼並透過 WhatsApp_Verification 發送 Verification_Code
3. WHEN 電話號碼驗證成功，THE Platform SHALL 建立 Domestic_Helper 帳戶並以電話號碼作為主要登入識別
4. WHEN 用戶後續登入，THE Platform SHALL 統一使用電話號碼和 WhatsApp 驗證碼進行身份驗證
5. WHERE 用戶選擇同步 Facebook 資料，THE Platform SHALL 允許更新基本資料但保持電話號碼作為登入方式

### Requirement 3 - 安全會話管理系統 ✅ **已實作**

**User Story:** 作為平台用戶，我想要安全的會話管理和 token 驗證，以便在使用平台時保持登入狀態並確保資料安全

#### Acceptance Criteria

1. WHEN 用戶驗證成功，THE Platform SHALL 生成 JWT token 和 refresh token 建立 User_Session
2. WHEN 用戶發送 API 請求，THE Platform SHALL 驗證 JWT token 的有效性和用戶權限
3. WHEN JWT token 過期，THE Platform SHALL 使用 refresh token 自動更新會話並生成新的 JWT token
4. WHEN 用戶登出或偵測到異常行為，THE Platform SHALL 立即撤銷該用戶的所有相關 token
5. THE Platform SHALL 確保所有敏感操作都需要有效的 User_Session 才能執行

### Requirement 4 - 外傭檔案管理系統 🚧 **需更新**

**User Story:** 作為外傭，我想要建立和管理完整的個人檔案，包含個人資訊、工作經驗、照片和文件，並控制檔案的可見性，以便向僱主展示我的能力和背景

#### Acceptance Criteria

1. WHEN Domestic_Helper 填寫個人資訊，THE Platform SHALL 提供標準化下拉選單選項包含國籍、語言和技能
2. WHEN Domestic_Helper 上傳照片，THE Platform SHALL 支援最多 5 張照片上傳並自動調整尺寸至最大 1920x1080 像素，而每張相片不可大於5mb
3. WHEN Domestic_Helper 輸入工作經驗，THE Platform SHALL 提供預設工作類型和技能選項供選擇
4. WHEN Domestic_Helper 上傳文件，THE Platform SHALL 使用 OCR_System 自動識別文件內容並提取關鍵資訊
5. THE Platform SHALL 計算檔案完整度百分比並顯示 Verification_Status 給 Employer 參考
6. THE Platform SHALL 提供 Open_To_Work 勾選選項供 Domestic_Helper 設定工作狀態
7. WHEN Domestic_Helper 勾選 Open_To_Work，THE Platform SHALL 使其個人檔案對 Employer 可見並出現在搜尋結果中
8. WHEN Domestic_Helper 取消勾選 Open_To_Work，THE Platform SHALL 隱藏其個人檔案並從搜尋結果中移除
9. THE Platform SHALL 在 Domestic_Helper 儀表板顯示當前 Open_To_Work 狀態

### Requirement 5 - 智能搜尋和匹配系統 ✅ **已實作**

**User Story:** 作為僱主，我想要使用多重篩選條件搜尋外傭，並查看詳細的匹配結果和檔案資訊，以便找到最適合的人選

#### Acceptance Criteria

1. WHEN Employer 進入搜尋頁面，THE Platform SHALL 提供多重篩選條件包含姓名、國籍、年齡範圍、經驗等級、技能和語言
2. WHEN Employer 設定篩選條件，THE Platform SHALL 計算 Match_Score 並優先顯示匹配度高、已認證且 Reply_Rate 高的 Domestic_Helper
3. WHEN Employer 點擊外傭資料，THE Platform SHALL 顯示詳細 Profile_Page 包含 Verification_Status 和 Reply_Rate 統計
4. WHEN Employer 瀏覽外傭照片，THE Platform SHALL 提供圖片放大、輪播和全螢幕檢視功能
5. THE Platform SHALL 實作分頁機制並支援搜尋結果依匹配度、經驗年資和回覆率排序


### Requirement 6 - 平台內安全通訊系統 🚧 **需更新**

**User Story:** 作為僱主和外傭，我想要透過平台內的安全通訊系統進行初步溝通，在決定付費前先了解彼此，同時確保聯繫方式不被濫用，並透過訊息限制鼓勵訂閱

#### Acceptance Criteria

1. WHEN Employer 對 Domestic_Helper 感興趣，THE Platform SHALL 提供 Platform_Messaging 功能進行初步溝通
2. WHEN 雙方進行對話，THE Platform SHALL 提供即時聊天介面和訊息狀態顯示包含已發送和已讀狀態
3. WHILE Employer 沒有有效的 Subscription_Plan，THE Platform SHALL 限制每個對話最多發送 3 次訊息
4. WHILE Employer 沒有有效的 Subscription_Plan，WHEN Employer 發送訊息，THE Platform SHALL 檢測並拒絕包含任何形式數字的訊息內容包括阿拉伯數字、中文數字、英文數字和羅馬數字
5. WHILE Employer 擁有有效的 Subscription_Plan，THE Platform SHALL 允許無限次發送訊息且不限制數字內容
6. WHEN Domestic_Helper 回覆未訂閱 Employer 的訊息，THE Platform SHALL 屏蔽訊息內容並顯示訂閱解鎖提示給 Employer
7. WHEN Domestic_Helper 回覆已訂閱 Employer 的訊息，THE Platform SHALL 正常顯示完整訊息內容
8. WHEN 用戶發送訊息，THE Platform SHALL 自動檢測並阻擋電話號碼、電子郵件和 Facebook 帳號等 Contact_Info
11. WHEN 用戶發送訊息，THE Platform SHALL 自動檢測並阻擋任何語言的粗言穢語、淫褻或不雅用語
9. WHEN Domestic_Helper 回覆訊息，THE Platform SHALL 記錄回覆時間並更新該用戶的 Reply_Rate 統計
10. WHEN 未訂閱 Employer 達到 3 次訊息限制，THE Platform SHALL 顯示訂閱方案引導並阻止繼續發送訊息

### Requirement 7 - 訂閱付費系統 ✅ **已實作**

**User Story:** 作為僱主，我想要透過訂閱付費在有限期內無限次搜尋和取得外傭聯繫方式，以便有效率地找到合適的外傭

#### Acceptance Criteria

1. WHEN Employer 查看付費方案，THE Platform SHALL 提供多種 Subscription_Plan 選項包含 2 週、1 個月和 2 個月方案
2. WHEN Employer 選擇方案，THE Platform SHALL 顯示訂閱期內無限次搜尋和取得 Contact_Info 的權益說明
3. WHEN Employer 完成付款，THE Platform SHALL 立即啟用訂閱並發送確認通知至用戶電話號碼
4. WHILE Employer 在訂閱有效期間內，THE Platform SHALL 允許無限次搜尋和解鎖 Domestic_Helper 的 Contact_Info
5. WHEN Employer 解鎖 Contact_Info，THE Platform SHALL 在 Profile_Page 顯示該 Domestic_Helper 的電話號碼和電子郵件
6. WHEN 訂閱到期，THE Platform SHALL 自動隱藏已解鎖的 Contact_Info 並發送續費通知給 Employer


### Requirement 8 - OCR 文件識別和認證系統 ✅ **已實作**

**User Story:** 作為管理員，我想要透過 OCR 技術快速審核外傭上傳的文件，以便提高認證效率和準確性

#### Acceptance Criteria

1. WHEN Domestic_Helper 上傳文件，THE Platform SHALL 自動使用 OCR_System 識別文字內容包括畢業證書和工作證明書
2. WHEN OCR 處理完成，THE Platform SHALL 顯示識別結果供 Admin_User 核對和審核
3. WHEN Admin_User 審核文件，THE Platform SHALL 提供認證通過或拒絕的選項並更新該用戶的 Verification_Status
4. WHEN Domestic_Helper 通過認證，THE Platform SHALL 提高其在搜尋結果中的顯示優先度
5. WHEN Domestic_Helper 未通過認證，THE Platform SHALL 在其 Profile_Page 標示未認證狀態


### Requirement 10 - 後台管理系統 ✅ **已實作**

**User Story:** 作為系統管理員，我想要監控平台運作和管理所有資料，以便確保服務品質和處理用戶需求

#### Acceptance Criteria

1. WHEN Admin_User 登入後台，THE Platform SHALL 顯示營運儀表板和關鍵指標包含用戶數、訂閱數和訊息量
2. WHEN Admin_User 查看用戶列表，THE Platform SHALL 提供搜尋和篩選功能管理用戶帳戶
3. WHEN Admin_User 審核外傭資料，THE Platform SHALL 提供文件驗證和認證管理介面
4. WHEN Admin_User 生成報表，THE Platform SHALL 提供各種統計數據和圖表匯出功能支援 CSV 和 PDF 格式
5. THE Platform SHALL 允許 Admin_User 設定系統參數、敏感詞列表和內容審核規則

### Requirement 9 - 響應式設計系統 ✅ **已實作**

**User Story:** 作為平台用戶，我想要在不同裝置上都能順暢使用網站，以便隨時隨地瀏覽外傭資訊和進行溝通

#### Acceptance Criteria

1. WHEN 用戶使用手機瀏覽網站，THE Platform SHALL 自動調整版面配置適應螢幕寬度小於 768 像素的裝置
2. WHEN 用戶在平板上操作，THE Platform SHALL 提供觸控友善的介面和最小 44x44 像素的可點擊元素
3. WHEN 用戶縮放頁面，THE Platform SHALL 保持內容可讀性和功能完整性
4. WHEN 用戶使用不同螢幕尺寸，THE Platform SHALL 優化圖片顯示和內容佈局以適應該螢幕尺寸
5. THE Platform SHALL 確保所有核心功能在行動裝置上都能正常運作

### Requirement 11 - 多語言支援系統 ✅ **已實作**

**User Story:** 作為不同語言背景的用戶，我想要使用母語瀏覽網站，以便更好地理解和使用服務

#### Acceptance Criteria

1. WHEN 用戶選擇語言，THE Platform SHALL 支援 7 種語言包含繁體中文、英文、印尼文、菲律賓文、泰文、越南文和緬甸文
2. WHEN 用戶切換語言，THE Platform SHALL 即時更新所有介面文字和內容，並提供英文作為回退語言
3. WHEN 外傭資料包含多語言內容，THE Platform SHALL 根據用戶語言偏好顯示對應語言版本
4. WHEN 系統發送通知，THE Platform SHALL 使用用戶偏好的語言撰寫通知內容
5. THE Platform SHALL 支援 Admin_User 進行多語言內容管理和翻譯，包含內容類型分類

### Requirement 12 - 行動應用程式 ⭐ **未來功能（非 MVP）**

**User Story:** 作為行動裝置用戶，我想要使用專屬的 APP 來獲得更好的使用體驗和便利性

**注意**: 此功能不包含在 MVP 範圍內，將在未來版本中考慮實作

#### Acceptance Criteria

1. WHEN 用戶下載 APP，THE Platform SHALL 支援 iOS 12.0 以上和 Android 8.0 以上版本
2. WHEN 用戶使用 APP，THE Platform SHALL 提供原生的使用體驗和流暢的操作回應時間少於 100 毫秒
3. WHEN 有重要通知，THE Platform SHALL 透過推播通知即時告知用戶
4. WHEN 用戶離線，THE Platform SHALL 支援基本資料快取供瀏覽
5. THE Platform SHALL 支援離線編輯個人資料並在網路恢復時自動同步至伺服器

### Requirement 13 - AI 智能推薦系統（進階功能）✅ **已實作**

**User Story:** 作為僱主和外傭，我想要透過 AI 性格分析獲得更精準的推薦，以提升配對的成功率和滿意度

#### Acceptance Criteria

1. WHERE 用戶同意隱私政策，WHEN 用戶選擇參與，THE Platform SHALL 提供可選的 MBTI_Assessment
2. WHEN AI 分析完成，THE Platform SHALL 提供詳細的性格報告和相容性分數範圍 0-100 分
3. WHEN Employer 搜尋，THE Platform SHALL 結合性格相容性、Geolocation_Data 和 Dynamic_Form 資料提供分層智能推薦排序
4. WHEN Employer 查看 Domestic_Helper，THE Platform SHALL 顯示性格契合度和相容性分析
5. THE Platform SHALL 提供性格互補說明和相處建議，並確保性格資料不完整時使用降級匹配策略

### Requirement 14 - 動態表單管理系統 ✅ **已實作**

**User Story:** 作為系統管理員，我想要靈活管理表單欄位，以便根據業務需求調整外傭資料收集的內容

#### Acceptance Criteria

1. WHEN Admin_User 新增表單欄位，THE Platform SHALL 支援 6 種欄位類型包含下拉選單、多選、文字、數字、日期和檔案
2. WHEN Admin_User 設定欄位選項，THE Platform SHALL 支援多語言標籤和選項值，並與統一語言配置整合
3. WHEN Admin_User 調整欄位順序，THE Platform SHALL 即時更新前台表單的顯示順序
4. WHEN Admin_User 刪除欄位，THE Platform SHALL 確認是否有現有資料使用該欄位並顯示警告訊息
5. WHEN Domestic_Helper 填寫表單，THE Platform SHALL 根據最新的欄位配置動態生成表單，並將資料儲存在混合檔案結構中

### Requirement 15 - 模組化國際化架構 ✅ **已實作**

**User Story:** 作為平台營運商，我想要快速將 MaidLinks 擴展到其他亞洲國家市場，以便拓展業務範圍

#### Acceptance Criteria

1. WHEN 部署到新市場，THE Platform SHALL 支援快速的語言和貨幣本地化，使用統一的 PLATFORM_LANGUAGES 配置
2. WHEN 適應當地法規，THE Platform SHALL 允許靈活調整功能模組和流程，並包含隱私同意管理機制
3. WHEN 新增國家，THE Platform SHALL 支援該國特有的付款方式和驗證方式，並記錄 Geolocation_Data
4. WHEN 管理多國版本，THE Platform SHALL 提供統一的後台管理介面和多語言內容管理
5. WHEN 用戶跨國使用，THE Platform SHALL 自動適應當地的語言和規範，並提供位置異常檢測

## 📊 **需求實作狀態總覽**

### ✅ **已完成的核心功能**
- **Requirement 1**: 統一電話號碼註冊和登入系統
- **Requirement 2**: Facebook 快速註冊選項
- **Requirement 3**: 安全會話管理系統
- **Requirement 4**: 外傭檔案管理系統（需新增 Open to Work 狀態）
- **Requirement 5**: 智能搜尋和匹配系統（已移除回覆率篩選）
- **Requirement 6**: 平台內安全通訊系統（需更新訊息限制機制）
- **Requirement 7**: 訂閱付費系統（包含聯繫方式解鎖機制）
- **Requirement 8**: OCR 文件識別和認證系統
- **Requirement 9**: 響應式設計系統
- **Requirement 10**: 後台管理系統
- **Requirement 11**: 多語言支援系統（統一語言配置）
- **Requirement 13**: AI 智能推薦系統（分層匹配策略）
- **Requirement 14**: 動態表單管理系統（混合檔案結構）
- **Requirement 15**: 模組化國際化架構（隱私同意管理）

### ⭐ **未來功能（非 MVP）**
- **Requirement 12**: 行動應用程式（已從 MVP 範圍移除）

## 🎯 **MVP 功能範圍**

當前 MVP（最小可行產品）包含以下核心需求：
- 用戶註冊和身份驗證（E.164 格式電話號碼 + WhatsApp 驗證）
- 外傭檔案建立和管理（最多 5 張照片，每張最大 5MB，Open to Work 狀態）
- 僱主搜尋和瀏覽功能（Match_Score 0-100 分，僅顯示 Open to Work 外傭）
- 平台內安全通訊（自動阻擋聯繫方式，訂閱制訊息限制）
- 完整的訂閱付費系統（聯繫方式解鎖機制）
- 響應式網頁設計（支援手機和平板）
- 多語言支援（7 種語言）
- AI 智能推薦（MBTI 性格分析）
- 後台管理系統（完整的營運監控和內容管理）

**不包含在 MVP 中的功能**：
- 行動應用程式（Requirement 12）- 將在未來版本考慮

這些 MVP 功能足以支撐平台的完整運作和優質用戶體驗。