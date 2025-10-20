const express = require('express')
const path = require('path')
const fs = require('fs')
const cors = require('cors')
const yaml = require('js-yaml')

const app = express()
const PORT = 3000

// 启用 CORS
app.use(cors())
app.use(express.json())

// 静态文件服务 - 用于提供更新文件
app.use('/files', express.static(path.join(__dirname, 'files')))

// 为 /files/latest-mac.yml 提供动态处理
app.get('/files/latest-mac.yml', (req, res) => {
  const yamlPath = path.join(__dirname, 'files', 'latest-mac.yml')

  if (fs.existsSync(yamlPath)) {
    try {
      const yamlContent = fs.readFileSync(yamlPath, 'utf8')
      const yamlData = yaml.load(yamlContent)

      // 转换相对 URL 为完整 URL
      if (yamlData.files) {
        yamlData.files = yamlData.files.map(file => ({
          ...file,
          url: file.url.startsWith('http') ? file.url : `http://localhost:${PORT}/files/${file.url}`
        }))
      }

      // 转换主路径 URL
      if (yamlData.path && !yamlData.path.startsWith('http')) {
        yamlData.path = `http://localhost:${PORT}/files/${yamlData.path}`
      }

      // 返回修改后的 YAML
      const modifiedYaml = yaml.dump(yamlData)
      res.setHeader('Content-Type', 'text/yaml')
      res.send(modifiedYaml)
    } catch (error) {
      console.error('处理 /files/latest-mac.yml 失败:', error)
      res.status(500).json({ error: '处理更新文件失败' })
    }
  } else {
    res.status(404).json({ error: 'latest-mac.yml not found' })
  }
})

// 读取 latest-mac.yml 文件
function getLatestMacInfo() {
  try {
    const yamlPath = path.join(__dirname, 'files', 'latest-mac.yml')
    if (fs.existsSync(yamlPath)) {
      const yamlContent = fs.readFileSync(yamlPath, 'utf8')
      return yaml.load(yamlContent)
    }
  } catch (error) {
    console.error('读取 latest-mac.yml 失败:', error)
  }
  return null
}

// 更新检查端点
app.get('/updates/:platform/:version', (req, res) => {
  const { platform, version } = req.params

  console.log(`检查更新请求: platform=${platform}, version=${version}`)

  // 读取最新版本信息
  const latestInfo = getLatestMacInfo()
  if (!latestInfo) {
    return res.status(500).json({ error: '无法获取最新版本信息' })
  }

  const latestVersion = latestInfo.version
  const currentVersion = version

  console.log(`当前版本: ${currentVersion}, 最新版本: ${latestVersion}`)

  if (compareVersions(currentVersion, latestVersion) < 0) {
    // 有可用更新
    const updateInfo = {
      version: latestVersion,
      releaseDate: latestInfo.releaseDate || new Date().toISOString(),
      releaseNotes: `
        <h4>版本 ${latestVersion} 更新内容：</h4>
        <ul>
          <li>🔧 修复了一些已知问题</li>
          <li>⚡ 提升了应用性能</li>
          <li>🆕 完善了自动更新功能</li>
          <li>🎨 优化了用户界面</li>
          <li>📦 更新了依赖包版本</li>
        </ul>
        <p><strong>建议立即更新以获得最佳体验！</strong></p>
      `,
      files: []
    }

    // 根据平台选择合适的文件
    if (platform === 'darwin') {
      // macOS 平台，选择 DMG 文件
      const dmgFiles = latestInfo.files.filter(file => file.url.endsWith('.dmg'))
      if (dmgFiles.length > 0) {
        // 优先选择 x64 版本，如果没有则选择第一个
        let selectedFile = dmgFiles.find(file => file.url.includes('x64')) || dmgFiles[0]
        updateInfo.files.push({
          url: `http://localhost:${PORT}/files/${selectedFile.url}`,
          sha512: selectedFile.sha512,
          size: selectedFile.size
        })
      }
    }

    console.log(`发现可用更新: ${latestVersion}`)
    res.json(updateInfo)
  } else {
    // 没有可用更新
    console.log('当前已是最新版本')
    res.status(204).send()
  }
})

// 版本比较函数
function compareVersions(version1, version2) {
  const v1parts = version1.split('.').map(Number)
  const v2parts = version2.split('.').map(Number)

  for (let i = 0; i < Math.max(v1parts.length, v2parts.length); i++) {
    const v1part = v1parts[i] || 0
    const v2part = v2parts[i] || 0

    if (v1part < v2part) return -1
    if (v1part > v2part) return 1
  }

  return 0
}

// electron-updater 期望的 latest-mac.yml 端点
app.get('/updates/latest-mac.yml', (req, res) => {
  const yamlPath = path.join(__dirname, 'files', 'latest-mac.yml')

  if (fs.existsSync(yamlPath)) {
    try {
      const yamlContent = fs.readFileSync(yamlPath, 'utf8')
      const yamlData = yaml.load(yamlContent)

      // 转换相对 URL 为完整 URL
      if (yamlData.files) {
        yamlData.files = yamlData.files.map(file => ({
          ...file,
          url: file.url.startsWith('http') ? file.url : `http://localhost:${PORT}/files/${file.url}`
        }))
      }

      // 转换主路径 URL
      if (yamlData.path && !yamlData.path.startsWith('http')) {
        yamlData.path = `http://localhost:${PORT}/files/${yamlData.path}`
      }

      // 返回修改后的 YAML
      const modifiedYaml = yaml.dump(yamlData)
      res.setHeader('Content-Type', 'text/yaml')
      res.send(modifiedYaml)
    } catch (error) {
      console.error('处理 latest-mac.yml 失败:', error)
      res.status(500).json({ error: '处理更新文件失败' })
    }
  } else {
    res.status(404).json({ error: 'latest-mac.yml not found' })
  }
})

// 获取最新版本信息
app.get('/updates/latest', (req, res) => {
  const latestVersion = '1.0.1'

  res.json({
    version: latestVersion,
    releaseDate: new Date().toISOString(),
    releaseNotes: '最新版本的更新说明...'
  })
})

// 根据平台返回对应的文件名
function getFileName(platform, version) {
  switch (platform) {
    case 'darwin':
      return `electron-app-${version}.dmg`
    case 'win32':
      return `electron-app-${version}-setup.exe`
    case 'linux':
      return `electron-app-${version}.AppImage`
    default:
      return `electron-app-${version}.zip`
  }
}

// 健康检查端点
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// 启动服务器
app.listen(PORT, () => {
  console.log(`更新服务器运行在 http://localhost:${PORT}`)
  console.log('端点:')
  console.log(`  - GET /updates/:platform/:version - 检查更新`)
  console.log(`  - GET /updates/latest - 获取最新版本信息`)
  console.log(`  - GET /health - 健康检查`)
  console.log(`  - Static files: /files/* - 更新文件下载`)

  // 创建文件目录
  const filesDir = path.join(__dirname, 'files')
  if (!fs.existsSync(filesDir)) {
    fs.mkdirSync(filesDir, { recursive: true })
    console.log(`创建文件目录: ${filesDir}`)
  }
})

module.exports = app