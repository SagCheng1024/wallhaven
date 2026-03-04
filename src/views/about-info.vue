<template>
  <pageHeader :title="title"></pageHeader>
  <main id="main">
    <div class="info-box">
      <el-card class="info-card custom-card">
        <p>
          壁纸资源与接口数据均来源于 wallhaven.cc。本应用用于壁纸检索、下载管理、本地列表切换与定时自动切换，目标是让壁纸管理更简单高效。
        </p>
      </el-card>

      <el-card class="info-card custom-card qr-card">
        <h3>如果你觉得软件有帮助，欢迎支持作者</h3>
        <div class="qr-code-content">
          <div class="qr-card-item">
            <img class="qrcode" src="@/statics/img/wx.png" alt="赞赏二维码" />
            <h3>赞赏二维码</h3>
          </div>
        </div>
      </el-card>

      <el-card class="update-log-card">
        <h3 style="text-align: center; font-size: larger">更新日志</h3>
        <div class="version-box">
          <el-timeline>
            <el-timeline-item
              v-for="(releaseItem, index) in releaseTimeline"
              :key="index"
              class="custom-item"
              :timestamp="releaseItem.releaseTime"
              placement="top"
            >
              <el-card class="update-log-item-card">
                <h3 class="custom-card-title">Version {{ releaseItem.version }}</h3>
                <ul class="feature-list">
                  <li v-for="(noteItem, noteIndex) in releaseItem.notes" :key="noteIndex">
                    {{ noteItem }}
                  </li>
                </ul>
              </el-card>
            </el-timeline-item>
          </el-timeline>
        </div>
      </el-card>
    </div>
  </main>
</template>

<script>
import { ElTimeline, ElCard, ElTimelineItem } from 'element-plus'
import { openLink as openExternalLink } from '../statics/js/ipcRenderer'
import pageHeader from '../components/page-header.vue'

export default {
  name: 'aboutInfo',
  components: {
    ElTimeline,
    ElCard,
    ElTimelineItem,
    pageHeader,
  },
  data() {
    return {
      title: '关于',
      releaseTimeline: [
        {
          version: '1.0.0',
          releaseTime: '2026-03-01',
          notes: [
            '壁纸填充模式与系统桌面显示模式联动（填充/适应/拉伸/平铺/居中/跨区）',
            '壁纸设置页改为自动保存（切换模式、填充模式、定时切换、背景色）',
            '在线壁纸检索与筛选',
            '下载任务列表与下载状态管理',
            '本地壁纸列表与一键切换',
            '定时自动切换与开机自启动',
            '网络代理（http/socks）支持',
          ],
        },
      ],
    }
  },
  methods: {
    openProjectLink(event) {
      openExternalLink(event.target.dataset.herf)
    },
  },
}
</script>

<style>
#main {
  padding: 40px 10px 10px 10px;
}

.project-link:hover {
  color: #60f5d2;
}

.qr-card {
  margin-top: 20px;
  text-align: center;
}

.qr-code-content {
  margin-top: 20px;
  text-align: center;
}

.qr-card-item {
  display: inline-block;
  text-align: center;
  margin: 0 10px 0 20px;
}

.qrcode {
  width: 120px;
  height: 120px;
}

.rounded-full {
  border-radius: 9999px;
  width: 2rem;
  height: 2rem;
}

.user-avatar {
  margin-right: 3px;
}

.feature-list li {
  font-size: 16px;
  margin-left: 20px;
  list-style-type: disc;
  line-height: 25px !important;
}

.custom-item div {
  color: #fff !important;
}

.custom-card {
  background-color: rgba(175, 174, 174, 0.5);
  border: none;
  color: #fff;
}

.update-log-card {
  background-color: rgba(175, 174, 174, 0.5);
  font-size: 16px;
  border: none;
  color: #fff;
  margin-top: 20px;
}

.update-log-item-card {
  border: none;
  background-color: #2d4060c7;
}

.custom-card h3 {
  padding: 0 !important;
  margin: 0 !important;
}

.custom-card > div {
  padding: 10px !important;
}

.info-box {
  margin-top: 30px;
  padding: 10px 80px;
}

.info-card {
  padding-top: 5px;
  font-size: 16px;
  user-select: text;
}

.info-card p {
  line-height: 25px !important;
  user-select: text;
}

.version-box {
  margin-top: 20px;
  padding: 0 80px;
}
</style>
