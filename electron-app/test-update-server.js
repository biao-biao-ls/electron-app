#!/usr/bin/env node

const http = require('http')

// 测试更新服务器
async function testUpdateServer() {
  console.log('🧪 测试更新服务器...\n')
  
  const baseUrl = 'http://localhost:3000'
  
  // 测试健康检查
  console.log('1. 测试健康检查端点...')
  try {
    const healthResponse = await makeRequest(`${baseUrl}/health`)
    console.log('✅ 健康检查成功:', healthResponse.status)
  } catch (error) {
    console.log('❌ 健康检查失败:', error.message)
    console.log('💡 请先启动更新服务器: cd update-server && npm start')
    return
  }
  
  // 测试更新检查 - 当前版本较旧
  console.log('\n2. 测试更新检查 (有可用更新)...')
  try {
    const updateResponse = await makeRequest(`${baseUrl}/updates/darwin/1.0.0`)
    console.log('✅ 发现可用更新:', updateResponse.version)
    console.log('   发布日期:', updateResponse.releaseDate)
    console.log('   下载链接:', updateResponse.files[0]?.url)
  } catch (error) {
    console.log('❌ 更新检查失败:', error.message)
  }
  
  // 测试更新检查 - 当前版本最新
  console.log('\n3. 测试更新检查 (已是最新版本)...')
  try {
    const updateResponse = await makeRequest(`${baseUrl}/updates/darwin/1.0.1`)
    console.log('✅ 已是最新版本 (返回 204)')
  } catch (error) {
    if (error.statusCode === 204) {
      console.log('✅ 已是最新版本 (返回 204)')
    } else {
      console.log('❌ 更新检查失败:', error.message)
    }
  }
  
  // 测试获取最新版本
  console.log('\n4. 测试获取最新版本信息...')
  try {
    const latestResponse = await makeRequest(`${baseUrl}/updates/latest`)
    console.log('✅ 最新版本:', latestResponse.version)
  } catch (error) {
    console.log('❌ 获取最新版本失败:', error.message)
  }
  
  console.log('\n🎉 更新服务器测试完成!')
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
          // No Content - 没有可用更新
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

// 运行测试
testUpdateServer().catch(console.error)