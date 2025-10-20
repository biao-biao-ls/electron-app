# 应用图标说明

为了完整的构建体验，请在此目录放置以下图标文件：

## 必需的图标文件

### macOS
- `icon.icns` - macOS 应用图标 (512x512 像素)
  - 用于 .app 文件和 DMG 安装包

### Windows  
- `icon.ico` - Windows 应用图标 (256x256 像素)
  - 用于 .exe 文件和安装程序

### Linux
- `icon.png` - Linux 应用图标 (512x512 像素)
  - 用于 AppImage、deb、rpm 包

## 图标生成工具

### 在线工具
- [ICO Convert](https://icoconvert.com/) - 生成 .ico 文件
- [ICNS Generator](https://iconverticons.com/online/) - 生成 .icns 文件

### 命令行工具
```bash
# 安装 imagemagick
brew install imagemagick

# 从 PNG 生成 ICO
convert icon.png -resize 256x256 icon.ico

# 从 PNG 生成 ICNS (需要 iconutil)
mkdir icon.iconset
sips -z 16 16 icon.png --out icon.iconset/icon_16x16.png
sips -z 32 32 icon.png --out icon.iconset/icon_16x16@2x.png
sips -z 32 32 icon.png --out icon.iconset/icon_32x32.png
sips -z 64 64 icon.png --out icon.iconset/icon_32x32@2x.png
sips -z 128 128 icon.png --out icon.iconset/icon_128x128.png
sips -z 256 256 icon.png --out icon.iconset/icon_128x128@2x.png
sips -z 256 256 icon.png --out icon.iconset/icon_256x256.png
sips -z 512 512 icon.png --out icon.iconset/icon_256x256@2x.png
sips -z 512 512 icon.png --out icon.iconset/icon_512x512.png
sips -z 1024 1024 icon.png --out icon.iconset/icon_512x512@2x.png
iconutil -c icns icon.iconset
```

## 临时解决方案

如果暂时没有自定义图标，构建过程会使用 Electron 默认图标。

要添加图标，只需将对应的图标文件放在此目录即可。