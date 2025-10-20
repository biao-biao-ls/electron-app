import { autoUpdater } from 'electron-updater'
import { BrowserWindow, dialog, ipcMain, app } from 'electron'
import { is } from '@electron-toolkit/utils'

export class AppUpdater {
  private mainWindow: BrowserWindow | null = null

  constructor(mainWindow: BrowserWindow) {
    this.mainWindow = mainWindow
    this.setupUpdater()
    this.setupIpcHandlers()
  }

  private setupUpdater(): void {
    // 开发环境强制启用更新检查
    if (is.dev) {
      // 设置开发环境配置文件路径
      const path = require('path')
      autoUpdater.updateConfigPath = path.join(__dirname, '../../dev-app-update.yml')
      autoUpdater.forceDevUpdateConfig = true
      
      console.log('开发环境更新配置已启用')
      console.log('配置文件路径:', autoUpdater.updateConfigPath)
    }

    // 配置自定义更新服务器
    // 统一使用相同的配置，确保一致性
    autoUpdater.setFeedURL({
      provider: 'generic',
      url: 'http://localhost:3000/files',
      channel: 'latest'
    })
    
    console.log(`更新服务器配置: http://localhost:3000/files (${is.dev ? '开发' : '生产'}环境)`)

    // 配置更新选项
    autoUpdater.autoDownload = false // 不自动下载，让用户选择
    autoUpdater.autoInstallOnAppQuit = true // 退出时自动安装

    // 设置更新事件监听器
    this.setupUpdateEvents()
  }

  private setupUpdateEvents(): void {
    // 检查更新时触发
    autoUpdater.on('checking-for-update', () => {
      console.log('正在检查更新...')
      this.sendToRenderer('update-checking')
    })

    // 发现可用更新
    autoUpdater.on('update-available', (info) => {
      console.log('发现可用更新:', info.version)
      this.sendToRenderer('update-available', {
        version: info.version,
        releaseNotes: info.releaseNotes,
        releaseDate: info.releaseDate
      })
    })

    // 没有可用更新
    autoUpdater.on('update-not-available', (info) => {
      console.log('当前已是最新版本:', info.version)
      this.sendToRenderer('update-not-available', { version: info.version })
    })

    // 更新下载进度
    autoUpdater.on('download-progress', (progressObj) => {
      const logMessage = `下载速度: ${progressObj.bytesPerSecond} - 已下载 ${progressObj.percent}% (${progressObj.transferred}/${progressObj.total})`
      console.log(logMessage)
      this.sendToRenderer('update-download-progress', {
        percent: Math.round(progressObj.percent),
        transferred: progressObj.transferred,
        total: progressObj.total,
        bytesPerSecond: progressObj.bytesPerSecond
      })
    })

    // 更新下载完成
    autoUpdater.on('update-downloaded', (info) => {
      console.log('更新下载完成:', info.version)
      this.sendToRenderer('update-downloaded', {
        version: info.version
      })
      
      // 显示安装确认对话框
      this.showInstallDialog(info.version)
    })

    // 更新错误
    autoUpdater.on('error', (error) => {
      console.error('更新错误:', error)
      this.sendToRenderer('update-error', {
        message: error.message
      })
    })
  }

  private setupIpcHandlers(): void {
    // 移除可能存在的旧处理器，防止重复注册
    ipcMain.removeHandler('check-for-updates')
    ipcMain.removeHandler('download-update')
    ipcMain.removeHandler('install-update')
    ipcMain.removeHandler('get-app-version')

    // 检查更新
    ipcMain.handle('check-for-updates', async () => {
      try {
        if (is.dev) {
          // 开发环境使用自定义检查
          await this.checkForUpdatesInDev()
          return { updateInfo: null } // 返回兼容格式
        } else {
          // 生产环境使用 electron-updater
          return await autoUpdater.checkForUpdates()
        }
      } catch (error) {
        console.error('检查更新失败:', error)
        throw error
      }
    })

    // 下载更新
    ipcMain.handle('download-update', async () => {
      try {
        if (is.dev) {
          // 开发环境模拟下载
          return await this.simulateDownloadInDev()
        } else {
          // 生产环境使用 electron-updater
          console.log('生产环境：开始下载更新...')
          console.log('当前配置:', {
            provider: 'generic',
            url: 'http://localhost:3000/files',
            channel: 'latest'
          })
          
          // 添加详细的错误处理和日志
          const result = await autoUpdater.downloadUpdate()
          console.log('生产环境：下载更新成功', result)
          return result
        }
      } catch (error) {
        console.error('下载更新失败:', error)
        
        // 类型安全的错误处理
        const errorInfo = error as any
        console.error('错误详情:', {
          name: errorInfo?.name || 'Unknown',
          message: errorInfo?.message || 'Unknown error',
          code: errorInfo?.code || 'Unknown',
          stack: errorInfo?.stack || 'No stack trace'
        })
        
        // 提供更详细的错误信息
        const errorMessage = errorInfo?.message || ''
        if (errorMessage.includes('net::ERR_FAILED')) {
          console.error('网络错误分析: 可能是 URL 配置问题或服务器不可达')
        } else if (errorMessage.includes('ENOTFOUND')) {
          console.error('DNS 错误分析: 服务器地址无法解析')
        } else if (errorMessage.includes('ECONNREFUSED')) {
          console.error('连接错误分析: 服务器拒绝连接，可能未启动')
        }
        
        throw error
      }
    })

    // 安装更新并重启
    ipcMain.handle('install-update', () => {
      autoUpdater.quitAndInstall()
    })

    // 获取当前版本
    ipcMain.handle('get-app-version', () => {
      console.log('get-app-version 被调用，返回版本:', app.getVersion())
      return app.getVersion()
    })

    console.log('IPC 处理器已注册完成')
  }

  private sendToRenderer(channel: string, data?: any): void {
    if (this.mainWindow && !this.mainWindow.isDestroyed()) {
      this.mainWindow.webContents.send(channel, data)
    }
  }

  private async showInstallDialog(version: string): Promise<void> {
    if (!this.mainWindow || this.mainWindow.isDestroyed()) return

    const result = await dialog.showMessageBox(this.mainWindow, {
      type: 'info',
      title: '更新已准备就绪',
      message: `新版本 ${version} 已下载完成`,
      detail: '是否立即重启应用以安装更新？',
      buttons: ['立即重启', '稍后重启'],
      defaultId: 0,
      cancelId: 1
    })

    if (result.response === 0) {
      autoUpdater.quitAndInstall()
    }
  }

  // 公共方法：手动检查更新
  public async checkForUpdates(): Promise<void> {
    if (is.dev) {
      // 开发环境直接使用自定义检查
      console.log('开发环境：使用自定义更新检查...')
      await this.checkForUpdatesInDev()
    } else {
      // 生产环境使用 electron-updater
      try {
        console.log('生产环境：检查更新...')
        await autoUpdater.checkForUpdates()
      } catch (error) {
        console.error('检查更新失败:', error)
        throw error
      }
    }
  }

  // 开发环境更新检查
  private async checkForUpdatesInDev(): Promise<void> {
    try {
      const currentVersion = app.getVersion()
      const response = await fetch(`http://localhost:3000/updates/darwin/${currentVersion}`)
      
      if (response.status === 204) {
        // 没有可用更新
        console.log('当前已是最新版本')
        this.sendToRenderer('update-not-available', { version: currentVersion })
      } else if (response.ok) {
        // 有可用更新
        const updateInfo = await response.json()
        console.log('发现可用更新:', updateInfo.version)
        this.sendToRenderer('update-available', {
          version: updateInfo.version,
          releaseNotes: updateInfo.releaseNotes,
          releaseDate: updateInfo.releaseDate,
          files: updateInfo.files
        })
      } else {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }
    } catch (error) {
      console.error('开发环境更新检查失败:', error)
      this.sendToRenderer('update-error', {
        message: error instanceof Error ? error.message : '更新检查失败'
      })
    }
  }

  // 开发环境模拟下载
  private async simulateDownloadInDev(): Promise<void> {
    console.log('开发环境：模拟下载更新...')
    
    // 模拟下载进度
    const totalSize = 117644817 // 从测试中获取的文件大小
    let downloaded = 0
    const chunkSize = totalSize / 20 // 分20步完成
    
    return new Promise((resolve) => {
      const interval = setInterval(() => {
        downloaded += chunkSize
        const percent = Math.min((downloaded / totalSize) * 100, 100)
        
        this.sendToRenderer('update-download-progress', {
          percent: Math.round(percent),
          transferred: downloaded,
          total: totalSize,
          bytesPerSecond: chunkSize * 2 // 模拟下载速度
        })
        
        if (percent >= 100) {
          clearInterval(interval)
          console.log('开发环境：下载完成')
          this.sendToRenderer('update-downloaded', {
            version: '1.0.1'
          })
          resolve()
        }
      }, 200) // 每200ms更新一次进度
    })
  }

  // 公共方法：设置自动检查更新
  public setAutoCheckUpdates(enabled: boolean, interval: number = 60000): void {
    if (enabled) {
      // 每隔指定时间检查一次更新（默认1分钟）
      setInterval(() => {
        this.checkForUpdates()
      }, interval)
    }
  }
}