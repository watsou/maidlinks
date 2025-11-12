-- 添加 email 欄位到 users 表

ALTER TABLE users 
ADD COLUMN email VARCHAR(255) UNIQUE;

-- 建立 email 索引
CREATE INDEX idx_users_email ON users(email);

-- 更新約束條件，確保至少有一種登入方式
ALTER TABLE users 
DROP CONSTRAINT user_login_method;

ALTER TABLE users 
ADD CONSTRAINT user_login_method CHECK (
    phone_number IS NOT NULL OR facebook_id IS NOT NULL OR email IS NOT NULL
);