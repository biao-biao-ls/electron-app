#!/usr/bin/env node

const http = require('http')

console.log('🧪 测试开发环境网络错误修复...\n')

async function testDevEnvironmentFix() {
  const baseUrl = 'http://localhost:3000'
  
  // 1. 测试更新服务器健康状态
  console.log('1. 🏥 测试更新服务器状态...')
  try {
    const health = await makeRequest(`${baseUrl}/health`)
    console.log('✅ 更新服务器运行正常')
    console.log(`   状态: ${health.status}`)
  } catch (error) {
    console.log('❌ 更新服务器连接失败:', error.message)
    console.log('💡 请先启动更新服务器: cd update-server && npm start')
    return false
  }
  
  // 2. 测试自定义更新检查端点
  console.log('\n2. 🔍 测试自定义更新检查端点...')
  try {
    const updateResponse = await makeRequest(`${baseUrl}/updates/darwin/1.0.0`)
    console.log('✅ 自定义更新检查正常')
    console.log(`   发现更新版本: ${updateResponse.version}`)
    console.log(`   下载链接: ${updateResponse.files[0]?.url}`)
  } catch (error) {
    console.log('❌ 自定义更新检查失败:', error.message)
    return false
  }
  
  // 3. 测试 latest-mac.yml 端点（用于生产环境）
  console.log('\n3. 📄 测试 latest-mac.yml 端点...')
  try {
    const yamlResponse = await makeRequest(`${baseUrl}/updates/latest-mac.yml`, 'text')
    console.log('✅ latest-mac.yml 端点正常')
    const versionMatch = yamlResponse.match(/version:\s*(.+)/)
    if (versionMatch) {
      console.log(`   YAML 版本: ${versionMatch[1]}`)
    }
  } catch (error) {
    console.log('❌ latest-mac.yml 端点失败:', error.message)
    return false
  }
  
  // 4. 测试文件下载可用性
  console.log('\n4. 📁 测试更新文件下载...')
  const testFiles = ['electron-app-1.0.1-x64.dmg', 'electron-app-1.0.1-arm64.dmg']
  
  for (const file of testFiles) {
    try {
      const fileResponse = await testFileAccess(`${baseUrl}/files/${file}`)
      console.log(`✅ ${file} - 可下载 (${formatBytes(fileResponse.contentLength)})`)
    } catch (error) {
      console.log(`❌ ${file} - 下载失败: ${error.message}`)
    }
  }
  
  console.log('\n🎉 开发环境网络错误修复测试完成!')
  console.log('\n📋 修复说明:')
  console.log('   • 开发环境现在使用自定义更新检查逻辑')
  console.log('   • 避免了 electron-updater 的网络请求问题')
  console.log('   • 保持了与生产环境的兼容性')
  console.log('   • 提供了完整的更新体验')
  
  console.log('\n🚀 现在可以启动应用测试:')
  console.log('   pnpm run dev')
  console.log('   点击"检查更新"按钮应该不会再出现网络错误')
  
  return true
}

function makeRequest(url, responseType = 'json') {
  return new Promise((resolve, reject) => {
    const req = http.get(url, (res) => {
      let data = ''
      
      res.on('data', (chunk) => {
        data += chunk
      })
      
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          try {
            if (responseType === 'json') {
              const jsonData = JSON.parse(data)
              resolve(jsonData)
            } else {
              resolve(data)
            }
          } catch (error) {
            reject(new Error('Invalid response format'))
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

function testFileAccess(url) {
  return new Promise((resolve, reject) => {
    const req = http.get(url, (res) => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        resolve({
          contentType: res.headers['content-type'],
          contentLength: parseInt(res.headers['content-length']) || 0
        })
        res.destroy()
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
testDevEnvironmentFix().catch(console.error)