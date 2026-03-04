<template>
  <pageHeader :title="title"></pageHeader>
  <main id="main">
    <div class="setting-list">
      <div class="setting-tabs">
        <button
          type="button"
          class="setting-tab-btn"
          :class="{ active: activeSettingTab === 'wallpaper' }"
          @click="activeSettingTab = 'wallpaper'"
        >
          壁纸设置
        </button>
        <button
          type="button"
          class="setting-tab-btn"
          :class="{ active: activeSettingTab === 'system' }"
          @click="activeSettingTab = 'system'"
        >
          系统设置
        </button>
      </div>
      <div class="setting-group">
        <div v-show="activeSettingTab === 'system'" class="setting-group-content">
          <div class="setting-item">
            <a class="setting-title">开机自启</a>
            <div class="setting-content with-save-gap">
              <el-radio
                v-model="autoStart"
                class="custom-radio"
                :label="0"
                size="large"
                @change="saveAutoStartSetting"
                >关闭&#12288;&#12288;</el-radio
              >
              <el-radio
                v-model="autoStart"
                class="custom-radio"
                :label="1"
                size="large"
                @change="saveAutoStartSetting"
                >打开</el-radio
              >
            </div>
          </div>

          <div class="setting-item">
            <a class="setting-title">退出按钮</a>
            <div class="setting-content">
              <el-radio
                v-model="exitAction"
                class="custom-radio"
                :label="0"
                size="large"
                @change="saveExitActionSetting"
                >每次询问</el-radio
              >
              <el-radio
                v-model="exitAction"
                class="custom-radio"
                :label="1"
                size="large"
                @change="saveExitActionSetting"
                >最小化托盘</el-radio
              >
              <el-radio
                v-model="exitAction"
                class="custom-radio"
                :label="2"
                size="large"
                @change="saveExitActionSetting"
                >退出应用</el-radio
              >
            </div>
          </div>

          <div class="setting-item">
            <a class="setting-title">日志级别</a>
            <div class="setting-content">
              <el-radio
                v-model="logLevel"
                class="custom-radio"
                label="error"
                size="large"
                @change="saveLogLevelSetting"
                >error</el-radio
              >
              <el-radio
                v-model="logLevel"
                class="custom-radio"
                label="warn"
                size="large"
                @change="saveLogLevelSetting"
                >warn</el-radio
              >
              <el-radio
                v-model="logLevel"
                class="custom-radio"
                label="info"
                size="large"
                @change="saveLogLevelSetting"
                >info</el-radio
              >
              <el-radio
                v-model="logLevel"
                class="custom-radio"
                label="debug"
                size="large"
                @change="saveLogLevelSetting"
                >debug</el-radio
              >
            </div>
          </div>

          <div class="setting-item">
            <a class="setting-title">日志保存时间</a>
            <div class="setting-content with-save-gap">
              <el-radio
                v-model="logRetentionDays"
                class="custom-radio"
                :label="7"
                size="large"
                @change="saveLogRetentionSetting"
                >7天</el-radio
              >
              <el-radio
                v-model="logRetentionDays"
                class="custom-radio"
                :label="15"
                size="large"
                @change="saveLogRetentionSetting"
                >15天</el-radio
              >
              <el-radio
                v-model="logRetentionDays"
                class="custom-radio"
                :label="30"
                size="large"
                @change="saveLogRetentionSetting"
                >30天</el-radio
              >
              <el-radio
                v-model="logRetentionDays"
                class="custom-radio"
                :label="-1"
                size="large"
                @change="saveLogRetentionSetting"
              >
                自定义：
                <el-input-number
                  v-model="customLogRetentionDays"
                  class="customer-schedule"
                  :min="1"
                  :max="3650"
                  @change="saveCustomLogRetentionSetting"
                />
                天
              </el-radio>
              <button
                type="button"
                class="inline-save-btn inline-save-gap"
                @click="clearLogsNow"
              >
                立即清除日志
              </button>
            </div>
          </div>

          <div class="setting-item">
            <a class="setting-title">授权码</a>

            <el-tooltip
              placement="top"
              effect="light"
              popper-class="custom-tips api-key-tooltip"
            >
              <template #content>
                设置正确的授权码可以无需开启网络代理直接访问<br />
                没有授权码或者授权码错误，则直接访问：'https://wallhaven.cc' 的 Api
              </template>
              <a class="api-key-tips"><i class="fas fa-question-circle"></i></a>
            </el-tooltip>

            <el-switch
              v-model="apiSwitch.enable"
              inline-prompt
              active-text="开"
              inactive-text="关"
              style="--el-switch-off-color: #ff4949; margin-left: 10px"
              @change="onApiSwitchChange"
            />

            <div class="setting-content">
              <el-input
                v-model="apiSwitch.key"
                class="api-key-input"
                placeholder="请输入授权码"
              />
              <button
                type="button"
                class="inline-save-btn inline-save-gap"
                @click="saveApiSwitchSetting"
              >
                保存
              </button>
            </div>
          </div>

          <div class="setting-item">
            <a class="setting-title">网络代理</a>

            <el-tooltip
              placement="top"
              effect="light"
              popper-class="custom-tips api-key-tooltip"
            >
              <template #content>设置http代理，解决网络问题。</template>
              <a class="api-key-tips"><i class="fas fa-question-circle"></i></a>
            </el-tooltip>

            <el-switch
              v-model="proxy.enable"
              inline-prompt
              active-text="开"
              inactive-text="关"
              style="--el-switch-off-color: #ff4949; margin-left: 10px"
              @change="onProxySwitchChange"
            />

            <div class="setting-content with-save-gap">
              <el-select
                v-model="proxy.protocol"
                placeholder="协议"
                style="width: 90px"
                ><el-option
                  v-for="item in protocols"
                  :key="item.value"
                  :label="item.label"
                  :value="item.value"
                />
              </el-select>
              <span>地址:</span>
              <el-input v-model="proxy.address" class="proxy-input" />
              <span>端口:</span>
              <el-input v-model="proxy.port" class="proxy-port-input" />
              <button
                type="button"
                class="inline-save-btn inline-save-gap"
                @click="saveProxySetting"
              >
                保存
              </button>
            </div>
          </div>

          <div class="setting-item">
            <a class="setting-title">API Key</a>
            <el-tooltip
              placement="top"
              effect="light"
              popper-class="custom-tips api-key-tooltip"
            >
              <template #content
                >设置API Key可解锁NSFW图片<br />访问：“https://wallhaven.cc/settings/account”
                获取API Key
              </template>
              <a class="api-key-tips"><i class="fas fa-question-circle"></i></a>
            </el-tooltip>
            <div class="setting-content with-save-gap">
              <el-input
                v-model="apiKey"
                class="api-key-input"
              />
              <button
                type="button"
                class="inline-save-btn inline-save-gap"
                @click="saveApiKeySetting"
              >
                保存
              </button>
            </div>
          </div>

          <div class="setting-item">
            <a class="setting-title">软件背景图片设置</a>
            <div class="setting-content setting-content-inline">
              <el-input
                v-model="appBgImage"
                class="images-folder"
                readonly="true"
                placeholder="请选择一张本地图片作为软件背景"
              />
              <button
                id="select-bg-image"
                type="button"
                @click="selectAppBgImage"
              >
                选择
              </button>
              <button
                id="clear-bg-image"
                type="button"
                @click="clearAppBgImage"
              >
                清除
              </button>
            </div>
          </div>

          <div class="setting-item">
            <a class="setting-title">壁纸文件夹</a>
            <div class="setting-content setting-content-inline">
              <el-input
                v-model="imagesFolder"
                class="images-folder"
                readonly="true"
              />
              <button id="select-folder" type="button" @click="selectFolder">
                选择
              </button>
              <button id="open-folder" type="button" @click="openFolder">
                <i class="fas fa-folder-open"></i>
              </button>
            </div>
          </div>
        </div>
        <div
          v-show="activeSettingTab === 'wallpaper'"
          class="setting-group-content"
        >
          <div class="setting-item">
            <a class="setting-title">切换模式</a>
            <div class="setting-content">
              <el-radio
                v-model="switchModel"
                class="custom-radio"
                label="online"
                size="large"
                >在线切换</el-radio
              >
              <el-radio
                v-model="switchModel"
                class="custom-radio"
                label="local"
                size="large"
                >本地切换</el-radio
              >
            </div>
          </div>
          <div class="setting-item">
            <a class="setting-title">填充模式</a>
            <div class="setting-content">
              <el-radio v-model="fullModel" :label="0" size="large"
                >填充</el-radio
              >
              <el-radio v-model="fullModel" :label="1" size="large"
                >适应</el-radio
              >
              <el-radio v-model="fullModel" :label="2" size="large"
                >拉伸</el-radio
              >
              <el-radio v-model="fullModel" :label="3" size="large"
                >平铺</el-radio
              >
              <el-radio v-model="fullModel" :label="4" size="large"
                >居中</el-radio
              >
              <el-radio v-model="fullModel" :label="5" size="large"
                >跨区</el-radio
              >
              <div class="model-preview-title">
                <a>预览</a>
              </div>
              <div class="model-preview">
                <div class="bg-color" :style="{ backgroundColor: bgColor }">
                  <div
                    class="bg-view"
                    :class="
                      fullModel === 0
                        ? 'bg-fill'
                        : fullModel === 1
                        ? 'bg-adapt'
                        : fullModel === 2
                        ? 'bg-stretch'
                        : fullModel === 3
                        ? 'bg-tile'
                        : fullModel === 4
                        ? 'bg-center'
                        : fullModel === 5
                        ? 'bg-trans-region'
                        : ''
                    "
                  ></div>
                </div>
                <div class="bg-color-selector">
                  背景颜色：
                  <el-color-picker v-model="bgColor" color-format="rgb" />
                </div>
              </div>
            </div>
          </div>
          <div class="setting-item">
            <a class="setting-title">定时切换</a>
            <div class="setting-content">
              <el-radio v-model="scheduleTime" :label="0" size="large"
                >关闭</el-radio
              >
              <el-radio v-model="scheduleTime" :label="10" size="large"
                >10分钟</el-radio
              >
              <el-radio v-model="scheduleTime" :label="30" size="large"
                >30分钟</el-radio
              >
              <el-radio v-model="scheduleTime" :label="60" size="large"
                >1小时</el-radio
              >
              <el-radio v-model="scheduleTime" :label="180" size="large"
                >3小时</el-radio
              >
              <el-radio v-model="scheduleTime" :label="-1" size="large"
                >自定义：
                <el-input-number
                  v-model="customScheduleTime"
                  class="customer-schedule"
                  :min="5"
                  :max="1440"
                >
                </el-input-number>
                分钟
              </el-radio>
            </div>
          </div>
        </div>
      </div>
    </div>
  </main>
</template>

<script>
import {
  ElRadio,
  ElInput,
  ElInputNumber,
  ElTooltip,
  ElColorPicker,
  ElSwitch,
  ElSelect,
  ElOption,
  ElMessageBox,
} from "element-plus";
import pageHeader from "../components/page-header.vue";
import {
  updateConfig,
  showOpenDialogSync,
  showOpenImageDialog,
  openFolder,
  clearData,
  clearLogs,
  sendCloseProxy,
} from "../statics/js/ipcRenderer";
import { getLocalStorage } from "../statics/js/utils";

const hostRegex =
  /^(www\.)?(([0-9]{1,3}\.){3}[0-9]{1,3}|([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,6})(:[0-9]{1,4})?$/;
const portRegex = /^([0-9]{1,5})?$/;

export default {
  name: "setting",
  components: {
    ElRadio,
    ElInput,
    ElInputNumber,
    ElTooltip,
    ElColorPicker,
    ElSwitch,
    ElSelect,
    ElOption,
    pageHeader,
  },
  props: [],
  data() {
    return {
      title: "设置",
      saving: false,
      switchModel: "online",
      activeSettingTab: "wallpaper",
      imagesFolder: "",
      appBgImage: "",
      scheduleTime: 0,
      customScheduleTime: 5,
      autoStart: 0,
      exitAction: 0,
      logLevel: "info",
      logRetentionDays: 30,
      customLogRetentionDays: 60,
      // 授权码
      apiSwitch: {
        key: "",
        enable: false,
      },
      apiKey: "",
      protocols: [
        {
          value: "http",
          label: "http",
        },
        {
          value: "socks",
          label: "socks",
        },
        // ,{
        //   value: 'custom',
        //   label: '自定义',
        // }
      ],
      proxy: {
        enable: false,
        protocol: "http",
        address: "",
        port: "",
      },
      fullModel: 0,
      bgColor: "rgb(88,88,88)",
      isInitializing: true,
      wallpaperAutoSaveTimer: null,
    };
  },
  watch: {
    switchModel() {
      this.autoSaveWallpaperSettings();
    },
    fullModel() {
      this.autoSaveWallpaperSettings();
    },
    scheduleTime() {
      this.autoSaveWallpaperSettings();
    },
    customScheduleTime() {
      this.autoSaveWallpaperSettings();
    },
    bgColor() {
      this.autoSaveWallpaperSettings();
    },
  },
  created() {
    this.imagesFolder = getLocalStorage("downloadDir", "", "String");
    this.appBgImage = getLocalStorage("appBgImage", "", "String");
    this.switchModel = getLocalStorage("switchModel", "online", "String");
    this.fullModel = getLocalStorage("fullModel", 0, "Number");
    this.bgColor = getLocalStorage("bgColor", "rgb(8,8,8)", "String");
    this.scheduleTime = getLocalStorage("scheduleTime", 0, "Number");
    this.apiKey = getLocalStorage("apiKey", "", "String");
    this.autoStart = getLocalStorage("autoStart", 0, "Number");
    this.exitAction = getLocalStorage("exitAction", 0, "Number");
    this.logLevel = this.normalizeLogLevel(
      getLocalStorage("logLevel", this.getDefaultLogLevel(), "String")
    );
    this.logRetentionDays = this.normalizeLogRetentionDays(
      getLocalStorage("logRetentionDays", 30, "Number")
    );
    this.customLogRetentionDays = this.normalizeCustomLogRetentionDays(
      getLocalStorage("customLogRetentionDays", 60, "Number")
    );
    this.proxy = getLocalStorage(
      "proxy",
      { enable: false, protocol: "http", address: "", port: "" },
      "Object"
    );
    this.apiSwitch = getLocalStorage(
      "apiSwitch",
      { key: "", enable: false },
      "Object"
    );
    if (this.apiSwitch.enable && this.proxy.enable) {
      this.proxy.enable = false;
      sendCloseProxy();
    }
    this.isInitializing = false;
  },
  mounted() {},
  unmounted() {
    if (this.wallpaperAutoSaveTimer) {
      clearTimeout(this.wallpaperAutoSaveTimer);
      this.wallpaperAutoSaveTimer = null;
    }
  },
  methods: {
    isIpcOk(res) {
      return Boolean(res && res.code === "OK");
    },
    showIpcMessage(res, fallbackMsg = "Operation failed") {
      const ok = this.isIpcOk(res);
      this.$message({
        message: (res && res.msg) || fallbackMsg,
        type: (res && res.type) || (ok ? "success" : "error"),
        duration: ok ? 1200 : 2000,
        customClass: "customer-message",
      });
    },
    selectFolder() {
      showOpenDialogSync(localStorage.getItem("downloadDir")).then((res) => {
        if (!res) return;
        this.imagesFolder = res;
        this.saveImagesFolderSetting();
      });
    },
    /**
     * 选择软件背景图片。
     * @param {void} 无参数。
     * @returns {Promise<void>} 通过选择器回填本地图片路径并立即保存。
     */
    async selectAppBgImage() {
      const res = await showOpenImageDialog(this.appBgImage || this.imagesFolder);
      if (res && String(res).trim() !== "") {
        this.appBgImage = res;
        await this.saveAppBgImageSetting();
      }
    },
    /**
     * 清除软件背景图片并立即保存到配置。
     * @param {void} 无参数。
     * @returns {void} 仅更新配置并广播背景更新事件。
     */
    clearAppBgImage() {
      this.appBgImage = "";
      this.saveAppBgImageSetting("已清除软件背景图");
    },
    openFolder() {
      openFolder(this.imagesFolder).then((res) => {
        if (!this.isIpcOk(res)) {
          this.showIpcMessage(res, "Open folder failed");
        }
      });
    },
    //检查配置格式
    async checkConfig() {
      if (!this.ensureNotBothEnabled()) {
        return false;
      }
      const proxyValid = this.checkProxy();
      if (!proxyValid) {
        return false;
      }
      if (!this.ensureNotBothEnabled()) {
        return false;
      }
      return await this.checkApiKey();
    },
    ensureNotBothEnabled() {
      if (!(this.apiSwitch.enable && this.proxy.enable)) {
        return true;
      }
      this.$message({
        message: "授权码和网络代理不能同时开启",
        type: "error",
        duration: 2000,
        customClass: "customer-message",
      });
      return false;
    },
    onApiSwitchChange(value) {
      if (value) {
        if (this.proxy.enable) {
          this.proxy.enable = false;
          sendCloseProxy();
        }
      }
    },
    onProxySwitchChange(value) {
      if (value) {
        if (this.apiSwitch.enable) {
          this.apiSwitch.enable = false;
        }
        return;
      }
      sendCloseProxy();
    },
    //关闭网络代理
    closeProxy() {
      if (this.proxy.enable !== true) {
        sendCloseProxy();
      }
    },
    // 校验网络代理
    checkProxy() {
      if (this.proxy.address !== "" && !hostRegex.test(this.proxy.address)) {
        this.$message({
          message: "代理地址不合法",
          type: "error",
          duration: 2000,
          customClass: "customer-message",
        });
        return false;
      }

      if (this.proxy.port !== "" && !portRegex.test(this.proxy.port)) {
        this.$message({
          message: "代理端口不合法",
          type: "error",
          duration: 2000,
          customClass: "customer-message",
        });
        return false;
      }

      if (
        this.proxy.enable &&
        (this.proxy.address === "" || this.proxy.port === "")
      ) {
        this.proxy.enable = false;
      }
      return true;
    },
    // 校验 apikey
    async checkApiKey() {
      let success = true;
      // apiKey 存在时执行校验，失败立即清空。
      if (this.apiKey !== "") {
        const params = {
          apikey: this.apiKey,
        };
        await this.$wallhavenApi
          .search(params)
          .then((res) => {
            if (res === "Unauthorized") {
              this.$message({
                message: "ApiKey不正确，已重置",
                type: "error",
                duration: 2000,
                customClass: "customer-message",
              });
              this.apiKey = "";
              localStorage.setItem("apiKey", "");
              this.emitApiKeyUpdated();
              success = false;
            }
          })
          .catch((err) => {
            this.$message({
              message: "检查ApiKey失败：" + err,
              type: "error",
              duration: 2000,
              customClass: "customer-message",
            });
            this.apiKey = "";
            localStorage.setItem("apiKey", "");
            this.emitApiKeyUpdated();
            success = false;
          });
      }
      return success;
    },
    // 保存
    async saveConfig() {
      if (this.apiSwitch.enable) {
        if (this.apiSwitch.key.trim() === "") {
          return this.$message({
            message: "请输入授权码",
            type: "error",
            duration: 2000,
            customClass: "customer-message",
          });
        }

      }
      this.saving = true;
      if (!(await this.checkConfig())) {
        this.saving = false;
        return;
      }
      let params = {
        ...this.buildConfigParams(),
      };
      updateConfig(params)
        .then((res) => {
          this.showIpcMessage(res, "Save config failed");
          if (this.isIpcOk(res)) {
            localStorage.setItem("apiKey", this.apiKey);
            this.emitApiKeyUpdated();
            localStorage.setItem("scheduleTime", params["scheduleTime"]);
            localStorage.setItem(
              "customScheduleTime",
              params["customScheduleTime"]
            );
            localStorage.setItem("downloadDir", params["downloadDir"]);
            localStorage.setItem("appBgImage", params["appBgImage"] || "");
            localStorage.setItem("switchModel", params["switchModel"]);
            localStorage.setItem("fullModel", params["fullModel"]);
            localStorage.setItem("bgColor", params["bgColor"]);
            localStorage.setItem("autoStart", params["autoStart"]);
            localStorage.setItem("exitAction", params["exitAction"]);
            localStorage.setItem("logLevel", params["logLevel"]);
            localStorage.setItem("logRetentionDays", params["logRetentionDays"]);
            localStorage.setItem(
              "customLogRetentionDays",
              params["customLogRetentionDays"]
            );
            localStorage.setItem("proxy", JSON.stringify(params["proxy"]));
            localStorage.setItem(
              "apiSwitch",
              JSON.stringify(params["apiSwitch"])
            );

            if (this.apiSwitch && this.apiSwitch.enable) {
              window.localStorage.setItem("apiType", 2);
            } else {
              window.localStorage.setItem("apiType", 1);
            }
          }
        })
        .finally(() => {
          this.saving = false;
        });
    },
    /**
     * 组装配置参数对象。
     * @param {void} 无参数。
     * @returns {Object} 当前页面完整配置对象，用于 updateConfig 持久化。
     */
    buildConfigParams() {
      return {
        scheduleTime: this.scheduleTime,
        customScheduleTime: this.customScheduleTime,
        downloadDir: this.imagesFolder,
        appBgImage: this.appBgImage || "",
        switchModel: this.switchModel,
        fullModel: this.fullModel,
        bgColor: this.bgColor,
        autoStart: this.autoStart,
        exitAction: this.exitAction,
        logLevel: this.normalizeLogLevel(this.logLevel),
        logRetentionDays: this.normalizeLogRetentionDays(this.logRetentionDays),
        customLogRetentionDays: this.normalizeCustomLogRetentionDays(
          this.customLogRetentionDays
        ),
        proxy: this.proxy,
        apiSwitch: this.apiSwitch,
      };
    },
    /**
     * 统一保存系统配置到主进程与本地存储。
     * @param {Object} options 保存选项。
     * @param {Boolean} options.validateProxy 是否校验代理格式，true 表示保存前校验。
     * @param {Boolean} options.validateApiSwitch 是否校验授权码，true 表示启用时必须有值。
     * @param {String} options.successMessage 保存成功提示文案。
     * @returns {Promise<Boolean>} true 表示保存成功，false 表示保存失败。
     */
    async persistSystemConfig(options = {}) {
      const {
        validateProxy = false,
        validateApiSwitch = false,
        successMessage = "保存成功",
      } = options;
      if (validateApiSwitch && this.apiSwitch.enable && this.apiSwitch.key.trim() === "") {
        this.$message({
          message: "请输入授权码",
          type: "error",
          duration: 2000,
          customClass: "customer-message",
        });
        return false;
      }
      if (!this.ensureNotBothEnabled()) {
        return false;
      }
      if (validateProxy && !this.checkProxy()) {
        return false;
      }
      const params = this.buildConfigParams();
      try {
        const res = await updateConfig(params);
        if (!this.isIpcOk(res)) {
          this.$message({
            message: (res && res.msg) || "保存失败",
            type: "error",
            duration: 2000,
            customClass: "customer-message",
          });
          return false;
        }
        localStorage.setItem("scheduleTime", params["scheduleTime"]);
        localStorage.setItem("customScheduleTime", params["customScheduleTime"]);
        localStorage.setItem("downloadDir", params["downloadDir"]);
        localStorage.setItem("appBgImage", params["appBgImage"] || "");
        localStorage.setItem("switchModel", params["switchModel"]);
        localStorage.setItem("fullModel", params["fullModel"]);
        localStorage.setItem("bgColor", params["bgColor"]);
        localStorage.setItem("autoStart", params["autoStart"]);
        localStorage.setItem("exitAction", params["exitAction"]);
        localStorage.setItem("logLevel", params["logLevel"]);
        localStorage.setItem("logRetentionDays", params["logRetentionDays"]);
        localStorage.setItem(
          "customLogRetentionDays",
          params["customLogRetentionDays"]
        );
        localStorage.setItem("proxy", JSON.stringify(params["proxy"]));
        localStorage.setItem("apiSwitch", JSON.stringify(params["apiSwitch"]));
        if (this.apiSwitch && this.apiSwitch.enable) {
          window.localStorage.setItem("apiType", 2);
        } else {
          window.localStorage.setItem("apiType", 1);
        }
        this.emitApiKeyUpdated();
        if (successMessage) {
          this.$message({
            message: successMessage,
            type: "success",
            duration: 1200,
            customClass: "customer-message",
          });
        }
        return true;
      } catch (err) {
        this.$message({
          message: "保存失败：" + err,
          type: "error",
          duration: 2000,
          customClass: "customer-message",
        });
        return false;
      }
    },
    /**
     * 保存开机自启设置。
     * @param {void} 无参数。
     * @returns {Promise<void>} 保存完成后结束。
     */
    async saveAutoStartSetting() {
      await this.persistSystemConfig({ successMessage: "开机自启已保存" });
    },
    /**
     * 保存关闭按钮行为设置。
     * @param {void} 无参数。
     * @returns {Promise<void>} 保存完成后结束。
     */
    async saveExitActionSetting() {
      await this.persistSystemConfig({ successMessage: "退出按钮行为已保存" });
    },
    /**
     * 保存日志级别设置。
     * @param {void} 无参数。
     * @returns {Promise<void>} 保存完成后结束。
     */
    async saveLogLevelSetting() {
      this.logLevel = this.normalizeLogLevel(this.logLevel);
      await this.persistSystemConfig({ successMessage: "日志级别已保存" });
    },
    /**
     * 保存日志保存时间设置。
     * @param {void} 无参数。
     * @returns {Promise<void>} 保存完成后结束。
     */
    async saveLogRetentionSetting() {
      this.logRetentionDays = this.normalizeLogRetentionDays(this.logRetentionDays);
      this.customLogRetentionDays = this.normalizeCustomLogRetentionDays(
        this.customLogRetentionDays
      );
      await this.persistSystemConfig({ successMessage: "日志保存时间已保存" });
    },
    /**
     * 保存自定义日志保存时间。
     * @param {Number} value 输入天数。
     * @returns {Promise<void>} 仅在自定义模式下触发保存。
     */
    async saveCustomLogRetentionSetting(value) {
      this.customLogRetentionDays = this.normalizeCustomLogRetentionDays(value);
      if (this.logRetentionDays !== -1) {
        return;
      }
      await this.persistSystemConfig({ successMessage: "日志保存时间已保存" });
    },
    /**
     * 保存授权码开关与授权码内容。
     * @param {void} 无参数。
     * @returns {Promise<void>} 保存完成后结束。
     */
    async saveApiSwitchSetting() {
      await this.persistSystemConfig({
        validateApiSwitch: true,
        successMessage: "授权码设置已保存",
      });
    },
    /**
     * 保存网络代理设置。
     * @param {void} 无参数。
     * @returns {Promise<void>} 保存完成后结束。
     */
    async saveProxySetting() {
      await this.persistSystemConfig({
        validateProxy: true,
        successMessage: "网络代理设置已保存",
      });
    },
    /**
     * 保存 API Key 并触发实时同步。
     * @param {void} 无参数。
     * @returns {Promise<void>} 校验并保存完成后结束。
     */
    async saveApiKeySetting() {
      const pass = await this.checkApiKey();
      if (!pass) {
        return;
      }
      localStorage.setItem("apiKey", this.apiKey || "");
      this.emitApiKeyUpdated();
      this.$message({
        message: "API Key 已保存",
        type: "success",
        duration: 1200,
        customClass: "customer-message",
      });
    },
    /**
     * 保存软件背景图设置。
     * @param {String} successMessage 保存成功提示文案。
     * @returns {Promise<void>} 保存完成后结束。
     */
    async saveAppBgImageSetting(successMessage = "软件背景图已保存") {
      await this.persistSystemConfig({
        successMessage,
      });
    },
    /**
     * 保存壁纸文件夹设置（选择文件夹后即时保存）。
     * @param {void} 无参数。
     * @returns {Promise<void>} 保存完成后结束。
     */
    async saveImagesFolderSetting() {
      await this.persistSystemConfig({
        successMessage: "壁纸文件夹已保存",
      });
    },
    /**
     * 壁纸设置自动保存。
     * @param {void} 无参数。
     * @returns {void} 仅执行异步保存，不返回业务数据。
     */
    autoSaveWallpaperSettings() {
      if (this.isInitializing) {
        return;
      }
      if (this.wallpaperAutoSaveTimer) {
        clearTimeout(this.wallpaperAutoSaveTimer);
      }
      this.wallpaperAutoSaveTimer = setTimeout(() => {
        const params = this.buildConfigParams();
        updateConfig(params)
          .then((res) => {
            if (!this.isIpcOk(res)) {
              this.$message({
                message: (res && res.msg) || "自动保存失败",
                type: "error",
                duration: 2000,
                customClass: "customer-message",
              });
              return;
            }
            localStorage.setItem("scheduleTime", params["scheduleTime"]);
            localStorage.setItem(
              "customScheduleTime",
              params["customScheduleTime"]
            );
            localStorage.setItem("switchModel", params["switchModel"]);
            localStorage.setItem("fullModel", params["fullModel"]);
            localStorage.setItem("bgColor", params["bgColor"]);
          })
          .catch((err) => {
            this.$message({
              message: "自动保存失败：" + err,
              type: "error",
              duration: 2000,
              customClass: "customer-message",
            });
          });
      }, 500);
    },
    /**
     * 广播 apiKey 更新事件，通知其他页面即时刷新 NSFW 显示状态。
     * @param {void} 无参数。
     * @returns {void} 仅派发事件。
     */
    emitApiKeyUpdated() {
      window.dispatchEvent(
        new CustomEvent("wallhaven-config-updated", {
          detail: {
            apiKey: this.apiKey || "",
            appBgImage: this.appBgImage || "",
          },
        })
      );
    },
    clearData() {
      clearData();
    },
    /**
     * 立即清除日志文件。
     * @param {void} 无参数。
     * @returns {Promise<void>} 清理完成后提示结果。
     */
    async clearLogsNow() {
      try {
        await ElMessageBox.confirm(
          "将清理 logs 目录及 logs/update 目录下的所有 .log 文件，是否继续？",
          "确认清理日志",
          {
            confirmButtonText: "确认清理",
            cancelButtonText: "取消",
            type: "warning",
          }
        );
      } catch (error) {
        return;
      }
      const res = await clearLogs();
      if (!this.isIpcOk(res)) {
        this.showIpcMessage(res, "清理日志失败");
        return;
      }
      this.showIpcMessage(res, "日志已清理");
    },
    /**
     * 计算默认日志级别。
     * @param {void} 无参数。
     * @returns {String} 开发环境为 debug，打包环境为 info。
     */
    getDefaultLogLevel() {
      return process.env.NODE_ENV === "development" ? "debug" : "info";
    },
    /**
     * 标准化日志级别，非法值回落到 info。
     * @param {String} value 日志级别值。
     * @returns {String} 标准日志级别。
     */
    normalizeLogLevel(value) {
      const levels = ["error", "warn", "info", "debug"];
      const normalized = String(value || "").toLowerCase();
      return levels.includes(normalized) ? normalized : "info";
    },
    /**
     * 标准化日志保存选项。
     * @param {Number|String} value 保存选项值。
     * @returns {Number} 7/15/30/-1。
     */
    normalizeLogRetentionDays(value) {
      const options = [7, 15, 30, -1];
      const normalized = Number(value);
      return options.includes(normalized) ? normalized : 30;
    },
    /**
     * 标准化自定义日志保存天数。
     * @param {Number|String} value 天数值。
     * @returns {Number} 范围 [1, 3650] 的整数天数。
     */
    normalizeCustomLogRetentionDays(value) {
      const numericValue = Number(value);
      if (!Number.isFinite(numericValue)) {
        return 60;
      }
      const normalized = Math.floor(numericValue);
      if (normalized < 1) return 1;
      if (normalized > 3650) return 3650;
      return normalized;
    },
  },
};
</script>

<style scoped>
@import url("../statics/css/list.css");

#main {
  padding-top: 40px;
  text-align: center;
}

.config-submit span {
  margin-left: 3px;
  text-align: center;
  cursor: pointer;
  color: #ddd;
  text-shadow: -1px -1px 0 #000;
  border-radius: 3px;
}

.fa-spinner {
  animation: spin 0.8s infinite linear;
}

.model-preview-title {
  margin: 8px 0px;
}

.bg-color-selector {
  width: 454px;
  text-align: center;
  padding: 10px 0px;
}

.bg-color {
  width: 454px;
  height: 229px;
  border-radius: 3px;
  border: 2px solid #d3dce6;
}

.bg-view {
  margin: 0px 0px 0px 0px;
  padding: 0;
  width: 450px;
  height: 225px;
  background-color: #00ccdd;
  background: url("../statics/img/preview-bg.png");
}

/*填充*/
.bg-view.bg-fill {
  background-size: cover;
  background-position: 0% 31.5%;
}

/*适应*/
.bg-view.bg-adapt {
  background-repeat: no-repeat;
  background-size: contain;
  background-position: center center;
}

/*拉伸*/
.bg-view.bg-stretch {
  background-size: 100% 100%;
}

/*平铺*/
.bg-view.bg-tile {
  background-repeat: repeat-x;
}

.bg-view.bg-center {
  background-repeat: no-repeat;
  background-position: 50%;
}

.bg-view.bg-trans-region {
  background-size: cover;
  background-position: 50%;
}

.setting-bottom {
  text-align: center;
}

.api-key-tips {
  margin: 0.5em 0.25em;
  /*padding: 0.5em 1em;*/
}

.setting-list {
  margin: 20px auto;
  width: 50%;
  text-align: left;
}

.setting-tabs {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  margin-bottom: 16px;
}

.setting-tab-btn {
  min-width: 120px;
  padding: 8px 16px;
  border-radius: 6px;
  border: 1px solid #2a4f5b;
  background: linear-gradient(to bottom, #275660 0, #183640 100%);
  color: #ddd;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.2s ease;
}

.setting-tab-btn:hover {
  filter: brightness(1.08);
}

.setting-tab-btn.active {
  color: #fff;
  border-color: #00d2d3;
  background: linear-gradient(to bottom, #00d2d3 0, #01a3a4 100%);
}

.setting-item {
  margin-bottom: 10px;
}

.setting-group {
  margin-bottom: 10px;
}

.setting-group-content {
  padding: 10px 10px 10px 20px;
}

.setting-group-title {
  font-size: 18px;
  text-align: center;
}

.setting-title {
  display: inline-block;
  font-size: 16px;
}

.setting-content {
  font-size: 15px;
  padding: 5px 5px 5px 20px;
}

.setting-content-inline {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: nowrap;
}

.with-save-gap {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

#open-folder,
#select-folder,
#select-bg-image,
#clear-bg-image {
  display: inline-block;
  display: inline-block;
  margin: 0.5em 0.25em;
  padding: 0.5em 1em;
  text-align: center;
  cursor: pointer;
  white-space: nowrap;
  word-break: keep-all;
  color: #ddd;
  text-shadow: -1px -1px 0 #000;
  border-radius: 3px;
  background-color: #204650;
  background-image: linear-gradient(to bottom, #85bbc7 0, #183640 100%);
  background-size: 100% 150%;
  background-position: 0 100%;
  transition-property: color, background, text-shadow, box-shadow, border-color;
  transition-duration: 0.25s;
}

#open-folder {
  display: inline-block;
  background-image: linear-gradient(to bottom, #275660 0, #183640 100%);
}

#clear-bg-image {
  display: inline-block;
  min-width: 64px;
  background-image: linear-gradient(to bottom, #6a4040 0, #4b2c2c 100%);
}

#select-bg-image {
  min-width: 64px;
}

.config-submit,
.clear-submit {
  display: inline-block;
  margin: 0.5em 0.25em;
  padding: 0.5em 1em;
  text-align: center;
  cursor: pointer;
  white-space: nowrap;
  text-shadow: -1px -1px 0 #000;
  border-radius: 3px;
  color: #fff;
  background-color: #2e86de;
  background-image: linear-gradient(to bottom, #00d2d3 0, #01a3a4 100%);
  background-size: 100% 150%;
  background-position: 0 100%;
  transition-property: color, background, text-shadow, box-shadow, border-color;
  transition-duration: 0.25s;
}

.clear-submit {
  color: #ddd;
  background-color: #204650;
  background-image: linear-gradient(to bottom, #275660 0, #183640 100%);
}

#select-folder:hover,
#select-bg-image:hover,
#clear-bg-image:hover,
.clear-submit:hover,
.config-submit:hover,
#open-folder:hover {
  background-position: 0 0;
}
</style>

<style>
.setting-group span {
  color: #dddddd !important;
}

.custom-radio {
  margin-right: 180px;
}

.customer-schedule {
  width: 130px;
}

.images-folder {
  display: inline-block;
  width: calc(70% - 20px);
  margin-right: 0;
}

.api-key-input {
  display: inline-block;
  width: 70%;
}

.proxy-input {
  display: inline-block;
  width: 30%;
}

.proxy-port-input {
  display: inline-block;
  width: 80px;
}

.inline-save-btn {
  display: inline-block;
  margin: 0.5em 0.25em;
  padding: 0.5em 1em;
  text-align: center;
  cursor: pointer;
  white-space: nowrap;
  color: #ddd;
  text-shadow: -1px -1px 0 #000;
  border-radius: 3px;
  background-color: #204650;
  background-image: linear-gradient(to bottom, #85bbc7 0, #183640 100%);
  background-size: 100% 150%;
  background-position: 0 100%;
  transition-property: color, background, text-shadow, box-shadow, border-color;
  transition-duration: 0.25s;
}

.inline-save-btn:hover {
  background-position: 0 0;
}

.inline-save-gap {
  margin-left: 10px;
}

.api-key-tips {
  user-select: text;
  text-align: center;
  line-height: 18px;
}

@media (max-width: 1200px) {
  .setting-list {
    width: 86%;
  }
}
</style>


