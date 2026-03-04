const { ipcMain } = require('electron');
const logger = require('electron-log');
const APP_LOGGER = require('./logger');
const path = require('path');
const IPC = require('./common/updateIPC.cjs');

const updaterLogger = logger.create('updater');
const appLogLevel = APP_LOGGER.normalizeLogLevel(APP_LOGGER.transports.file.level);
updaterLogger.transports.file.level = appLogLevel;
updaterLogger.transports.file.maxSize = 1002430; // ~1MB
updaterLogger.transports.file.format = '[{y}-{m}-{d} {h}:{i}:{s}.{ms}] [{level}]{scope} {text}';
updaterLogger.transports.console.level = appLogLevel;
updaterLogger.transports.console.format = '[{y}-{m}-{d} {h}:{i}:{s}.{ms}] [{level}]{scope} {text}';
updaterLogger.transports.file.resolvePath = () => {
  const now = new Date();
  const date = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
  return path.join('logs/update', `${date}.log`);
};

/**
 * Setup auto-update listeners and trigger update check.
 * @param {import('electron').App} app Electron app instance.
 * @param {import('electron').BrowserWindow} mainWindow Main window used to send IPC events.
 */
function checkUpdate(app, mainWindow) {
  const { autoUpdater } = require('electron-updater');

  updaterLogger.info('Check for updates');
  autoUpdater.logger = updaterLogger;

  // Optional local debug feed:
  // autoUpdater.setFeedURL('http://localhost:5173/');
  // autoUpdater.updateConfigPath = path.join(__dirname, '../dev-app-update.yml');

  autoUpdater.autoDownload = false;
  autoUpdater.checkForUpdates();

  autoUpdater.on('error', (err) => {
    updaterLogger.error(`Update error: ${err}`);
    mainWindow.webContents.send(IPC.UPDATE_ERROR, err);
  });

  autoUpdater.on('update-available', (info) => {
    updaterLogger.info(`Update available: ${JSON.stringify(info)}`);
    mainWindow.webContents.send(IPC.UPDATE_AVAILABLE, info);
  });

  autoUpdater.on('update-not-available', (info) => {
    updaterLogger.info(`No update available: ${JSON.stringify(info)}`);
  });

  ipcMain.on(IPC.DOWNLOAD_UPDATE, () => {
    autoUpdater.downloadUpdate().then((downloadPath) => {
      updaterLogger.info(`Start downloading update: ${downloadPath}`);
    });
  });

  autoUpdater.on('download-progress', (progressObj) => {
    const downloadProgress = {
      speed: progressObj.bytesPerSecond,
      percentage: parseInt(progressObj.transferred / progressObj.total),
    };
    mainWindow.webContents.send(IPC.UPDATE_DOWNLOAD_PROGRESS, downloadProgress);
  });

  autoUpdater.on('update-downloaded', () => {
    autoUpdater.quitAndInstall();
  });
}

module.exports = checkUpdate;

