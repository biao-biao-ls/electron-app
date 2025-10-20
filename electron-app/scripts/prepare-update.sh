#!/bin/bash

# 准备更新文件脚本
# 用法: ./scripts/prepare-update.sh [版本号]

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 获取版本号
VERSION=${1:-$(node -p "require('./package.json').version")}

echo -e "${BLUE}🚀 准备更新文件 v${VERSION}${NC}\n"

# 检查必要的文件是否存在
echo -e "${YELLOW}1. 检查构建文件...${NC}"

PACKAGE_DIR="package"
UPDATE_SERVER_DIR="update-server/files"

# 检查 ZIP 文件
ZIP_X64="${PACKAGE_DIR}/electron-app-${VERSION}-mac.zip"
ZIP_ARM64="${PACKAGE_DIR}/electron-app-${VERSION}-arm64-mac.zip"

if [ ! -f "$ZIP_X64" ]; then
    echo -e "${RED}❌ 未找到 x64 ZIP 文件: $ZIP_X64${NC}"
    echo -e "${YELLOW}请先运行: npm run build:mac${NC}"
    exit 1
fi

if [ ! -f "$ZIP_ARM64" ]; then
    echo -e "${RED}❌ 未找到 ARM64 ZIP 文件: $ZIP_ARM64${NC}"
    echo -e "${YELLOW}请先运行: npm run build:mac${NC}"
    exit 1
fi

echo -e "${GREEN}✅ 找到所有必需的 ZIP 文件${NC}"

# 创建更新服务器目录
mkdir -p "$UPDATE_SERVER_DIR"

# 复制 ZIP 文件
echo -e "${YELLOW}2. 复制 ZIP 文件到更新服务器...${NC}"

cp "$ZIP_X64" "$UPDATE_SERVER_DIR/"
cp "$ZIP_ARM64" "$UPDATE_SERVER_DIR/"

echo -e "${GREEN}✅ ZIP 文件复制完成${NC}"

# 计算 SHA512
echo -e "${YELLOW}3. 计算文件校验和...${NC}"

SHA512_X64=$(shasum -a 512 "$ZIP_X64" | cut -d' ' -f1)
SHA512_ARM64=$(shasum -a 512 "$ZIP_ARM64" | cut -d' ' -f1)

SIZE_X64=$(stat -f%z "$ZIP_X64" 2>/dev/null || stat -c%s "$ZIP_X64")
SIZE_ARM64=$(stat -f%z "$ZIP_ARM64" 2>/dev/null || stat -c%s "$ZIP_ARM64")

echo -e "${GREEN}✅ 校验和计算完成${NC}"
echo "   x64 SHA512: ${SHA512_X64:0:20}..."
echo "   ARM64 SHA512: ${SHA512_ARM64:0:20}..."

# 生成 latest-mac.yml
echo -e "${YELLOW}4. 生成 latest-mac.yml...${NC}"

LATEST_MAC_YML="${UPDATE_SERVER_DIR}/latest-mac.yml"
RELEASE_DATE=$(date -u +"%Y-%m-%dT%H:%M:%S.%3NZ")

cat > "$LATEST_MAC_YML" << EOF
version: ${VERSION}
files:
  - url: electron-app-${VERSION}-mac.zip
    sha512: ${SHA512_X64}
    size: ${SIZE_X64}
  - url: electron-app-${VERSION}-arm64-mac.zip
    sha512: ${SHA512_ARM64}
    size: ${SIZE_ARM64}
path: electron-app-${VERSION}-mac.zip
sha512: ${SHA512_X64}
releaseDate: '${RELEASE_DATE}'
EOF

echo -e "${GREEN}✅ latest-mac.yml 生成完成${NC}"

# 显示文件信息
echo -e "${YELLOW}5. 文件信息总结:${NC}"

format_bytes() {
    local bytes=$1
    if [ $bytes -lt 1024 ]; then
        echo "${bytes} B"
    elif [ $bytes -lt 1048576 ]; then
        echo "$(( bytes / 1024 )) KB"
    elif [ $bytes -lt 1073741824 ]; then
        echo "$(( bytes / 1048576 )) MB"
    else
        echo "$(( bytes / 1073741824 )) GB"
    fi
}

echo "   版本: ${VERSION}"
echo "   x64 文件: electron-app-${VERSION}-mac.zip ($(format_bytes $SIZE_X64))"
echo "   ARM64 文件: electron-app-${VERSION}-arm64-mac.zip ($(format_bytes $SIZE_ARM64))"
echo "   发布时间: ${RELEASE_DATE}"

# 验证文件
echo -e "${YELLOW}6. 验证更新文件...${NC}"

# 检查文件是否可读
if [ -r "${UPDATE_SERVER_DIR}/electron-app-${VERSION}-mac.zip" ] && \
   [ -r "${UPDATE_SERVER_DIR}/electron-app-${VERSION}-arm64-mac.zip" ] && \
   [ -r "$LATEST_MAC_YML" ]; then
    echo -e "${GREEN}✅ 所有文件验证通过${NC}"
else
    echo -e "${RED}❌ 文件验证失败${NC}"
    exit 1
fi

# 显示下一步操作
echo -e "\n${BLUE}🎉 更新文件准备完成！${NC}"
echo -e "${YELLOW}下一步操作:${NC}"
echo "1. 启动更新服务器:"
echo "   cd update-server && npm start"
echo ""
echo "2. 测试更新功能:"
echo "   node test-zip-fix.js"
echo ""
echo "3. 启动应用测试:"
echo "   npm run dev"
echo ""
echo "4. 验证更新流程:"
echo "   - 点击'检查更新'"
echo "   - 点击'下载更新'"
echo "   - 确认没有 'ZIP file not provided' 错误"

# 可选：自动启动测试
read -p "是否立即运行验证测试？(y/N): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo -e "${BLUE}运行验证测试...${NC}"
    node test-zip-fix.js
fi

echo -e "\n${GREEN}✨ 脚本执行完成！${NC}"