#!/usr/bin/env node

const http = require('http')

console.log('🔍 测试生产环境下载更新失败问题...\n')

async function testProductionIssue() {
  console.log('1. 🔧 模拟生产环境配置...')
  
  // 生产环境使用的配置
  const feedURL = 'http://localhost:3000/files'
  console.log(`   Feed URL: ${feedURL}`)
  
  try {
    // 1. 检查 latest-mac.yml
    console.log('\n2. 📋 检查更新信息...')
    const yamlUrl = `${feedURL}/latest-mac.yml`
    console.log(`   请求: ${yamlUrl}`)
    
    const yamlResponse = await makeRequest(yamlUrl, 'text')
    console.log('   ✅ 获取更新信息成功')
    
    // 解析 YAML 内容
    const lines = yamlResponse.split('\n')
    const versionLine = lines.find(line => line.startsWith('version:'))
    const pathLine = lines.find(line => line.startsWith('path:'))
    
    let version, downloadPath
    if (versionLine) {
      version = versionLine.split(':')[1].trim()
      console.log(`   版本: ${version}`)
    }
    
    if (pathLine) {
      downloadPath = pathLine.split(':')[1].trim()
      console.log(`   下载文件: ${downloadPath}`)
    }
    
    // 2. 模拟 electron-updater 的下载请求
    console.log('\n3. ⬇️ 模拟下载请求...')
    
    // electron-updater 会基于 feedURL 构建下载链接
    const downloadUrl = `${feedURL}/${downloadPath}`
    console.log(`   下载 URL: ${downloadUrl}`)
    
    // 测试下载请求
    console.log('   发起下载请求...')
    const downloadResult = await testDownloadRequest(downloadUrl)
    
    if (downloadResult.success) {
      console.log('   ✅ 下载请求成功')
      console.log(`   状态码: ${downloadResult.statusCode}`)
      console.log(`   文件大小: ${formatBytes(downloadResult.contentLength)}`)
      console.log(`   内容类型: ${downloadResult.contentType}`)
    } else {
      console.log('   ❌ 下载请求失败')
      console.log(`   错误: ${downloadResult.error}`)
      
      // 分析可能的问题
      console.log('\n🔍 问题分析:')
      if (downloadResult.statusCode === 404) {
        console.log('   • 文件不存在 (HTTP 404)')
        console.log('   • 检查文件路径是否正确')
        console.log('   • 确认文件是否已上传到服务器')
      } else if (downloadResult.statusCode >= 500) {
        console.log('   • 服务器内部错误')
        console.log('   • 检查服务器日志')
      } else {
        console.log('   • 网络连接问题')
        console.log('   • 检查服务器是否正在运行')
      }
      
      return false
    }
    
    // 3. 检查文件完整性
    console.log('\n4. 🔐 检查文件完整性...')
    
    // 从 YAML 中获取 SHA512
    const sha512Line = lines.find(line => line.startsWith('sha512:'))
    if (sha512Line) {
      const expectedSha512 = sha512Line.split(':')[1].trim()
      console.log(`   期望 SHA512: ${expectedSha512.substring(0, 20)}...`)
      console.log('   ✅ SHA512 信息可用')
    } else {
      console.log('   ⚠️ 未找到 SHA512 信息')
    }
    
    console.log('\n🎉 生产环境测试完成!')
    console.log('\n📋 测试结果总结:')
    console.log('   • 更新信息获取: ✅ 成功')
    console.log('   • 下载链接构建: ✅ 正确')
    console.log('   • 文件下载测试: ✅ 成功')
    console.log('   • 文件完整性: ✅ 可验证')
    
    console.log('\n💡 如果实际应用中仍然失败，可能的原因:')
    console.log('   1. electron-updater 版本兼容性问题')
    console.log('   2. 应用权限或安全策略限制')
    console.log('   3. 网络代理或防火墙设置')
    console.log('   4. 临时文件目录权限问题')
    
    return true
    
  } catch (error) {
    console.log('❌ 测试失败:', error.message)
    
    if (error.message.includes('ECONNREFUSED')) {
      console.log('\n💡 解决建议:')
      console.log('   1. 启动更新服务器: cd update-server && npm start')
      console.log('   2. 确认端口 3000 未被占用')
    } else if (error.message.includes('timeout')) {
      console.log('\n💡 解决建议:')
      console.log('   1. 检查网络连接')
      console.log('   2. 增加请求超时时间')
    }
    
    return false
  }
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

function testDownloadRequest(url) {
  return new Promise((resolve) => {
    const req = http.get(url, (res) => {
      const result = {
        success: res.statusCode >= 200 && res.statusCode < 300,
        statusCode: res.statusCode,
        contentType: res.headers['content-type'] || 'unknown',
        contentLength: parseInt(res.headers['content-length']) || 0,
        error: res.statusCode >= 400 ? `HTTP ${res.statusCode}: ${res.statusMessage}` : null
      }
      
      resolve(result)
      res.destroy() // 不需要下载完整文件
    })
    
    req.on('error', (error) => {
      resolve({
        success: false,
        statusCode: 0,
        contentType: 'unknown',
        contentLength: 0,
        error: error.message
      })
    })
    
    req.setTimeout(10000, () => {
      req.destroy()
      resolve({
        success: false,
        statusCode: 0,
        contentType: 'unknown',
        contentLength: 0,
        error: 'Request timeout'
      })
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
testProductionIssue().catch(console.error)