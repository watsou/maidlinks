"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const database_1 = require("../config/database");
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
async function runMessageLimitsMigration() {
    try {
        console.log('開始執行訊息限制系統遷移...');
        // 讀取 SQL 檔案
        const sqlPath = path.join(__dirname, 'migrations', '009_message_limits_schema.sql');
        const sql = fs.readFileSync(sqlPath, 'utf8');
        // 執行 SQL
        await database_1.db.query(sql);
        console.log('✅ 訊息限制系統遷移完成！');
        console.log('已創建：');
        console.log('  - conversations 表（對話追蹤）');
        console.log('  - 訊息表新欄位（is_content_masked, masked_content, contains_numbers, conversation_id）');
        console.log('  - 相關索引和觸發器');
        console.log('  - 輔助函數（get_or_create_conversation, can_employer_send_message）');
        process.exit(0);
    }
    catch (error) {
        console.error('❌ 遷移失敗:', error);
        process.exit(1);
    }
}
runMessageLimitsMigration();
//# sourceMappingURL=run-message-limits-migration.js.map