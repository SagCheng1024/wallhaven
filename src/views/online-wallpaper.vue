<template>
  <imgPreview
    :showing="showPreview"
    :img-info="previewImageInfo"
    @close="handlePreviewClose"
  ></imgPreview>

  <div id="WallHaven">
    <pageHeader :title="title"></pageHeader>

    <form id="searchbar" class="expanded" @click="resetSelect">
      <div id="search-keyword" class="framed searchbar-dropdown" @click.stop="">
        <input
          v-model="customParams.keyword"
          type="text"
          name="keyword"
          placeholder="搜索关键词（英文）"
        />
      </div>

      <div id="search-category-checks" class="framed" @click.stop="">
        <input
          id="search-general"
          v-model="customParams.categories"
          type="checkbox"
          name="general"
          value="general"
        />
        <label for="search-general">通用</label>

        <input
          id="search-anime"
          v-model="customParams.categories"
          type="checkbox"
          name="anime"
          value="anime"
        />
        <label for="search-anime">动漫</label>

        <input
          id="search-people"
          v-model="customParams.categories"
          type="checkbox"
          name="people"
          value="people"
        />
        <label for="search-people">人物</label>
      </div>

      <div id="search-aiart-checks" class="framed" @click.stop="">
        <input
          id="search-ai"
          v-model="customParams.aiArt"
          type="checkbox"
          value="true"
          name="ai_art_filter"
        />
        <label for="search-ai">AI作品</label>
      </div>

      <div id="search-purity-checks" class="framed" @click.stop="">
        <input
          id="search-sfw"
          v-model="customParams.purity"
          type="checkbox"
          name="sfw"
          value="sfw"
        />
        <label class="purity sfw" for="search-sfw" title="安全内容">SFW</label>

        <input
          id="search-sketchy"
          v-model="customParams.purity"
          type="checkbox"
          name="sketchy"
          value="sketchy"
        />
        <label class="purity sketchy" for="search-sketchy" title="带点颜色"
          >Sketchy</label
        >

        <input
          v-show="apiKey !== ''"
          id="search-nsfw"
          v-model="customParams.purity"
          type="checkbox"
          name="nsfw"
          value="nsfw"
        />
        <label
          v-show="apiKey !== ''"
          class="purity nsfw"
          for="search-nsfw"
          title="成人内容"
          >NSFW</label
        >
      </div>

      <div
        id="search-resolutions"
        class="framed searchbar-dropdown"
        @click.stop=""
      >
        <a
          class="jsAnchor dropdown-toggle"
          :class="customParams.selector === 1 ? 'extended' : 'collapsed'"
          @click="changeSelector(1)"
          >分辨率</a
        >
        <div
          class="dropdown"
          :class="customParams.selector === 1 ? 'extended' : 'collapsed'"
        >
          <div>
            <div class="framed">
              <input
                id="searchbar-respicker-atleast"
                v-model="customParams.respickerLimitation"
                type="radio"
                name="searchbar-respicker-limitation"
                value="atleast"
              />
              <label for="searchbar-respicker-atleast">
                <i class="far fa-plus"></i> 至少
              </label>
              <input
                id="searchbar-respicker-exactly"
                v-model="customParams.respickerLimitation"
                type="radio"
                name="searchbar-respicker-limitation"
                value="exactly"
              />
              <label for="searchbar-respicker-exactly"
                ><i class="far fa-dot-circle"></i> 精确的
              </label>
            </div>
            <div class="respicker">
              <p v-show="desktopInfo !== ''" class="respicker-native-info">
                你的屏幕分辨率：<strong
                  ><em>{{ $root.desktopInfo }}</em></strong
                >.
              </p>
              <table class="label-table">
                <thead>
                  <tr>
                    <th>Ultrawide</th>
                    <th>16:9</th>
                    <th>16:10</th>
                    <th>4:3</th>
                    <th>5:4</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="line in searchMeta.resolutionsArray">
                    <td v-for="rln in line.item">
                      <input
                        v-if="customParams.respickerLimitation !== 'atleast'"
                        :id="'searchbar-respicker-' + rln"
                        v-model="customParams.resolutions"
                        type="checkbox"
                        name="respicker-resolution"
                        :value="rln"
                      />
                      <input
                        v-if="customParams.respickerLimitation === 'atleast'"
                        :id="'searchbar-respicker-' + rln"
                        v-model="customParams.resolution"
                        type="radio"
                        name="respicker-resolution"
                        :value="rln"
                      />
                      <label
                        :for="'searchbar-respicker-' + rln"
                        original-title="Dual 1080p"
                        >{{ $formatMulti(rln) }}</label
                      >
                    </td>
                  </tr>
                </tbody>
              </table>
              <hr />
              <div class="respicker-custom oneline framed">
                <label for="searchbar-respicker-custom-width"
                  >自定义分辨率</label
                >
                <input
                  id="searchbar-respicker-custom-width"
                  v-model="customParams.respickerCustomWidth"
                  type="text"
                  pattern="[0-9]{0,5}"
                  name="respicker-custom-width"
                  placeholder="Width"
                  maxlength="5"
                />
                <label class="respicker-custom-separator"
                  ><i class="far fa-times"></i
                ></label>
                <input
                  id="searchbar-respicker-custom-height"
                  v-model="customParams.respickerCustomHeight"
                  type="text"
                  pattern="[0-9]{0,5}"
                  name="respicker-custom-height"
                  placeholder="Height"
                  maxlength="5"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
      <div id="search-ratios" class="framed searchbar-dropdown" @click.stop="">
        <a
          class="jsAnchor dropdown-toggle"
          :class="customParams.selector === 2 ? 'extended' : 'collapsed'"
          style="min-width: 5em"
          @click="changeSelector(2)"
          >比例</a
        >
        <div
          class="dropdown"
          :class="customParams.selector === 2 ? 'extended' : 'collapsed'"
        >
          <div style="padding: 0.5em 1em">
            <div class="respicker">
              <table class="label-table">
                <thead>
                  <tr>
                    <th>宽屏</th>
                    <th>超宽屏</th>
                    <th>竖屏</th>
                    <th>方屏</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td colspan="2">
                      <input
                        id="searchbar-ratio-landscape"
                        v-model="customParams.ratios"
                        type="checkbox"
                        name="ratio"
                        value="landscape"
                        class="ratio"
                      />
                      <label for="searchbar-ratio-landscape"> 全部横屏 </label>
                    </td>
                    <td>
                      <input
                        id="searchbar-ratio-portrait"
                        v-model="customParams.ratios"
                        type="checkbox"
                        name="ratio"
                        value="portrait"
                        class="ratio"
                      /><label for="searchbar-ratio-portrait">全部竖屏</label>
                    </td>
                  </tr>
                  <tr v-for="line in searchMeta.ratiosArray">
                    <td v-for="ra in line.item">
                      <input
                        v-if="ra !== ''"
                        :id="'searchbar-ratio-' + ra"
                        v-model="customParams.ratios"
                        type="checkbox"
                        name="ratio"
                        :value="ra"
                        class="ratio"
                      />
                      <label :for="'searchbar-ratio-' + ra">{{
                        $formatMulti(ra)
                      }}</label>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
      <div id="search-colors" class="framed searchbar-dropdown" @click.stop="">
        <a
          class="jsAnchor dropdown-toggle"
          :class="customParams.selector === 3 ? 'extended' : 'collapsed'"
          style="border-radius: 3px"
          :style="
            customParams.color !== 'none'
              ? 'background-color: #' + customParams.color + ';'
              : ''
          "
          @click="changeSelector(3)"
          >颜色</a
        >
        <div
          class="dropdown"
          :class="customParams.selector === 3 ? 'extended' : 'collapsed'"
        >
          <div style="padding: 0.5em 1em">
            <div class="colorpicker">
              <table class="label-table">
                <tbody>
                  <tr v-for="line in searchMeta.colorsArray">
                    <td v-for="colorItem in line.item">
                      <input
                        :id="'search-colors-' + colorItem"
                        v-model="customParams.color"
                        type="radio"
                        name="search-colors"
                        :value="colorItem"
                      />
                      <label
                        :for="'search-colors-' + colorItem"
                        :style="
                          colorItem === 'none'
                            ? 'height: 2em;background:linear-gradient(18deg, rgba(255,255,255,1) 42%,rgba(255,0,0,1) 45%,rgba(255,0,0,1) 55%,rgba(255,255,255,1) 58%);'
                            : 'background: #' + colorItem + '; height: 2em;'
                        "
                      >
                      </label>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
      <div id="search-sorting" class="framed searchbar-dropdown" @click.stop="">
        <input
          id="search-order"
          v-model="customParams.desc"
          type="checkbox"
          name="order"
          value="desc"
        />
        <label for="search-order" original-title="Ascending/Descending"></label>
        <a
          class="jsAnchor dropdown-toggle"
          :class="customParams.selector === 4 ? 'extended' : 'collapsed'"
          style="width: 7em"
          @click="changeSelector(4)"
          >{{ sortingFormat(customParams.sorting) }}</a
        >
        <div
          class="dropdown"
          :class="customParams.selector === 4 ? 'extended' : 'collapsed'"
        >
          <div>
            <input
              id="search-sorting-relevance"
              v-model="customParams.sorting"
              type="radio"
              name="sorting"
              value="relevance"
            />
            <label for="search-sorting-relevance">相关性</label>

            <input
              id="search-sorting-random"
              v-model="customParams.sorting"
              type="radio"
              name="sorting"
              value="random"
            />
            <label for="search-sorting-random">随机</label>

            <input
              id="search-sorting-date"
              v-model="customParams.sorting"
              type="radio"
              name="sorting"
              value="date_added"
            />
            <label for="search-sorting-date">日期</label>

            <input
              id="search-sorting-views"
              v-model="customParams.sorting"
              type="radio"
              name="sorting"
              value="views"
            />
            <label for="search-sorting-views">浏览量</label>

            <input
              id="search-sorting-favorites"
              v-model="customParams.sorting"
              type="radio"
              name="sorting"
              value="favorites"
            />
            <label for="search-sorting-favorites">收藏数</label>

            <input
              id="search-sorting-toplist"
              v-model="customParams.sorting"
              type="radio"
              name="sorting"
              value="toplist"
            />
            <label for="search-sorting-toplist">排行榜</label>

            <input
              id="search-sorting-hot"
              v-model="customParams.sorting"
              type="radio"
              name="sorting"
              value="hot"
            />
            <label for="search-sorting-hot">热度</label>
          </div>
        </div>
      </div>
      <div
        id="search-toplist-range"
        :style="customParams.sorting !== 'toplist' ? 'visibility:hidden' : ''"
        class="framed searchbar-dropdown"
        @click.stop=""
      >
        <a
          class="jsAnchor dropdown-toggle"
          :class="customParams.selector === 5 ? 'extended' : 'collapsed'"
          style="width: 8.5em"
          @click="changeSelector(5)"
          >{{ topRangeFormat(customParams.topRange) }}</a
        >
        <div
          class="dropdown"
          :class="customParams.selector === 5 ? 'extended' : 'collapsed'"
        >
          <div>
            <input
              id="searchbar-toplist-range-1d"
              v-model="customParams.topRange"
              type="radio"
              name="top"
              value="1d"
            />
            <label for="searchbar-toplist-range-1d">1 天</label>
            <input
              id="searchbar-toplist-range-3d"
              v-model="customParams.topRange"
              type="radio"
              name="top"
              value="3d"
            />
            <label for="searchbar-toplist-range-3d">3 天</label>
            <input
              id="searchbar-toplist-range-1w"
              v-model="customParams.topRange"
              type="radio"
              name="top"
              value="1w"
            />
            <label for="searchbar-toplist-range-1w">上周</label>
            <input
              id="searchbar-toplist-range-1M"
              v-model="customParams.topRange"
              type="radio"
              name="top"
              value="1M"
              checked=""
            />
            <label for="searchbar-toplist-range-1M">1 个月</label>
            <input
              id="searchbar-toplist-range-3M"
              v-model="customParams.topRange"
              type="radio"
              name="top"
              value="3M"
            />
            <label for="searchbar-toplist-range-3M">3 个月</label>
            <input
              id="searchbar-toplist-range-6M"
              v-model="customParams.topRange"
              type="radio"
              name="top"
              value="6M"
            />
            <label for="searchbar-toplist-range-6M">6 个月</label>
            <input
              id="searchbar-toplist-range-1y"
              v-model="customParams.topRange"
              type="radio"
              name="top"
              value="1y"
            />
            <label for="searchbar-toplist-range-1y">去年</label>
          </div>
        </div>
      </div>
      <button
        id="search-submit"
        type="button"
        class="button"
        @click="applySearchParams"
      >
        <i class="fas fa-sync"></i>
      </button>
      <el-tooltip
        content="设置为在线切换模式参数"
        placement="bottom"
        effect="light"
        popper-class="custom-tips"
      >
        <button
          id="search-save"
          type="button"
          class="button"
          @click="saveParams"
        >
          <i class="fas" :class="saving ? 'fa-spinner' : 'fa-save'"></i>
        </button>
      </el-tooltip>
    </form>

    <main id="main" @click="resetSelect">
      <div id="thumbs" class="thumbs-container thumb-listing infinite-scroll">
        <section
          v-for="(sectionItem, i) in pageData.sections"
          class="thumb-listing-page"
        >
          <header v-if="i !== 0" class="thumb-listing-page-header">
            <h2>
              Page <span class="thumb-listing-page-num">{{ i + 1 }}</span> /
              {{ pageData.totalPage }}
            </h2>

            <span class="icon to-top" title="Back to top" @click="goTop">
              <i class="far fa-lg fa-chevron-up"></i>
            </span>
          </header>

          <ul>
            <li v-for="liItem in sectionItem">
              <figure
                class="thumb"
                :class="
                  'thumb-' +
                  liItem.id +
                  ' thumb-' +
                  liItem.purity +
                  ' thumb-' +
                  liItem.category
                "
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
                  class="lazyload loaded"
                  :data-src="liItem.thumbs.small"
                  :src="liItem.thumbs.small"
                />
                <a class="preview" @click="openPreview(liItem)"></a>
                <div class="thumb-info">
                  <span class="wall-res">{{
                    $formatMulti(liItem.resolution)
                  }}</span>
                  <a class="jsAnchor overlay-anchor wall-favs">{{
                    $formatFileSize(liItem.file_size)
                  }}</a>
                  <span v-if="liItem.file_type === 'image/png'" class="png"
                    ><span>PNG</span></span
                  >
                  <a
                    class="jsAnchor thumb-tags-toggle tagged"
                    title="下载"
                    @click="enqueueDownload(liItem)"
                  >
                    <i class="fas fa-fw fa-download"></i>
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
          <i class="fas fa-times">
            <br />网络异常，请点击右上角刷新按钮重试。
          </i>
        </div>
      </div>
    </main>
  </div>
</template>

<script>
import imgPreview from '../components/img_preview.vue'
import pageHeader from '../components/page-header.vue'

import {
  updatePageParams,
  changeBg,
} from '../statics/js/ipcRenderer'
import { ElTooltip } from 'element-plus'
import { getLocalStorage } from '../statics/js/utils'

const ALL_CATEGORIES = ['general', 'anime', 'people']
const ALL_PURITY = ['sfw', 'sketchy', 'nsfw']

export default {
  name: 'onlineWallpaper',
  components: {
    pageHeader,
    imgPreview,
    ElTooltip,
  },
  props: {
    desktopInfo: {
      type: String,
      default: '',
    },
  },
  data() {
    return {
      saving: false,
      title: '在线壁纸',
      isCurrent: false,
      showPreview: false,
      previewImageInfo: {},
      loading: false,
      error: false,
      apiKey: '',
      getParams: {
        q: '',
        ai_art_filter: 0,
        categories: 111,
        purity: 100,
        sorting: 'relevance',
        topRange: '1M',
        order: 'desc',
        colors: null,
        ratios: '',
        atleast: null,
        resolutions: null,
        page: 1,
      },
      customParams: {
        selector: 0,
        keyword: '',
        categories: ['general', 'anime', 'people'],
        aiArt: false,
        purity: ['sfw'],
        sorting: 'relevance',
        desc: true,
        topRange: '1M',
        ratios: [],
        respickerLimitation: 'exactly',
        resolutions: [],
        resolution: '',
        respickerCustomWidth: '',
        respickerCustomHeight: '',
        color: 'none',
      },
      searchMeta: {
        resolutionsArray: [
          {
            item: [
              '2560x1080',
              '1280x720',
              '1280x800',
              '1280x960',
              '1280x1024',
            ],
          },
          {
            item: [
              '3440x1440',
              '1600x900',
              '1600x1000',
              '1600x1200',
              '1600x1280',
            ],
          },
          {
            item: [
              '3840x1600',
              '1920x1080',
              '1920x1200',
              '1920x1440',
              '1920x1536',
            ],
          },
          {
            item: ['2560x1440', '2560x1600', '2560x1920', '2560x2048'],
          },
          {
            item: ['3840x2160', '3840x2400', '3840x2880', '3840x3072'],
          },
        ],
        ratiosArray: [
          {
            item: ['16x9', '21x9', '9x16', '1x1'],
          },
          {
            item: ['16x10', '32x9', '10x16', '3x2'],
          },
          {
            item: ['', '48x9', '9x18', '4x3'],
          },
          {
            item: ['', '', '', '5x4'],
          },
        ],
        colorsArray: [
          {
            item: ['660000', '990000', 'cc0000', 'cc3333', 'ea4c88', '993399'],
          },
          {
            item: ['663399', '333399', '0066cc', '0099cc', '66cccc', '77cc33'],
          },
          {
            item: ['669900', '336600', '666600', '999900', 'cccc33', 'ffff00'],
          },
          {
            item: ['ffcc33', 'ff9900', 'ff6600', 'cc6633', '996633', '663300'],
          },
          {
            item: ['000000', '999999', 'cccccc', 'ffffff', '424153', 'none'],
          },
        ],
      },
      pageData: {
        totalPage: 0,
        currentPage: 0,
        sections: [],
      },

    }
  },
  watch: {
    'customParams.categories': {
      handler: function () {
        if (this.customParams.categories.length === 0) {
          this.customParams.categories.push('general')
          this.customParams.categories.push('anime')
        }
        this.scrollEvent()
      },
    },
  },
  created: function () {
    this.isCurrent = true
    let customParamsJson = getLocalStorage('customParams', '{}', 'String')
    this.initParams(JSON.parse(customParamsJson))
    this.syncApiKeyState()
    this.loading = true
    this.formatGetParams()
    this.getNextPage()
  },
  mounted() {
    // 添加滚动事件，检测是否滚动到底部
    window.addEventListener('scroll', this.scrollEvent)
    window.addEventListener('storage', this.onStorageChange)
    window.addEventListener('wallhaven-config-updated', this.onConfigUpdated)
  },
  unmounted() {
    // 移除滚动事件
    window.removeEventListener('scroll', this.scrollEvent)
    window.removeEventListener('storage', this.onStorageChange)
    window.removeEventListener('wallhaven-config-updated', this.onConfigUpdated)
    this.isCurrent = false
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
    /**
     * 同步本地 apiKey，并即时修正 NSFW 选项显示/参数。
     * @param {String=} apiKeyValue 传入则优先使用，否则从 localStorage 读取。
     * @returns {void} 仅更新页面状态。
     */
    syncApiKeyState(apiKeyValue) {
      const nextApiKey =
        typeof apiKeyValue === 'string'
          ? apiKeyValue
          : localStorage.getItem('apiKey') || ''
      this.apiKey = nextApiKey
      if (this.apiKey === '') {
        this.customParams.purity = this.customParams.purity.filter(
          (item) => item !== 'nsfw'
        )
        if (this.customParams.purity.length === 0) {
          this.customParams.purity = ['sfw']
        }
      }
      // Keep request params in sync to avoid using stale purity/apikey.
      this.formatGetParams()
    },
    /**
     * 监听配置页发出的应用配置更新事件。
     * @param {CustomEvent} event 事件对象，detail.apiKey 为最新 apiKey。
     * @returns {void} 仅同步状态。
     */
    onConfigUpdated(event) {
      const nextApiKey = event?.detail?.apiKey
      this.syncApiKeyState(nextApiKey)
    },
    /**
     * 监听 localStorage 变化，兼容跨窗口场景。
     * @param {StorageEvent} event 存储变更事件。
     * @returns {void} 仅同步状态。
     */
    onStorageChange(event) {
      if (event && event.key === 'apiKey') {
        this.syncApiKeyState(event.newValue || '')
      }
    },
    resetSelect() {
      this.customParams.selector = 0
    },
    changeSelector(index) {
      this.customParams.selector =
        this.customParams.selector === index ? 0 : index
    },
    handlePreviewClose(value) {
      this.previewImageInfo = {}
      this.showPreview = value
    },
    openPreview(imgItem) {
      this.previewImageInfo = imgItem
      this.showPreview = true
    },
    enqueueDownload(imgItem) {
      let info = {
        id: imgItem.id,
        url: imgItem.path,
        size: imgItem.file_size,
        small: imgItem.thumbs.small,
        resolution: imgItem.resolution,
      }
      this.$root.addDownloadFile(info).then((res) => {
        this.showIpcMessage(res, 'Add download task failed')
      })
    },
    setWallpaper(imgItem) {
      let info = {
        id: imgItem.id,
        url: imgItem.path,
        size: imgItem.file_size,
        small: imgItem.thumbs.small,
        resolution: imgItem.resolution,
      }
      changeBg(info).then((res) => {
        this.showIpcMessage(res, 'Switch wallpaper failed')
      })
    },
    applySearchParams() {
      this.pageData.sections.length = 0
      this.pageData.currentPage = 0
      this.customParams.selector = 0
      if (this.customParams.categories.length === 0) {
        this.customParams.categories = ['general', 'anime']
      }
      if (this.customParams.purity.length === 0) {
        this.customParams.purity = ['sfw']
      }
      localStorage.setItem('customParams', JSON.stringify(this.customParams))
      this.formatGetParams()
      this.getNextPage()
    },
    saveParams() {
      this.saving = true
      this.formatGetParams()
      localStorage.setItem('apiParams', JSON.stringify(this.getParams))

      // TODO: 保存搜索数据
      updatePageParams(JSON.stringify(this.getParams))
        .then((res) => {
          this.showIpcMessage(res, 'Save online switch params failed')
        })
        .finally(() => {
          this.saving = false
        })
    },
    formatGetParams() {
      this.getParams = {
        q: '',
        ai_art_filter: 0,
        categories: 111,
        purity: 100,
        sorting: 'relevance',
        topRange: '1M',
        order: 'desc',
        colors: null,
        ratios: '',
        atleast: null,
        resolutions: null,
        page: 1,
      }
      this.getParams.q = this.customParams.keyword
      this.getParams.ai_art_filter = this.customParams.aiArt ? 0 : 1
      this.getParams.categories = this.formatCategory()
      this.getParams.purity = this.formatPurity()
      this.getParams.sorting = this.customParams.sorting
      this.getParams.topRange = this.customParams.topRange
      this.getParams.order = this.customParams.desc ? 'desc' : 'asc'
      this.getParams.colors =
        this.customParams.color === 'none' ? null : this.customParams.color
      let ratiosStr = this.customParams.ratios.join(',')
      this.getParams.ratios = ratiosStr === '' ? null : ratiosStr
      if (
        this.customParams.respickerCustomWidth !== '' &&
        this.customParams.respickerCustomHeight !== ''
      ) {
        this.getParams.atleast =
          this.customParams.respickerCustomWidth +
          'x' +
          this.customParams.respickerCustomHeight
        this.customParams.resolutions.push(this.getParams.atleast)
      }
      if (this.customParams.respickerLimitation === 'atleast') {
        if (
          this.customParams.resolution !== '' &&
          this.getParams.atleast != null
        ) {
          this.getParams.atleast = this.customParams.resolution
        }
      } else {
        this.getParams.atleast = null
        let resolutionsStr = this.customParams.resolutions.join(',')
        this.getParams.resolutions =
          resolutionsStr === '' ? null : resolutionsStr
      }
    },
    getNextPage() {
      this.pageData.currentPage++
      this.getParams.page = this.pageData.currentPage
      this.loading = true
      this.error = false

      delete this.getParams.apikey
      let apiKey = getLocalStorage('apiKey', '', 'String')
      if (apiKey !== '') {
        this.getParams.apikey = apiKey
      }

      this.$wallhavenApi
        .search(this.getParams)
        .then((res) => {
          this.pageData.currentPage = res.meta['current_page']
          this.pageData.totalPage = res.meta['last_page']
          this.pageData.sections.push(res.data)
          this.$nextTick(() => {
            this.loading = false
            this.scrollEvent()
          })
        })
        .catch((err) => {
          console.log('请求数据失败: ' + err)
          this.$nextTick(() => {
            this.loading = false
          })
          this.error = true
        })
    },
    getApiParamStr(getParams, clearPage = false) {
      return Object.keys(getParams)
        .filter(function (key) {
          if (
            (clearPage && key === 'page') ||
            encodeURIComponent(getParams[key]) === 'null'
          ) {
            return false
          } else {
            return true
          }
        })
        .map(function (key) {
          return (
            encodeURIComponent(key) + '=' + encodeURIComponent(getParams[key])
          )
        })
        .join('&')
    },
    // Note: comment cleaned
    initParams(oldCustomParams) {
      let that = this
      Object.keys(this.customParams).forEach(function (key) {
        that.customParams[key] =
          oldCustomParams[key] == null
            ? that.customParams[key]
            : oldCustomParams[key]
      })
    },
    scrollEvent() {
      this.$nextTick(() => {
        if (
          document.body.scrollHeight -
            document.documentElement.scrollTop -
            document.body.clientHeight <=
            200 &&
          !this.loading &&
          this.pageData.currentPage < this.pageData.totalPage &&
          this.isCurrent
        ) {
          this.getNextPage()
        }
      })
    },
    formatCategory() {
      return ALL_CATEGORIES.map((cat) => {
        return String(Number(this.customParams.categories.indexOf(cat) > -1))
      }).join('')
    },
    // 处理 purity 参数
    formatPurity() {
      return ALL_PURITY.map((cat) => {
        return String(Number(this.customParams.purity.indexOf(cat) > -1))
      }).join('')
    },
    sortingFormat(sorting) {
      switch (sorting) {
        case 'relevance':
          sorting = '相关性'
          break
        case 'random':
          sorting = '随机'
          break
        case 'date_added':
          sorting = '日期'
          break
        case 'views':
          sorting = '浏览量'
          break
        case 'favorites':
          sorting = '收藏数'
          break
        case 'toplist':
          sorting = '排行榜'
          break
        case 'hot':
          sorting = '热度'
          break
        default:
          sorting = '排行榜'
      }
      return sorting
    },
    topRangeFormat(topRange) {
      switch (topRange) {
        case '1d':
          topRange = '1 天'
          break
        case '3d':
          topRange = '3 天'
          break
        case '1w':
          topRange = '上周'
          break
        case '1M':
          topRange = '1 个月'
          break
        case '3M':
          topRange = '3 个月'
          break
        case '6M':
          topRange = '6 个月'
          break
        case '1y':
          topRange = '去年'
          break
        default:
          topRange = '上周'
      }
      return topRange
    },

    goTop() {
      const c = document.documentElement.scrollTop || document.body.scrollTop

      if (c > 0) {
        window.requestAnimationFrame(this.goTop)
        window.scrollTo(0, Math.floor(c - c / 8))
      }
    },
  },
}
</script>

<style scoped>
@import url('../statics/css/list.css');

#search-save {
  background-image: linear-gradient(
    to bottom,
    #d5bf2a 0,
    #777744 100%
  ) !important;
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

#WallHaven::-webkit-scrollbar {
  display: none;
}

.to-top {
  cursor: pointer;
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

<style scoped lang="scss"></style>



