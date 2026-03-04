const { screen, app, ipcMain, session, Notification, shell, DownloadItem, dialog } = require('electron');
const APP_IPC = require('./common/appIPC.cjs');
const DOWNLOAD_IPC = require('./common/downloadIPC.cjs');
const LOGGER = require('./logger');
const imageSizeof = require('image-size');

const iconv = require('iconv-lite')
const fs = require('fs');
const childProcess = require('child_process');
const regUtils = require('./libs/regUtils');
const WallhavenApi = require('./libs/wallhavenApi');
const path = require("path");
const packageInfo = require('../package.json')


const COLOR_REG = /rgb\((.*)\)/;

/**
 填充
 适应
 拉伸
 平铺
 居中
 跨区
 */
const BG_MODEL = [[10, 0], [6, 0], [2, 0], [0, 1], [0, 0], [22, 0]]
const DESKTOP_WALLPAPER_POSITION = [4, 3, 2, 1, 0, 5]



const IMG_FILE_TYPE = ["png", "jpeg", "jpg", "bmp", "gif"]

const TH_PREFIX = "https://th.wallhaven.cc/small/"
const APP_NAME = packageInfo && packageInfo.name ? packageInfo.name : 'Wallhaven'
const IPC_CODE = {
  OK: 'OK',
  INVALID_PARAM: 'INVALID_PARAM',
  NOT_FOUND: 'NOT_FOUND',
  ALREADY_EXISTS: 'ALREADY_EXISTS',
  BUSY: 'BUSY',
  OPEN_FAILED: 'OPEN_FAILED',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
}
const LOG_RETENTION_OPTIONS = [7, 15, 30, -1]
const DEFAULT_LOG_RETENTION_DAYS = 30
const DEFAULT_CUSTOM_LOG_RETENTION_DAYS = 60

/**
 * Build trace id for one wallpaper change flow.
 * @param {String} [prefix='bg'] Trace prefix for business classification.
 * @returns {String} Trace id used across logs.
 */
function buildTraceId (prefix = 'bg') {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 100000)}`
}

/**
 * Convert shell output to readable text for logging.
 * @param {Buffer|String|null|undefined} output Shell output buffer/string.
 * @returns {String} Trimmed decoded text.
 */
function decodeShellOutput (output) {
  if (!output) {
    return ''
  }
  if (Buffer.isBuffer(output)) {
    return iconv.decode(output, 'cp936').trim()
  }
  return String(output).trim()
}

/**
 * Normalize log retention option value.
 * @param {Number|String} value Retention option value.
 * @returns {Number} 7/15/30/-1.
 */
function normalizeLogRetentionDays (value) {
  const numericValue = Number(value)
  return LOG_RETENTION_OPTIONS.includes(numericValue) ? numericValue : DEFAULT_LOG_RETENTION_DAYS
}

/**
 * Normalize custom log retention days.
 * @param {Number|String} value Custom retention days input.
 * @returns {Number} Integer days in range [1, 3650].
 */
function normalizeCustomLogRetentionDays (value) {
  const numericValue = Number(value)
  if (!Number.isFinite(numericValue)) {
    return DEFAULT_CUSTOM_LOG_RETENTION_DAYS
  }
  const normalized = Math.floor(numericValue)
  if (normalized < 1) {
    return 1
  }
  if (normalized > 3650) {
    return 3650
  }
  return normalized
}

/**
 * Build unified IPC response payload for renderer.
 * @param {Object} options Response options.
 * @param {boolean} options.success Whether operation succeeded.
 * @param {string} options.msg User-facing message.
 * @param {string} options.code Stable business code.
 * @param {('success'|'warning'|'error')} [options.type] Message type.
 * @param {Object|null} [options.data] Optional payload data.
 * @returns {{success:boolean,code:string,type:string,msg:string,data:Object|null}}
 */
function createIpcResponse ({ success, msg, code, type, data = null }) {
  return {
    success: Boolean(success),
    code: code || (success ? IPC_CODE.OK : IPC_CODE.INTERNAL_ERROR),
    type: type || (success ? 'success' : 'error'),
    msg: msg || '',
    data,
  }
}

class Wallhaven {
  constructor(mainWin) {
    this.mainWin = mainWin;
    this.currentBgUrl = "";
    this.currentBgPath = "";
    // 定时器 ID
    this.schedulerId = null;
    this.localStorage = {};
    this.downloadList = {};
    this.pageData = []
    // Note: comment cleaned
    this.localBgData = []
    this.wallhavenApi = new WallhavenApi(mainWin)
    this.currentBgTraceId = ''
  }

  init () {
    let that = this
    // Note: comment cleaned
    ipcMain.on(APP_IPC.START, function (event, data = {}) {
      LOGGER.debug("App start params:" + data)
      let replyData = that.start(data);
      event.reply(APP_IPC.START, replyData)
    })

    // Note: comment cleaned
    ipcMain.on(APP_IPC.GET_DOWNLOADED_IMG, function (event, data = {}) {
      LOGGER.debug("Load local data:" + JSON.stringify(data))
      let { page, size, downloadDir } = data
      if (typeof downloadDir === 'string' && downloadDir.trim() !== '') {
        if (!that.localStorage || typeof that.localStorage !== 'object') {
          that.localStorage = {}
        }
        that.localStorage.downloadDir = downloadDir.trim()
      }
      LOGGER.debug(`Load local data from directory: ${that.localStorage.downloadDir || '(empty)'}`)
      const normalizedPage = Number.isInteger(Number(page)) && Number(page) > 0 ? Number(page) : 1
      const normalizedSize = Number.isInteger(Number(size)) && Number(size) > 0 ? Number(size) : 24
      const localData = that.getLocalData(normalizedPage, normalizedSize);
      event.reply(APP_IPC.GET_DOWNLOADED_IMG, localData)
    })

    //更新页面参数
    ipcMain.on(APP_IPC.UPDATE_PAGE_PARAMS, function (event, data = {}) {
      LOGGER.debug("更新页面参数:" + data)
      that.updatePageParams(data).then(r => {
        event.reply(APP_IPC.UPDATE_PAGE_PARAMS, createIpcResponse({ success: true, msg: '保存成功', code: IPC_CODE.OK }))
      });
    })

    //保存设置
    ipcMain.on(APP_IPC.SAVE_CONFIG, function (event, data = {}) {
      LOGGER.debug("保存设置:" + data)
      that.updateConfig(JSON.parse(data));
    })

    // Note: comment cleaned
    ipcMain.on(APP_IPC.CLOSE_PROXY, function (event, data = {}) {
      LOGGER.debug("Close network proxy");
      that.closeProxy();
    })

    //切换壁纸
    ipcMain.on(APP_IPC.CHANGE_BG, function (event, data = {}) {
      const traceId = buildTraceId('change-bg')
      LOGGER.info(`[${traceId}] Receive wallpaper change request: ${JSON.stringify(data)}`)
      let { url } = data
      if (url.startsWith("http")) {
        that.downAndChangeBg({ ...data, traceId });
        event.reply(APP_IPC.CHANGE_BG, createIpcResponse({ success: true, msg: '正在切换壁纸...', code: IPC_CODE.OK }))
      } else {
        fs.access(url, fs.constants.F_OK, err => {
          if (err) {
            LOGGER.warn(`[${traceId}] Local wallpaper path not found: ${url}`)
            event.reply(APP_IPC.CHANGE_BG, createIpcResponse({ success: false, msg: '本地文件不存在', code: IPC_CODE.NOT_FOUND }))
          } else {
            that.doChangeBg(url, traceId);
            event.reply(APP_IPC.CHANGE_BG, createIpcResponse({ success: true, msg: '正在切换壁纸...', code: IPC_CODE.OK }))
          }
        })
      }
    })

    // Note: comment cleaned
    ipcMain.on(APP_IPC.SELECT_FOLDER_DIALOG, function (event, data = {}) {
      let res = dialog.showOpenDialogSync({
        title: '选择文件夹',
        // Note: comment cleaned
        defaultPath: data,
        buttonLabel: '确认',
        // Note: comment cleaned
        filters: [
          // { name: 'Images', extensions: ['jpg', 'png', 'gif'] },
          // { name: 'Movies', extensions: ['mkv', 'avi', 'mp4'] },
          // { name: 'Custom File Type', extensions: ['as'] },
          // { name: 'All Files', extensions: ['*'] },
        ],
        properties: ['openDirectory'],
        message: '请选择文件夹'
      })
      if (res !== undefined) {
        event.reply(APP_IPC.SELECT_FOLDER_DIALOG, res[0])
      }
    })

    // 选择软件背景图片
    ipcMain.on(APP_IPC.SELECT_IMAGE_DIALOG, function (event, data = {}) {
      const defaultPath = typeof data === 'string' && data.trim() !== ''
        ? data
        : app.getPath('pictures')
      let res = dialog.showOpenDialogSync({
        title: '选择背景图片',
        defaultPath,
        buttonLabel: '确认',
        filters: [
          { name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'bmp', 'webp'] }
        ],
        properties: ['openFile'],
        message: '请选择图片'
      })
      if (res !== undefined) {
        event.reply(APP_IPC.SELECT_IMAGE_DIALOG, res[0])
      }
    })

    // Note: comment cleaned
    ipcMain.on(APP_IPC.OPEN_FOLDER, function (event, path = {}) {
      fs.access(path, fs.constants.F_OK, err => {
        if (err) {
          event.reply(APP_IPC.OPEN_FOLDER, createIpcResponse({ success: false, msg: '路径不存在！', code: IPC_CODE.NOT_FOUND }))
        } else {
          shell.openPath(path).then(res => {
            if (res === "") {
              event.reply(APP_IPC.OPEN_FOLDER, createIpcResponse({ success: true, msg: '打开成功', code: IPC_CODE.OK }))
            } else {
              event.reply(APP_IPC.OPEN_FOLDER, createIpcResponse({ success: false, msg: '打开失败', code: IPC_CODE.OPEN_FAILED }))
            }
          })
        }
      })
    })

    // Note: comment cleaned
    ipcMain.on(APP_IPC.SHOW_FILE_FOLDER, function (event, path = {}) {
      fs.access(path, fs.constants.F_OK, err => {
        if (err) {
          event.reply(APP_IPC.SHOW_FILE_FOLDER, createIpcResponse({ success: false, msg: '文件已被删除', code: IPC_CODE.NOT_FOUND }))
        } else {
          shell.showItemInFolder(path)
          event.reply(APP_IPC.SHOW_FILE_FOLDER, createIpcResponse({ success: true, msg: '已打开文件位置', code: IPC_CODE.OK }))
        }
      })
    })

    //删除文件
    ipcMain.on(APP_IPC.DELETE_FILE, function (event, path = {}) {
      LOGGER.debug("删除文件:" + path)
      fs.access(path, fs.constants.F_OK, err => {
        if (err) {
          LOGGER.debug("删除文件 err:" + err)

          event.reply(APP_IPC.DELETE_FILE, createIpcResponse({ success: false, msg: '文件不存在', code: IPC_CODE.NOT_FOUND }))
        } else {
          fs.unlinkSync(path);
          event.reply(APP_IPC.DELETE_FILE, createIpcResponse({ success: true, msg: '删除成功', code: IPC_CODE.OK }))
        }
      })
    })

    // 下载
    ipcMain.on(DOWNLOAD_IPC.DOWNLOAD_FILE, function (e, data) {
      LOGGER.debug("下载图片:" + JSON.stringify(data))
      let { url } = data
      if (typeof url !== 'string' || url.trim() === '') {
        e.reply(`${DOWNLOAD_IPC.DOWNLOAD_FILE}-${url}`, createIpcResponse({ success: false, msg: '下载地址无效', code: IPC_CODE.INVALID_PARAM }))
        return
      }
      const filePath = that.buildDownloadPathFromUrl(url)
      if (!that.downloadList[url]) {
        fs.access(filePath, fs.constants.F_OK, err => {
          if (err) {
            data.progress = 0;
            data.speed = 0;
            data.state = 'waiting';
            data.done = false;
            that.downloadList[url] = { ...data }
            that.downloadFile(url)
            e.reply(`${DOWNLOAD_IPC.DOWNLOAD_FILE}-${url}`, {
              ...createIpcResponse({ success: true, msg: '已加入下载队列', code: IPC_CODE.OK })
            })
          } else {
            e.reply(`${DOWNLOAD_IPC.DOWNLOAD_FILE}-${url}`, createIpcResponse({ success: false, msg: '文件已存在', code: IPC_CODE.ALREADY_EXISTS, type: 'warning' }))
          }
        })
      } else {
        e.reply(`${DOWNLOAD_IPC.DOWNLOAD_FILE}-${url}`, createIpcResponse({ success: false, msg: '文件正在下载中', code: IPC_CODE.BUSY, type: 'warning' }))
      }
    })

    // 暂停
    ipcMain.on(DOWNLOAD_IPC.DOWNLOAD_FILE_PAUSE, function (e, data) {
      LOGGER.debug("Pause download: " + JSON.stringify(data))
      let url = data
      let t = that.downloadList[url]
      if (t) {
        t._downloadFileItem.pause()
        e.reply(`${DOWNLOAD_IPC.DOWNLOAD_FILE_PAUSE}-${url}`, createIpcResponse({ success: true, msg: '已暂停下载', code: IPC_CODE.OK }))
      } else {
        e.reply(`${DOWNLOAD_IPC.DOWNLOAD_FILE_PAUSE}-${url}`, createIpcResponse({ success: false, msg: '文件未在下载中', code: IPC_CODE.NOT_FOUND, type: 'warning' }))
      }

    })

    // Note: comment cleaned
    ipcMain.on(DOWNLOAD_IPC.RESUME_DOWNLOAD, function (e, data) {
      LOGGER.debug("Resume download: " + data)
      data = JSON.parse(data)
      let { url } = data
      let t = that.downloadList[url]
      if (t) {
        t._downloadFileItem.resume()
      } else {
        that.downloadList[url] = { ...data }
        that.resumeDownload(data)
      }
      e.reply(`${DOWNLOAD_IPC.RESUME_DOWNLOAD}-${url}`, createIpcResponse({ success: true, msg: '已恢复下载', code: IPC_CODE.OK }))
    })

    // 取消下载
    ipcMain.on(DOWNLOAD_IPC.DOWNLOAD_CANCEL, function (e, data) {
      LOGGER.debug("Cancel download: " + JSON.stringify(data))
      let url = data
      let t = that.downloadList[url]
      if (t) {
        t._downloadFileItem.cancel()
        e.reply(`${DOWNLOAD_IPC.DOWNLOAD_CANCEL}-${url}`, createIpcResponse({ success: true, msg: '已取消下载', code: IPC_CODE.OK }))
      } else {
        e.reply(`${DOWNLOAD_IPC.DOWNLOAD_CANCEL}-${url}`, createIpcResponse({ success: false, msg: '文件未在下载中', code: IPC_CODE.NOT_FOUND }))
        // Note: comment cleaned
      }
    })

    // 打开调试
    ipcMain.on("toggle_dev_tools", function (event, arg) {
      that.mainWin.webContents.toggleDevTools();
    })

    //清除数据
    ipcMain.on(APP_IPC.CLEAR_DATA, function () {
      LOGGER.debug("Clear application data")
      const clearObj = {
        storages: ['appcache', 'filesystem', 'localstorage', 'shadercache', 'websql', 'serviceworkers', 'cachestorage'],
      };
      // 在主进程里调用示例代码
      if (that.mainWin) {
        that.mainWin.webContents.session.clearStorageData(clearObj).then(res => {
          app.relaunch()
          app.exit(0)
        })
      }
    })

    // 清除日志文件
    ipcMain.on(APP_IPC.CLEAR_LOGS, function (event) {
      const clearResult = that.clearAllLogFiles()
      event.reply(APP_IPC.CLEAR_LOGS, createIpcResponse({
        success: true,
        msg: `日志清理完成：共发现 ${clearResult.total} 个，成功清理 ${clearResult.cleared} 个，失败 ${clearResult.failed} 个`,
        code: IPC_CODE.OK,
        data: clearResult
      }))
    })

    // 重启
    ipcMain.on(APP_IPC.RESTART, function () {
      app.relaunch();
      app.exit(0)
    })

    // Note: comment cleaned
    ipcMain.on(APP_IPC.MIN_WINDOW, function () {
      that.mainWin.minimize()
    })

    // Note: comment cleaned
    ipcMain.on(APP_IPC.MAX_WINDOW, function () {
      if (that.mainWin.isMaximized()) {
        that.mainWin.unmaximize()
      } else {
        that.mainWin.maximize()
      }
    })

    // 关闭程序
    ipcMain.on(APP_IPC.CLOSE_WINDOW, function (event, data = {}) {
      const action = Number(data.action)
      if (action === 1 || action === 2) {
        that.handleCloseWindowAction(action)
      } else {
        that.handleCloseWindowAction()
      }
    })

    // 更新退出按钮行为
    ipcMain.on(APP_IPC.UPDATE_EXIT_ACTION, function (event, data = {}) {
      const action = Number(data.action)
      that.localStorage.exitAction = Number.isInteger(action) ? action : 0
      event.reply(APP_IPC.UPDATE_EXIT_ACTION, createIpcResponse({
        success: true,
        msg: '保存成功',
        code: IPC_CODE.OK,
        data: { action: that.localStorage.exitAction },
      }))
    })

    ipcMain.on(APP_IPC.OPEN_LINK, (event, url) => {
      shell.openExternal(url);
    })

    // 监听下载
    session.defaultSession.on('will-download', (e, item) => {
      try {
        const url = item.getURL()
        let downloadItem = that.downloadList[url] || {
          notSend: true
        };
        // Note: comment cleaned
        const totalBytes = item.getTotalBytes();
        // 设置下载路径
        const filePath = path.join(app.getPath("downloads"), item.getFilename());
        item.setSavePath(filePath);

        //缓存downitem
        downloadItem._downloadFileItem = item;
        downloadItem.path = item.getSavePath();
        downloadItem.eTag = item.getETag();
        downloadItem.urlChain = item.getURLChain();
        downloadItem.size = totalBytes
        downloadItem.lastModified = item.getLastModifiedTime()
        downloadItem.startTime = item.getStartTime();

        // 监听下载过程，并计算/设置进度条进度
        let lastBytes = 0;
        item.on('updated', (event, state) => {
          if (state === 'interrupted') {
            downloadItem.state = 'interrupted'
          } else if (state === 'progressing') {
            if (item.isPaused()) {
              downloadItem.state = 'paused'
            } else {
              let offset = item.getReceivedBytes();
              downloadItem.state = 'downloading';
              downloadItem.speed = offset - lastBytes;
              downloadItem.progress = parseInt((offset / totalBytes) * 100);
              lastBytes = offset
              downloadItem.offset = offset
            }
          }
          !downloadItem.notSend && that.mainWin.webContents.send(DOWNLOAD_IPC.UPDATE_DOWNLOAD_STATE, JSON.parse(JSON.stringify(downloadItem)));
        })

        // 下载完成
        item.once('done', (event, state) => {
          downloadItem.done = true
          switch (state) {
            case 'interrupted':
              downloadItem.state = 'interrupted-err'
              break;
            case 'cancelled':
              downloadItem.state = 'cancelled'
              break;
            default:
              downloadItem.state = 'completed'
              that.notification(downloadItem.path)
              break;
          }
          if (downloadItem.state !== 'cancelled') {
            !downloadItem.notSend && that.mainWin.webContents.send(DOWNLOAD_IPC.UPDATE_DOWNLOAD_STATE, JSON.parse(JSON.stringify(downloadItem)))
            if (state === "completed") {
              this.notifyChangeBg(url)
            }
          }
          //删除缓存
          delete that.downloadList[url]
          downloadItem = null;
          item = null;
        })

        // 恢复
        if (item.canResume) {
          item.resume()
        }

      } catch (error) {
        LOGGER.error("download error:", error)
      }
    })

  }

  /**
   * Note: comment cleaned.
   * @param data
   */
  start (data) {
    this.localStorage = JSON.parse(data);
    this.localStorage.logLevel = LOGGER.normalizeLogLevel(this.localStorage.logLevel)
    this.localStorage.logRetentionDays = normalizeLogRetentionDays(this.localStorage.logRetentionDays)
    this.localStorage.customLogRetentionDays = normalizeCustomLogRetentionDays(this.localStorage.customLogRetentionDays)
    LOGGER.setLogLevel(this.localStorage.logLevel)
    LOGGER.info(`Logger level is set to: ${this.localStorage.logLevel}`)
    LOGGER.info(`Log retention is set to: ${this.getEffectiveLogRetentionDays()} days`)
    this.clearExpiredLogFiles(this.getEffectiveLogRetentionDays())
    const downloadDir = this.resolveDownloadDir(true)

    let { width, height } = screen.getPrimaryDisplay().size; // Get primary display width/height
    let response = {
      "downloads": downloadDir,
      "desktopInfo": width + " x " + height
    }

    this.initImagesDir()
    const shouldPrefetchOnlineData =
      this.localStorage.switchModel === 'online' &&
      Number(this.localStorage.scheduleTime) !== 0
    if (shouldPrefetchOnlineData) {
      this.updatePageData().finally(() => {
        this.loadScheduler()
      })
    } else {
      this.loadScheduler()
    }

    this.loadAutoStart()
    this.setProxy()
    // Keep current wallpaper path in memory for style-only refresh operations.
    this.currentBgPath = this.getCurrentWallpaperPath() || this.currentBgPath
    this.loadLocalData()
    return JSON.stringify(response)
  }

  /**
   * Resolve absolute log directories to maintain.
   * @returns {String[]} Absolute log directory paths.
   */
  getLogDirectories () {
    return [
      path.resolve(process.cwd(), 'logs'),
      path.resolve(process.cwd(), 'logs', 'update')
    ]
  }

  /**
   * Collect all `.log` files from log directories.
   * @returns {String[]} Absolute `.log` file paths.
   */
  listAllLogFiles () {
    const directories = this.getLogDirectories()
    const collected = []
    const visited = new Set()

    const walk = (currentPath) => {
      if (!currentPath || visited.has(currentPath) || !fs.existsSync(currentPath)) {
        return
      }
      visited.add(currentPath)
      let entries = []
      try {
        entries = fs.readdirSync(currentPath, { withFileTypes: true })
      } catch (error) {
        LOGGER.warn(`Skip reading log directory: ${currentPath}`)
        return
      }
      entries.forEach((entry) => {
        const fullPath = path.join(currentPath, entry.name)
        if (entry.isDirectory()) {
          walk(fullPath)
          return
        }
        if (entry.isFile() && entry.name.toLowerCase().endsWith('.log')) {
          collected.push(fullPath)
        }
      })
    }

    directories.forEach((directory) => walk(directory))
    return collected
  }

  /**
   * Remove one log file safely.
   * @param {String} filePath Absolute log file path.
   * @returns {Boolean} True when file is removed or truncated.
   */
  removeLogFileSafely (filePath) {
    try {
      fs.unlinkSync(filePath)
      return true
    } catch (error) {
      try {
        fs.truncateSync(filePath, 0)
        return true
      } catch (truncateError) {
        LOGGER.warn(`Failed to clear log file: ${filePath}`)
        return false
      }
    }
  }

  /**
   * Clear all `.log` files under logs directories immediately.
   * @returns {{cleared:number,total:number}} Clear result.
   */
  clearAllLogFiles () {
    const files = this.listAllLogFiles()
    let cleared = 0
    files.forEach((filePath) => {
      if (this.removeLogFileSafely(filePath)) {
        cleared++
      }
    })
    const failed = files.length - cleared
    LOGGER.info(`Clear logs completed: cleared=${cleared}, failed=${failed}, total=${files.length}`)
    return { cleared, failed, total: files.length }
  }

  /**
   * Prune expired `.log` files by configured retention days.
   * @param {Number} retentionDays Keep recent N days.
   * @returns {{cleared:number,total:number,retentionDays:number}} Prune result.
   */
  clearExpiredLogFiles (retentionDays) {
    const normalizedDays = normalizeCustomLogRetentionDays(retentionDays)
    const files = this.listAllLogFiles()
    const now = Date.now()
    const threshold = now - normalizedDays * 24 * 60 * 60 * 1000
    let cleared = 0
    files.forEach((filePath) => {
      try {
        const stat = fs.statSync(filePath)
        const lastTime = Math.max(stat.mtimeMs || 0, stat.ctimeMs || 0)
        if (lastTime < threshold && this.removeLogFileSafely(filePath)) {
          cleared++
        }
      } catch (error) {
        LOGGER.warn(`Failed to inspect log file: ${filePath}`)
      }
    })
    LOGGER.info(`Prune logs completed: retentionDays=${normalizedDays}, cleared=${cleared}, total=${files.length}`)
    return { retentionDays: normalizedDays, cleared, total: files.length }
  }

  /**
   * Resolve effective retention days from options.
   * @returns {Number} Effective retention days.
   */
  getEffectiveLogRetentionDays () {
    const option = normalizeLogRetentionDays(this.localStorage.logRetentionDays)
    const customDays = normalizeCustomLogRetentionDays(this.localStorage.customLogRetentionDays)
    return option === -1 ? customDays : option
  }

  /**
   * 规范化下载目录，确保始终返回可用字符串路径。
   * @param {Boolean} syncToElectronPath 是否同步到 Electron 的 downloads 路径；`true` 表示同步。
   * @returns {String} 可用的下载目录绝对路径。
   */
  resolveDownloadDir (syncToElectronPath = true) {
    const configuredDir = this.localStorage && typeof this.localStorage.downloadDir === 'string'
      ? this.localStorage.downloadDir.trim()
      : ''
    const dirPath = configuredDir || app.getPath("downloads")

    if (!this.localStorage || typeof this.localStorage !== 'object') {
      this.localStorage = {}
    }
    this.localStorage.downloadDir = dirPath

    if (syncToElectronPath) {
      app.setPath("downloads", dirPath)
    }

    if (!configuredDir) {
      LOGGER.warn(`downloadDir is empty, fallback to system downloads directory: ${dirPath}`)
    }
    return dirPath
  }

  /**
   * 根据下载 URL 构建目标本地路径。
   * @param {String} url 壁纸下载地址；必须包含文件名部分。
   * @returns {String} 下载文件落盘绝对路径。
   */
  buildDownloadPathFromUrl (url) {
    const dirPath = this.resolveDownloadDir(true)
    const fileName = url.substr(url.lastIndexOf("/"))
    return path.join(dirPath, fileName)
  }

  getLocalData (page, size) {
    this.loadLocalData();
    LOGGER.info("getLocalData")

    let data;
    const start = (page - 1) * size
    const end = Math.min(start + size, this.localBgData.length)
    if (start < this.localBgData.length) {
      data = []
      for (let i = start; i < end; i++) {
        const item = this.localBgData[i];
        if (item.id.indexOf("wallhaven-") > -1) {
          let id = item.id.replace("wallhaven-", "");
          id = id.substr(0, id.indexOf("."))
          const hChar = id.substr(0, 2)
          item.src = `${TH_PREFIX}${hChar}/${id}.jpg`
        }
        item.base64 = this.base64Encode(item.path)
        data.push(item)
      }
    } else {
      data = []
    }

    const totalPage = Math.ceil(this.localBgData.length / size)
    return {
      'currentPage': page,
      'totalPage': totalPage,
      'data': data
    }
  }

  /**
   * Note: comment cleaned.
   */
  loadLocalData () {
    LOGGER.info("loadLocalData")

    const dirPath = this.resolveDownloadDir(true)
    this.initImagesDir()

    let that = this;
    this.localBgData.length = 0
    let files = []
    try {
      files = fs.readdirSync(dirPath)
    } catch (error) {
      LOGGER.error(`Load local data failed, invalid directory: ${dirPath}`, error)
      return
    }


    // Note: comment cleaned
    files.forEach(function (fileName) {


      // Note: comment cleaned
      let curPath = path.join(dirPath, fileName);
      let isImg = false
      let fileType = ""
      if (fileName.indexOf(".") > -1) {
        fileType = fileName.split(".")[1]
        if (IMG_FILE_TYPE.indexOf(fileType) > -1) {
          isImg = true
        }
      }
      if (isImg) {
        // Note: comment cleaned
        const stats = fs.statSync(curPath);
        if (stats.isFile() && stats.size > 0) {
          try {
            const imageSize = imageSizeof(curPath);
            const item = {
              "id": fileName,
              "path": curPath,
              "resolution": `${imageSize.width} x ${imageSize.height}`,
              "file_size": stats.size,
              "file_type": fileType,
              "ctime": stats.ctime.getTime()
            }
            that.localBgData.push(item)
          } catch (e) {
            // LOGGER.error(e)
          }
        }
      }
    });
    that.localBgData.sort((a, b) => {
      return b.ctime - a.ctime;
    })
  }

  /**
   * 加载定时切换器。
   */
  loadScheduler () {
    if (this.schedulerId !== null) {
      clearInterval(this.schedulerId)
    }
    if (this.localStorage.scheduleTime !== 0) {
      let scheduleTime
      if (this.localStorage.scheduleTime === -1) {
        scheduleTime = this.localStorage.customScheduleTime
      } else {
        scheduleTime = this.localStorage.scheduleTime
      }
      LOGGER.debug(`Scheduled switching is enabled, interval: ${scheduleTime} minutes`)
      let scheduleMills = scheduleTime * 60000
      this.schedulerId = setInterval(() => {
        this.nextBg()
      }, scheduleMills)
    } else {
      LOGGER.debug('Scheduled switching is disabled')
    }
  }

  /**
   * Note: comment cleaned.
   */
  loadAutoStart () {
    // Note: comment cleaned
    if (this.localStorage.autoStart === 0) {
      // Note: comment cleaned
      LOGGER.debug("Auto start: OFF")
      app.setLoginItemSettings({
        openAtLogin: false,
      });
    } else {
      // Note: comment cleaned
      LOGGER.debug("Auto start: ON")
      app.setLoginItemSettings({
        openAtLogin: true,
        openAsHidden: true,
        args: ["--autoStart"]
      });
    }
  }

  /**
   * Note: comment cleaned.
   */
  setProxy (proxy) {
    if (proxy === undefined) {
      proxy = this.localStorage.proxy
    }
    LOGGER.info(`Proxy params: enabled=${proxy.enable}, protocol=${proxy.protocol}, host=${proxy.address}, port=${proxy.port}`);
    this.localStorage.proxy = proxy;
    if (proxy.enable !== true || proxy.address === "" || proxy.port === "") {
      LOGGER.info("Close network proxy");
      this.mainWin.webContents.session.setProxy({ mode: "system" });
    } else {
      LOGGER.info("Enable network proxy");
      const protocol = String(proxy.protocol || 'http').toLowerCase()
      const normalizedProtocol = protocol === 'socks' ? 'socks5' : protocol
      this.mainWin.webContents.session.setProxy({
        mode: "fixed_servers",
        proxyRules: normalizedProtocol + "://" + proxy.address + ":" + proxy.port
      });
    }
  }

  /**
   * Note: comment cleaned.
   */
  closeProxy () {
    this.mainWin.webContents.session.setProxy({ mode: "system" });
  }

  /**
   * 关闭
   */
  close () {
    LOGGER.info('Application is closing, saving state')
    if (this.schedulerId !== null) {
      clearInterval(this.schedulerId)
    }
    for (let key in this.downloadList) {
      if (this.downloadList.hasOwnProperty(key)) {
        let element = this.downloadList[key];
        if (element._downloadFileItem) {
          element._downloadFileItem.pause()
          element._downloadFileItem = null
        }
      }
    }
  }

  /**
   * 处理标题栏关闭按钮行为。
   * @param {void} 无参数。
   * @returns {void} 按配置执行“询问/托盘/退出”。
   */
  handleCloseWindowAction (overrideAction) {
    const action = Number.isInteger(Number(overrideAction))
      ? Number(overrideAction)
      : Number(this.localStorage.exitAction ?? 0)
    if (action === 1) {
      this.minimizeToTray()
      return
    }
    if (action === 2) {
      this.quitApplication()
      return
    }
    const selectIndex = dialog.showMessageBoxSync(this.mainWin, {
      type: 'question',
      title: '退出应用',
      message: '请选择关闭行为',
      buttons: ['最小化到托盘', '退出应用', '取消'],
      defaultId: 0,
      cancelId: 2,
      noLink: true
    })
    if (selectIndex === 0) {
      this.minimizeToTray()
      return
    }
    if (selectIndex === 1) {
      this.quitApplication()
    }
  }

  /**
   * 最小化到托盘并提示用户。
   * @param {void} 无参数。
   * @returns {void} 仅隐藏主窗口与弹出通知。
   */
  minimizeToTray () {
    LOGGER.debug("Minimize to tray")
    this.mainWin.hide()
    new Notification({
      title: "提示",
      body: `${APP_NAME} 已最小化到托盘`,
      icon: path.join(__dirname, 'app.png')
    }).show()
  }

  /**
   * 正常退出应用并清理任务状态。
   * @param {void} 无参数。
   * @returns {void} 关闭下载任务并退出应用。
   */
  quitApplication () {
    LOGGER.debug("Quit application")
    this.close()
    app.exit(0)
  }

  /**
   * Note: comment cleaned.
   */
  initImagesDir () {
    if (!fs.existsSync(this.localStorage.downloadDir)) {
      fs.mkdirSync(this.localStorage.downloadDir)
      LOGGER.debug(`Directory does not exist and was created: ${this.localStorage.downloadDir}`)
    }
  }

  /**
   * 更新页面参数
   */
  updatePageParams (data) {
    this.localStorage.apiParams = data;
    this.localStorage.pageIndex = 0
    this.localStorage.currentPage = 1
    return this.updatePageData()
  }

  /**
   * 更新配置
   */
  updateConfig (data) {
    let that = this
    this.setProxy(data.proxy)
    that.localStorage.scheduleTime = data.scheduleTime;
    that.localStorage.customScheduleTime = data.customScheduleTime;
    that.loadScheduler()
    that.localStorage.downloadDir = typeof data.downloadDir === 'string' ? data.downloadDir : ''
    that.resolveDownloadDir(true)
    that.initImagesDir()
    that.localStorage.switchModel = data.switchModel;
    that.localStorage.autoStart = data.autoStart;
    that.localStorage.exitAction = Number.isInteger(Number(data.exitAction)) ? Number(data.exitAction) : 0;
    that.localStorage.logLevel = LOGGER.normalizeLogLevel(
      data.logLevel || that.localStorage.logLevel
    )
    that.localStorage.logRetentionDays = normalizeLogRetentionDays(
      data.logRetentionDays != null ? data.logRetentionDays : that.localStorage.logRetentionDays
    )
    that.localStorage.customLogRetentionDays = normalizeCustomLogRetentionDays(
      data.customLogRetentionDays != null ? data.customLogRetentionDays : that.localStorage.customLogRetentionDays
    )
    LOGGER.setLogLevel(that.localStorage.logLevel)
    LOGGER.info(`Logger level changed to: ${that.localStorage.logLevel}`)
    LOGGER.info(`Log retention changed to: ${that.getEffectiveLogRetentionDays()} days`)
    that.clearExpiredLogFiles(that.getEffectiveLogRetentionDays())
    that.localStorage.appBgImage = data.appBgImage || '';
    this.loadAutoStart()
    if ((that.localStorage.fullModel !== data.fullModel)
      || (that.localStorage.bgColor !== data.bgColor)) {
      that.localStorage.fullModel = data.fullModel;
      that.localStorage.bgColor = data.bgColor;
      this.refreshBg()
    }
    that.localStorage.apiSwitch = data.apiSwitch;

    this.mainWin.webContents.send(APP_IPC.SAVE_CONFIG, createIpcResponse({ success: true, msg: '保存成功', code: IPC_CODE.OK }))
  }

  /**
   * Note: comment cleaned.
   */
  async updatePageData () {
    const apiParams = this.localStorage.apiParams || {}

    const params = {
      ...apiParams,
      page: this.localStorage.currentPage
    }

    await this.wallhavenApi.search(params,
      (data) => {
        if (data) {
          LOGGER.info("更新内存数据成功")
          if (this.localStorage.totalPage > data['meta']['last_page']) {
            this.localStorage.currentPage = 1
            this.localStorage.totalPage = data['meta']['last_page']
            this.updatePageData()
          } else {
            this.localStorage.totalPage = data['meta']['last_page']
            this.pageData.length = 0
            for (let i in data['data']) {
              let imgItem = data['data'][i]
              let item = {
                "id": imgItem.id,
                'url': imgItem['path'],
                "size": imgItem['file_size'],
                'colors': imgItem['colors'],
                'small': imgItem['thumbs']['small'],
                'resolution': imgItem['resolution']
              }
              this.pageData.push(item)
            }
          }
        } else {
          LOGGER.error("更新内存数据失败")
        }
      })
  }

  /**
   * 上一张壁纸。
   */
  lastBg () {
    if (this.localStorage.switchModel === 'online') {
      if ((0 < this.localStorage.pageIndex && this.localStorage.pageIndex < this.pageData.length) || (
        this.localStorage.currentPage > 1)) {
        if (0 < this.localStorage.pageIndex < this.pageData.length) {
          this.localStorage.pageIndex--;
          this.downAndChangeBg(this.pageData[this.localStorage.pageIndex])
        } else {
          this.localStorage.pageIndex = 0
          this.localStorage.currentPage--
          this.updatePageData().then(r => {
            this.downAndChangeBg(this.pageData[this.localStorage.pageIndex])
          })
        }
      } else {
        this.localStorage.currentPage = this.localStorage.totalPage
        this.updatePageData().then(r => {
          this.localStorage.pageIndex = this.pageData.length - 1
          this.downAndChangeBg(this.pageData[this.localStorage.pageIndex])
        })
      }
    } else {
      this.loadLocalData()
      if (this.localBgData.length > 0) {
        if (this.localStorage.local_bg_index > 0) {
          this.localStorage.local_bg_index--
        } else {
          this.localStorage.local_bg_index = this.localBgData.length - 1
        }
        this.doLocalChange()
      }
    }
  }

  /**
   * 下一张壁纸。
   */
  nextBg () {
    if (this.localStorage.switchModel === 'online') {
      if ((this.localStorage.pageIndex < this.pageData.length - 1) || (
        this.localStorage.currentPage < this.localStorage.totalPage)) {
        if (this.localStorage.pageIndex < this.pageData.length - 1) {
          this.localStorage.pageIndex++
          this.downAndChangeBg(this.pageData[this.localStorage.pageIndex])
        } else {
          this.localStorage.pageIndex = 0
          this.localStorage.currentPage++
          this.updatePageData().then(r => {
            this.downAndChangeBg(this.pageData[this.localStorage.pageIndex])
          })
        }
      } else {
        this.localStorage.currentPage = 1
        this.localStorage.pageIndex = 0
        this.updatePageData().then(r => {
          console.log(r)
          this.downAndChangeBg(this.pageData[this.localStorage.pageIndex])
        })
      }
    } else {
      this.loadLocalData()
      if (this.localBgData.length > 0) {
        if (this.localStorage.local_bg_index < this.localBgData.length - 1) {
          this.localStorage.local_bg_index++
        } else {
          this.localStorage.local_bg_index = 0
        }
        this.doLocalChange()
      }
    }
  }

  /**
   * Note: comment cleaned.
   */
  notifyChangeBg (url) {
    if (url === this.currentBgUrl) {
      let fileName = url.substr(url.lastIndexOf("/"))
      let filePath = path.join(this.resolveDownloadDir(true), fileName)
      this.doChangeBg(filePath, this.currentBgTraceId || buildTraceId('notify-change'))
    }
  }

  /**
   * Note: comment cleaned.
   * Note: comment cleaned.
   * Note: comment cleaned.
   */
  async doChangeBg (pathValue, traceId = '') {
    if (!pathValue) {
      LOGGER.warn("Skip wallpaper change because path is empty")
      return
    }
    const logTraceId = traceId || buildTraceId('do-change')
    const bgColorStr = COLOR_REG.exec(this.localStorage.bgColor)[1].trim().split(",").join("")
    const model = Number.isInteger(Number(this.localStorage.fullModel)) && BG_MODEL[Number(this.localStorage.fullModel)] ? Number(this.localStorage.fullModel) : 0
    const displaySnapshot = screen.getAllDisplays().map((display, index) => ({
      index,
      id: Number(display.id),
      name: display.label && display.label.trim() !== '' ? display.label : `Display-${index + 1}`,
      bounds: display.bounds
    }))
    LOGGER.info(`[${logTraceId}] Start change wallpaper, path=${pathValue}, applyTarget=all_displays, model=${model}, bgColor=${bgColorStr}`)
    LOGGER.info(`[${logTraceId}] Display snapshot: ${JSON.stringify(displaySnapshot)}`)
    this.currentBgPath = pathValue
    this.currentBgTraceId = logTraceId

    await regUtils.addKey("HKEY_CURRENT_USER\\Control Panel\\Desktop", "WallpaperStyle", BG_MODEL[model][0])
    await regUtils.addKey("HKEY_CURRENT_USER\\Control Panel\\Desktop", "TileWallpaper", BG_MODEL[model][1])
    await regUtils.addKey("HKEY_CURRENT_USER\\Control Panel\\Colors", "Background", bgColorStr)

    await this.setWallpaperByDesktopWallpaperApi(pathValue, model, logTraceId)
    LOGGER.info(`[${logTraceId}] Wallpaper applied: ${pathValue}`)
  }

  /**
   * Set wallpaper with Windows IDesktopWallpaper COM API.
   * @param {String} imagePath Local absolute image path.
   * @param {Number} model Fill mode index from settings.
   * @param {String} traceId Trace id for one wallpaper change flow.
   */
  async setWallpaperByDesktopWallpaperApi (imagePath, model = 0, traceId = '') {
    const logTraceId = traceId || buildTraceId('set-wallpaper')
    const normalizedModel = Number.isInteger(Number(model)) && DESKTOP_WALLPAPER_POSITION[Number(model)] != null
      ? Number(model)
      : 0
    const position = DESKTOP_WALLPAPER_POSITION[normalizedModel]
    const payload = {
      path: imagePath,
      position,
    }
    LOGGER.info(`[${logTraceId}] DesktopWallpaper payload: ${JSON.stringify(payload)}`)

    const psScript = `
$ErrorActionPreference = 'Stop'
$payload = $env:WALLHAVEN_PAYLOAD | ConvertFrom-Json

Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
[ComImport, Guid("B92B56A9-8B55-4E14-9A89-0199BBB6F93B"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface IDesktopWallpaper
{
  void SetWallpaper([MarshalAs(UnmanagedType.LPWStr)] string monitorID, [MarshalAs(UnmanagedType.LPWStr)] string wallpaper);
  [return: MarshalAs(UnmanagedType.LPWStr)]
  string GetWallpaper([MarshalAs(UnmanagedType.LPWStr)] string monitorID);
  void GetMonitorDevicePathAt(uint monitorIndex, [MarshalAs(UnmanagedType.LPWStr)] out string monitorID);
  void GetMonitorDevicePathCount(out uint count);
  void GetMonitorRECT([MarshalAs(UnmanagedType.LPWStr)] string monitorID, IntPtr displayRect);
  void SetBackgroundColor(uint color);
  void GetBackgroundColor(out uint color);
  void SetPosition(uint position);
  void GetPosition(out uint position);
  void SetSlideshow(IntPtr items);
  void GetSlideshow(out IntPtr items);
  void SetSlideshowOptions(uint options, uint slideshowTick);
  void GetSlideshowOptions(out uint options, out uint slideshowTick);
  void AdvanceSlideshow([MarshalAs(UnmanagedType.LPWStr)] string monitorID, uint direction);
  void GetStatus(out uint state);
  void Enable([MarshalAs(UnmanagedType.Bool)] bool enable);
}

public static class DesktopWallpaperBridge
{
  private static IDesktopWallpaper CreateApi()
  {
    var type = Type.GetTypeFromCLSID(new Guid("C2CF3110-460E-4FC1-B9D0-8A1C0C9CC4BD"));
    return (IDesktopWallpaper)Activator.CreateInstance(type);
  }

  public static void SetWallpaperForAll(string wallpaperPath)
  {
    var api = CreateApi();
    api.SetWallpaper(null, wallpaperPath);
  }

  public static void SetPosition(uint position)
  {
    var api = CreateApi();
    api.SetPosition(position);
  }
}
"@

[DesktopWallpaperBridge]::SetPosition([uint32]$payload.position)
Write-Output "mode=all_displays"
[DesktopWallpaperBridge]::SetWallpaperForAll([string]$payload.path)
`
    const startedAt = Date.now()
    try {
      const output = childProcess.execFileSync(
        'powershell.exe',
        ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', psScript],
        {
          windowsHide: true,
          maxBuffer: 1024 * 1024 * 10,
          env: {
            ...process.env,
            WALLHAVEN_PAYLOAD: JSON.stringify(payload)
          }
        }
      )
      const outputText = decodeShellOutput(output)
      if (outputText) {
        LOGGER.info(`[${logTraceId}] DesktopWallpaper PowerShell output:\n${outputText}`)
      }
      LOGGER.info(`[${logTraceId}] DesktopWallpaper apply finished in ${Date.now() - startedAt}ms`)
    } catch (error) {
      const stdoutText = decodeShellOutput(error && error.stdout)
      const stderrText = decodeShellOutput(error && error.stderr)
      LOGGER.error(`[${logTraceId}] DesktopWallpaper apply failed: ${error && error.message ? error.message : 'unknown error'}`)
      if (stdoutText) {
        LOGGER.error(`[${logTraceId}] DesktopWallpaper stdout:\n${stdoutText}`)
      }
      if (stderrText) {
        LOGGER.error(`[${logTraceId}] DesktopWallpaper stderr:\n${stderrText}`)
      }
      throw error
    }
  }
  /**
   * Note: comment cleaned.
   * Note: comment cleaned.
   */
  getCurrentWallpaperPath () {
    try {
      const outputBuffer = childProcess.execSync('reg query "HKCU\\Control Panel\\Desktop" /v WallPaper', {
        windowsHide: true
      })
      const text = iconv.decode(outputBuffer, 'cp936')
      const match = text.match(/WallPaper\s+REG_SZ\s+(.+)$/m)
      return match ? match[1].trim() : ''
    } catch (err) {
      LOGGER.warn("Failed to read wallpaper path from registry")
      return ''
    }
  }
  refreshBg () {
    const pathValue = this.currentBgPath || this.getCurrentWallpaperPath()
    if (!pathValue) {
      LOGGER.warn("Skip refresh wallpaper because current path is unavailable")
      return
    }
    this.doChangeBg(pathValue, this.currentBgTraceId || buildTraceId('refresh-bg'))
  }

  /**
   * Note: comment cleaned.
   */
  doLocalChange () {
    const bgPath = this.localBgData[this.localStorage.local_bg_index].path;
    this.doChangeBg(bgPath, buildTraceId('local-bg'));
  }

  /**
   * 下载壁纸,然后切换
   * @param data
   */
  downAndChangeBg (data) {
    if (data) {
      let { url, traceId } = data
      if (typeof url !== 'string' || url.trim() === '') {
        LOGGER.error("Switch wallpaper failed: invalid url")
        return
      }
      const logTraceId = traceId || buildTraceId('download-change')
      this.currentBgUrl = url
      this.currentBgTraceId = logTraceId
      const filePath = this.buildDownloadPathFromUrl(url)
      LOGGER.info(`[${logTraceId}] Prepare download-and-change, url=${url}, applyTarget=all_displays, localPath=${filePath}`)
      if (!this.downloadList[url]) {
        fs.access(filePath, fs.constants.F_OK, err => {
          if (err) {
            LOGGER.info(`[${logTraceId}] Wallpaper file not found locally, start download: ${url}`)
            this.downloadList[url] = { ...data }
            this.downloadFile(url)
          } else {
            LOGGER.info(`[${logTraceId}] Wallpaper file already exists locally, change directly`)
            this.notifyChangeBg(url)
          }
        })
      }
    } else {
      LOGGER.error("切换壁纸失败：data is undefined.")
    }
  }

  /**
   * 下载文件
   * @param url
   */
  downloadFile (url) {
    session.defaultSession.downloadURL(url)
  }

  // 恢复下载
  resumeDownload = (obj = {}) => {
    let { path = '', urlChain = [], offset = 0, size = 0, lastModified, eTag, startTime } = obj;
    if (!path || urlChain.length === 0 || size === 0) {
      return;
    }
    session.defaultSession.createInterruptedDownload({
      path, urlChain, offset, length: size, lastModified, eTag, startTime
    })
  }

  notification = (url) => {
    // let noti = new Notification({
    //     title: "下载成功",
    //     bodyString: url,
    //     silentBoolean: false,
    //     icon: url
    // })
    // noti.show()
    // noti.once("click", () => {
    //     shell.showItemInFolder(url)
    // })
  }

  /**
   * 文件转base64
   */
  base64Encode = file => {
    let bitmap = fs.readFileSync(file);
    let fileType = file.split(".")[1]
    if ("jpg" === fileType) {
      fileType = "jpeg"
    }
    return `data:image/${fileType};base64,${Buffer.from(bitmap).toString('base64')}`;
  }
}

module.exports = Wallhaven;





