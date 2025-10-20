# Electron-Builder 配置迁移总结

## 迁移完成情况

✅ **成功将 desktop-app 的 electron-builder 配置迁移到 electron-app**

## 主要迁移内容

### 1. 应用基本信息
- **应用名称**: JLCONE
- **应用ID**: com.jlcpcb.www  
- **版权信息**: Jialichuang(Hong Kong) co., Limited
- **版本**: 1.0.13

### 2. 构建配置
- **输出目录**: package
- **构建资源目录**: build
- **图标文件**: 已从 desktop-app/assets 复制相应图标

### 3. 发布配置
迁移了三个发布源：
- Windows: https://test-static.jlcpcb.com/app_version/package/windows
- macOS Intel: https://test-static.jlcpcb.com/app_version/package/mac/intel  
- macOS ARM: https://test-static.jlcpcb.com/app_version/package/mac/arm

### 4. 平台配置

#### Windows
- 目标格式: NSIS 安装包
- 支持架构: x64, ia32
- 安装选项: 允许用户选择安装目录、创建桌面快捷方式

#### macOS  
- 目标格式: ZIP 压缩包
- 支持架构: x64
- 代码签名: 已配置但未启用公证
- 权限文件: build/entitlements.mac.plist

#### Linux
- 目标格式: ZIP 压缩包
- 支持架构: x64

### 5. 依赖项迁移
添加了 desktop-app 中的核心依赖：
- crypto-js: 加密功能
- electron-store: 数据存储
- electron-updater: 自动更新
- getmac: 获取MAC地址
- log4js: 日志记录
- systeminformation: 系统信息
- uuid: UUID生成
- ws: WebSocket通信

### 6. 构建脚本
添加了完整的构建脚本：
```json
{
  "build:win32": "npm run build && electron-builder --win --ia32",
  "build:win64": "npm run build && electron-builder --win --x64", 
  "build:mac": "npm run build && electron-builder --mac",
  "build:mac-arm64": "npm run build && electron-builder --mac --arm64",
  "build:linux": "npm run build && electron-builder --linux",
  "package:win32": "electron-builder --win --ia32",
  "package:win64": "electron-builder --win --x64",
  "package:mac": "electron-builder --mac",
  "package:mac-arm64": "electron-builder --mac --arm64",
  "package:linux": "electron-builder --linux"
}
```

## 验证结果

✅ **配置文件解析**: electron-builder.yml 语法正确  
✅ **依赖安装**: 所有依赖项安装成功  
✅ **项目构建**: npm run build 执行成功  
✅ **应用打包**: npm run build:unpack 执行成功  

## 使用方法

### 开发模式
```bash
npm run dev
```

### 构建项目
```bash
npm run build
```

### 打包应用
```bash
# 打包当前平台
npm run build:unpack

# 打包 Windows
npm run build:win64

# 打包 macOS  
npm run build:mac

# 打包 Linux
npm run build:linux
```

## 注意事项

1. **图标文件**: 已从 desktop-app 复制，如需更新请替换 build/ 目录下的图标文件
2. **代码签名**: macOS 构建需要有效的开发者证书
3. **自动更新**: 发布服务器地址已配置，需确保服务器可访问
4. **依赖版本**: 部分依赖版本较旧，建议根据需要升级

## 文件结构

```
electron-app/
├── build/                    # 构建资源
│   ├── icon.ico             # Windows 图标
│   ├── icon.icns            # macOS 图标  
│   ├── icon.png             # Linux 图标
│   └── entitlements.mac.plist # macOS 权限
├── electron-builder.yml     # 构建配置
├── package.json             # 项目配置
└── test-build-config.js     # 配置测试脚本
```

迁移完成！🎉