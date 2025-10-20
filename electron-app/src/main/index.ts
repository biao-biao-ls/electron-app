import { app, shell, BrowserWindow, ipcMain, Menu } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import { AppUpdater } from './updater'

let mainWindow: BrowserWindow
let appUpdater: AppUpdater

function createApplicationMenu(): void {
  const template = [
    {
      label: '应用',
      submenu: [
        {
          label: '关于',
          role: 'about'
        },
        {
          type: 'separator'
        },
        {
          label: '退出',
          accelerator: process.platform === 'darwin' ? 'Cmd+Q' : 'Ctrl+Q',
          click: () => {
            app.quit()
          }
        }
      ]
    },
    {
      label: '编辑',
      submenu: [
        { label: '撤销', accelerator: 'CmdOrCtrl+Z', role: 'undo' },
        { label: '重做', accelerator: 'Shift+CmdOrCtrl+Z', role: 'redo' },
        { type: 'separator' },
        { label: '剪切', accelerator: 'CmdOrCtrl+X', role: 'cut' },
        { label: '复制', accelerator: 'CmdOrCtrl+C', role: 'copy' },
        { label: '粘贴', accelerator: 'CmdOrCtrl+V', role: 'paste' }
      ]
    },
    {
      label: '视图',
      submenu: [
        {
          label: '重新加载',
          accelerator: 'CmdOrCtrl+R',
          click: () => {
            mainWindow.webContents.reload()
          }
        },
        {
          label: '强制重新加载',
          accelerator: 'CmdOrCtrl+Shift+R',
          click: () => {
            mainWindow.webContents.reloadIgnoringCache()
          }
        },
        {
          type: 'separator'
        },
        {
          label: '开发者工具',
          accelerator: 'F12',
          click: () => {
            if (mainWindow.webContents.isDevToolsOpened()) {
              mainWindow.webContents.closeDevTools()
            } else {
              mainWindow.webContents.openDevTools()
            }
          }
        },
        {
          type: 'separator'
        },
        {
          label: '实际大小',
          accelerator: 'CmdOrCtrl+0',
          role: 'resetZoom'
        },
        {
          label: '放大',
          accelerator: 'CmdOrCtrl+Plus',
          role: 'zoomIn'
        },
        {
          label: '缩小',
          accelerator: 'CmdOrCtrl+-',
          role: 'zoomOut'
        },
        {
          type: 'separator'
        },
        {
          label: '全屏',
          accelerator: process.platform === 'darwin' ? 'Ctrl+Cmd+F' : 'F11',
          role: 'togglefullscreen'
        }
      ]
    },
    {
      label: '帮助',
      submenu: [
        {
          label: '检查更新',
          click: () => {
            if (appUpdater) {
              appUpdater.checkForUpdates()
            }
          }
        },
        {
          type: 'separator'
        },
        {
          label: '调试信息',
          click: () => {
            console.log('应用调试信息:')
            console.log('- 版本:', app.getVersion())
            console.log('- 平台:', process.platform)
            console.log('- Electron 版本:', process.versions.electron)
            console.log('- Node 版本:', process.versions.node)
            console.log('- Chrome 版本:', process.versions.chrome)
            console.log('- 开发模式:', is.dev)
            
            // 在渲染进程中也显示调试信息
            mainWindow.webContents.executeJavaScript(`
              console.log('=== 应用调试信息 ===')
              console.log('版本: ${app.getVersion()}')
              console.log('平台: ${process.platform}')
              console.log('Electron: ${process.versions.electron}')
              console.log('Node: ${process.versions.node}')
              console.log('Chrome: ${process.versions.chrome}')
              console.log('开发模式: ${is.dev}')
              console.log('用户代理:', navigator.userAgent)
              console.log('当前 URL:', window.location.href)
              console.log('===================')
            `)
          }
        }
      ]
    }
  ]

  const menu = Menu.buildFromTemplate(template as any)
  Menu.setApplicationMenu(menu)
}

function createWindow(): void {
  // Create the browser window.
  mainWindow = new BrowserWindow({
    width: 900,
    height: 670,
    show: false,
    autoHideMenuBar: false, // 显示菜单栏，方便调试
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      nodeIntegration: false,
      contextIsolation: true
    }
  })

  // 创建应用菜单（包括调试选项）
  createApplicationMenu()

  // 立即初始化自动更新器，确保 IPC 处理器注册
  appUpdater = new AppUpdater(mainWindow)

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
    
    // 启动后延迟5秒检查更新
    setTimeout(() => {
      appUpdater.checkForUpdates()
    }, 5000)
    
    // 设置自动检查更新（每30分钟检查一次）
    appUpdater.setAutoCheckUpdates(true, 30 * 60 * 1000)
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
  // Set app user model id for windows
  electronApp.setAppUserModelId('com.electron')

  // 支持 F12 打开调试控制台（包括生产环境）
  app.on('browser-window-created', (_, window) => {
    // 使用 electron-toolkit 的快捷键监听
    optimizer.watchWindowShortcuts(window)
    
    // 额外添加生产环境的调试支持
    window.webContents.on('before-input-event', (_, input) => {
      // F12 键打开/关闭开发者工具
      if (input.key === 'F12' && input.type === 'keyDown') {
        if (window.webContents.isDevToolsOpened()) {
          window.webContents.closeDevTools()
          console.log('关闭开发者工具')
        } else {
          window.webContents.openDevTools()
          console.log('打开开发者工具')
        }
      }
      
      // Ctrl+Shift+I 也可以打开开发者工具
      if (input.key === 'I' && input.control && input.shift && input.type === 'keyDown') {
        if (window.webContents.isDevToolsOpened()) {
          window.webContents.closeDevTools()
          console.log('关闭开发者工具 (Ctrl+Shift+I)')
        } else {
          window.webContents.openDevTools()
          console.log('打开开发者工具 (Ctrl+Shift+I)')
        }
      }
    })
  })

  // IPC test
  ipcMain.on('ping', () => console.log('pong'))

  createWindow()

  app.on('activate', function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and require them here.
