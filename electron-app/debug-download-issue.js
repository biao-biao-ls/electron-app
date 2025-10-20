#!/usr/bin/env node

const { autoUpdater } = require('electron-updater')
const { app } = require('electron')

console.log('🔍 调试生产环境下载更新失败问题...\n')

// 模拟生产环境
process.env.NODE_ENV = 'production'

async function debugDownloadIssue() {
  try {
    console.log('1. 📋 环境信息:')
    console.log(`   Node 环境: ${process.env.NODE_ENV}`)
    console.log(`   Electron 版本: ${process.versions.electron}`)
    console.log(`   应用版本: ${app ? app.getVersion() : '1.0.0'}`)
    
    console.log('\n2. 🔧 配置 electron-updater...')
    
    // 配置更新服务器
    autoUpdater.setFeedURL({
      provider: 'generic',
      url: 'http://localhost:3000/files',
      channel: 'latest'
    })
    
    console.log('   ✅ 更新服务器已配置: http://localhost:3000/files')
    
    // 禁用自动下载
    autoUpdater.autoDownload = false
    console.log('   ✅ 自动下载已禁用')
    
    console.log('\n3. 🔍 检查更新...')
    
    // 设置事件监听器
    autoUpdater.on('checking-for-update', () => {
      console.log('   📡 正在检查更新...')
    })
    
    autoUpdater.on('update-available', (info) => {
      console.log('   ✅ 发现可用更新:')
      console.log(`      版本: ${info.version}`)
      console.log(`      发布日期: ${info.releaseDate}`)
      console.log(`      文件数量: ${info.files ? info.files.length : 0}`)
      
      if (info.files && info.files.length > 0) {
        console.log('      文件信息:')
        info.files.forEach((file, index) => {
          console.log(`        ${index + 1}. ${file.url}`)
          console.log(`           大小: ${formatBytes(file.size)}`)
          console.log(`           SHA512: ${file.sha512.substring(0, 20)}...`)
        })
      }
      
      // 尝试下载更新
      console.log('\n4. ⬇️ 开始下载更新...')
      downloadUpdate()
    })
    
    autoUpdater.on('update-not-available', (info) => {
      console.log('   ℹ️ 当前已是最新版本')
      console.log(`      当前版本: ${info.version}`)
    })
    
    autoUpdater.on('download-progress', (progressObj) => {
      const percent = Math.round(progressObj.percent)
      const transferred = formatBytes(progressObj.transferred)
      const total = formatBytes(progressObj.total)
      const speed = formatBytes(progressObj.bytesPerSecond)
      
      console.log(`   📥 下载进度: ${percent}% (${transferred}/${total}) - ${speed}/s`)
    })
    
    autoUpdater.on('update-downloaded', (info) => {
      console.log('   ✅ 更新下载完成!')
      console.log(`      版本: ${info.version}`)
      console.log('   🎉 下载成功，可以安装更新')
      process.exit(0)
    })
    
    autoUpdater.on('error', (error) => {
      console.log('   ❌ 更新错误:')
      console.log(`      错误类型: ${error.name}`)
      console.log(`      错误消息: ${error.message}`)
      console.log(`      错误堆栈: ${error.stack}`)
      
      // 分析常见错误
      if (error.message.includes('net::ERR_FAILED')) {
        console.log('\n🔍 错误分析: 网络连接失败')
        console.log('   可能原因:')
        console.log('   1. 更新服务器未启动')
        console.log('   2. URL 配置错误')
        console.log('   3. 文件不存在或无法访问')
      } else if (error.message.includes('ENOTFOUND')) {
        console.log('\n🔍 错误分析: DNS 解析失败')
        console.log('   可能原因:')
        console.log('   1. 服务器地址错误')
        console.log('   2. 网络连接问题')
      } else if (error.message.includes('ECONNREFUSED')) {
        console.log('\n🔍 错误分析: 连接被拒绝')
        console.log('   可能原因:')
        console.log('   1. 更新服务器未启动')
        console.log('   2. 端口被占用或防火墙阻止')
      }
      
      process.exit(1)
    })
    
    // 开始检查更新
    const result = await autoUpdater.checkForUpdates()
    console.log('   📋 检查更新结果:', result ? '成功' : '失败')
    
  } catch (error) {
    console.log('❌ 调试过程中发生错误:', error.message)
    console.log('   错误详情:', error)
    process.exit(1)
  }
}

async function downloadUpdate() {
  try {
    console.log('   🚀 调用 autoUpdater.downloadUpdate()...')
    const result = await autoUpdater.downloadUpdate()
    console.log('   ✅ downloadUpdate() 调用成功')
    console.log('   📋 返回结果:', result)
  } catch (error) {
    console.log('   ❌ downloadUpdate() 失败:')
    console.log(`      错误: ${error.message}`)
    
    // 详细错误分析
    console.log('\n🔍 下载失败详细分析:')
    console.log(`   错误类型: ${error.constructor.name}`)
    console.log(`   错误代码: ${error.code || '无'}`)
    console.log(`   HTTP 状态: ${error.statusCode || '无'}`)
    
    if (error.message.includes('net::ERR_FAILED')) {
      console.log('\n💡 建议解决方案:')
      console.log('   1. 检查更新服务器是否正在运行')
      console.log('   2. 验证文件 URL 是否正确')
      console.log('   3. 检查文件是否存在且可访问')
      console.log('   4. 验证网络连接')
    }
    
    process.exit(1)
  }
}

function formatBytes(bytes) {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

// 运行调试
debugDownloadIssue().catch(console.error)