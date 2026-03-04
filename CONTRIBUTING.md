# Contributing

感谢你参与 wallhaven 项目贡献。

## 开发环境

- Node.js >= 16
- npm >= 8
- Windows（当前主流程基于 Windows 系统能力）

## 本地开发

```bash
npm install
npm run electron:serve
```

仅前端调试：

```bash
npm run dev
```

## 提交规范

- 提交前先执行 `npm run build`，确保可以通过构建。
- 使用清晰的提交信息，建议遵循 Conventional Commits。
- 单个提交聚焦单一目的，避免把无关改动混在一起。

## 命名规范

### 文件命名规则

- 前端页面文件统一使用 `kebab-case`（示例：`online-wallpaper.vue`）。
- 组件文件建议使用 `kebab-case`，并与组件语义一致（示例：`img-preview.vue`）。
- 工具/脚本文件按现有项目约定保持一致；新增文件优先使用可读性高的 `kebab-case` 或语义化命名。

### 方法命名规范

- 方法名需体现“动作 + 业务语义”，避免无语义缩写（示例：`loadDownloadList`、`updateVersionDownloadProgress`）。
- 前端调用接口的方法名不能与后端接口名完全一致，应使用 `fetch/load/query/update` 等动作前缀区分。
- 布尔返回或状态判断方法建议使用 `is/has/can/should` 前缀（示例：`isIpcOk`）。

## 代码规范

- 页面首屏加载可以使用骨架屏；局部交互不要触发整页骨架屏。
- 新增文件/目录后，请同步更新 `README.md` 的目录结构与说明。
- 组件自定义事件必须在 `emits` 中显式声明，避免运行时 `Extraneous non-emits` 警告。

## 质量门禁

- JavaScript/Vue 代码检查：`npm run lint:js`
- 样式检查（CSS/SCSS/Vue）：`npm run lint:css`
- 格式化检查：`npm run format:check`
- 自动格式化：`npm run format`
- 合并前建议执行：`npm run lint && npm run build`

## 工具链约定

- 使用 `ESLint` 统一 JS/Vue 规则。
- 使用 `Prettier` 统一代码格式。
- 使用 `Stylelint` 统一样式命名与样式质量规则。
- 组件 `name` 字段不强制 PascalCase（与当前项目和编辑器习惯保持一致）。

## Pull Request 建议

- 描述变更目标和影响范围。
- 列出验证方式（例如构建、关键页面流程验证）。
- 如涉及 UI 变化，附截图或录屏。
