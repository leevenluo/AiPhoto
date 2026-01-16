// api/gallery.ts - 作品展厅相关 API
import request from '../utils/request'
import { API } from '../config/config'

// 作品项接口
export interface GalleryItem {
  id: string
  imageUrl: string
  thumbnailUrl?: string
  originalUrl?: string
  themeType?: string
  aspectRatio?: string
  imageSize?: string
  createTime: string
  isHotspot?: boolean
  viewCount?: number
  likeCount?: number
  userId?: string
  taskId?: string
}

// 热点内容项接口
export interface HotspotItem {
  id: string
  imageUrl: string
  thumbnailUrl: string
  themeType?: string
  aspectRatio: string
  imageSize: string
  createTime: string
  isHotspot: true
  viewCount: number
  likeCount: number
}

// 个人作品项接口
export interface MyWorkItem {
  id: string
  imageUrl: string
  thumbnailUrl: string
  originalUrl: string
  themeType?: string
  aspectRatio: string
  imageSize: string
  createTime: string
  userId: string
  taskId: string
}

// 作品展厅 API 类
class GalleryAPI {
  /**
   * 获取首页热点内容列表（不需要认证）
   */
  getHotspotList(page = 1, pageSize = 10) {
    return request.get(API.getHotspotList, { page, pageSize })
  }

  /**
   * 获取热点内容详情（不需要认证）
   */
  getHotspotDetail(id: string) {
    return request.get(API.getHotspotDetail, { id })
  }

  /**
   * 获取我的作品列表（需要认证）
   */
  getMyWorks(page = 1, pageSize = 10) {
    return request.get(API.getMyWorks, { page, pageSize })
  }

  /**
   * 获取我的作品详情（需要认证）
   */
  getMyWorksDetail(id: string) {
    return request.get(API.getMyWorksDetail, { id })
  }

  /**
   * 获取作品列表（兼容性接口，需要认证）
   */
  getGalleryList(page = 1, pageSize = 10) {
    return request.get(API.getGallery, { page, pageSize })
  }

  /**
   * 获取作品详情（兼容性接口，需要认证）
   */
  getPhotoDetail(id: string) {
    return request.get(API.getPhotoDetail, { id })
  }
}

export default new GalleryAPI()
