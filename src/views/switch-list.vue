<template>
  <imgPreview
    :showing="showPreview"
    :img-info="previewImageInfo"
    @close="handlePreviewClose"
  ></imgPreview>

  <div>
    <pageHeader :title="title"></pageHeader>

    <main id="main">
      <div id="thumbs" class="thumbs-container thumb-listing infinite-scroll">
        <section
          v-for="(sectionItem, i) in pageData.sections"
          :key="`section-${i}`"
          class="thumb-listing-page"
        >
          <header v-if="i !== 0" class="thumb-listing-page-header">
            <h2>
              Page <span class="thumb-listing-page-num">{{ i + 1 }}</span> /
              {{ pageData.totalPage }}
            </h2>
            <a class="icon to-top" href="#top" title="Back to top">
              <i class="far fa-lg fa-chevron-up"></i>
            </a>
          </header>

          <ul>
            <li v-for="(liItem, index) in sectionItem" :key="`${liItem.id}-${index}`">
              <figure
                class="thumb"
                :class="'thumb-' + liItem.id + ' thumb-general'"
                :data-wallpaper-id="liItem.id"
                style="width: 300px; height: 200px"
              >
                <div class="screen-action-wrap">
                  <a
                    class="thumb-btn thumb-btn-fav jsAnchor overlay-anchor screen-action-primary-btn"
                    title="设为所有屏幕壁纸"
                    @click="setWallpaper(liItem)"
                  >
                    <i class="fas fa-fw fa-repeat-alt"></i>
                  </a>
                </div>

                <img
                  alt="loading"
                  loading="lazy"
                  style="width: 300px; height: 200px; object-fit: cover"
                  class="lazyload loaded"
                  :data-src="liItem.src === undefined ? liItem.base64 : liItem.src"
                  :src="liItem.src === undefined ? liItem.base64 : liItem.src"
                />

                <a class="preview" @click="openPreview(liItem)"></a>
                <div class="thumb-info">
                  <span class="wall-res">{{ liItem.resolution }}</span>
                  <a class="jsAnchor overlay-anchor wall-favs">{{ $formatFileSize(liItem.file_size) }}</a>
                  <span v-if="liItem.file_type === 'png'" class="png"><span>PNG</span></span>
                  <a
                    class="jsAnchor thumb-tags-toggle delete-action-btn"
                    title="删除"
                    @click="deleteFileByIndex(i, index)"
                  >
                    <i class="fas fa-fw fa-trash"></i>
                  </a>
                </div>
              </figure>
            </li>
          </ul>
        </section>
      </div>
      <div class="main-bottom">
        <div v-show="loading" class="loading-span">
          <i class="fas fa-spinner"></i>
        </div>
        <div v-show="error" class="error-span">
          <i class="fas fa-times"> <br />请求异常</i>
        </div>
      </div>
    </main>
  </div>
</template>

<script>
import imgPreview from '../components/img_preview.vue'
import pageHeader from '../components/page-header.vue'
import { changeBg, getLocalData, deleteFile } from '../statics/js/ipcRenderer'

const getApiType = () => {
  const apiType = window.localStorage.getItem('apiType')
  return +apiType
}

export default {
  name: 'switchList',
  components: {
    imgPreview,
    pageHeader,
  },
  data() {
    return {
      title: '本地列表',
      showPreview: false,
      previewImageInfo: {},
      loading: false,
      error: false,
      pageData: {
        totalPage: 0,
        currentPage: 0,
        sections: [],
      },
      appStartWaitTimer: null,
    }
  },
  created() {
    this.waitForAppStartThenLoadLocalList()
  },
  mounted() {
    window.addEventListener('scroll', this.scrollEvent)
  },
  unmounted() {
    window.removeEventListener('scroll', this.scrollEvent)
    if (this.appStartWaitTimer) {
      window.clearTimeout(this.appStartWaitTimer)
      this.appStartWaitTimer = null
    }
    window.removeEventListener('wallhaven-app-started', this.onAppStarted)
  },
  methods: {
    isIpcOk(res) {
      return Boolean(res && res.code === 'OK')
    },
    showIpcMessage(res, fallbackMsg = '操作失败') {
      const ok = this.isIpcOk(res)
      this.$message({
        message: (res && res.msg) || fallbackMsg,
        type: (res && res.type) || (ok ? 'success' : 'error'),
        duration: ok ? 1200 : 2000,
        customClass: 'customer-message',
      })
    },
    /**
     * 等待应用启动握手完成后再加载本地列表，避免首屏读取到错误目录。
     * @param {void} 无参数。
     * @returns {void} 仅触发首屏数据加载。
     */
    waitForAppStartThenLoadLocalList() {
      if (window.__WALLHAVEN_APP_STARTED__ === true) {
        this.loading = true
        this.getNextPage()
        return
      }

      window.addEventListener('wallhaven-app-started', this.onAppStarted)
      // Fallback: avoid staying empty forever if startup event is missed.
      this.appStartWaitTimer = window.setTimeout(() => {
        this.onAppStarted()
      }, 1200)
    },
    /**
     * 应用启动完成回调，执行本地列表首屏加载。
     * @param {void} 无参数。
     * @returns {void} 仅触发一次加载。
     */
    onAppStarted() {
      if (this.appStartWaitTimer) {
        window.clearTimeout(this.appStartWaitTimer)
        this.appStartWaitTimer = null
      }
      window.removeEventListener('wallhaven-app-started', this.onAppStarted)
      if (this.pageData.currentPage > 0) {
        return
      }
      this.loading = true
      this.getNextPage()
    },
    handlePreviewClose(value) {
      this.previewImageInfo = {}
      this.showPreview = value
    },
    openPreview(imgItem) {
      this.showPreview = true
      this.previewImageInfo = {
        realPath: imgItem.path,
        path: imgItem.base64,
      }
    },
    /**
     * 删除本地列表中的文件。
     * @param {number} sectionIndex 分页段索引。
     * @param {number} index 分页段内项索引。
     */
    deleteFileByIndex(sectionIndex, index) {
      const item = this.pageData.sections[sectionIndex][index]
      deleteFile(item.path).then((res) => {
        this.showIpcMessage(res, '删除失败')
        if (this.isIpcOk(res)) {
          this.pageData.sections[sectionIndex].splice(index, 1)
        }
      })
    },
    getNextPage() {
      this.pageData.currentPage++
      this.loading = true
      this.error = false
      const params = {
        page: this.pageData.currentPage,
        size: 24,
      }
      getLocalData(params)
        .then((res) => {
          if (getApiType() === 2) {
            res.data.forEach((item) => {
              if (item.src) {
                const regex1 = /^https:\/\/([a-z]+\.)?wallhaven\.cc/
                item.src = item.src.replace(regex1, 'http://test/th-proxy')
              }
            })
          }

          this.pageData.totalPage = res.totalPage
          this.pageData.sections.push(res.data)
          this.$nextTick(() => {
            this.loading = false
          })
        })
        .catch((err) => {
          this.$nextTick(() => {
            this.loading = false
          })
          console.log('err', err)
          this.error = true
        })
    },
    scrollEvent() {
      if (
        document.body.scrollHeight -
          document.documentElement.scrollTop -
          document.body.clientHeight <=
          200 &&
        !this.loading &&
        this.pageData.currentPage < this.pageData.totalPage
      ) {
        this.getNextPage()
      }
    },
    /**
     * 设为所有屏幕壁纸。
     * @param {Object} imgInfo 图片对象。
     */
    setWallpaper(imgInfo) {
      const imgInfoCopy = {
        url: imgInfo.path,
      }
      changeBg(imgInfoCopy).then((res) => {
        this.showIpcMessage(res, '切换壁纸失败')
      })
    },
  },
}
</script>

<style scoped>
@import url('../statics/css/all.css');
@import url('../statics/css/list.css');

#thumbs {
  padding-top: 10px;
}

.delete-action-btn {
  color: #cc4433 !important;
}

#main {
  padding-top: 40px;
}

.main-bottom {
  height: 30px;
  text-align: center;
}

.loading-span {
  width: 30px;
  height: 30px;
  margin: 0 auto;
}

.error-span i {
  font-size: 18px !important;
}

.fa-spinner {
  animation: spin 0.8s infinite linear;
}

.main-bottom i {
  font-size: 30px;
  line-height: 1.2;
  font-weight: normal !important;
}

.screen-action-wrap {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 160;
}

.screen-action-primary-btn {
  width: 34px;
  height: 34px;
  border-radius: 9px;
  border: 1px solid rgba(114, 193, 255, 0.45);
  background: linear-gradient(160deg, rgba(22, 38, 62, 0.92) 0%, rgba(10, 18, 30, 0.9) 100%);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #e6f1ff;
  box-shadow: 0 8px 16px rgba(8, 15, 30, 0.35);
  transition: transform 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease;
}

.screen-action-primary-btn:hover {
  transform: translateY(-1px);
  border-color: rgba(110, 186, 255, 0.75);
  box-shadow: 0 10px 22px rgba(20, 61, 128, 0.35);
}

.thumb:active .screen-action-wrap > .thumb-btn,
.thumb:focus .screen-action-wrap > .thumb-btn,
.thumb:hover .screen-action-wrap > .thumb-btn {
  opacity: 1;
}
</style>



