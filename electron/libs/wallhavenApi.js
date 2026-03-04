const LOGGER = require('../logger');
const { ipcMain } = require('electron');
const API_IPC = require('../common/apiIPC.cjs');

module.exports = class WallhavenApi {
  constructor(mainWindow) {
    this.mainWindow = mainWindow;
  }

  /**
   * Check whether the error is caused by a broken IPC pipe.
   * @param {Error} error Runtime error object.
   * @returns {boolean} True when the error is EPIPE/broken pipe.
   */
  isBrokenPipeError(error) {
    if (!error) {
      return false;
    }
    const message = String(error.message || '').toLowerCase();
    return error.code === 'EPIPE' || message.includes('broken pipe') || message.includes('epipe');
  }

  /**
   * Send search params to renderer and wait for response.
   * @param {Object} params Search parameters for wallhaven API.
   * @param {(data: any) => void} callback Callback that receives renderer response data.
   */
  search(params, callback) {
    if (!ipcMain || typeof ipcMain.once !== 'function') {
      LOGGER.warn('Skip search IPC because ipcMain is unavailable.');
      if (typeof callback === 'function') {
        callback(null);
      }
      return;
    }

    const webContents = this.mainWindow && this.mainWindow.webContents;
    const done = (data) => {
      if (typeof callback === 'function') {
        callback(data);
      }
    };

    if (!webContents || webContents.isDestroyed()) {
      LOGGER.warn('Skip search IPC because renderer is not available.');
      done(null);
      return;
    }

    let timer = null;
    const onReply = (event, data) => {
      if (timer) {
        clearTimeout(timer);
      }
      done(data);
    };

    try {
      ipcMain.once(API_IPC.SEARCH, onReply);
      webContents.send(API_IPC.SEARCH, params);

      // Renderer might be reloading; avoid hanging callback forever.
      timer = setTimeout(() => {
        ipcMain.removeListener(API_IPC.SEARCH, onReply);
        LOGGER.warn('Search IPC timeout, renderer may be reloading.');
        done(null);
      }, 10000);
    } catch (error) {
      ipcMain.removeListener(API_IPC.SEARCH, onReply);
      if (this.isBrokenPipeError(error)) {
        LOGGER.warn('Search IPC interrupted by renderer reload (EPIPE).');
      } else {
        LOGGER.error('Search IPC failed:', error);
      }
      done(null);
    }
  }
};
