<template>
  <div class="update-manager">
    <div class="update-header">
      <h3>应用更新</h3>
      <span class="version">当前版本: {{ currentVersion }}</span>
    </div>

    <!-- 更新状态显示 -->
    <div class="update-status" :class="statusClass">
      <div class="status-icon">{{ statusIcon }}</div>
      <div class="status-text">{{ statusText }}</div>
    </div>

    <!-- 更新信息 -->
    <div v-if="updateInfo" class="update-info">
      <h4>发现新版本: {{ updateInfo.version }}</h4>
      <div v-if="updateInfo.releaseNotes" class="release-notes">
        <p><strong>更新说明:</strong></p>
        <div v-html="updateInfo.releaseNotes"></div>
      </div>
      <div v-if="updateInfo.releaseDate" class="release-date">
        发布时间: {{ formatDate(updateInfo.releaseDate) }}
      </div>
    </div>

    <!-- 下载进度 -->
    <div v-if="downloadProgress" class="download-progress">
      <div class="progress-bar">
        <div class="progress-fill" :style="{ width: downloadProgress.percent + '%' }"></div>
      </div>
      <div class="progress-text">
        下载进度: {{ downloadProgress.percent }}%
        ({{ formatBytes(downloadProgress.transferred) }} / {{ formatBytes(downloadProgress.total) }})
      </div>
      <div class="download-speed">
        下载速度: {{ formatBytes(downloadProgress.bytesPerSecond) }}/s
      </div>
    </div>

    <!-- 错误信息 -->
    <div v-if="errorMessage" class="error-message">
      <strong>错误:</strong> {{ errorMessage }}
    </div>

    <!-- 操作按钮 -->
    <div class="update-actions">
      <button @click="checkForUpdates" :disabled="isChecking || isDownloading" class="btn btn-primary">
        {{ isChecking ? '检查中...' : '检查更新' }}
      </button>

      <button v-if="updateAvailable && !isDownloading && !updateDownloaded" @click="downloadUpdate"
        class="btn btn-success">
        下载更新
      </button>

      <button v-if="updateDownloaded" @click="installUpdate" class="btn btn-warning">
        安装并重启
      </button>

      <button @click="openDevTools" class="btn btn-debug" title="按 F12 或点击此按钮打开调试控制台">
        🔧 调试
      </button>
    </div>

    <!-- 调试信息面板 -->
    <div v-if="showDebugInfo" class="debug-panel">
      <h4>调试信息</h4>
      <div class="debug-item">
        <strong>当前版本:</strong> {{ currentVersion }}
      </div>
      <div class="debug-item">
        <strong>用户代理:</strong> {{ userAgent }}
      </div>
      <div class="debug-item">
        <strong>当前 URL:</strong> {{ currentUrl }}
      </div>
      <div class="debug-item">
        <strong>更新状态:</strong> {{ statusText }}
      </div>
      <div v-if="updateInfo" class="debug-item">
        <strong>可用更新:</strong> {{ updateInfo.version }}
      </div>
      <div v-if="errorMessage" class="debug-item error">
        <strong>最后错误:</strong> {{ errorMessage }}
      </div>
      <div class="debug-actions">
        <button @click="copyDebugInfo" class="btn btn-small">复制调试信息</button>
        <button @click="clearLogs" class="btn btn-small">清除日志</button>
        <button @click="showDebugInfo = false" class="btn btn-small">关闭</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'

// 响应式数据
const currentVersion = ref('')
const updateInfo = ref<any>(null)
const downloadProgress = ref<any>(null)
const errorMessage = ref('')
const isChecking = ref(false)
const isDownloading = ref(false)
const updateAvailable = ref(false)
const updateDownloaded = ref(false)
const showDebugInfo = ref(false)
const userAgent = ref(navigator.userAgent)
const currentUrl = ref(window.location.href)

// 计算属性
const statusClass = ref('idle')
const statusIcon = ref('⚪')
const statusText = ref('就绪')

// 事件监听器清理函数
const cleanupFunctions: (() => void)[] = []

onMounted(async () => {
  // 获取当前版本
  try {
    currentVersion.value = await window.api.updater.getAppVersion()
  } catch (error) {
    console.error('获取版本失败:', error)
  }

  // 设置事件监听器
  setupEventListeners()
})

onUnmounted(() => {
  // 清理事件监听器
  cleanupFunctions.forEach(cleanup => cleanup())
})

function setupEventListeners() {
  // 检查更新中
  const unsubscribeChecking = window.api.updater.onUpdateChecking(() => {
    isChecking.value = true
    statusClass.value = 'checking'
    statusIcon.value = '🔄'
    statusText.value = '正在检查更新...'
    errorMessage.value = ''
  })
  cleanupFunctions.push(unsubscribeChecking)

  // 发现可用更新
  const unsubscribeAvailable = window.api.updater.onUpdateAvailable((info) => {
    isChecking.value = false
    updateAvailable.value = true
    updateInfo.value = info
    statusClass.value = 'available'
    statusIcon.value = '🆕'
    statusText.value = `发现新版本 ${info.version}`
  })
  cleanupFunctions.push(unsubscribeAvailable)

  // 没有可用更新
  const unsubscribeNotAvailable = window.api.updater.onUpdateNotAvailable((_info) => {
    isChecking.value = false
    updateAvailable.value = false
    statusClass.value = 'up-to-date'
    statusIcon.value = '✅'
    statusText.value = '已是最新版本'
  })
  cleanupFunctions.push(unsubscribeNotAvailable)

  // 下载进度
  const unsubscribeProgress = window.api.updater.onDownloadProgress((progress) => {
    downloadProgress.value = progress
    statusClass.value = 'downloading'
    statusIcon.value = '⬇️'
    statusText.value = `下载中... ${progress.percent}%`
  })
  cleanupFunctions.push(unsubscribeProgress)

  // 下载完成
  const unsubscribeDownloaded = window.api.updater.onUpdateDownloaded((info) => {
    isDownloading.value = false
    updateDownloaded.value = true
    downloadProgress.value = null
    statusClass.value = 'downloaded'
    statusIcon.value = '✅'
    statusText.value = `更新已下载完成 (${info.version})`
  })
  cleanupFunctions.push(unsubscribeDownloaded)

  // 更新错误
  const unsubscribeError = window.api.updater.onUpdateError((error) => {
    isChecking.value = false
    isDownloading.value = false
    errorMessage.value = error.message
    statusClass.value = 'error'
    statusIcon.value = '❌'
    statusText.value = '更新失败'
  })
  cleanupFunctions.push(unsubscribeError)
}

async function checkForUpdates() {
  try {
    await window.api.updater.checkForUpdates()
  } catch (error) {
    console.error('检查更新失败:', error)
    errorMessage.value = '检查更新失败'
  }
}

async function downloadUpdate() {
  try {
    isDownloading.value = true
    await window.api.updater.downloadUpdate()
  } catch (error) {
    console.error('下载更新失败:', error)
    errorMessage.value = '下载更新失败'
    isDownloading.value = false
  }
}

async function installUpdate() {
  try {
    await window.api.updater.installUpdate()
  } catch (error) {
    console.error('安装更新失败:', error)
    errorMessage.value = '安装更新失败'
  }
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleString('zh-CN')
}

function openDevTools() {
  // 显示调试信息面板
  showDebugInfo.value = !showDebugInfo.value

  // 在控制台输出调试信息
  console.log('=== 更新管理器调试信息 ===')
  console.log('当前版本:', currentVersion.value)
  console.log('更新状态:', statusText.value)
  console.log('更新可用:', updateAvailable.value)
  console.log('更新信息:', updateInfo.value)
  console.log('下载进度:', downloadProgress.value)
  console.log('错误信息:', errorMessage.value)
  console.log('用户代理:', userAgent.value)
  console.log('当前 URL:', currentUrl.value)
  console.log('========================')

  // 提示用户按 F12 打开开发者工具
  if (!showDebugInfo.value) {
    alert('调试信息已输出到控制台\n\n按 F12 打开开发者工具查看详细日志\n或者点击调试按钮查看基本信息')
  }
}

function copyDebugInfo() {
  const debugInfo = {
    version: currentVersion.value,
    status: statusText.value,
    updateAvailable: updateAvailable.value,
    updateInfo: updateInfo.value,
    downloadProgress: downloadProgress.value,
    error: errorMessage.value,
    userAgent: userAgent.value,
    url: currentUrl.value,
    timestamp: new Date().toISOString()
  }

  const debugText = JSON.stringify(debugInfo, null, 2)

  // 尝试复制到剪贴板
  if (navigator.clipboard) {
    navigator.clipboard.writeText(debugText).then(() => {
      alert('调试信息已复制到剪贴板')
    }).catch(() => {
      // 降级方案：显示在弹窗中
      prompt('调试信息（请手动复制）:', debugText)
    })
  } else {
    // 降级方案：显示在弹窗中
    prompt('调试信息（请手动复制）:', debugText)
  }
}

function clearLogs() {
  console.clear()
  errorMessage.value = ''
  console.log('日志已清除')
}
</script>

<style scoped>
.update-manager {
  max-width: 500px;
  margin: 20px auto;
  padding: 20px;
  border: 1px solid #ddd;
  border-radius: 8px;
  background: #f9f9f9;
}

.update-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.update-header h3 {
  margin: 0;
  color: #333;
}

.version {
  font-size: 14px;
  color: #666;
}

.update-status {
  display: flex;
  align-items: center;
  padding: 10px;
  border-radius: 4px;
  margin-bottom: 15px;
}

.update-status.idle {
  background: #f0f0f0;
}

.update-status.checking {
  background: #e3f2fd;
}

.update-status.available {
  background: #e8f5e8;
}

.update-status.up-to-date {
  background: #e8f5e8;
}

.update-status.downloading {
  background: #fff3e0;
}

.update-status.downloaded {
  background: #e8f5e8;
}

.update-status.error {
  background: #ffebee;
}

.status-icon {
  margin-right: 10px;
  font-size: 18px;
}

.status-text {
  font-weight: 500;
}

.update-info {
  margin-bottom: 15px;
  padding: 15px;
  background: white;
  border-radius: 4px;
  border-left: 4px solid #4caf50;
}

.update-info h4 {
  margin: 0 0 10px 0;
  color: #333;
}

.release-notes {
  margin: 10px 0;
  font-size: 14px;
}

.release-date {
  font-size: 12px;
  color: #666;
  margin-top: 10px;
}

.download-progress {
  margin-bottom: 15px;
}

.progress-bar {
  width: 100%;
  height: 20px;
  background: #e0e0e0;
  border-radius: 10px;
  overflow: hidden;
  margin-bottom: 8px;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #4caf50, #45a049);
  transition: width 0.3s ease;
}

.progress-text,
.download-speed {
  font-size: 14px;
  color: #666;
  margin-bottom: 4px;
}

.error-message {
  padding: 10px;
  background: #ffebee;
  border: 1px solid #f44336;
  border-radius: 4px;
  color: #d32f2f;
  margin-bottom: 15px;
}

.update-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.btn {
  padding: 10px 20px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  transition: background-color 0.3s;
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-primary {
  background: #2196f3;
  color: white;
}

.btn-primary:hover:not(:disabled) {
  background: #1976d2;
}

.btn-success {
  background: #4caf50;
  color: white;
}

.btn-success:hover:not(:disabled) {
  background: #45a049;
}

.btn-warning {
  background: #ff9800;
  color: white;
}

.btn-warning:hover:not(:disabled) {
  background: #f57c00;
}

.btn-debug {
  background: #9c27b0;
  color: white;
  font-size: 12px;
}

.btn-debug:hover:not(:disabled) {
  background: #7b1fa2;
}

.btn-small {
  padding: 5px 10px;
  font-size: 12px;
  background: #607d8b;
  color: white;
}

.btn-small:hover:not(:disabled) {
  background: #455a64;
}

.debug-panel {
  margin-top: 20px;
  padding: 15px;
  background: #f5f5f5;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-family: 'Courier New', monospace;
  font-size: 12px;
}

.debug-panel h4 {
  margin: 0 0 10px 0;
  color: #333;
  font-family: inherit;
}

.debug-item {
  margin-bottom: 8px;
  padding: 4px 0;
  border-bottom: 1px solid #eee;
}

.debug-item:last-of-type {
  border-bottom: none;
}

.debug-item.error {
  color: #d32f2f;
}

.debug-item strong {
  color: #1976d2;
  margin-right: 8px;
}

.debug-actions {
  margin-top: 15px;
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
</style>