import APP_IPC from "../../../electron/common/appIPC.cjs"
const APP_START_EVENT = "wallhaven-app-started"

/**
 * Normalize IPC response to a unified structure.
 * @param {*} payload Raw payload from main process.
 * @returns {{success:boolean,code:string,type:string,msg:string,data:Object|null}}
 */
const normalizeIpcResponse = (payload) => {
  if (payload && typeof payload === 'object' && Object.prototype.hasOwnProperty.call(payload, 'success')) {
    return {
      success: Boolean(payload.success),
      code: payload.code || (payload.success ? 'OK' : 'INTERNAL_ERROR'),
      type: payload.type || (payload.success ? 'success' : 'error'),
      msg: payload.msg || '',
      data: payload.data || null,
    }
  }
  if (typeof payload === 'string') {
    return {
      success: true,
      code: 'OK',
      type: 'success',
      msg: payload,
      data: null,
    }
  }
  return {
    success: false,
    code: 'INVALID_IPC_RESPONSE',
    type: 'error',
    msg: '主进程返回数据格式异常',
    data: null,
  }
}

/**
 * 启动应用并同步启动信息。
 * @param {Object} obj 启动参数对象。
 * @param {Object} viewData 根组件视图数据对象。
 */
export const start = (obj, viewData) => {
  window.__WALLHAVEN_APP_STARTED__ = false
  window.ipcRenderer.send(APP_IPC.START, obj)
  window.ipcRenderer.once(APP_IPC.START, (data) => {
    let response = JSON.parse(data)
    localStorage.setItem('downloadDir', response.downloads)
    viewData.desktopInfo = response.desktopInfo
    window.__WALLHAVEN_APP_STARTED__ = true
    window.dispatchEvent(new CustomEvent(APP_START_EVENT, {
      detail: {
        downloadDir: response.downloads
      }
    }))
  })
}

/**
 * 获取本地壁纸分页数据。
 * @param {Object} params 分页参数。
 */
export const getLocalData = (params) => {
  const requestParams = {
    ...params,
    downloadDir: localStorage.getItem('downloadDir') || ''
  }
  window.ipcRenderer.send(APP_IPC.GET_DOWNLOADED_IMG, requestParams)
  return new Promise((resolve, reject) => {
    window.ipcRenderer.once(APP_IPC.GET_DOWNLOADED_IMG, (data) => resolve(data))
  })
}

/**
 * 更新在线切换参数。
 * @param {Object} params 在线参数对象。
 */
export const updatePageParams = (params) => {
  window.ipcRenderer.send(APP_IPC.UPDATE_PAGE_PARAMS, params)
  return new Promise((resolve, reject) => {
    window.ipcRenderer.once(APP_IPC.UPDATE_PAGE_PARAMS, (data) => resolve(normalizeIpcResponse(data)))
  })
}

/**
 * 更新应用配置。
 * @param {Object} params 配置对象。
 */
export const updateConfig = (params) => {
  window.ipcRenderer.send(APP_IPC.SAVE_CONFIG, JSON.stringify(params))
  return new Promise((resolve, reject) => {
    window.ipcRenderer.once(APP_IPC.SAVE_CONFIG, (data) => resolve(normalizeIpcResponse(data)))
  })
}

/**
 * 通知主进程关闭代理。
 */
export const sendCloseProxy = () => {
  window.ipcRenderer.send(APP_IPC.CLOSE_PROXY, {})
}

/**
 * 切换壁纸。
 * @param {Object} data 壁纸信息。
 */
export const changeBg = (data) => {
  window.ipcRenderer.send(APP_IPC.CHANGE_BG, data)
  return new Promise((resolve, reject) => {
    window.ipcRenderer.once(APP_IPC.CHANGE_BG, (data) => resolve(normalizeIpcResponse(data)))
  })
}

/**
 * 选择文件夹。
 * @param {*} data 默认目录。
 */
export const showOpenDialogSync = (data) => {
  window.ipcRenderer.send(APP_IPC.SELECT_FOLDER_DIALOG, data)
  return new Promise((resolve, reject) => {
    window.ipcRenderer.once(APP_IPC.SELECT_FOLDER_DIALOG, (data) => resolve(data))
  })
}

/**
 * 选择本地图片文件。
 * @param {*} data 默认目录。
 */
export const showOpenImageDialog = (data) => {
  window.ipcRenderer.send(APP_IPC.SELECT_IMAGE_DIALOG, data)
  return new Promise((resolve, reject) => {
    window.ipcRenderer.once(APP_IPC.SELECT_IMAGE_DIALOG, (path) => resolve(path))
  })
}

/**
 * 打开文件夹。
 * @param {*} data 文件夹路径。
 */
export const openFolder = (data) => {
  window.ipcRenderer.send(APP_IPC.OPEN_FOLDER, data)
  return new Promise((resolve, reject) => {
    window.ipcRenderer.once(APP_IPC.OPEN_FOLDER, (data) => resolve(normalizeIpcResponse(data)))
  })
}

/**
 * 在资源管理器中定位文件。
 * @param {*} data 文件路径。
 */
export const showItemInFolder = (data) => {
  window.ipcRenderer.send(APP_IPC.SHOW_FILE_FOLDER, data)
  return new Promise((resolve, reject) => {
    window.ipcRenderer.once(APP_IPC.SHOW_FILE_FOLDER, (data) => resolve(normalizeIpcResponse(data)))
  })
}

/**
 * 删除文件。
 * @param {*} path 文件路径。
 */
export const deleteFile = (path) => {
  window.ipcRenderer.send(APP_IPC.DELETE_FILE, path)
  return new Promise((resolve, reject) => {
    window.ipcRenderer.once(APP_IPC.DELETE_FILE, (data) => resolve(normalizeIpcResponse(data)))
  })
}

/**
 * 清除应用数据。
 */
export const clearData = () => {
  window.ipcRenderer.send(APP_IPC.CLEAR_DATA, {})
}

/**
 * 清除日志文件。
 * @returns {Promise<{success:boolean,code:string,type:string,msg:string,data:Object|null}>}
 */
export const clearLogs = () => {
  window.ipcRenderer.send(APP_IPC.CLEAR_LOGS, {})
  return new Promise((resolve, reject) => {
    window.ipcRenderer.once(APP_IPC.CLEAR_LOGS, (data) => resolve(normalizeIpcResponse(data)))
  })
}

export const minWindow = () => {
  window.ipcRenderer.send(APP_IPC.MIN_WINDOW)
}

export const maxWindow = () => {
  window.ipcRenderer.send(APP_IPC.MAX_WINDOW)
}

/**
 * 关闭窗口。
 * @param {Object} data 关闭行为参数。
 * @param {Number} data.action 关闭动作：1=最小化到托盘，2=退出应用。
 */
export const closeWindow = (data = {}) => {
  window.ipcRenderer.send(APP_IPC.CLOSE_WINDOW, data)
}

/**
 * 更新退出行为。
 * @param {Number} action 退出动作：0=每次询问，1=最小化到托盘，2=退出应用。
 * @returns {Promise<Object>} 主进程返回结果。
 */
export const updateExitAction = (action) => {
  window.ipcRenderer.send(APP_IPC.UPDATE_EXIT_ACTION, { action })
  return new Promise((resolve, reject) => {
    window.ipcRenderer.once(APP_IPC.UPDATE_EXIT_ACTION, (data) => resolve(normalizeIpcResponse(data)))
  })
}

/**
 * 使用默认浏览器打开链接。
 * @param {String} url 链接地址。
 */
export const openLink = (url) => {
  window.ipcRenderer.send(APP_IPC.OPEN_LINK, url)
}