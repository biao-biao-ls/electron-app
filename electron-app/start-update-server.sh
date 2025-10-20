#!/bin/bash

echo "🚀 启动 Electron 自动更新服务器..."

# 检查是否在正确的目录
if [ ! -d "update-server" ]; then
    echo "❌ 错误: 请在 electron-app 目录下运行此脚本"
    exit 1
fi

# 进入更新服务器目录
cd update-server

# 检查是否已安装依赖
if [ ! -d "node_modules" ]; then
    echo "📦 安装更新服务器依赖..."
    npm install
fi

# 启动服务器
echo "🌐 启动更新服务器在 http://localhost:3000"
echo "💡 按 Ctrl+C 停止服务器"
echo ""

npm start