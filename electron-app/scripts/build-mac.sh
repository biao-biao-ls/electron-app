#!/bin/bash

# macOS 构建脚本
# 使用方法: ./scripts/build-mac.sh [intel|arm64|universal]

set -e

echo "🍎 开始构建 macOS 应用..."

# 获取架构参数，默认为 intel
ARCH=${1:-intel}

# 清理之前的构建
echo "🧹 清理之前的构建文件..."
rm -rf package/

# 构建应用
echo "🔨 构建应用代码..."
pnpm run build

# 根据架构参数选择构建目标
case $ARCH in
  "intel"|"x64")
    echo "🖥️  构建 Intel (x64) 版本..."
    pnpm run package:mac-intel
    ;;
  "arm64"|"apple-silicon")
    echo "💻 构建 Apple Silicon (ARM64) 版本..."
    pnpm run package:mac-arm64
    ;;
  "universal"|"both")
    echo "🌐 构建通用 (Universal) 版本..."
    pnpm run package:mac-universal
    ;;
  *)
    echo "❌ 未知架构: $ARCH"
    echo "支持的架构: intel, arm64, universal"
    exit 1
    ;;
esac

echo "✅ macOS 构建完成!"
echo "📦 构建文件位于: package/"

# 显示构建结果
if [ -d "package" ]; then
  echo ""
  echo "📋 构建文件列表:"
  ls -la package/
fi