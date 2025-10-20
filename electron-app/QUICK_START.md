# 🚀 自动更新功能快速开始

## 1. 安装依赖

```bash
# 安装主应用依赖
pnpm install

# 安装更新服务器依赖
pnpm run setup-update-server
```

## 2. 启动更新服务器

```bash
# 方式1: 使用脚本启动
pnpm run update-server

# 方式2: 手动启动
cd update-server
npm start
```

服务器将在 `http://localhost:3000` 启动。

## 3. 测试更新服务器

在新终端窗口中运行：

```bash
pnpm run test-update
```

## 4. 启动应用

```bash
pnpm run dev
```

## 5. 测试自动更新

1. 应用启动后会自动检查更新
2. 点击"检查更新"按钮手动检查
3. 如果有可用更新，会显示下载按钮
4. 点击"下载更新"开始下载
5. 下载完成后可以选择立即安装

## 📁 项目文件说明

- `src/main/updater.ts` - 主进程更新逻辑
- `src/preload/index.ts` - 预加载脚本 API
- `src/renderer/src/components/UpdateManager.vue` - 更新 UI 组件
- `update-server/` - 自定义更新服务器
- `AUTO_UPDATE_README.md` - 详细文档

## 🔧 自定义配置

### 修改更新服务器地址

编辑 `src/main/updater.ts`:

```typescript
autoUpdater.setFeedURL({
  provider: 'generic',
  url: 'https://your-server.com/updates', // 修改这里
  channel: 'latest'
})
```

### 修改检查更新间隔

编辑 `src/main/index.ts`:

```typescript
// 设置自动检查更新（每30分钟检查一次）
appUpdater.setAutoCheckUpdates(true, 30 * 60 * 1000)
```

## 🎯 下一步

1. 阅读 `AUTO_UPDATE_README.md` 了解详细配置
2. 部署更新服务器到生产环境
3. 配置代码签名和安全设置
4. 设置 CI/CD 自动构建和发布

## ❓ 常见问题

**Q: 更新检查失败？**
A: 确保更新服务器正在运行，检查网络连接和服务器地址。

**Q: 下载失败？**
A: 检查更新文件是否存在于服务器的 `files` 目录中。

**Q: 安装失败？**
A: 确保应用有足够的权限，没有其他实例在运行。

更多问题请查看 `AUTO_UPDATE_README.md` 的故障排除部分。