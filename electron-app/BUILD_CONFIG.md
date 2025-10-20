# 📦 构建配置说明

本文档说明了 electron-app 的构建配置，参考了 desktop-app 的最佳实践。

## 🚀 快速构建

### 构建当前平台
```bash
# 自动检测平台并构建
pnpm run quick-build
```

### macOS 专用构建
```bash
# 构建 Intel Mac 版本
pnpm run build-mac:intel
pnpm run package:mac-intel

# 构建 Apple Silicon 版本  
pnpm run build-mac:arm64
pnpm run package:mac-arm64

# 构建通用版本 (Intel + ARM64)
pnpm run build-mac:universal
pnpm run package:mac-universal

# 使用脚本构建
./scripts/build-mac.sh intel     # Intel 版本
./scripts/build-mac.sh arm64     # ARM64 版本
./scripts/build-mac.sh universal # 通用版本
```

### 其他平台构建
```bash
# Windows
pnpm run package:win32   # 32位
pnpm run package:win64   # 64位

# Linux
pnpm run package:linux   # AppImage, deb, rpm
```

## 📋 构建配置对比

### 与 desktop-app 的相似配置

| 功能 | desktop-app | electron-app | 说明 |
|------|-------------|--------------|------|
| macOS 构建 | `package:mac` | `package:mac` | 基础 macOS 构建 |
| ARM64 支持 | `package:mac-arm64` | `package:mac-arm64` | Apple Silicon 支持 |
| 输出目录 | `package/` | `package/` | 统一输出目录 |
| 镜像源 | npmmirror | npmmirror | 国内镜像加速 |
| 多架构 | ✅ | ✅ | 支持多架构构建 |

### 新增的改进

1. **通用版本支持**: 支持构建 Universal 二进制文件
2. **自动化脚本**: 提供便捷的构建脚本
3. **平台检测**: 自动检测当前平台并构建
4. **更详细的配置**: 更完整的 electron-builder 配置

## 🔧 构建配置详解

### macOS 配置 (`electron-builder.yml`)

```yaml
mac:
  target:
    - target: dmg
      arch: [x64, arm64]    # 支持 Intel 和 ARM64
    - target: zip
      arch: [x64, arm64]    # 同时生成 ZIP 包
  icon: build/icon.icns     # macOS 图标
  category: public.app-category.productivity
  hardenedRuntime: true     # 启用强化运行时
  gatekeeperAssess: false   # 开发阶段禁用 Gatekeeper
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

### 权限配置 (`build/entitlements.mac.plist`)

包含必要的 macOS 权限：
- 网络访问权限
- 文件读写权限
- JIT 编译权限
- 调试权限（开发阶段）

## 📁 输出文件说明

构建完成后，在 `package/` 目录会生成：

### macOS
- `electron-app-1.0.0-x64.dmg` - Intel Mac 安装包
- `electron-app-1.0.0-arm64.dmg` - Apple Silicon 安装包
- `electron-app-1.0.0-x64.zip` - Intel Mac ZIP 包
- `electron-app-1.0.0-arm64.zip` - Apple Silicon ZIP 包

### Windows
- `electron-app-1.0.0-setup-x64.exe` - 64位安装程序
- `electron-app-1.0.0-setup-ia32.exe` - 32位安装程序

### Linux
- `electron-app-1.0.0-x64.AppImage` - AppImage 包
- `electron-app-1.0.0-x64.deb` - Debian 包
- `electron-app-1.0.0-x64.rpm` - RPM 包

## 🛠️ 开发环境设置

### 必需工具
- Node.js 18+
- pnpm
- Xcode Command Line Tools (macOS)

### 可选工具
- Xcode (完整版，用于代码签名)
- Apple Developer Account (用于公证)

## 🔐 代码签名和公证

### 开发阶段
当前配置适用于开发和测试：
- `notarize: false` - 不进行公证
- `gatekeeperAssess: false` - 跳过 Gatekeeper 检查

### 生产环境
发布到 App Store 或分发给用户时需要：

1. **配置开发者证书**
```yaml
mac:
  identity: "Developer ID Application: Your Name (TEAM_ID)"
  notarize: true
```

2. **设置公证配置**
```yaml
afterSign: "scripts/notarize.js"
```

3. **环境变量**
```bash
export APPLE_ID="your-apple-id@example.com"
export APPLE_ID_PASSWORD="app-specific-password"
export APPLE_TEAM_ID="your-team-id"
```

## 🚨 常见问题

### 1. 构建失败
```bash
# 清理缓存
rm -rf node_modules package
pnpm install
```

### 2. 图标问题
确保在 `build/` 目录有正确的图标文件：
- `icon.icns` (macOS)
- `icon.ico` (Windows)  
- `icon.png` (Linux)

### 3. 权限问题
检查 `build/entitlements.mac.plist` 文件是否存在且格式正确。

### 4. 架构不匹配
确保目标架构与当前系统兼容：
- Intel Mac 可以构建 x64 和 arm64
- Apple Silicon Mac 可以构建 arm64 和 x64

## 📚 参考资料

- [electron-builder 文档](https://www.electron.build/)
- [macOS 代码签名指南](https://www.electron.build/code-signing)
- [Apple 公证指南](https://developer.apple.com/documentation/security/notarizing_macos_software_before_distribution)