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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.testServerHealth = testServerHealth;
// 測試服務器健康狀態和訂閱路由
const express_1 = __importDefault(require("express"));
// 模擬測試服務器啟動
async function testServerHealth() {
    console.log('🧪 Testing Server Health...');
    try {
        // 測試 Express 應用創建
        const app = (0, express_1.default)();
        console.log('✅ Express app created successfully');
        // 測試基本中介軟體
        app.use(express_1.default.json());
        console.log('✅ JSON middleware added');
        // 測試基本路由
        app.get('/test', (_req, res) => {
            res.json({ status: 'OK', message: 'Test route working' });
        });
        console.log('✅ Test route added');
        // 測試訂閱路由導入
        try {
            const subscriptionsRoutes = await Promise.resolve().then(() => __importStar(require('./routes/subscriptions')));
            console.log('✅ Subscription routes imported successfully');
            // 測試路由掛載
            app.use('/api/subscriptions', subscriptionsRoutes.default);
            console.log('✅ Subscription routes mounted successfully');
        }
        catch (importError) {
            console.error('❌ Failed to import subscription routes:', importError);
            return false;
        }
        console.log('🎉 All server health tests passed!');
        return true;
    }
    catch (error) {
        console.error('❌ Server health test failed:', error);
        return false;
    }
}
// 如果直接執行此檔案，則運行測試
if (require.main === module) {
    testServerHealth()
        .then((success) => {
        if (success) {
            console.log('✅ Server health check completed successfully');
            process.exit(0);
        }
        else {
            console.log('❌ Server health check failed');
            process.exit(1);
        }
    })
        .catch((error) => {
        console.error('Test execution failed:', error);
        process.exit(1);
    });
}
//# sourceMappingURL=test-server-health.js.map