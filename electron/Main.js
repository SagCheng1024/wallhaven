// Modules to control application life and create native browser window.
// Guard against ELECTRON_RUN_AS_NODE=1, which makes require('electron') return executable path string.
let electronModule = require('electron')
if (typeof electronModule === 'string' || !electronModule || !electronModule.app) {
  delete process.env.ELECTRON_RUN_AS_NODE
  try {
    delete require.cache[require.resolve('electron')]
  } catch (e) {
    // ignore cache cleanup failure; next require still attempts normal electron module.
  }
  electronModule = require('electron')
}
const { app, Tray, Menu, BrowserWindow } = electronModule
const path = require('path')
const LOGGER = require('./logger');
const Wallhaven = require('./wallhaven');
let onAutoUpdate = () => { }
// 自动更新开关（默认关闭）。
// 如需开启更新检测，将 false 改为 true。
const ENABLE_AUTO_UPDATE = false

if (ENABLE_AUTO_UPDATE && app.isPackaged) {
  onAutoUpdate = require('./updater')
}

/**
 * Check whether a runtime error is related to broken IPC pipe.
 * @param {Error|any} error Runtime error.
 * @returns {boolean} True when error indicates EPIPE/broken pipe.
 */
function isBrokenPipeError (error) {
  if (!error) {
    return false
  }
  const message = String(error.message || '').toLowerCase()
  return error.code === 'EPIPE' || message.includes('broken pipe') || message.includes('epipe')
}

/**
 * Register process-level error handlers to avoid main-process crash on renderer reload.
 */
function registerProcessErrorHandlers () {
  process.on('uncaughtException', (error) => {
    if (isBrokenPipeError(error)) {
      LOGGER.warn('Ignore broken pipe during renderer reload:', error.message)
      return
    }
    LOGGER.error('Uncaught exception:', error)
  })

  process.on('unhandledRejection', (reason) => {
    if (isBrokenPipeError(reason)) {
      LOGGER.warn('Ignore broken pipe promise rejection during renderer reload.')
      return
    }
    LOGGER.error('Unhandled rejection:', reason)
  })
}

registerProcessErrorHandlers()

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
//获取单例锁
const gotTheLock = app.requestSingleInstanceLock()

if (!gotTheLock) {
  app.quit()
} else {
  try {
    //开发模式调试自动更新
    // Object.defineProperty(app, 'isPackaged', {
    //   get () {
    //     return true;
    //   }
    // });


    app.whenReady().then(() => {
      createWindow()
      app.on('activate', function () {
        // On macOS it's common to re-create a window in the app when the
        // dock icon is clicked and there are no other windows open.
        if (BrowserWindow.getAllWindows().length === 0) createWindow()
      })
    })

    app.on('window-all-closed', function () {
      if (process.platform !== 'darwin') app.quit()
    })

    app.on('quit', () => {
      app.releaseSingleInstanceLock();//释放所有的单例锁
    });
  } catch (error) {
    LOGGER.error(error)
  }
}


function createWindow () {
  const isDev = !app.isPackaged && process.env.NODE_ENV === 'development'
  // Create the browser window.
  Menu.setApplicationMenu(null)
  const mainWindow = new BrowserWindow({
    width: 1650,
    height: 840,
    show: false,
    frame: false,
    webPreferences: {
      nodeIntegration: true,
      webSecurity: !isDev,
      allowRunningInsecureContent: isDev,
      // contextIsolation:false,//允许渲染进程使用nodejs
      preload: path.join(__dirname, 'Preload.js')
    }
  })
  LOGGER.debug("启动参数：\r\n" + process.argv)
  let wallhaven = new Wallhaven(mainWindow);
  onAutoUpdate(app, mainWindow)
  wallhaven.init()
  setTray(mainWindow, wallhaven)
  // and load the index.html of the app.
  if (process.argv.indexOf("--autoStart") > -1) {
    mainWindow.hide()
  } else {
    mainWindow.show()
  }

  if (app.isPackaged) {
    mainWindow.loadFile('dist/index.html')

    // if (process.env.NODE_ENV === 'development') {
    //   mainWindow.loadURL('http://localhost:5173');
    // } else {
    //   mainWindow.loadFile("dist/index.html")
    // }
    // mainWindow.webContents.openDevTools()
  } else {
    if (process.env.NODE_ENV === 'development') {
      mainWindow.loadURL('http://localhost:5173/index.html');
    } else {
      mainWindow.loadFile("dist/index.html")
    }
    mainWindow.webContents.openDevTools()
  }

  //修改通知默认签名：electron.app.xx
  app.setAppUserModelId("Wallhaven");
  app.on("child-process-gone", function () {
    wallhaven.close()
  })

  app.on("render-process-gone", function () {
    wallhaven.close()
  })

  app.on('second-instance', (event, commandLine, workingDirectory) => {
    // 当运行第二个实例时,将会聚焦到myWindow这个窗口
    if (mainWindow) {
      if (mainWindow.isMinimized()) {
        mainWindow.restore()
      } else {
        mainWindow.show()
      }
    }
  })


  app.on('quit', () => {
    app.releaseSingleInstanceLock();//释放所有的单例锁
  });
}

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and require them here.
// 隐藏主窗口，并创建托盘
function setTray (mainWindow, wallhaven) {
  // 当托盘最小化时，右击有一个菜单显示，这里进设置一个退出的菜单
  let trayMenuTemplate = [
    { // 系统托盘图标目录
      label: '上一张',
      click: function () {
        wallhaven.lastBg();
      }
    }, { // 系统托盘图标目录
      label: '下一张',
      click: function () {
        wallhaven.nextBg();
      }
    }, { // 系统托盘图标目录
      label: '退出',
      click: function () {
        wallhaven.close()
        mainWindow.close(); // 点击之后退出应用
      }
    }];
  // 创建托盘实例
  let iconPath = path.join(__dirname, 'logo.ico');
  let appTray = new Tray(iconPath);
  // 图标的上下文菜单
  const contextMenu = Menu.buildFromTemplate(trayMenuTemplate);

  // 设置托盘悬浮提示
  appTray.setToolTip('wallhaven ' + process.env.npm_package_version);
  // 设置托盘菜单
  appTray.setContextMenu(contextMenu);
  // 单机托盘小图标显示应用
  appTray.on('click', function () {
    // 显示主程序
    mainWindow.show();
  });
}
