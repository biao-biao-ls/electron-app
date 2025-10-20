import { ElectronAPI } from '@electron-toolkit/preload'

declare global {
  interface Window {
    electron: ElectronAPI
    api: {
      updater: {
        checkForUpdates: () => Promise<any>
        downloadUpdate: () => Promise<any>
        installUpdate: () => Promise<void>
        getAppVersion: () => Promise<string>
        
        onUpdateChecking: (callback: () => void) => () => void
        onUpdateAvailable: (callback: (info: {
          version: string
          releaseNotes?: string
          releaseDate?: string
        }) => void) => () => void
        onUpdateNotAvailable: (callback: (info: { version: string }) => void) => () => void
        onDownloadProgress: (callback: (progress: {
          percent: number
          transferred: number
          total: number
          bytesPerSecond: number
        }) => void) => () => void
        onUpdateDownloaded: (callback: (info: { version: string }) => void) => () => void
        onUpdateError: (callback: (error: { message: string }) => void) => () => void
      }
    }
  }
}