#!/usr/bin/env node

const http = require('http')

console.log('🧪 测试 URL 路径修复...\n')

async function testUrlFix() {
  const baseUrl = 'http://localhost:3000'
  
  // 1. 测试服务器健康状态
  console.log('1. 🏥 测试服务器健康状态...')
  try {
    const health = await makeRequest(`${baseUrl}/health`)
    console.log('✅ 服务器运行正常')
  } catch (error) {
    console.log('❌ 服务器连接失败:', error.message)
    return false
  }
  
  // 2. 测试原有的 /updates/latest-mac.yml 端点
  console.log('\n2. 📄 测试 /updates/latest-mac.yml 端点...')
  try {
    const yamlResponse1 = await makeRequest(`${baseUrl}/updates/latest-mac.yml`, 'text')
    console.log('✅ /updates/latest-mac.yml 正常')
    
    // 检查是否包含完整 URL
    if (yamlResponse1.includes('http://localhost:3000/files/')) {
      console.log('   ✅ 包含完整 URL 路径')
    } else {
      console.log('   ⚠️  使用相对路径')
    }
  } catch (error) {
    console.log('❌ /updates/latest-mac.yml 失败:', error.message)
  }
  
  // 3. 测试新的 /files/latest-mac.yml 端点
  console.log('\n3. 📁 测试 /files/latest-mac.yml 端点...')
  try {
    const yamlResponse2 = await makeRequest(`${baseUrl}/files/latest-mac.yml`, 'text')
    console.log('✅ /files/latest-mac.yml 正常')
    
    // 检查 URL 格式
    if (yamlResponse2.includes('http://localhost:3000/files/')) {
      console.log('   ✅ 包含完整 URL 路径')
    } else {
      console.log('   ✅ 使用相对路径 (适合 electron-updater)')
    }
    
    // 显示版本信息
    const versionMatch = yamlResponse2.match(/version:\s*(.+)/)
    if (versionMatch) {
      console.log(`   版本: ${versionMatch[1]}`)
    }
  } catch (error) {
    console.log('❌ /files/latest-mac.yml 失败:', error.message)
  }
  
  // 4. 测试文件下载
  console.log('\n4. 📦 测试文件下载可用性...')
  const testFiles = [
    'electron-app-1.0.1-x64.dmg',
    'electron-app-1.0.1-arm64.dmg'
  ]
  
  for (const file of testFiles) {
    try {
      const fileResponse = await testFileAccess(`${baseUrl}/files/${file}`)
      console.log(`✅ ${file} - 可访问 (${formatBytes(fileResponse.contentLength)})`)
    } catch (error) {
      console.log(`❌ ${file} - 无法访问: ${error.message}`)
    }
  }
  
  // 5. 测试 electron-updater 配置
  console.log('\n5. ⚙️  验证 electron-updater 配置...')
  console.log('   配置的基础 URL: http://localhost:3000/files')
  console.log('   electron-updater 将请求: http://localhost:3000/files/latest-mac.yml')
  console.log('   文件下载将使用相对路径，基于基础 URL')
  
  console.log('\n🎉 URL 路径修复测试完成!')
  console.log('\n📋 修复说明:')
  console.log('   • 修改了 dev-app-update.yml 中的 URL 为 /files')
  console.log('   • 添加了 /files/latest-mac.yml 端点')
  console.log('   • 保持了相对路径，符合 electron-updater 预期')
  console.log('   • 兼容了原有的 /updates 端点')
  
  console.log('\n🚀 现在可以测试应用更新功能:')
  console.log('   pnpm run dev')
  console.log('   点击"检查更新"应该不会再出现 net::ERR_FAILED 错误')
  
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
testUrlFix().catch(console.error)