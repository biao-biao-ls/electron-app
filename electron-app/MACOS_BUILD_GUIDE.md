# 🍎 macOS 构建指南

本指南说明如何在 macOS 平台下构建 Electron 应用，参考了 desktop-app 的配置实现。

## 🚀 快速开始

### 1. 基础构建命令

```bash
# 构建应用代码
pnpm run build

# 构建 macOS 应用包（不打包成安装文件）
pnpm run build:unpack

# 完整构建 macOS 安装包
pnpm run package:mac
```

### 2. 架构特定构建

```bash
# Intel Mac (x64)
pnpm run package:mac-intel

# Apple Silicon (ARM64)  
pnpm run package:mac-arm64

# 通用版本 (Universal Binary)
pnpm run package:mac-universal
```

### 3. 便捷脚本

```bash
# 自动检测平台并构建
pnpm run quick-build

# 使用专用脚本构建
pnpm run build-mac:intel     # Intel 版本
pnpm run build-mac:arm64     # ARM64 版本
pnpm run build-mac:universal # 通用版本
```

## 📦 构建输出

构建完成后，文件将输出到 `package/` 目录：

```
package/
├── mac/                          # 应用包目录
│   └── electron-app.app         # macOS 应用
├── electron-app-1.0.0-x64.dmg   # Intel DMG 安装包
├── electron-app-1.0.0-arm64.dmg # ARM64 DMG 安装包
├── electron-app-1.0.0-x64.zip   # Intel ZIP 包
└── electron-app-1.0.0-arm64.zip # ARM64 ZIP 包
```

## 🔧 配置详解

### 参考 desktop-app 的配置

我们的配置参考了 desktop-app 的以下特性：

1. **多架构支持**
   ```bash
   # desktop-app 风格
   "package:mac": "electron-builder --mac"
   "package:mac-arm64": "electron-builder --mac --arm64"
   
   # 我们的实现
   "package:mac": "electron-builder --mac"
   "package:mac-intel": "electron-builder --mac --x64"
   "package:mac-arm64": "electron-builder --mac --arm64"
   "package:mac-universal": "electron-builder --mac --universal"
   ```

2. **统一输出目录**
   ```yaml
   directories:
     output: package  # 与 desktop-app 保持一致
   ```

3. **镜像源配置**
   ```yaml
   electronDownload:
     mirror: https://cdn.npmmirror.com/binaries/electron/
   ```

### macOS 特定配置

```yaml
mac:
  target:
    - target: dmg
      arch: [x64, arm64]    # 支持多架构
    - target: zip
      arch: [x64, arm64]
  icon: build/icon.icns     # 应用图标
  category: public.app-category.productivity
  hardenedRuntime: true     # 启用强化运行时
  gatekeeperAssess: false   # 开发阶段禁用
  notarize: false           # 开发阶段不公证

dmg:
  artifactName: ${name}-${version}-${arch}.${ext}
  title: ${productName} ${version}
  contents:
    - x: 410
      y: 150
      type: link
      path: /Applications
    - x: 130
      y: 150
      type: file
```

## 🛠️ 开发环境要求

### 必需工具
- macOS 10.15+ (推荐 macOS 12+)
- Node.js 18+
- pnpm
- Xcode Command Line Tools

```bash
# 安装 Xcode Command Line Tools
xcode-select --install
```

### 可选工具
- Xcode (完整版) - 用于代码签名
- Apple Developer Account - 用于公证和分发

## 🔐 代码签名配置

### 开发阶段（当前配置）
```yaml
mac:
  notarize: false           # 不公证
  gatekeeperAssess: false   # 跳过 Gatekeeper
```

### 生产环境配置
```yaml
mac:
  identity: "Developer ID Application: Your Name (TEAM_ID)"
  notarize: true
  gatekeeperAssess: true

afterSign: "scripts/notarize.js"
```

需要设置环境变量：
```bash
export APPLE_ID="your-apple-id@example.com"
export APPLE_ID_PASSWORD="app-specific-password"
export APPLE_TEAM_ID="your-team-id"
```

## 📋 构建脚本说明

### quick-build.sh
自动检测当前平台并构建对应版本：
- Intel Mac → 构建 x64 版本
- Apple Silicon Mac → 构建 ARM64 版本

### build-mac.sh
专用 macOS 构建脚本，支持参数：
```bash
./scripts/build-mac.sh intel     # Intel 版本
./scripts/build-mac.sh arm64     # ARM64 版本
./scripts/build-mac.sh universal # 通用版本
```

## 🎯 与 desktop-app 的对比

| 功能 | desktop-app | electron-app | 改进 |
|------|-------------|--------------|------|
| 基础构建 | ✅ | ✅ | 相同 |
| ARM64 支持 | ✅ | ✅ | 相同 |
| 通用版本 | ❌ | ✅ | 新增 |
| 自动检测 | ❌ | ✅ | 新增 |
| 构建脚本 | 基础 | 完善 | 改进 |
| 配置文档 | 简单 | 详细 | 改进 |

## 🚨 常见问题

### 1. 网络下载失败
```bash
# 清理缓存重试
rm -rf ~/.cache/electron
pnpm run build:unpack
```

### 2. 代码签名错误
开发阶段可以禁用签名：
```yaml
mac:
  identity: null
```

### 3. 权限问题
确保 `build/entitlements.mac.plist` 文件存在且格式正确。

### 4. 图标缺失
将图标文件放在 `build/` 目录：
- `icon.icns` - macOS 图标
- 参考 `build/ICONS_README.md`

## 📚 下一步

1. **添加自定义图标**: 参考 `build/ICONS_README.md`
2. **配置代码签名**: 用于生产环境分发
3. **设置自动化构建**: CI/CD 集成
4. **配置公证**: App Store 或独立分发

## 🔗 相关文档

- `BUILD_CONFIG.md` - 完整构建配置说明
- `AUTO_UPDATE_README.md` - 自动更新功能文档
- `QUICK_START.md` - 快速开始指南