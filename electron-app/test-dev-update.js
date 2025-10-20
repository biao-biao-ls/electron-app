#!/usr/bin/env node

const { spawn } = require('child_process')
const path = require('path')

console.log('🧪 测试开发环境自动更新功能...\n')

// 检查更新服务器是否运行
async function checkUpdateServer() {
  try {
    const response = await fetch('http://localhost:3000/health')
    if (response.ok) {
      console.log('✅ 更新服务器运行正常')
      return true
    }
  } catch (error) {
    console.log('❌ 更新服务器未运行')
    console.log('💡 请先启动更新服务器: cd update-server && npm start')
    return false
  }
}

// 启动 Electron 应用进行测试
function startElectronApp() {
  console.log('🚀 启动 Electron 应用进行测试...')
  console.log('📋 测试步骤:')
  console.log('   1. 应用启动后会自动检查更新')
  console.log('   2. 应该显示从 1.0.0 到 1.0.1 的更新提示')
  console.log('   3. 点击"下载更新"测试下载功能')
  console.log('   4. 观察下载进度和完成提示')
  console.log('   5. 按 Ctrl+C 停止测试\n')

  const electronProcess = spawn('pnpm', ['run', 'dev'], {
    cwd: path.join(__dirname),
    stdio: 'inherit',
    shell: true
  })

  // 处理进程退出
  process.on('SIGINT', () => {
    console.log('\n🛑 停止测试...')
    electronProcess.kill('SIGTERM')
    process.exit(0)
  })

  electronProcess.on('error', (error) => {
    console.error('❌ 启动应用失败:', error)
  })

  electronProcess.on('exit', (code) => {
    console.log(`\n📊 应用退出，代码: ${code}`)
  })
}

// 主测试流程
async function main() {
  const serverRunning = await checkUpdateServer()
  
  if (!serverRunning) {
    console.log('\n🔧 请按以下步骤操作:')
    console.log('   1. 打开新终端窗口')
    console.log('   2. cd electron-app/update-server')
    console.log('   3. npm start')
    console.log('   4. 然后重新运行此测试脚本')
    return
  }

  console.log('\n🎯 开始测试开发环境自动更新...')
  startElectronApp()
}

main().catch(console.error)