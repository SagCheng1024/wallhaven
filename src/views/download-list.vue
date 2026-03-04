<template>
  <pageHeader :title="title"></pageHeader>
  <div class="download-center">
    <div class="downloading-section">
      <div class="module-title">
        <a class="downloading-title">下载中</a>
      </div>
      <div v-show="$root.downloadList.length > 0" class="download-list">
        <div
          v-for="(item, index) in $root.downloadList"
          :key="item.url"
          class="download-item"
          :class="item.state === 'paused' ? 'pause-item' : ''"
        >
          <div class="img-view">
            <img class="img-context" :src="item.small" />
          </div>
          <div class="down-content">
            <div class="img-info">
              <div class="right-top">
                <div
                  v-show="item.state === 'downloading'"
                  class="op-pause"
                  @click="onPauseDownload(item.url)"
                >
                  <i class="fas fw fa-pause-circle"></i>
                </div>
                <div
                  v-show="item.state === 'paused'"
                  class="op-resume"
                  @click="onResumeDownload(item)"
                >
                  <i class="fas fw fa-play-circle"></i>
                </div>
                <div class="op-cancel" @click="onCancelDownload(index)">
                  <i class="fas fw fa-times-circle"></i>
                </div>
              </div>
              <div class="img-resolution">
                尺寸：{{ $formatMulti(item.resolution) }}
              </div>
              <div class="file-size">图片大小：{{ $formatFileSize(item.size) }}</div>
              <div class="right-bottom">
                <div v-show="item.state === 'downloading'" class="download-speed">
                  下载速度：{{ $formatSpeed(item.speed) }}
                </div>
                <div v-show="item.state === 'waiting'" class="download-state">等待中</div>
                <div v-show="item.state === 'paused'" class="download-state">已暂停</div>
                <div class="downloaded-size">已下载：{{ $formatFileSize(item.offset) }}</div>
              </div>
              <div class="downloaded-process">
                <div class="downloaded-process-block" :style="{ width: item.progress + '%' }"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div v-if="$root.downloadList.length <= 0" class="empty-list">
        没有正在下载中的任务~
      </div>
    </div>

    <div class="downloaded-section">
      <div class="module-title">
        <a class="downloaded-title">已完成</a>
        <a style="font-size: 10px">（重启后只保留最后20条记录）</a>
      </div>
      <div class="download-list">
        <div v-for="(item, index) in $root.downloadFinishedList" :key="item.url" class="download-item">
          <div class="img-view">
            <img class="img-context" :src="item.small" />
          </div>
          <div class="down-content">
            <div class="img-info">
              <div class="op-del" @click="removeFinishedRecord(index)">
                <i class="fas fw fa-trash"></i>
              </div>
              <div class="op-open" @click="openInFolder(item.path)">
                <i class="fas fw fa-folder-open"></i>
              </div>
              <div class="download-date">{{ $formatTime(item.time) }}</div>
              <div class="downloaded-info">
                <div class="img-resolution">尺寸：{{ $formatMulti(item.resolution) }}</div>
                <div class="file-size">图片大小：{{ $formatFileSize(item.size) }}</div>
              </div>
              <div class="img-info"></div>
            </div>
          </div>
        </div>
      </div>
      <div v-if="$root.downloadFinishedList.length <= 0" class="empty-list">
        没有完成的任务~
      </div>
    </div>
  </div>
</template>

<script>
import pageHeader from '../components/page-header.vue'
import { cancelDownload, pauseDownload, resumeDownload } from '../statics/js/download'
import { showItemInFolder } from '../statics/js/ipcRenderer'

export default {
  name: 'downloadList',
  components: {
    pageHeader,
  },
  data() {
    return {
      title: '下载中心',
      imagesFolder: '',
      updateDataTimer: null,
    }
  },
  created() {
    this.imagesFolder = localStorage.getItem('downloadDir')
  },
  unmounted() {
    if (this.updateDataTimer != null) {
      window.clearTimeout(this.updateDataTimer)
    }
  },
  methods: {
    isIpcOk(res) {
      return Boolean(res && res.code === 'OK')
    },
    showIpcMessage(res, fallbackMsg = 'Operation failed') {
      const ok = this.isIpcOk(res)
      this.$message({
        message: (res && res.msg) || fallbackMsg,
        type: (res && res.type) || (ok ? 'success' : 'error'),
        duration: ok ? 1200 : 2000,
        customClass: 'customer-message',
      })
    },
    onCancelDownload(index) {
      const url = this.$root.downloadList[index].url
      cancelDownload(url).then((res) => {
        this.showIpcMessage(res, 'Cancel download failed')
        if (this.isIpcOk(res)) {
          this.$root.downloadList.splice(index, 1)
          localStorage.setItem('downloadList', JSON.stringify(this.$root.downloadList))
        }
      })
    },
    onPauseDownload(url) {
      pauseDownload(url).then((res) => {
        this.showIpcMessage(res, 'Pause download failed')
      })
    },
    onResumeDownload(item) {
      resumeDownload(JSON.stringify(item)).then((res) => {
        this.showIpcMessage(res, 'Resume download failed')
      })
    },
    removeFinishedRecord(index) {
      this.$root.downloadFinishedList.splice(index, 1)
      localStorage.setItem('downloadFinishedList', JSON.stringify(this.$root.downloadFinishedList))
    },
    openInFolder(path) {
      showItemInFolder(path).then((res) => {
        if (!this.isIpcOk(res)) {
          this.showIpcMessage(res, 'Open location failed')
        }
      })
    },
  },
}
</script>

<style scoped>
.empty-list {
  width: 100%;
  padding: 20px 0;
  text-align: center;
  color: rgb(173, 173, 173);
}

.download-center {
  width: 100%;
  position: relative;
  padding: 50px 20px 0;
  min-width: 800px;
}

.module-title {
  font-size: 18px;
  text-align: left;
  padding: 5px 8px;
  margin: 5px 0 10px 0;
}

.download-list {
  margin-left: 25px;
}

.download-item {
  margin-bottom: 20px;
  position: relative;
  border-radius: 3px;
  display: flex;
  padding: 10px 8px 5px 8px;
  background-color: #2a2b2ca1;
}

.download-item > .img-view {
  margin-left: 3px;
}

.download-date {
  bottom: 30px;
}

.downloaded-info {
  bottom: 0;
}

.downloaded-info > div {
  display: inline-block;
}

.down-content {
  padding: 5px 10px;
  flex: 1;
}

.img-info {
  height: 100%;
  position: relative;
}

.img-info > div {
  font-size: 14px;
  padding-bottom: 5px;
  color: rgb(173, 173, 173);
  position: absolute;
}

.img-info > .img-resolution {
  bottom: 20px;
  margin-bottom: 20px;
}

.file-size {
  bottom: 10px;
}

.downloaded-info > .file-size {
  margin-left: 10px;
}

.download-speed,
.download-state,
.op-pause,
.op-resume {
  margin-right: 10px;
}

.op-pause i:hover,
.op-resume i:hover,
.op-cancel i:hover {
  font-size: 15px;
}

.downloaded-process {
  width: 100%;
  position: absolute;
  border-radius: 5px;
  bottom: 0;
  height: 6px;
  background-color: #fff;
}

.downloaded-process-block {
  width: 100%;
  height: 6px;
  border-radius: 6px;
  background: linear-gradient(to right, rgba(35, 196, 214, 255), 50%, rgba(2, 108, 209, 255));
}

.pause-item .downloaded-process-block {
  background: linear-gradient(to right, rgba(230, 160, 60, 255), 50%, rgba(230, 160, 60, 255));
}

.download-item .img-view .img-context {
  box-shadow: none;
  width: 120px;
  height: 80px;
  border-radius: 3px;
}

.right-top {
  top: 0;
  right: 0;
}

.right-bottom {
  bottom: 10px;
  right: 0;
}

.right-bottom > div {
  display: inline-block;
}

.right-top > div {
  display: inline-block;
}

.op-del {
  right: 0;
  top: 25px;
}

.op-open {
  right: 30px;
  top: 25px;
}

.op-open i,
.op-del i {
  font-size: 18px;
}

.op-open i:hover {
  color: #006d19;
}

.op-del i:hover {
  color: #fafafa;
}
</style>
