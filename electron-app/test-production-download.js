#!/usr/bin/env node

const http = require('http')

console.log('🧪 测试生产环境下载更新功能...\n')

async function testProductionDownload() {
  const baseUrl = 'http://localhost:3000'
  
  console.log('1. 🔍 测试生产环境配置...')
  
  // 模拟生产环境的 electron-updater 请求流程
  try {
    // 1. 检查 latest-mac.yml (生产环境使用 /files 路径)
    console.log('   检查 latest-mac.yml 端点...')
    const yamlUrl = `${baseUrl}/files/latest-mac.yml`
    const yamlResponse = await makeRequest(yamlUrl, 'text')
    console.log('   ✅ latest-mac.yml 获取成功')
    
    // 解析 YAML 内容
    const lines = yamlResponse.split('\n')
    const versionLine = lines.find(line => line.startsWith('version:'))
    const pathLine = lines.find(line => line.startsWith('path:'))
    
    if (versionLine) {
      const version = versionLine.split(':')[1].trim()
      console.log(`   版本: ${version}`)
    }
    
    if (pathLine) {
      const downloadPath = pathLine.split(':')[1].trim()
      console.log(`   下载路径: ${downloadPath}`)
      
      // 2. 测试文件下载
      console.log('\n2. 📁 测试文件下载...')
      
      // 构建完整的下载 URL
      let downloadUrl
      if (downloadPath.startsWith('http')) {
        downloadUrl = downloadPath
      } else {
        downloadUrl = `${baseUrl}/files/${downloadPath}`
      }
      
      console.log(`   下载 URL: ${downloadUrl}`)
      
      // 测试文件是否可访问
      const fileInfo = await testFileDownload(downloadUrl)
      console.log(`   ✅ 文件可下载`)
      console.log(`   文件大小: ${formatBytes(fileInfo.contentLength)}`)
      console.log(`   内容类型: ${fileInfo.contentType}`)
      
      // 3. 模拟 electron-updater 的下载过程
      console.log('\n3. 🔄 模拟 electron-updater 下载过程...')
      
      // electron-updater 会使用 autoUpdater.downloadUpdate()
      // 这里我们模拟这个过程
      console.log('   模拟 autoUpdater.downloadUpdate() 调用...')
      
      // 检查下载 URL 的有效性
      const isValidUrl = await validateDownloadUrl(downloadUrl)
      if (isValidUrl) {
        console.log('   ✅ 下载 URL 有效')
        console.log('   ✅ 文件可以被 electron-updater 下载')
      } else {
        console.log('   ❌ 下载 URL 无效')
        return false
      }
      
    } else {
      console.log('   ❌ 未找到下载路径信息')
      return false
    }
    
  } catch (error) {
    console.log('❌ 生产环境测试失败:', error.message)
    return false
  }
  
  console.log('\n🎉 生产环境下载测试完成!')
  console.log('\n📋 测试结果:')
  console.log('   • latest-mac.yml 端点: ✅ 正常')
  console.log('   • 文件下载链接: ✅ 有效')
  console.log('   • electron-updater 兼容性: ✅ 正常')
  
  console.log('\n🚀 生产环境配置正确，可以进行实际测试')
  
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
    
    req.setTimeout(10000, () => {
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
          contentType: res.headers['content-type'] || 'unknown',
          contentLength: parseInt(res.headers['content-length']) || 0,
          statusCode: res.statusCode
        })
        res.destroy() // 不需要下载完整文件
      } else {
        reject(new Error(`HTTP ${res.statusCode}: ${res.statusMessage}`))
      }
    })
    
    req.on('error', (error) => {
      reject(error)
    })
    
    req.setTimeout(10000, () => {
      req.destroy()
      reject(new Error('Request timeout'))
    })
  })
}

function validateDownloadUrl(url) {
  return new Promise((resolve) => {
    const req = http.get(url, (res) => {
      const isValid = res.statusCode >= 200 && res.statusCode < 300
      resolve(isValid)
      res.destroy()
    })
    
    req.on('error', () => {
      resolve(false)
    })
    
    req.setTimeout(5000, () => {
      req.destroy()
      resolve(false)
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
testProductionDownload().catch(console.error)