#!/bin/bash

# 快速构建脚本 - 仅构建当前平台
# 类似 desktop-app 的 quick-build 功能

set -e

echo "⚡ 快速构建 - 当前平台"

# 检测当前平台
OS=$(uname -s)
ARCH=$(uname -m)

echo "🖥️  检测到平台: $OS ($ARCH)"

# 构建应用代码
echo "🔨 构建应用代码..."
pnpm run build

# 根据平台选择构建目标
case $OS in
  "Darwin")
    echo "🍎 构建 macOS 版本..."
    if [[ $ARCH == "arm64" ]]; then
      echo "💻 检测到 Apple Silicon，构建 ARM64 版本..."
      pnpm run package:mac-arm64
    else
      echo "🖥️  检测到 Intel Mac，构建 x64 版本..."
      pnpm run package:mac-intel
    fi
    ;;
  "Linux")
    echo "🐧 构建 Linux 版本..."
    pnpm run package:linux
    ;;
  "MINGW"*|"CYGWIN"*|"MSYS"*)
    echo "🪟 构建 Windows 版本..."
    pnpm run package:win64
    ;;
  *)
    echo "❌ 不支持的平台: $OS"
    exit 1
    ;;
esac

echo "✅ 快速构建完成!"
echo "📦 构建文件位于: package/"

# 显示构建结果
if [ -d "package" ]; then
  echo ""
  echo "📋 构建文件:"
  ls -la package/ | grep -E '\.(dmg|exe|AppImage|deb|rpm|zip)$' || echo "未找到安装包文件"
fi