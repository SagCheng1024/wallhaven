<template>
  <header id="header">
    <label>{{ title }}</label>

    <div class="win-btn-wrap">
      <span class="win-btn min-btn">
        <i
          title="最小化"
          class="fas fw fa-window-minimize"
          @click="minimize"
        ></i>
      </span>

      <span class="win-btn max-btn">
        <i
          title="最大化"
          class="fas fw fa-window-maximize"
          @click="maximize"
        ></i>
      </span>

      <span class="win-btn close-btn">
        <i title="关闭" class="fas fw fa-window-close" @click="close"></i>
      </span>
    </div>
  </header>

  <el-dialog
    v-model="showExitActionDialog"
    title="选择退出操作"
    width="420px"
    top="30vh"
    :close-on-click-modal="false"
    :close-on-press-escape="false"
  >
    <div class="exit-dialog-body">
      <el-radio-group v-model="pendingExitAction" class="exit-action-group">
        <el-radio :label="1">最小化到托盘</el-radio>
        <el-radio :label="2">直接退出</el-radio>
      </el-radio-group>
      <el-checkbox v-model="rememberExitAction">记住我的操作</el-checkbox>
    </div>
    <template #footer>
      <div class="exit-dialog-footer">
        <el-button @click="cancelExitDialog">取消</el-button>
        <el-button type="primary" @click="confirmExitDialog">确认</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script>
import {
  minWindow,
  maxWindow,
  closeWindow,
  updateExitAction,
} from "../statics/js/ipcRenderer";
import { ElDialog, ElButton, ElRadioGroup, ElRadio, ElCheckbox } from "element-plus";

export default {
  name: "pageHeader",
  components: {
    ElDialog,
    ElButton,
    ElRadioGroup,
    ElRadio,
    ElCheckbox,
  },
  props: {
    title: {
      type: String,
      default: "",
    },
  },
  data() {
    return {
      showExitActionDialog: false,
      pendingExitAction: 1,
      rememberExitAction: false,
    };
  },
  methods: {
    minimize() {
      minWindow();
    },
    maximize() {
      maxWindow();
    },
    /**
     * 点击关闭按钮时的处理。
     * @param {void} 无参数。
     * @returns {void} 根据退出配置直接执行或弹出选择框。
     */
    close() {
      localStorage.setItem(
        "downloadList",
        JSON.stringify(this.$root.downloadList)
      );
      localStorage.setItem(
        "downloadFinishedList",
        JSON.stringify(this.$root.downloadFinishedList)
      );
      const exitAction = this.getExitActionFromStorage();
      if (exitAction === 0) {
        this.pendingExitAction = 1;
        this.rememberExitAction = false;
        this.showExitActionDialog = true;
        return;
      }
      this.execCloseAction(exitAction);
    },
    /**
     * 从本地存储读取退出动作。
     * @param {void} 无参数。
     * @returns {Number} 0=每次询问，1=最小化到托盘，2=直接退出。
     */
    getExitActionFromStorage() {
      const value = Number(localStorage.getItem("exitAction"));
      if (value === 1 || value === 2) {
        return value;
      }
      return 0;
    },
    /**
     * 确认退出动作选择。
     * @param {void} 无参数。
     * @returns {Promise<void>} 根据是否记住更新配置后执行退出动作。
     */
    async confirmExitDialog() {
      const action = Number(this.pendingExitAction) === 2 ? 2 : 1;
      if (this.rememberExitAction) {
        localStorage.setItem("exitAction", String(action));
        await updateExitAction(action);
      }
      this.showExitActionDialog = false;
      this.execCloseAction(action);
    },
    /**
     * 取消退出动作选择弹框。
     * @param {void} 无参数。
     * @returns {void} 仅关闭弹框。
     */
    cancelExitDialog() {
      this.showExitActionDialog = false;
    },
    /**
     * 执行关闭动作。
     * @param {Number} action 退出动作：1=最小化到托盘，2=直接退出。
     * @returns {void} 发送关闭 IPC。
     */
    execCloseAction(action) {
      closeWindow({ action });
    },
  },
};
</script>

<style scoped lang="scss">
#header {
  color: #fff;
  justify-content: center;
  align-items: center;
  display: flex;
  font-size: 1.2em;
  white-space: nowrap;
  background-color: rgb(58 56 56 / 27%);
  background-image: linear-gradient(to bottom, #787a7c4f 0, #3f414247 100%);
  text-shadow: 1px 1px 3px rgba(0, 0, 0, 0.75);
  box-shadow: inset 0 0 0 1px rgba(31, 31, 31, 0.66), 0 0 0px rgba(0, 0, 0, 0),
    0 0 10px rgba(0, 0, 0, 0.75);

  -webkit-app-region: drag;
  cursor: move !important;
  position: fixed;
  top: 0;
  height: 40px;
  width: calc(100% - 180px);
  min-width: 640px;
  z-index: 200;

  label {
    flex: 1;
    text-align: center;
  }

  .win-btn-wrap {
    height: 40px;
    display: flex;
    align-items: center;

    .win-btn {
      -webkit-app-region: no-drag;
      display: inline-block;
      margin: 10px 15px 0 15px;
      cursor: pointer;
    }

    .min-btn {
      margin-top: 2px;
    }
  }
}

.exit-dialog-body {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.exit-action-group {
  display: flex;
  align-items: center;
  gap: 22px;
}

.exit-dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

@media (max-width: 639px) {
  #header {
    position: absolute;
    min-width: 800px;
  }
}
</style>
