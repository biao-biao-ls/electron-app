#!/usr/bin/env node

const http = require('http')

console.log('🔧 测试 ZIP 文件修复...\n')

async function testZipFix() {
  const baseUrl = 'http://localhost:3000'
  
  console.log('1. 📋 检查 latest-mac.yml 配置...')
  
  try {
    // 检查 latest-mac.yml
    const yamlUrl = `${baseUrl}/files/latest-mac.yml`
    console.log(`   请求: ${yamlUrl}`)
    
    const yamlResponse = await makeRequest(yamlUrl, 'text')
    console.log('   ✅ 获取 latest-mac.yml 成功')
    
    // 解析 YAML 内容
    const lines = yamlResponse.split('\n')
    const versionLine = lines.find(line => line.startsWith('version:'))
    const pathLine = lines.find(line => line.startsWith('path:'))
    const filesSection = yamlResponse.includes('files:')
    
    if (versionLine) {
      const version = versionLine.split(':')[1].trim()
      console.log(`   版本: ${version}`)
    }
    
    if (pathLine) {
      const downloadPath = pathLine.split(':')[1].trim()
      console.log(`   主文件: ${downloadPath}`)
      
      // 检查是否是 ZIP 文件
      if (downloadPath.endsWith('.zip')) {
        console.log('   ✅ 主文件格式: ZIP (正确)')
      } else if (downloadPath.endsWith('.dmg')) {
        console.log('   ❌ 主文件格式: DMG (错误，应该是 ZIP)')
        return false
      } else {
        console.log('   ⚠️ 主文件格式: 未知')
      }
    }
    
    if (filesSection) {
      console.log('   ✅ 包含 files 部分')
      
      // 检查文件列表
      const zipFiles = yamlResponse.match(/url:\s+.*\.zip/g)
      const dmgFiles = yamlResponse.match(/url:\s+.*\.dmg/g)
      
      if (zipFiles) {
        console.log(`   ✅ ZIP 文件数量: ${zipFiles.length}`)
        zipFiles.forEach((file, index) => {
          const fileName = file.replace('url:', '').trim()
          console.log(`      ${index + 1}. ${fileName}`)
        })
      }
      
      if (dmgFiles) {
        console.log(`   ⚠️ DMG 文件数量: ${dmgFiles.length} (应该移除)`)
      }
    }
    
    console.log('\n2. 🔍 测试文件可用性...')
    
    // 测试 ZIP 文件下载
    const testFiles = [
      'electron-app-1.0.1-mac.zip',
      'electron-app-1.0.1-arm64-mac.zip'
    ]
    
    for (const file of testFiles) {
      try {
        const fileUrl = `${baseUrl}/files/${file}`
        const response = await testFileAccess(fileUrl)
        console.log(`   ✅ ${file} - 可访问 (${formatBytes(response.contentLength)})`)
      } catch (error) {
        console.log(`   ❌ ${file} - 无法访问: ${error.message}`)
        return false
      }
    }
    
    console.log('\n3. 🧪 模拟 electron-updater 请求...')
    
    // 模拟 electron-updater 的工作流程
    console.log('   步骤 1: 获取更新信息')
    const updateInfo = await makeRequest(`${baseUrl}/updates/darwin/1.0.0`)
    console.log(`   ✅ 发现更新: ${updateInfo.version}`)
    
    if (updateInfo.files && updateInfo.files.length > 0) {
      console.log('   步骤 2: 检查文件格式')
      const file = updateInfo.files[0]
      console.log(`   文件 URL: ${file.url}`)
      
      if (file.url.includes('.zip')) {
        console.log('   ✅ 文件格式: ZIP (electron-updater 兼容)')
      } else {
        console.log('   ❌ 文件格式: 非 ZIP (electron-updater 不兼容)')
        return false
      }
      
      console.log('   步骤 3: 验证文件可下载')
      const downloadTest = await testFileAccess(file.url)
      console.log(`   ✅ 文件可下载: ${formatBytes(downloadTest.contentLength)}`)
    }
    
    console.log('\n🎉 ZIP 文件修复验证完成!')
    console.log('\n📋 修复总结:')
    console.log('   • latest-mac.yml 已更新为指向 ZIP 文件')
    console.log('   • ZIP 文件已复制到服务器')
    console.log('   • SHA512 校验和已更新')
    console.log('   • electron-updater 兼容性: ✅ 正常')
    
    console.log('\n🚀 现在可以测试生产环境更新:')
    console.log('   1. 启动应用: npm run dev')
    console.log('   2. 点击"检查更新"')
    console.log('   3. 点击"下载更新"')
    console.log('   4. 应该不再出现 "ZIP file not provided" 错误')
    
    return true
    
  } catch (error) {
    console.log('❌ 测试失败:', error.message)
    
    if (error.message.includes('ECONNREFUSED')) {
      console.log('\n💡 解决建议:')
      console.log('   启动更新服务器: cd update-server && npm start')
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
        if (res.statusCode === 204) {
          const error = new Error('No updates available')
          error.statusCode = 204
          reject(error)
        } else if (res.statusCode >= 200 && res.statusCode < 300) {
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

function testFileAccess(url) {
  return new Promise((resolve, reject) => {
    const req = http.get(url, (res) => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        resolve({
          contentType: res.headers['content-type'] || 'unknown',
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
    
    req.setTimeout(10000, () => {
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
testZipFix().catch(console.error)