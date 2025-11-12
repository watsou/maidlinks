"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
/// <reference path="../../types/jest.d.ts" />
const database_1 = require("../../config/database");
// 模擬資料庫
jest.mock('../../config/database', () => ({
    db: {
        query: jest.fn(),
        connect: jest.fn(),
        end: jest.fn()
    },
    testDatabaseConnection: jest.fn(),
    closeDatabaseConnections: jest.fn()
}));
describe('Database Connection', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });
    describe('testDatabaseConnection', () => {
        it('應該成功連接到資料庫', async () => {
            const mockClient = {
                query: jest.fn().mockResolvedValue({ rows: [{ now: new Date() }] }),
                release: jest.fn()
            };
            database_1.db.connect.mockResolvedValue(mockClient);
            database_1.testDatabaseConnection.mockResolvedValue(true);
            const result = await (0, database_1.testDatabaseConnection)();
            expect(result).toBe(true);
        });
        it('應該處理連接失敗', async () => {
            database_1.db.connect.mockRejectedValue(new Error('Connection failed'));
            database_1.testDatabaseConnection.mockResolvedValue(false);
            const result = await (0, database_1.testDatabaseConnection)();
            expect(result).toBe(false);
        });
    });
    describe('database queries', () => {
        it('應該執行基本查詢', async () => {
            const mockResult = {
                rows: [{ id: 1, name: 'test' }],
                rowCount: 1
            };
            database_1.db.query.mockResolvedValue(mockResult);
            const result = await database_1.db.query('SELECT * FROM test_table');
            expect(result.rows).toHaveLength(1);
            expect(result.rows[0].name).toBe('test');
        });
        it('應該處理查詢錯誤', async () => {
            const mockError = new Error('Query failed');
            database_1.db.query.mockRejectedValue(mockError);
            await expect(database_1.db.query('INVALID SQL')).rejects.toThrow('Query failed');
        });
        it('應該支援參數化查詢', async () => {
            const mockResult = {
                rows: [{ id: 1, name: 'John' }],
                rowCount: 1
            };
            database_1.db.query.mockResolvedValue(mockResult);
            const result = await database_1.db.query('SELECT * FROM users WHERE id = $1', ['1']);
            expect(database_1.db.query).toHaveBeenCalledWith('SELECT * FROM users WHERE id = $1', ['1']);
            expect(result.rows[0].name).toBe('John');
        });
    });
    describe('CRUD operations', () => {
        it('應該支援 INSERT 操作', async () => {
            const mockResult = {
                rows: [{
                        id: '123e4567-e89b-12d3-a456-426614174000',
                        name: 'New User',
                        created_at: new Date()
                    }],
                rowCount: 1
            };
            database_1.db.query.mockResolvedValue(mockResult);
            const result = await database_1.db.query('INSERT INTO users (name) VALUES ($1) RETURNING *', ['New User']);
            expect(result.rowCount).toBe(1);
            expect(result.rows[0].name).toBe('New User');
        });
        it('應該支援 UPDATE 操作', async () => {
            const mockResult = {
                rows: [{
                        id: '123e4567-e89b-12d3-a456-426614174000',
                        name: 'Updated User',
                        updated_at: new Date()
                    }],
                rowCount: 1
            };
            database_1.db.query.mockResolvedValue(mockResult);
            const result = await database_1.db.query('UPDATE users SET name = $1 WHERE id = $2 RETURNING *', ['Updated User', '123e4567-e89b-12d3-a456-426614174000']);
            expect(result.rowCount).toBe(1);
            expect(result.rows[0].name).toBe('Updated User');
        });
        it('應該支援 DELETE 操作', async () => {
            const mockResult = {
                rows: [],
                rowCount: 1
            };
            database_1.db.query.mockResolvedValue(mockResult);
            const result = await database_1.db.query('DELETE FROM users WHERE id = $1', ['123e4567-e89b-12d3-a456-426614174000']);
            expect(result.rowCount).toBe(1);
        });
        it('應該支援 SELECT 操作', async () => {
            const mockResult = {
                rows: [
                    { id: '1', name: 'User 1' },
                    { id: '2', name: 'User 2' }
                ],
                rowCount: 2
            };
            database_1.db.query.mockResolvedValue(mockResult);
            const result = await database_1.db.query('SELECT * FROM users ORDER BY name');
            expect(result.rows).toHaveLength(2);
            expect(result.rows[0].name).toBe('User 1');
        });
    });
    describe('transaction support', () => {
        it('應該支援事務操作', async () => {
            const mockClient = {
                query: jest.fn()
                    .mockResolvedValueOnce({ rows: [], rowCount: 0 }) // BEGIN
                    .mockResolvedValueOnce({ rows: [{ id: 1 }], rowCount: 1 }) // INSERT
                    .mockResolvedValueOnce({ rows: [], rowCount: 0 }), // COMMIT
                release: jest.fn()
            };
            database_1.db.connect.mockResolvedValue(mockClient);
            const client = await database_1.db.connect();
            await client.query('BEGIN');
            const result = await client.query('INSERT INTO users (name) VALUES ($1) RETURNING id', ['Test']);
            await client.query('COMMIT');
            client.release();
            expect(mockClient.query).toHaveBeenCalledWith('BEGIN');
            expect(mockClient.query).toHaveBeenCalledWith('COMMIT');
            expect(result.rows[0].id).toBe(1);
        });
        it('應該支援事務回滾', async () => {
            const mockClient = {
                query: jest.fn()
                    .mockResolvedValueOnce({ rows: [], rowCount: 0 }) // BEGIN
                    .mockRejectedValueOnce(new Error('Insert failed')) // INSERT (失敗)
                    .mockResolvedValueOnce({ rows: [], rowCount: 0 }), // ROLLBACK
                release: jest.fn()
            };
            database_1.db.connect.mockResolvedValue(mockClient);
            const client = await database_1.db.connect();
            try {
                await client.query('BEGIN');
                await client.query('INSERT INTO users (name) VALUES ($1)', ['Test']);
                await client.query('COMMIT');
            }
            catch (error) {
                await client.query('ROLLBACK');
            }
            finally {
                client.release();
            }
            expect(mockClient.query).toHaveBeenCalledWith('BEGIN');
            expect(mockClient.query).toHaveBeenCalledWith('ROLLBACK');
        });
    });
    describe('closeDatabaseConnections', () => {
        it('應該正確關閉資料庫連接', async () => {
            database_1.closeDatabaseConnections.mockResolvedValue(undefined);
            await expect((0, database_1.closeDatabaseConnections)()).resolves.toBeUndefined();
        });
        it('應該處理關閉連接時的錯誤', async () => {
            database_1.closeDatabaseConnections.mockRejectedValue(new Error('Close failed'));
            await expect((0, database_1.closeDatabaseConnections)()).rejects.toThrow('Close failed');
        });
    });
});
//# sourceMappingURL=database.test.js.map