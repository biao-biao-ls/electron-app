# 🚀 Electron 自动更新完整使用指南

## 🎯 项目状态

✅ **完成**: 已成功实现自定义服务器方式的自动更新功能  
✅ **测试**: 所有功能已通过完整测试  
✅ **就绪**: 可用于开发和生产环境  

## 📦 当前版本信息

- **应用版本**: 1.0.0 (测试版本)
- **更新版本**: 1.0.1 (可用更新)
- **构建平台**: macOS (Intel + Apple Silicon)
- **更新服务器**: http://localhost:3000

## 🚀 快速开始

### 1. 启动更新服务器
```bash
cd electron-app/update-server
npm start
```
服务器将在 `http://localhost:3000` 启动

### 2. 测试更新功能
```bash
cd electron-app
pnpm run test-update-flow
```

### 3. 启动应用体验更新
```bash
pnpm run dev
```

应用启动后会自动检查更新并显示更新界面。

## 🧪 测试命令

```bash
# 测试更新服务器基本功能
pnpm run test-update

# 测试完整更新流程
pnpm run test-update-flow

# 手动 API 测试
curl http://localhost:3000/health
curl "http://localhost:3000/updates/darwin/1.0.0"
```

## 📋 功能清单

### ✅ 核心功能
- [x] 自动检查更新 (启动后5秒 + 每30分钟)
- [x] 手动检查更新
- [x] 实时下载进度显示
- [x] SHA512 文件完整性验证
- [x] 用户确认安装机制
- [x] 多架构支持 (Intel x64 + Apple Silicon ARM64)
- [x] 详细更新说明展示
- [x] 完整错误处理

### ✅ 构建系统
- [x] 多平台构建脚本
- [x] 自动化构建流程
- [x] 版本管理
- [x] 安装包生成

### ✅ 更新服务器
- [x] RESTful API 接口
- [x] 版本比较逻辑
- [x] 文件下载服务
- [x] YAML 配置解析

## 🎨 用户界面

更新管理器组件提供：
- 📊 实时状态显示
- 📈 下载进度条
- 📝 更新说明展示
- 🎛️ 操作按钮 (检查/下载/安装)
- ❌ 错误信息提示

## 🔧 配置选项

### 更新检查间隔
```typescript
// src/main/index.ts
appUpdater.setAutoCheckUpdates(true, 30 * 60 * 1000) // 30分钟
```

### 更新服务器地址
```typescript
// src/main/updater.ts
autoUpdater.setFeedURL({
  provider: 'generic',
  url: 'https://your-server.com/updates', // 生产环境
  channel: 'latest'
})
```

### 自动下载设置
```typescript
// src/main/updater.ts
autoUpdater.autoDownload = false // 手动确认下载
autoUpdater.autoInstallOnAppQuit = true // 退出时自动安装
```

## 📁 项目结构

```
electron-app/
├── src/
│   ├── main/
│   │   ├── index.ts          # 主进程入口
│   │   └── updater.ts        # 更新逻辑
│   ├── preload/
│   │   ├── index.ts          # 预加载脚本
│   │   └── index.d.ts        # 类型定义
│   └── renderer/src/components/
│       └── UpdateManager.vue # 更新 UI 组件
├── update-server/            # 更新服务器
│   ├── server.js            # 服务器代码
│   ├── package.json         # 服务器依赖
│   └── files/               # 更新文件目录
├── package/                 # 构建输出目录
├── scripts/                 # 构建脚本
└── 文档文件...
```

## 🔄 版本发布流程

### 1. 开发新版本
```bash
# 修改代码...
# 更新版本号
vim package.json  # 修改 version 字段
```

### 2. 构建新版本
```bash
pnpm run build
pnpm run package:mac-intel  # 或其他平台
```

### 3. 部署更新文件
```bash
# 复制到更新服务器
cp package/electron-app-*.dmg update-server/files/
cp package/latest-mac.yml update-server/files/
```

### 4. 测试更新
```bash
pnpm run test-update-flow
```

## 🌐 生产环境部署

### 1. 服务器部署
```bash
# 上传更新服务器代码
scp -r update-server/ user@server:/path/to/update-server/

# 安装依赖并启动
ssh user@server "cd /path/to/update-server && npm install && pm2 start server.js"
```

### 2. 配置 HTTPS
```nginx
server {
    listen 443 ssl;
    server_name your-update-server.com;
    
    location / {
        proxy_pass http://localhost:3000;
    }
}
```

### 3. 更新应用配置
```typescript
// 修改更新服务器地址为生产环境
autoUpdater.setFeedURL({
  provider: 'generic',
  url: 'https://your-update-server.com/updates',
  channel: 'latest'
})
```

## 📚 相关文档

- `AUTO_UPDATE_README.md` - 详细技术文档
- `MACOS_BUILD_GUIDE.md` - macOS 构建指南
- `BUILD_CONFIG.md` - 构建配置说明
- `UPDATE_TEST_SUMMARY.md` - 测试总结报告
- `QUICK_START.md` - 快速开始指南

## 🆘 故障排除

### 更新检查失败
```bash
# 检查服务器状态
curl http://localhost:3000/health

# 检查网络连接
ping localhost

# 查看应用日志
# 在开发者工具中查看控制台输出
```

### 下载失败
```bash
# 检查文件是否存在
ls -la update-server/files/

# 检查文件权限
chmod 644 update-server/files/*

# 测试下载链接
curl -I http://localhost:3000/files/electron-app-1.0.1-x64.dmg
```

### 安装失败
- 确保没有其他应用实例在运行
- 检查磁盘空间是否充足
- 验证文件完整性 (SHA512)

## 🎉 成功指标

✅ **服务器健康**: HTTP 200 响应  
✅ **版本检查**: 正确识别新版本  
✅ **文件下载**: 完整下载安装包  
✅ **安装流程**: 成功安装并重启  
✅ **用户体验**: 流畅的更新界面  

## 🔮 后续计划

- [ ] 增量更新支持
- [ ] 多渠道发布 (stable/beta/alpha)
- [ ] 更新统计和分析
- [ ] 自动回滚功能
- [ ] 更新通知推送

---

🎊 **恭喜！** 你已经拥有了一个功能完整的 Electron 自动更新系统！