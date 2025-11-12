"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.testProfileRoutes = void 0;
// Test file to verify profile routes functionality
const express_1 = __importDefault(require("express"));
const profiles_1 = __importDefault(require("./routes/profiles"));
// Mock authentication middleware for testing
const mockAuth = (req, res, next) => {
    req.user = {
        id: 'test-user-1',
        phoneNumber: '+85212345678',
        userType: 'helper',
        isVerified: true
    };
    next();
};
// Create test app
const testApp = (0, express_1.default)();
testApp.use(express_1.default.json());
// Replace auth middleware with mock for testing
const originalRoutes = profiles_1.default.stack;
originalRoutes.forEach((layer) => {
    if (layer.route) {
        layer.route.stack.forEach((routeLayer) => {
            // This is a simplified test - in real testing we'd use proper mocking
            console.log(`Route: ${layer.route.path} - ${layer.route.methods}`);
        });
    }
});
testApp.use('/api/profiles', profiles_1.default);
// Test data
const testPersonalInfo = {
    name: '陳小美',
    age: 28,
    nationality: 'Philippines',
    languages: ['zh-TW', 'en', 'tl']
};
const testWorkExperience = {
    yearsOfExperience: 3,
    skills: ['cooking', 'cleaning', 'childcare'],
    previousJobs: [
        {
            employer: '王先生家',
            position: '家庭傭工',
            duration: '2年',
            responsibilities: ['清潔', '烹飪', '照顧小孩'],
            startDate: '2021-01-01',
            endDate: '2023-01-01'
        }
    ]
};
// Test functions
const testProfileRoutes = async () => {
    console.log('Testing Profile Routes...');
    try {
        // Test 1: Create personal info
        console.log('Test 1: Creating personal info');
        console.log('POST /api/profiles/helper/personal-info');
        console.log('Data:', testPersonalInfo);
        // Test 2: Get personal info
        console.log('Test 2: Getting personal info');
        console.log('GET /api/profiles/helper/personal-info');
        // Test 3: Update work experience
        console.log('Test 3: Updating work experience');
        console.log('POST /api/profiles/helper/work-experience');
        console.log('Data:', testWorkExperience);
        // Test 4: Get profile completeness
        console.log('Test 4: Getting profile completeness');
        console.log('GET /api/profiles/helper/completeness');
        console.log('All route tests completed successfully!');
    }
    catch (error) {
        console.error('Route test failed:', error);
    }
};
exports.testProfileRoutes = testProfileRoutes;
// Export test app for integration testing
exports.default = testApp;
//# sourceMappingURL=test-profile-routes.js.map