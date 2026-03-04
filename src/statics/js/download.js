import DOWNLOAD_IPC from "../../../electron/common/downloadIPC.cjs"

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
 * 下载文件
 * @param {*} item
 */
export const downloadFile = (item) => {
  window.ipcRenderer.send(DOWNLOAD_IPC.DOWNLOAD_FILE, item)
  return new Promise((resolve, reject) => {
    window.ipcRenderer.once(`${DOWNLOAD_IPC.DOWNLOAD_FILE}-${item.url}`, (data) => resolve(normalizeIpcResponse(data)))
  })
}

/**
 * 暂停下载
 * @param {*} url
 */
export const pauseDownload = (url) => {
  window.ipcRenderer.send(DOWNLOAD_IPC.DOWNLOAD_FILE_PAUSE, url)
  return new Promise((resolve, reject) => {
    window.ipcRenderer.once(`${DOWNLOAD_IPC.DOWNLOAD_FILE_PAUSE}-${url}`, (data) => resolve(normalizeIpcResponse(data)))
  })
}

/**
 * 更新下载状态
 * @param {*} updateData
 */
export const updateDownloadState = (updateData) => {
  window.ipcRenderer.on(DOWNLOAD_IPC.UPDATE_DOWNLOAD_STATE, function (data) {
    updateData(data)
  })
}

/**
 * 断点下载恢复
 * @param {*} data
 */
export const resumeDownload = (data) => {
  const payload = typeof data === 'string' ? data : JSON.stringify(data || {})
  let parsed = {}
  try {
    parsed = JSON.parse(payload)
  } catch (e) {
    parsed = {}
  }
  const url = parsed.url || ''
  window.ipcRenderer.send(DOWNLOAD_IPC.RESUME_DOWNLOAD, payload)
  return new Promise((resolve, reject) => {
    window.ipcRenderer.once(`${DOWNLOAD_IPC.RESUME_DOWNLOAD}-${url}`, (resData) => resolve(normalizeIpcResponse(resData)))
  })
}

/**
 * 取消下载
 * @param {*} url
 */
export const cancelDownload = (url) => {
  window.ipcRenderer.send(DOWNLOAD_IPC.DOWNLOAD_CANCEL, url)
  return new Promise((resolve, reject) => {
    window.ipcRenderer.once(`${DOWNLOAD_IPC.DOWNLOAD_CANCEL}-${url}`, (data) => resolve(normalizeIpcResponse(data)))
  })
}

