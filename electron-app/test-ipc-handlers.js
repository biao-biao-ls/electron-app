#!/usr/bin/env node

const { spawn } = require('child_process')
const path = require('path')

console.log('🧪 测试 IPC 处理器注册修复...\n')

async function testIpcHandlers() {
  console.log('📋 修复说明:')
  console.log('   • 将 AppUpdater 初始化提前到窗口创建时')
  console.log('   • 添加了重复注册检查机制')
  console.log('   • 增加了调试日志输出')
  console.log('   • 确保 IPC 处理器在渲染进程加载前注册')
  
  console.log('\n🔧 修复内容:')
  console.log('   1. 时序修复: AppUpdater 在 createWindow() 中立即初始化')
  console.log('   2. 重复注册防护: removeHandler() 清理旧处理器')
  console.log('   3. 调试增强: 添加日志确认处理器调用')
  
  console.log('\n🚀 启动应用进行测试...')
  console.log('📝 测试步骤:')
  console.log('   1. 应用启动时应该看到 "IPC 处理器已注册完成"')
  console.log('   2. UpdateManager 组件应该能正常获取版本')
  console.log('   3. 不应该再出现 "No handler registered" 错误')
  console.log('   4. 检查更新功能应该正常工作')
  
  console.log('\n⚠️  如果仍有问题，请检查:')
  console.log('   • 控制台是否显示 "IPC 处理器已注册完成"')
  console.log('   • 是否有 "get-app-version 被调用" 日志')
  console.log('   • 主进程和渲染进程的加载顺序')
  
  console.log('\n🎯 预期结果:')
  console.log('   ✅ 应用正常启动')
  console.log('   ✅ 版本信息正确显示')
  console.log('   ✅ 更新检查功能正常')
  console.log('   ✅ 无 IPC 处理器错误')
  
  console.log('\n按 Ctrl+C 停止测试')
  
  // 启动应用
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
    
    if (code === 0) {
      console.log('✅ 应用正常退出')
    } else {
      console.log('⚠️  应用异常退出，请检查错误日志')
    }
  })
}

// 运行测试
testIpcHandlers().catch(console.error)