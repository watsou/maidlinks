module.exports = {
  apps: [
    {
      name: 'domestic-helper-uat',
      script: './server/dist/index.js',
      cwd: './',
      instances: 2,
      exec_mode: 'cluster',
      env: {
        NODE_ENV: 'uat',
        PORT: 3001
      },
      env_production: {
        NODE_ENV: 'production',
        PORT: 3001
      },
      // 日誌配置
      error_file: './logs/err.log',
      out_file: './logs/out.log',
      log_file: './logs/combined.log',
      time: true,
      
      // 性能配置
      max_memory_restart: '1G',
      node_args: '--max_old_space_size=1024',
      
      // 自動重啟配置
      watch: false,
      ignore_watch: ['node_modules', 'logs', 'uploads'],
      
      // 健康檢查
      min_uptime: '10s',
      max_restarts: 10,
      
      // 進程管理
      kill_timeout: 5000,
      listen_timeout: 3000,
      
      // 環境變量
      env_file: '.env.uat'
    }
  ],

  deploy: {
    uat: {
      user: 'deploy',
      host: 'your-uat-server.com',
      ref: 'origin/uat',
      repo: 'git@github.com:your-username/domestic-helper-platform.git',
      path: '/var/www/domestic-helper-uat',
      'pre-deploy-local': '',
      'post-deploy': 'npm install && npm run build && pm2 reload ecosystem.config.js --env uat',
      'pre-setup': ''
    },
    
    production: {
      user: 'deploy',
      host: 'your-production-server.com',
      ref: 'origin/main',
      repo: 'git@github.com:your-username/domestic-helper-platform.git',
      path: '/var/www/domestic-helper-production',
      'pre-deploy-local': '',
      'post-deploy': 'npm install && npm run build && pm2 reload ecosystem.config.js --env production',
      'pre-setup': ''
    }
  }
};