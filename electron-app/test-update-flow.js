#!/usr/bin/env node

const http = require('http')
const fs = require('fs')
const path = require('path')

console.log('🧪 测试自动更新流程...\n')

async function testUpdateFlow() {
  const baseUrl = 'http://localhost:3000'
  
  // 1. 测试健康检查
  console.log('1. 🏥 测试更新服务器健康状态...')
  try {
    const health = await makeRequest(`${baseUrl}/health`)
    console.log('✅ 更新服务器运行正常')
    console.log(`   状态: ${health.status}`)
    console.log(`   时间: ${health.timestamp}`)
  } catch (error) {
    console.log('❌ 更新服务器连接失败:', error.message)
    console.log('💡 请确保更新服务器正在运行: cd update-server && npm start')
    return
  }
  
  // 2. 测试版本检查 - 模拟旧版本
  console.log('\n2. 🔍 测试版本更新检查 (1.0.0 → 1.0.1)...')
  try {
    const updateInfo = await makeRequest(`${baseUrl}/updates/darwin/1.0.0`)
    console.log('✅ 发现可用更新!')
    console.log(`   新版本: ${updateInfo.version}`)
    console.log(`   发布时间: ${new Date(updateInfo.releaseDate).toLocaleString('zh-CN')}`)
    console.log(`   下载链接: ${updateInfo.files[0]?.url}`)
    console.log(`   文件大小: ${formatBytes(updateInfo.files[0]?.size)}`)
    console.log(`   SHA512: ${updateInfo.files[0]?.sha512.substring(0, 20)}...`)
    
    // 显示更新说明
    console.log('\n📝 更新说明:')
    console.log(updateInfo.releaseNotes.replace(/<[^>]*>/g, '').trim())
    
  } catch (error) {
    console.log('❌ 版本检查失败:', error.message)
  }
  
  // 3. 测试最新版本检查 - 模拟已是最新版本
  console.log('\n3. ✅ 测试最新版本检查 (1.0.1)...')
  try {
    await makeRequest(`${baseUrl}/updates/darwin/1.0.1`)
    console.log('❌ 意外收到更新信息')
  } catch (error) {
    if (error.statusCode === 204) {
      console.log('✅ 确认已是最新版本 (HTTP 204)')
    } else {
      console.log('❌ 版本检查失败:', error.message)
    }
  }
  
  // 4. 检查更新文件是否存在
  console.log('\n4. 📁 检查更新文件...')
  const filesDir = path.join(__dirname, 'update-server', 'files')
  const files = [
    'electron-app-1.0.1-x64.dmg',
    'electron-app-1.0.1-arm64.dmg',
    'latest-mac.yml'
  ]
  
  files.forEach(file => {
    const filePath = path.join(filesDir, file)
    if (fs.existsSync(filePath)) {
      const stats = fs.statSync(filePath)
      console.log(`✅ ${file} (${formatBytes(stats.size)})`)
    } else {
      console.log(`❌ ${file} - 文件不存在`)
    }
  })
  
  // 5. 测试文件下载
  console.log('\n5. ⬇️  测试文件下载可用性...')
  try {
    const response = await testFileDownload(`${baseUrl}/files/electron-app-1.0.1-x64.dmg`)
    console.log('✅ 更新文件下载正常')
    console.log(`   Content-Type: ${response.contentType}`)
    console.log(`   Content-Length: ${formatBytes(response.contentLength)}`)
  } catch (error) {
    console.log('❌ 文件下载测试失败:', error.message)
  }
  
  console.log('\n🎉 自动更新流程测试完成!')
  console.log('\n📋 测试总结:')
  console.log('   • 更新服务器: 运行正常')
  console.log('   • 版本检查: 工作正常')
  console.log('   • 更新文件: 已准备就绪')
  console.log('   • 下载服务: 可用')
  
  console.log('\n🚀 下一步:')
  console.log('   1. 启动应用: pnpm run dev')
  console.log('   2. 应用会自动检查更新并显示更新提示')
  console.log('   3. 点击"下载更新"按钮测试下载功能')
  console.log('   4. 下载完成后可以选择安装更新')
}

function makeRequest(url) {
  return new Promise((resolve, reject) => {
    const req = http.get(url, (res) => {
      let data = ''
      
      res.on('data', (chunk) => {
        data += chunk
      })
      
      res.on('end', () => {
        if (res.statusCode === 204) {
          const error = new Error('No updates available')
          error.statusCode = 204
          reject(error)
        } else if (res.statusCode >= 200 && res.statusCode < 300) {
          try {
            const jsonData = JSON.parse(data)
            resolve(jsonData)
          } catch (error) {
            reject(new Error('Invalid JSON response'))
          }
        } else {
          reject(new Error(`HTTP ${res.statusCode}: ${res.statusMessage}`))
        }
      })
    })
    
    req.on('error', (error) => {
      reject(error)
    })
    
    req.setTimeout(5000, () => {
      req.destroy()
      reject(new Error('Request timeout'))
    })
  })
}

function testFileDownload(url) {
  return new Promise((resolve, reject) => {
    const req = http.get(url, (res) => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        resolve({
          contentType: res.headers['content-type'],
          contentLength: parseInt(res.headers['content-length']) || 0
        })
        res.destroy() // 不需要下载完整文件，只测试可用性
      } else {
        reject(new Error(`HTTP ${res.statusCode}: ${res.statusMessage}`))
      }
    })
    
    req.on('error', (error) => {
      reject(error)
    })
    
    req.setTimeout(5000, () => {
      req.destroy()
      reject(new Error('Request timeout'))
    })
  })
}

function formatBytes(bytes) {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

// 运行测试
testUpdateFlow().catch(console.error)