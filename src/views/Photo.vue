<script setup lang="ts">
import { computed, onMounted, onUnmounted, watch } from 'vue'
import { useSeo } from '../composables/common/seo'
import {
  photoAlbum,
  photoAlbumChangePage,
  photoAlbumCover,
  photoAlbumPage,
  photoAlbumPageList,
  photoAlbumPageNum,
  photoAlbumPages,
  photoAlbums,
  photoCloseAlbum,
  photoCloseViewer,
  photoImageChangePage,
  photoImagePage,
  photoImagePageList,
  photoImagePageNum,
  photoImagePages,
  photoImageStart,
  photoImageThumb,
  photoInit,
  photoOpenAlbum,
  photoOpenViewer,
  photoViewer,
  photoViewerMove,
} from '../composables/pmain/photo.ts'
import type { PhotoImage } from '../composables/common/type.ts'

useSeo({
  title: '图集',
  description: '博客的图集，按主题收录照片。',
  path: '/photo',
})

// setup 期同步构建相册列表，让 SSG 产物就带图集内容
photoInit()

// 翻页后回到内容顶部，避免停留在上一页的滚动位置
const scrollPhotoTop = (): void => {
  document.querySelector<HTMLElement>('.photo-list')?.scrollTo({ top: 0, behavior: 'smooth' })
}
const changeAlbumPage = (page: number): void => {
  photoAlbumChangePage(page)
  scrollPhotoTop()
}
const changeImagePage = (page: number): void => {
  photoImageChangePage(page)
  scrollPhotoTop()
}

// 灯箱快捷键：ESC 关闭，左右方向键切换
const photoKeydown = (event: KeyboardEvent): void => {
  if (photoViewer.value < 0) return
  if (event.key === 'Escape') photoCloseViewer()
  if (event.key === 'ArrowLeft') photoViewerMove(-1)
  if (event.key === 'ArrowRight') photoViewerMove(1)
}

// 灯箱打开时锁 body 滚动，避免背景跟着滚
let bodyOverflow: string = ''
watch(photoViewer, (value: number): void => {
  if (value >= 0) {
    bodyOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
  } else {
    document.body.style.overflow = bodyOverflow
  }
})

// 移动端触摸滑动切换：记录起点，结束时按位移方向切换
let touchStartX: number = 0
const photoTouchStart = (event: TouchEvent): void => {
  touchStartX = event.touches[0]?.clientX ?? 0
}
const photoTouchEnd = (event: TouchEvent): void => {
  const delta = (event.changedTouches[0]?.clientX ?? touchStartX) - touchStartX
  if (Math.abs(delta) < 50) return
  photoViewerMove(delta > 0 ? -1 : 1)
}

// 缩略图加载失败时回退到原图，避免出现破图
const onThumbError = (event: Event, image: PhotoImage): void => {
  const target = event.target
  if (!(target instanceof HTMLImageElement)) return
  if (target.src !== image.src) target.src = image.src
}

// 灯箱当前图片，用于展示图注/拍摄信息
const viewerImage = computed<PhotoImage | null>(
  () => photoAlbum.value?.images[photoViewer.value] ?? null,
)

onMounted(() => {
  window.addEventListener('keydown', photoKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', photoKeydown)
  document.body.style.overflow = bodyOverflow
})
</script>

<template>
  <div class="photo-list">
    <!-- 相册列表态：一册一卡，封面走统一取数逻辑 -->
    <template v-if="!photoAlbum">
      <div class="album-list">
        <button
          v-for="album in photoAlbumPageList"
          :key="album.id"
          class="album-card"
          @click="photoOpenAlbum(album.id)"
        >
          <img class="album-cover" :src="photoAlbumCover(album)" :alt="album.name" loading="lazy" />
          <!-- 文字压在封面底部：渐变遮罩保证任意主题下都可读，张数单独放在右上角 -->
          <div class="album-info">
            <div class="album-name">{{ album.name }}</div>
            <div class="album-desc" v-if="album.description">{{ album.description }}</div>
          </div>
          <span class="album-count">{{ album.images.length }} 张</span>
        </button>
        <div class="photo-empty" v-if="photoAlbums.length === 0">暂无相册</div>
      </div>
      <!-- 分页：每页 6 册 -->
      <div class="pager-area" v-if="photoAlbumPageNum > 1">
        <div class="pager-nav">
          <button
            class="page-side"
            :disabled="photoAlbumPage === 1"
            @click="changeAlbumPage(photoAlbumPage - 1)"
          >
            上一页
          </button>
          <button
            v-for="p in photoAlbumPages"
            :key="p"
            class="page-num"
            :class="{ 'page-on': p === photoAlbumPage }"
            @click="changeAlbumPage(p)"
          >
            {{ p }}
          </button>
          <button
            class="page-side"
            :disabled="photoAlbumPage === photoAlbumPageNum"
            @click="changeAlbumPage(photoAlbumPage + 1)"
          >
            下一页
          </button>
        </div>
        <div class="pager-info">{{ `共 ${photoAlbumPageNum} 页` }}</div>
      </div>
    </template>

    <!-- 相册详情态：返回 + 相册信息 + 瀑布流图片 -->
    <div class="album-detail" v-else>
      <div class="album-head">
        <button class="back-btn" @click="photoCloseAlbum">返回</button>
        <div class="album-title">
          <div class="album-name">{{ photoAlbum.name }}</div>
          <div class="album-desc" v-if="photoAlbum.description">{{ photoAlbum.description }}</div>
          <div class="album-desc" v-else>{{ photoAlbum.images.length }} 张照片</div>
        </div>
      </div>
      <div class="photo-gallery">
        <button
          v-for="(image, i) in photoImagePageList"
          :key="image.src + i"
          class="photo-item"
          @click="photoOpenViewer(photoImageStart + i)"
        >
          <img
            :src="photoImageThumb(image)"
            :alt="image.alt ?? `${photoAlbum.name} ${photoImageStart + i + 1}`"
            loading="lazy"
            @error="onThumbError($event, image)"
          />
        </button>
      </div>
      <!-- 分页：每页 6 张 -->
      <div class="pager-area" v-if="photoImagePageNum > 1">
        <div class="pager-nav">
          <button
            class="page-side"
            :disabled="photoImagePage === 1"
            @click="changeImagePage(photoImagePage - 1)"
          >
            上一页
          </button>
          <button
            v-for="p in photoImagePages"
            :key="p"
            class="page-num"
            :class="{ 'page-on': p === photoImagePage }"
            @click="changeImagePage(p)"
          >
            {{ p }}
          </button>
          <button
            class="page-side"
            :disabled="photoImagePage === photoImagePageNum"
            @click="changeImagePage(photoImagePage + 1)"
          >
            下一页
          </button>
        </div>
        <div class="pager-info">{{ `共 ${photoImagePageNum} 页` }}</div>
      </div>
    </div>

    <!-- 灯箱：点击遮罩或 ESC 关闭，左右按钮/方向键/滑动切换 -->
    <div
      class="viewer"
      v-if="photoViewer >= 0 && photoAlbum && viewerImage"
      @click="photoCloseViewer"
      @touchstart.passive="photoTouchStart"
      @touchend="photoTouchEnd"
    >
      <button class="viewer-close" @click="photoCloseViewer">×</button>
      <button class="viewer-side viewer-prev" @click.stop="photoViewerMove(-1)">‹</button>
      <img
        class="viewer-img"
        :src="viewerImage.src"
        :alt="viewerImage.alt ?? `${photoAlbum.name} ${photoViewer + 1}`"
        @click.stop
      />
      <button class="viewer-side viewer-next" @click.stop="photoViewerMove(1)">›</button>
      <div class="viewer-meta">
        <div class="viewer-caption" v-if="viewerImage.caption">{{ viewerImage.caption }}</div>
        <div class="viewer-sub" v-if="viewerImage.shotAt || viewerImage.location">
          <span v-if="viewerImage.shotAt">{{ viewerImage.shotAt }}</span>
          <span v-if="viewerImage.shotAt && viewerImage.location">·</span>
          <span v-if="viewerImage.location">{{ viewerImage.location }}</span>
        </div>
        <div class="viewer-count">{{ photoViewer + 1 }} / {{ photoAlbum.images.length }}</div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.photo-list {
  height: 100%; /* 页面根吃满main-body可视高度，内容区才有固定高度可滚 */
  overflow-y: auto;
}

/* ====================<相册列表>==================== */
/* 每行三册，两行正好一页（6 册） */
.album-list {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-md);
  animation: album-list-in 0.4s cubic-bezier(0.22, 1, 0.36, 1) both;
}

@keyframes album-list-in {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
}

.album-card {
  position: relative;
  overflow: hidden;
  display: block;
  flex: 0 0 calc((100% - var(--space-md) * 2) / 3);
  max-width: calc((100% - var(--space-md) * 2) / 3);
  padding: 0;
  aspect-ratio: 4 / 3;
  border: var(--border-width) solid color-mix(in srgb, var(--g-color) 18%, transparent);
  border-radius: var(--radius-lg);
  background-color: rgba(var(--glass-r), var(--glass-g), var(--glass-b), 0.5);
  box-shadow: var(--shadow-sm);
  cursor: pointer;
  transition:
    transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1),
    box-shadow 0.3s ease,
    border-color 0.3s ease;
}

.album-card:hover {
  transform: translateY(-4px);
  border-color: color-mix(in srgb, var(--g-color) 45%, transparent);
  box-shadow: var(--shadow-lg);
}

.album-card:focus-visible {
  outline: 2px solid var(--g-color);
  outline-offset: 2px;
}

/* 封面铺满整卡，悬停时轻微放大，做出景深 */
.album-cover {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  transition: transform 0.5s cubic-bezier(0.22, 1, 0.36, 1);
}

.album-card:hover .album-cover {
  transform: scale(1.06);
}

/* 底部渐变压暗层：文字压在图上，任何主题下都保持可读 */
.album-info {
  position: absolute;
  inset: auto 0 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: var(--space-lg) var(--space-md) var(--space-md);
  text-align: left;
  background: linear-gradient(to top, rgba(0, 0, 0, 0.62), rgba(0, 0, 0, 0.24) 55%, transparent);
}

.album-name {
  font-size: 16px;
  font-weight: 600;
  color: var(--g-text);
}

.album-info .album-name {
  color: #fff;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.4);
}

.album-desc {
  font-size: 13px;
  color: var(--g-text);
  opacity: 0.7;
}

/* 封面上的简介：单行截断，避免长文案把卡片撑乱 */
.album-info .album-desc {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  color: rgba(255, 255, 255, 0.78);
  opacity: 1;
}

/* 张数徽标：右上角胶囊 + 毛玻璃，亮暗封面上都看得清 */
.album-count {
  position: absolute;
  top: var(--space-sm);
  right: var(--space-sm);
  padding: 2px var(--space-sm);
  font-size: 12px;
  line-height: 1.4;
  color: #fff;
  background: rgba(255, 255, 255, 0.18);
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: var(--radius-full);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
}

.photo-empty {
  grid-column: 1 / -1;
  padding: var(--space-xl) var(--space-lg);
  text-align: center;
  font-size: 14px;
  color: var(--g-text);
  opacity: 0.6;
  border: var(--border-width) dashed color-mix(in srgb, var(--g-text) 18%, transparent);
  border-radius: var(--radius-lg);
}

/* ====================<分页>==================== */
.pager-area {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-sm);
  margin-top: var(--space-lg);
  padding: var(--space-xs);
}

/* 相册详情本身是带 gap 的纵向布局，翻页条不再额外叠间距 */
.album-detail .pager-area {
  margin-top: 0;
}

.pager-nav {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-sm);
  max-width: 100%;
  overflow-x: auto;
  padding: var(--space-xs);
}

/* 上一页/下一页 */
.page-side {
  flex-shrink: 0;
  padding: var(--space-sm) var(--space-lg);
  border: var(--border-width) solid color-mix(in srgb, var(--g-color) 25%, transparent);
  border-radius: var(--radius-full);
  background-color: transparent;
  color: var(--g-text);
  cursor: pointer;
  font-size: 14px;
  transition: all 0.3s ease;
}

.page-side:hover:not(:disabled) {
  border-color: var(--g-color);
  color: var(--g-color);
  transform: translateY(-1px);
}

.page-side:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

/* 数字页码 */
.page-num {
  min-width: 36px;
  height: 36px;
  padding: 0 var(--space-sm);
  border: var(--border-width) solid color-mix(in srgb, var(--g-color) 25%, transparent);
  border-radius: var(--radius-full);
  background-color: transparent;
  color: var(--g-text);
  cursor: pointer;
  font-size: 14px;
  transition: all 0.3s ease;
}

.page-num:hover {
  border-color: var(--g-color);
  color: var(--g-color);
  transform: translateY(-1px);
}

.page-side:active:not(:disabled),
.page-num:active {
  transform: translateY(0) scale(0.96);
}

.page-num.page-on {
  background-color: var(--g-color);
  border-color: var(--g-color);
  color: #fff;
}

.pager-info {
  font-size: 13px;
  color: var(--g-text);
  opacity: 0.6;
}

/* ====================<相册详情>==================== */
.album-detail {
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
}

.album-head {
  display: flex;
  align-items: center;
  gap: var(--space-md);
  padding-bottom: var(--space-md);
  border-bottom: var(--border-width) solid color-mix(in srgb, var(--g-text) 12%, transparent);
}

.album-title {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.album-title .album-name {
  font-size: 20px;
  letter-spacing: 0.2px;
}

.back-btn {
  flex-shrink: 0;
  padding: var(--space-xs) var(--space-md);
  border: var(--border-width) solid color-mix(in srgb, var(--g-color) 25%, transparent);
  border-radius: var(--radius-full);
  background: transparent;
  color: var(--g-text);
  font-size: 13px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.back-btn:hover,
.back-btn:focus-visible {
  border-color: color-mix(in srgb, var(--g-color) 55%, transparent);
  background: color-mix(in srgb, var(--g-color) 8%, transparent);
  color: var(--g-color);
}

/* 图片区：每行三张，两行正好一页（6 张） */
.photo-gallery {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: var(--space-md);
}

.photo-item {
  flex: 0 0 calc((100% - var(--space-md) * 2) / 3);
  max-width: calc((100% - var(--space-md) * 2) / 3);
  padding: 0;
  border: none;
  border-radius: var(--radius-lg);
  overflow: hidden;
  background: rgba(var(--glass-r), var(--glass-g), var(--glass-b), 0.5);
  cursor: zoom-in;
  transition: box-shadow 0.3s ease;
}

.photo-item img {
  width: 100%;
  display: block;
  transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1);
}

.photo-item:hover {
  box-shadow: var(--shadow-lg);
}

.photo-item:hover img {
  transform: scale(1.04);
}

.photo-item:focus-visible {
  outline: 2px solid var(--g-color);
  outline-offset: 2px;
}

/* ====================<灯箱>==================== */
.viewer {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: rgba(0, 0, 0, 0.82);
  backdrop-filter: blur(8px);
  animation: viewer-in 0.2s ease;
}

@keyframes viewer-in {
  from {
    opacity: 0;
  }
}

.viewer-img {
  max-width: 90vw;
  max-height: 78vh;
  object-fit: contain;
  border-radius: var(--radius-md);
  cursor: default;
}

.viewer-close {
  position: absolute;
  top: var(--space-lg);
  right: var(--space-lg);
  width: 40px;
  height: 40px;
  border: none;
  border-radius: var(--radius-full);
  background: rgba(255, 255, 255, 0.16);
  color: #fff;
  font-size: 22px;
  line-height: 1;
  cursor: pointer;
  transition: background-color 0.2s ease;
}

.viewer-close:hover {
  background: rgba(255, 255, 255, 0.3);
}

.viewer-side {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  width: 44px;
  height: 64px;
  border: none;
  border-radius: var(--radius-md);
  background: rgba(255, 255, 255, 0.16);
  color: #fff;
  font-size: 26px;
  line-height: 1;
  cursor: pointer;
  transition: background-color 0.2s ease;
}

.viewer-side:hover {
  background: rgba(255, 255, 255, 0.3);
}

.viewer-prev {
  left: var(--space-lg);
}

.viewer-next {
  right: var(--space-lg);
}

.viewer-meta {
  position: absolute;
  left: 50%;
  bottom: var(--space-lg);
  transform: translateX(-50%);
  max-width: 80vw;
  text-align: center;
  color: rgba(255, 255, 255, 0.85);
}

.viewer-caption {
  font-size: 14px;
  margin-bottom: 4px;
}

.viewer-sub {
  font-size: 12px;
  opacity: 0.7;
}

.viewer-count {
  margin-top: 4px;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.8);
}

/* ====================<响应式>==================== */
@media (max-width: 768px) {
  /* 平板/手机：每行两册、两张 */
  .album-card,
  .photo-item {
    flex: 0 0 calc((100% - var(--space-md)) / 2);
    max-width: calc((100% - var(--space-md)) / 2);
  }
  .viewer-side {
    width: 36px;
    height: 52px;
    font-size: 22px;
  }
}

@media (max-width: 480px) {
  .album-list,
  .photo-gallery {
    gap: var(--space-sm);
  }
  /* 窄屏：一行一个 */
  .album-card,
  .photo-item {
    flex: 0 0 100%;
    max-width: 100%;
  }
  .viewer-side {
    display: none; /* 窄屏没有按钮空间，用滑动/方向键切换 */
  }
}
</style>
