# Electron 自动更新功能

本项目已集成了基于自定义服务器的自动更新功能，使用 `electron-updater` 库实现。

## 功能特性

- ✅ 自动检查更新
- ✅ 手动检查更新
- ✅ 下载进度显示
- ✅ 用户确认安装
- ✅ 后台自动更新
- ✅ 错误处理和重试
- ✅ 跨平台支持 (Windows, macOS, Linux)

## 项目结构

```
electron-app/
├── src/
│   ├── main/
│   │   ├── index.ts          # 主进程入口
│   │   └── updater.ts        # 更新逻辑
│   ├── preload/
│   │   ├── index.ts          # 预加载脚本
│   │   └── index.d.ts        # 类型定义
│   └── renderer/
│       └── src/
│           └── components/
│               └── UpdateManager.vue  # 更新 UI 组件
├── update-server/            # 更新服务器
│   ├── server.js            # 服务器代码
│   ├── package.json         # 服务器依赖
│   └── files/               # 更新文件存放目录
└── AUTO_UPDATE_README.md    # 本文档
```

## 快速开始

### 1. 安装依赖

```bash
cd electron-app
pnpm install

# 安装更新服务器依赖
cd update-server
npm install
```

### 2. 启动更新服务器（开发环境）

```bash
cd update-server
npm start
```

服务器将在 `http://localhost:3000` 启动。

### 3. 配置更新服务器地址

在 `src/main/updater.ts` 中修改更新服务器地址：

```typescript
// 生产环境配置
autoUpdater.setFeedURL({
  provider: 'generic',
  url: 'https://your-update-server.com/updates', // 替换为你的服务器地址
  channel: 'latest'
})
```

### 4. 启动应用

```bash
pnpm run dev
```

## 使用说明

### 自动更新流程

1. **启动检查**: 应用启动后 5 秒自动检查更新
2. **定期检查**: 每 30 分钟自动检查一次更新
3. **发现更新**: 显示更新信息和下载按钮
4. **下载更新**: 显示下载进度
5. **安装确认**: 下载完成后询问用户是否立即安装
6. **自动安装**: 应用退出时自动安装更新

### 手动操作

- **检查更新**: 点击"检查更新"按钮
- **下载更新**: 发现更新后点击"下载更新"
- **安装更新**: 下载完成后点击"安装并重启"

## 更新服务器 API

### 检查更新

```
GET /updates/:platform/:version
```

参数:
- `platform`: 平台标识 (darwin, win32, linux)
- `version`: 当前版本号

响应:
- `200`: 有可用更新，返回更新信息
- `204`: 没有可用更新

### 更新信息格式

```json
{
  "version": "1.0.1",
  "releaseDate": "2024-01-01T00:00:00.000Z",
  "releaseNotes": "<h4>更新内容</h4><ul><li>修复问题</li></ul>",
  "files": [
    {
      "url": "http://localhost:3000/files/electron-app-1.0.1.dmg",
      "sha512": "file-hash",
      "size": 50000000
    }
  ]
}
```

## 构建和发布

### 1. 构建应用

```bash
# 构建所有平台
pnpm run build

# 构建特定平台
pnpm run build:win    # Windows
pnpm run build:mac    # macOS
pnpm run build:linux  # Linux
```

### 2. 准备更新文件

将构建好的安装包放到更新服务器的 `files` 目录：

```
update-server/files/
├── electron-app-1.0.1.dmg      # macOS
├── electron-app-1.0.1-setup.exe # Windows
└── electron-app-1.0.1.AppImage  # Linux
```

### 3. 部署更新服务器

将 `update-server` 目录部署到你的服务器，并确保：

- 服务器可以访问
- 文件下载链接正确
- HTTPS 配置（生产环境推荐）

## 配置选项

### 更新器配置

在 `src/main/updater.ts` 中可以配置：

```typescript
// 自动下载更新
autoUpdater.autoDownload = false  // 默认不自动下载

// 退出时自动安装
autoUpdater.autoInstallOnAppQuit = true

// 检查更新间隔
appUpdater.setAutoCheckUpdates(true, 30 * 60 * 1000) // 30分钟
```

### electron-builder 配置

在 `electron-builder.yml` 中配置发布信息：

```yaml
publish:
  provider: generic
  url: https://your-update-server.com/updates
```

## 安全考虑

1. **HTTPS**: 生产环境必须使用 HTTPS
2. **签名验证**: 配置代码签名验证
3. **文件校验**: 验证下载文件的 SHA512 哈希
4. **权限控制**: 限制更新服务器访问权限

## 故障排除

### 常见问题

1. **更新检查失败**
   - 检查网络连接
   - 验证服务器地址
   - 查看控制台错误信息

2. **下载失败**
   - 检查文件是否存在
   - 验证文件权限
   - 检查磁盘空间

3. **安装失败**
   - 检查应用权限
   - 确认没有其他实例运行
   - 查看系统日志

### 调试模式

开发环境下可以查看详细日志：

```bash
# 启用调试日志
DEBUG=electron-updater pnpm run dev
```

## 生产环境部署

### 1. 服务器要求

- Node.js 环境
- 足够的存储空间
- 稳定的网络连接
- SSL 证书（推荐）

### 2. 部署步骤

```bash
# 1. 上传服务器代码
scp -r update-server/ user@server:/path/to/update-server/

# 2. 安装依赖
ssh user@server "cd /path/to/update-server && npm install --production"

# 3. 启动服务
ssh user@server "cd /path/to/update-server && pm2 start server.js --name update-server"
```

### 3. 反向代理配置 (Nginx)

```nginx
server {
    listen 80;
    server_name your-update-server.com;
    
    location / {
        proxy_pass http://localhost:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

## 扩展功能

### 1. 版本管理

可以扩展服务器支持：
- 多版本管理
- 渠道分发（stable, beta, alpha）
- 增量更新
- 回滚功能

### 2. 统计分析

添加更新统计：
- 更新成功率
- 下载统计
- 用户分布
- 错误监控

### 3. 通知系统

集成通知功能：
- 邮件通知
- Webhook 通知
- 实时监控

## 参考资料

- [electron-updater 文档](https://www.electron.build/auto-update)
- [electron-builder 文档](https://www.electron.build/)
- [Electron 官方文档](https://www.electronjs.org/docs)