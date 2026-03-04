import axios from 'axios'

import { ElMessage } from 'element-plus'


const getApiType = () => {
  const apiType = window.localStorage.getItem('apiType')
  return +apiType
}

const isNetworkFailure = (error) => {
  const code = error?.code || ''
  const message = error?.message || ''
  return ['ECONNRESET', 'ETIMEDOUT', 'ECONNREFUSED', 'ERR_NETWORK'].includes(code)
    || /ECONNRESET|ETIMEDOUT|Network Error|timeout/i.test(message)
}



const request = axios.create({
  // baseURL: getApiType() === 1 ? 'https://wallhaven.cc/api/v1/' : '',
  // timeout: 60 * 1000,
  // transformResponse 允许自定义原始的响应数据（字符串）
  // transformResponse: [function (data) {
  //   try {
  //     // 如果转换成功则返回转换的数据结果
  //     // const json = jsonBig({ storeAsString: true })
  //     // return json.parse(data)

  //     return parse({
  //       storeAsString: true
  //     })(data, undefined)
  //   } catch (err) {
  //     // 如果转换失败，则包装为统一数据格式并返回
  //     return JSON.parse(data)
  //   }
  // }]
})



window.axiosPromiseArr = [] // axios中设置放置要取消的对象


// request interceptor
request.interceptors.request.use(config => {
  if (process.env.NODE_ENV === 'development') {
    if (getApiType() === 1) {
      // Same as old project: direct request to wallhaven API.
      config.baseURL = 'https://wallhaven.cc/api/v1/'
    } else if (getApiType() === 2) {
      config.baseURL = '/proxy/api/v1/'
    }
  } else {
    if (getApiType() === 1) {
      config.baseURL = 'https://wallhaven.cc/api/v1/'
    } else if (getApiType() === 2) {
      config.baseURL = 'http://test/proxy/api/v1/'
    }
  }


  config.params = {
    t: Date.parse(new Date()) / 1000,
    ...config.params
  }

  if (!config.headers['Content-Type']) {
    config.headers['Content-Type'] = 'application/json'
  }

  config.cancelToken = new axios.CancelToken(cancel => {
    window.axiosPromiseArr.push({ cancel })
  })

  return config
}, error => {
  return Promise.reject(error)
})

// response interceptor
request.interceptors.response.use((response) => {
  if (response.status === 200) {
    const data = response.data
    if (getApiType() === 2) {
      if (response.config.url === 'search') {
        data.data.forEach(item1 => {
          const regex1 = /^https:\/\/w\.wallhaven\.cc/;
          item1.path = item1.path.replace(regex1, "http://test/w-proxy");


          const regex2 = /^https:\/\/([a-z]+\.)?wallhaven\.cc/;
          item1.thumbs.large = item1.thumbs.large.replace(regex2, "http://test/th-proxy");
          item1.thumbs.original = item1.thumbs.original.replace(regex2, "http://test/th-proxy");
          item1.thumbs.small = item1.thumbs.small.replace(regex2, "http://test/th-proxy");
        })
      }
    }


    if (Object.prototype.toString.call(response.data) === '[object Blob]') {
      return response
    } else {
      if (response.data && response.data.code) {
        response.data.code = +response.data.code
      }
      return response.data
    }

  } else {
    ElMessage({
      message: "网络错误!",
      type: "error"
    });
    return Promise.reject(new Error(response.data.message || "Error"));
  }
}, error => {
  // Dev fallback: when wallhaven.cc proxy is unstable, retry once via test proxy.
  const config = error?.config || {}
  const apiType = getApiType()
  const canRetryToProxy = process.env.NODE_ENV === 'development'
    && apiType === 1
    && !config.__retriedWithProxy
    && typeof config.baseURL === 'string'
    && config.baseURL.includes('https://wallhaven.cc/api/v1/')
    && isNetworkFailure(error)

  if (canRetryToProxy) {
    const retryConfig = {
      ...config,
      __retriedWithProxy: true,
      baseURL: '/proxy/api/v1/'
    }
    return request(retryConfig)
  }

  ElMessage({
    message: error.message,
    type: "error"
  });
  return Promise.reject(error.response)
})


export default request
