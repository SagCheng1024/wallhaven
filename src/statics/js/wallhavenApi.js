import axios from './axios';
import API_IPC from "../../../electron/common/apiIPC.cjs"

import { getLocalStorage } from "./utils";
import { getWallpaperSearch } from '@/apis/wallhaven'


export default {
  init () {
    window.ipcRenderer.on(API_IPC.SEARCH, (params) => {
      this.search(params).then(res => {
        window.ipcRenderer.send(API_IPC.SEARCH, res)
      })
    })
  },
  /**
   * 查找
   */
  search (value) {
    let apiKey = getLocalStorage("apiKey", "", "String")

    const params = {
      ...value
    }
    if (params.apiKey && !params.apikey) {
      params.apikey = params.apiKey
    }
    delete params.apiKey

    if (apiKey !== "" && !params.apikey) {
      params.apikey = apiKey
    }
    // return axios.get(`/search?${params}`, {})
    return getWallpaperSearch(params)
  }
}
