import { computed, ref } from 'vue'
import { windowPages } from '../common/utils'
import { PHOTO_LIST } from '../config/photo.config'
import type { PhotoAlbum, PhotoImage } from '../common/type'

// 每页条目数：相册列表与相册内图片共用
const PHOTO_PAGE_SIZE = 6

export const photoAlbums = ref<PhotoAlbum[]>([])
export const photoAlbum = ref<PhotoAlbum | null>(null) // 当前相册，null 表示列表态
export const photoViewer = ref(-1) // 灯箱索引，-1 表示关闭
export const photoAlbumPage = ref(1) // 相册列表当前页
export const photoImagePage = ref(1) // 相册内图片当前页

// setup 期同步取到相册全表；数据由 config 在编译期内联，运行时不再发请求
const photoBuild = (): void => {
  photoAlbums.value = PHOTO_LIST
}

// 取相册封面：显式 cover 优先，否则第一张图的 thumb，最后回退原图
export const photoAlbumCover = (album: PhotoAlbum): string => {
  const first = album.images[0]
  return album.cover ?? first?.thumb ?? first?.src ?? ''
}

// 取列表缩略图：thumb 优先，缺省用原图
export const photoImageThumb = (image: PhotoImage): string => image.thumb ?? image.src

export const photoAlbumPageNum = computed<number>(() =>
  Math.max(1, Math.ceil(photoAlbums.value.length / PHOTO_PAGE_SIZE)),
)
export const photoImagePageNum = computed<number>(() =>
  Math.max(1, Math.ceil((photoAlbum.value?.images.length ?? 0) / PHOTO_PAGE_SIZE)),
)

// 页码窗口：当前页±2、最多 5 个页码，与文章列表分页保持一致
export const photoAlbumPages = computed<number[]>(() =>
  windowPages(photoAlbumPage.value, photoAlbumPageNum.value),
)
export const photoImagePages = computed<number[]>(() =>
  windowPages(photoImagePage.value, photoImagePageNum.value),
)

// 当前页要渲染的相册
export const photoAlbumPageList = computed<PhotoAlbum[]>(() => {
  const start = (photoAlbumPage.value - 1) * PHOTO_PAGE_SIZE
  return photoAlbums.value.slice(start, start + PHOTO_PAGE_SIZE)
})

// 当前页要渲染的图片
export const photoImagePageList = computed<PhotoImage[]>(() => {
  const start = (photoImagePage.value - 1) * PHOTO_PAGE_SIZE
  return (photoAlbum.value?.images ?? []).slice(start, start + PHOTO_PAGE_SIZE)
})

// 当前页首张图在相册内的下标，灯箱仍按整册索引
export const photoImageStart = computed<number>(() => (photoImagePage.value - 1) * PHOTO_PAGE_SIZE)

// setup 期同步构建相册列表 → SSG 产物直接带图集内容
export const photoInit = (): void => {
  photoBuild()
}

export const photoOpenAlbum = (id: string): void => {
  photoAlbum.value = photoAlbums.value.find((album) => album.id === id) ?? null
  photoImagePage.value = 1
  photoViewer.value = -1
}

export const photoCloseAlbum = (): void => {
  photoAlbum.value = null
  photoImagePage.value = 1
  photoViewer.value = -1
}

export const photoAlbumChangePage = (page: number): void => {
  photoAlbumPage.value = Math.min(Math.max(1, page), photoAlbumPageNum.value)
}

export const photoImageChangePage = (page: number): void => {
  photoImagePage.value = Math.min(Math.max(1, page), photoImagePageNum.value)
}

export const photoOpenViewer = (index: number): void => {
  if (photoAlbum.value) photoViewer.value = index
}

export const photoCloseViewer = (): void => {
  photoViewer.value = -1
}

// 灯箱左右切换：首尾循环
export const photoViewerMove = (step: number): void => {
  const total = photoAlbum.value?.images.length ?? 0
  if (total === 0) return
  photoViewer.value = (photoViewer.value + step + total) % total
}
