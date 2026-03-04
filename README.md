# wallhaven

基于 `Electron + Vue3 + Vite` 的 Windows 桌面壁纸应用，支持从 Wallhaven 检索壁纸、下载管理、自动切换、本地列表切换、代理与自动更新。

## 文档导航

- 开发者文档: [README.md](./README.md)
- 用户文档: [README.user.md](./README.user.md)
- 贡献指南: [CONTRIBUTING.md](./CONTRIBUTING.md)

## 页面预览（持续更新中）

### 在线壁纸页

![在线壁纸截图](./docs/screenshots/online.png)

### 下载中心

![下载中心截图](./docs/screenshots/download.png)

### 设置页

![设置页截图](./docs/screenshots/setting.png)

## 项目特性

- 在线壁纸检索
- 支持关键词、分类、纯净度、分辨率、比例、颜色、排序等筛选
- 无限滚动加载与大图预览
- 一键设为桌面壁纸
- 下载中心
- 下载任务管理（等待/下载中/暂停/恢复/取消）
- 下载完成记录（本地持久化）
- 本地壁纸列表
- 从下载目录读取本地图片并分页展示
- 本地图片删除、预览、设为壁纸
- 壁纸切换与系统集成
- 在线/本地两种切换模式
- 定时自动切换（含自定义分钟）
- 开机自启动、托盘操作（上一张/下一张/退出）
- 支持多种填充模式（填充/适应/拉伸/平铺/居中/跨区）
- 网络与可用性
- 支持应用内网络代理（http/socks）
- 支持 API 切换与鉴权参数
- 支持应用自动更新（electron-updater）
- 日志输出到本地 `logs/`
- 支持日志级别设置（error/warn/info/debug，开发默认 debug，打包默认 info）
- 支持日志保存时间设置（7/15/30/自定义天数）与立即清理日志
- 统一 IPC 回包结构（`success/code/type/msg/data`）与错误提示规范

## 功能实现状态（持续更新中）

### 已实现

- 预览壁纸
- 本地壁纸列表（分页）
- 一键切换壁纸（全部屏幕）
- 指定屏幕切换壁纸
- 一键下载壁纸
- 下载任务管理（等待/下载中/暂停/恢复/取消/完成记录）

### 部分实现

- 在线/本地定时切换壁纸（顺序、随机）
  - 已实现：在线/本地定时切换、顺序切换（上一张/下一张）
  - 未完整实现：独立的“随机切换策略”（当前在线检索支持 `sorting=random`，但不等同于统一随机切换模式）

### 未实现

- 支持 Mac
  - 当前主进程实现依赖 Windows 注册表等 Windows 能力
- 支持在线收藏夹功能
  - 当前支持“按收藏数排序”，但未实现账号收藏夹列表、收藏/取消收藏等完整收藏夹功能
- 动态壁纸
  - 当前仅支持静态图片壁纸（jpg/png/bmp/gif 文件作为静态图处理）

## 运行环境

- 操作系统: `Windows`
- Node.js: 建议 `>=16`
- npm: 建议 `>=8`

## 快速开始

```bash
# 1) 安装依赖
npm install

# 或使用镜像安装
npm install --registry=https://registry.npmmirror.com

# 2) 启动开发（前端 + Electron）
npm run electron:serve
```

开发期可用命令：

```bash
# dev 前自动执行（重置 .vite_cache，通常无需手动执行）
npm run predev

# 清理 5173 端口占用（Windows）
npm run kill:5173

# 仅启动 Vite
npm run dev

# 启动 Electron（依赖 5173 端口可访问）
npm run electron

# 一键启动开发（会先自动清理 5173 端口）
npm run electron:serve

# 代码检查（JS/Vue + 样式）
npm run lint

# 仅 JS/Vue 检查
npm run lint:js

# 仅样式检查（App/组件/页面）
npm run lint:css

# 自动格式化
npm run format

# 格式检查（不改文件）
npm run format:check

# 打包渲染进程资源
npm run build
```

## 构建与发布

```bash
# Windows 安装包构建
npm run electron:build

# 发布（根据 package.json build.publish 配置）
npm run release
```

构建产物默认输出到：`dist_electron/`

当前打包配置说明：

- 启用 `asar: true`
- `build.files` 使用精确白名单（仅打包运行所需 `electron/*` 文件）

## 目录结构

```text
wallhaven-electron/
├─ electron/                     # Electron 主进程与系统能力
│  ├─ Main.js                    # 应用入口、窗口与托盘
│  ├─ Preload.js                 # ipcRenderer 安全桥接
│  ├─ wallhaven.js               # 壁纸切换、下载监听、配置应用
│  ├─ updater.js                 # 自动更新逻辑
│  ├─ logger.js                  # 日志配置
│  ├─ common/                    # IPC 常量
│  └─ libs/
│     ├─ wallhavenApi.js         # 主进程->渲染进程 API 转发
│     └─ regUtils.js             # 注册表读写封装
├─ src/                          # 渲染进程（Vue 应用）
│  ├─ views/
│  │  ├─ online-wallpaper.vue    # 在线壁纸页
│  │  ├─ switch-list.vue         # 本地壁纸页
│  │  ├─ download-list.vue       # 下载中心
│  │  ├─ setting.vue             # 设置页
│  │  └─ about-info.vue          # 关于页
│  ├─ statics/js/
│  │  ├─ ipcRenderer.js          # IPC 调用封装
│  │  ├─ wallhavenApi.js         # 页面 API 调用入口
│  │  ├─ download.js             # 下载相关 IPC 封装
│  │  └─ update.js               # 更新消息监听
│  ├─ apis/wallhaven.js          # 壁纸查询 API
│  ├─ utils/request.js           # axios 实例与拦截器
│  ├─ router/index.js            # 路由
│  └─ App.vue                    # 主界面与下载状态汇总
├─ build/                        # 构建资源
├─ dist/                         # Vite 构建产物
├─ dist_electron/                # Electron 打包输出
├─ logs/                         # 运行日志
├─ CONTRIBUTING.md              # 贡献指南
├─ README.user.md                # 面向最终用户的使用说明
├─ vite.config.js                # Vite 配置与开发代理
└─ package.json                  # 脚本与依赖
```

## 核心配置说明

### 1) 在线 API 模式

应用支持两种请求模式（通过本地 `apiType` 控制）：

- `1`: 直连 `https://wallhaven.cc/api/v1/`
- `2`: 使用代理/API 切换能力（开发时走 `vite` 代理）

开发环境代理见 `vite.config.js`：

- `/serviceWallpaper -> http://test`

### 2) 设置页配置项

可在应用内配置并持久化：

- 壁纸目录
- 切换模式（在线/本地）
- 填充模式与背景色
- 定时切换
- 开机自启动
- 日志级别
- 日志保存时间与立即清理日志
- 网络代理
- API Key / 授权码
- API Key

### 3) 自动更新

- 更新配置来源：`dev-app-update.yml` 与 `package.json > build.publish`
- 更新事件在渲染进程展示弹窗与下载进度
- 当前默认关闭自动检测更新（可在 `electron/Main.js` 中将 `ENABLE_AUTO_UPDATE` 改为 `true` 重新开启）

### 4) 日志

- 应用日志: `logs/YYYY-M-D.log`
- 更新日志: `logs/update/YYYY-M-D.log`
- 日志级别可在设置页调整（`error`/`warn`/`info`/`debug`）
- 日志保留天数可配置为 `7/15/30/自定义`
- 可一键清理 `logs/` 与 `logs/update/` 下所有 `.log`（含二次确认与清理统计）

### 5) IPC 回包规范

主进程返回给渲染进程的业务回包统一为：

```json
{
  "success": true,
  "code": "OK",
  "type": "success",
  "msg": "操作成功",
  "data": null
}
```

说明：

- `success`: 布尔结果，兼容旧逻辑
- `code`: 稳定业务码，前端优先按 `code` 分支处理
- `type`: 消息类型（`success`/`warning`/`error`）
- `msg`: 用户可见提示文案
- `data`: 业务数据（可为空）

当前前端关键页面已按 `code` 处理：

- 本地列表页 `switch-list.vue`
- 在线壁纸页 `online-wallpaper.vue`
- 下载中心 `download-list.vue`
- 设置页 `setting.vue`
- 预览组件 `img_preview.vue`

## 常见问题

### 1) 启动后壁纸切换不生效

请确认：

- 当前系统为 Windows
- 壁纸目录可读写
- 图片文件未损坏

### 2) 在线搜索失败

请检查：

- 网络是否可访问 `wallhaven.cc`
- 是否需要在设置中启用代理
- API Key / 授权码是否填写正确

### 3) 开发模式 Electron 无法启动

`npm run electron` 依赖 `5173` 端口可访问。建议直接使用（已内置端口清理）：

```bash
npm run electron:serve
```

### 4) 提示 `Port 5173 is already in use`

可直接执行：

```bash
npm run kill:5173
```

然后重新启动：

```bash
npm run electron:serve
```

### 5) 主进程报 `app.isPackaged` 相关错误

若系统环境变量被设置为 `ELECTRON_RUN_AS_NODE=1`，会导致 Electron 以 Node 模式启动，主进程异常。  
项目已在启动脚本中自动清理该变量；若仍偶发，建议在系统环境变量中移除该项。

## 如果您觉得该软件不错，可以给点个 Star 支持作者 ⭐

## 免责声明

本软件为开源软件，所有图片资源均来源于 `www.wallhaven.cc`，如有侵权图片，请直接联系网站管理员。

## 许可证 ⚖️

wallhaven 使用 [GPLv3](./LICENSE) 许可证，代码不经允许不可商用。
