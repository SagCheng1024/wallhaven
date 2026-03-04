import 'element-plus/dist/index.css'
import axios from './statics/js/axios';
import wallhavenApi from './statics/js/wallhavenApi';
import App from './App.vue'

import { createApp } from 'vue'
import { ElMessage } from 'element-plus'
import { router } from './router'
import { formatMulti, formatFileSize, formatSpeed, formatTime } from "./statics/js/utils"

const app = createApp(App)
//全局配置
app.config.globalProperties.$message = ElMessage;
app.config.globalProperties.$formatMulti = formatMulti;
app.config.globalProperties.$formatFileSize = formatFileSize;
app.config.globalProperties.$formatSpeed = formatSpeed;
app.config.globalProperties.$formatTime = formatTime;
app.config.globalProperties.$axios = axios;
app.config.globalProperties.$wallhavenApi = wallhavenApi;
wallhavenApi.init()
app.config.globalProperties.$imgPrefix = axios.baseURL + "/api/local/img?path="


// 1=>直连 2=》自己api
// app.config.globalProperties.$apiType = 1
const apiSwitch = window.localStorage.getItem('apiSwitch')
const apiSwitchObj = JSON.parse(apiSwitch)
if (apiSwitchObj && apiSwitchObj.enable) {
  window.localStorage.setItem('apiType', 2)
} else {
  window.localStorage.setItem('apiType', 1)
}



app.use(router)
app.mount('#app')

