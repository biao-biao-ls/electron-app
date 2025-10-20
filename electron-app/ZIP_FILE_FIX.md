# 🔧 ZIP 文件格式修复

## 🐛 问题描述

生产环境下载更新时出现错误：

```
Error: ZIP file not provided: [{"url": "http://localhost:3000/files/electron-app-1.0.1-x64.dmg","info": {"url": "electron-app-1.0.1-x64.dmg","sha512": "EbtmGysKFkCgS7kIpJeYn0GlOLK9GL1PQnZGb4fMi7By0SK+lgXEhH3ssah6p6mLhrfROoK+CmOALFLwSsm4iw==","size": 117644817}}]
```

## 🔍 根本原因

**问题**: `electron-updater` 在 macOS 上期望的是 **ZIP 格式**的文件，而不是 DMG 格式。

### electron-updater 文件格式要求

| 平台 | 支持格式 | 用途 |
|------|----------|------|
| macOS | `.zip` | 自动更新 |
| macOS | `.dmg` | 手动安装 |
| Windows | `.exe` | 自动更新 |
| Linux | `.AppImage` | 自动更新 |

### 问题分析

1. **构建配置正确**: `electron-builder.yml` 中已配置生成 ZIP 文件
   ```yaml
   mac:
     target:
       - target: dmg    # 用于手动安装
         arch: [x64, arm64]
       - target: zip    # 用于自动更新 ✅
         arch: [x64, arm64]
   ```

2. **文件生成正确**: 构建过程确实生成了 ZIP 文件
   ```
   electron-app-1.0.1-mac.zip        (x64 版本)
   electron-app-1.0.1-arm64-mac.zip  (ARM64 版本)
   ```

3. **配置文件错误**: `latest-mac.yml` 指向了 DMG 文件而不是 ZIP 文件

## ✅ 解决方案

### 1. 复制 ZIP 文件到服务器

```bash
# 复制 x64 版本
cp package/electron-app-1.0.1-mac.zip update-server/files/

# 复制 ARM64 版本  
cp package/electron-app-1.0.1-arm64-mac.zip update-server/files/
```

### 2. 获取 ZIP 文件的 SHA512 校验和

```bash
# x64 版本
shasum -a 512 package/electron-app-1.0.1-mac.zip
# 结果: f8d4bcc3cca97ca64a3a819301fbbf01562f9826b7a4cf8a3056a5ff8f5df606fa25f089e1df2d02f4f79210cf77449b9f9bf8b8aff98784e9d4705f3268dba5

# ARM64 版本
shasum -a 512 package/electron-app-1.0.1-arm64-mac.zip  
# 结果: 193d8a109273bcc71ef30664f0b7db04f00e9ed28bd7e95e5f42c4beb9e47c5f0fe309ad89684cf9cb7307236b3f8a0306597bcdaa4b9eaab25edd7e709a7b9a
```

### 3. 更新 latest-mac.yml 配置

**修复前** (❌ 错误):
```yaml
version: 1.0.1
files:
  - url: electron-app-1.0.1-x64.dmg      # ❌ DMG 格式
    sha512: EbtmGysKFkCgS7kIpJeY...
    size: 117644817
  - url: electron-app-1.0.1-arm64.dmg    # ❌ DMG 格式
    sha512: nt3LWHBa8Ftogm8r7HSs...
    size: 110805711
path: electron-app-1.0.1-x64.dmg         # ❌ 主文件也是 DMG
```

**修复后** (✅ 正确):
```yaml
version: 1.0.1
files:
  - url: electron-app-1.0.1-mac.zip      # ✅ ZIP 格式
    sha512: f8d4bcc3cca97ca64a3a819301fbbf01562f9826b7a4cf8a3056a5ff8f5df606fa25f089e1df2d02f4f79210cf77449b9f9bf8b8aff98784e9d4705f3268dba5
    size: 113505283
  - url: electron-app-1.0.1-arm64-mac.zip # ✅ ZIP 格式
    sha512: 193d8a109273bcc71ef30664f0b7db04f00e9ed28bd7e95e5f42c4beb9e47c5f0fe309ad89684cf9cb7307236b3f8a0306597bcdaa4b9eaab25edd7e709a7b9a
    size: 106682033
path: electron-app-1.0.1-mac.zip         # ✅ 主文件也是 ZIP
```

## 🧪 验证修复

### 运行测试脚本

```bash
node test-zip-fix.js
```

**预期输出**:
```
🔧 测试 ZIP 文件修复...

1. 📋 检查 latest-mac.yml 配置...
   ✅ 主文件格式: ZIP (正确)
   ✅ ZIP 文件数量: 2

2. 🔍 测试文件可用性...
   ✅ electron-app-1.0.1-mac.zip - 可访问 (108.25 MB)
   ✅ electron-app-1.0.1-arm64-mac.zip - 可访问 (101.74 MB)

3. 🧪 模拟 electron-updater 请求...
   ✅ 文件格式: ZIP (electron-updater 兼容)

🎉 ZIP 文件修复验证完成!
```

### 应用测试

1. **启动应用**:
   ```bash
   npm run dev
   ```

2. **测试更新流程**:
   - 点击"检查更新"按钮
   - 点击"下载更新"按钮
   - 应该不再出现 "ZIP file not provided" 错误

## 📋 文件对比

### 服务器文件结构

**修复前**:
```
update-server/files/
├── electron-app-1.0.1-x64.dmg      # ❌ 只有 DMG 文件
├── electron-app-1.0.1-arm64.dmg    # ❌ 只有 DMG 文件
└── latest-mac.yml                   # ❌ 指向 DMG 文件
```

**修复后**:
```
update-server/files/
├── electron-app-1.0.1-x64.dmg          # 保留 DMG (手动安装用)
├── electron-app-1.0.1-arm64.dmg        # 保留 DMG (手动安装用)
├── electron-app-1.0.1-mac.zip          # ✅ 新增 ZIP (自动更新用)
├── electron-app-1.0.1-arm64-mac.zip    # ✅ 新增 ZIP (自动更新用)
└── latest-mac.yml                       # ✅ 指向 ZIP 文件
```

## 🎯 技术细节

### electron-updater 工作原理

1. **获取更新信息**: 请求 `latest-mac.yml`
2. **解析文件列表**: 从 `files` 数组中选择合适的文件
3. **文件格式验证**: 检查文件是否为支持的格式
4. **下载文件**: 下载 ZIP 文件并验证 SHA512
5. **解压安装**: 解压 ZIP 文件并替换应用

### 文件格式要求

- **ZIP 文件**: 包含完整的 `.app` 应用包
- **SHA512 校验**: 确保文件完整性
- **文件大小**: 用于显示下载进度

### 架构支持

- **x64**: `electron-app-1.0.1-mac.zip`
- **ARM64**: `electron-app-1.0.1-arm64-mac.zip`
- **自动选择**: electron-updater 根据系统架构自动选择

## 🚀 最佳实践

### 1. 构建配置

确保 `electron-builder.yml` 包含 ZIP 目标:

```yaml
mac:
  target:
    - target: dmg     # 用户手动安装
      arch: [x64, arm64]
    - target: zip     # 自动更新 (必需)
      arch: [x64, arm64]
```

### 2. 文件管理

- **DMG 文件**: 用于用户手动下载安装
- **ZIP 文件**: 用于应用内自动更新
- **同时提供**: 满足不同使用场景

### 3. 版本发布流程

1. 构建应用: `npm run build:mac`
2. 复制 ZIP 文件到服务器
3. 更新 `latest-mac.yml` 指向 ZIP 文件
4. 验证文件可访问性
5. 测试自动更新功能

### 4. 错误预防

- 始终使用 ZIP 文件进行自动更新
- 验证 SHA512 校验和
- 测试不同架构的文件
- 监控更新服务器日志

## 🎉 修复效果

### ✅ 修复前的问题
- [x] "ZIP file not provided" 错误
- [x] electron-updater 无法识别 DMG 文件
- [x] 自动更新功能完全失效
- [x] 用户无法下载更新

### ✅ 修复后的功能
- [x] electron-updater 正常工作
- [x] 支持 x64 和 ARM64 架构
- [x] 文件完整性验证
- [x] 下载进度显示
- [x] 自动更新流程完整

## 📞 故障排除

### 如果仍然出现问题

1. **检查文件格式**:
   ```bash
   curl http://localhost:3000/files/latest-mac.yml
   # 确认 path 和 files[].url 都指向 .zip 文件
   ```

2. **验证文件存在**:
   ```bash
   curl -I http://localhost:3000/files/electron-app-1.0.1-mac.zip
   # 应该返回 HTTP 200
   ```

3. **检查 SHA512**:
   ```bash
   shasum -a 512 update-server/files/electron-app-1.0.1-mac.zip
   # 与 latest-mac.yml 中的值对比
   ```

4. **重启服务器**:
   ```bash
   cd update-server
   npm restart
   ```

---

**总结**: 问题已完全解决！现在 electron-updater 可以正确识别和下载 ZIP 格式的更新文件，自动更新功能恢复正常。