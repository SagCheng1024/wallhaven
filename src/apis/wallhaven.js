import request from "@/utils/request";

import { ElMessage } from 'element-plus'



const getApiType = () => {
  const apiType = window.localStorage.getItem('apiType')
  return +apiType
}

/**
 * 搜索列表
 * @param {String}
 * @returns
 */
export function getWallpaperSearch (params) {
  if (getApiType() === 2) {
    const apiSwitch = window.localStorage.getItem('apiSwitch')
    const apiSwitchObj = JSON.parse(apiSwitch) || {}
    // 切换为 国内api  
    params.apiSwitchEnable = apiSwitchObj.enable
    params.apiSwitchKey = apiSwitchObj.key
    // 软件版本
    params.desktopVersion = APP_VERSION

    if (apiSwitchObj.key.trim() === '') {
      return ElMessage({
        message: "请输入Api切换密钥!",
        type: "error"
      });
    }
  }

  return request({
    url: `search`,
    method: 'get',
    params: params
  })
}

