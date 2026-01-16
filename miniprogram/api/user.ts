// api/user.ts - 用户相关 API
import request from '../utils/request'
import { API } from '../config/config'

// 用户信息接口
export interface UserInfo {
  id: string
  nickname: string
  avatar: string
  points: number
}

// 积分记录项接口
export interface PointsHistoryItem {
  id: string
  type: 'consume' | 'earn' // 消费或获得
  amount: number // 积分数量（正数为获得，负数为消费）
  description: string // 描述
  relatedTaskId?: string // 关联的任务ID（如果是生成照片消费）
  relatedImageUrl?: string // 关联的图片URL
  themeType?: string // 主题类型（如"经典九图"、"证件照"等）
  aspectRatio?: string // 宽高比
  imageSize?: string // 图片尺寸
  createTime: string // 记录时间
}

// 积分记录响应接口
export interface PointsHistoryResponse {
  list: PointsHistoryItem[]
  total: number
  page: number
  pageSize: number
}

// 用户 API 类
class UserAPI {
  /**
   * 获取用户信息
   */
  getUserInfo() {
    return request.get(API.getUserInfo)
  }

  /**
   * 获取用户积分
   */
  getUserPoints() {
    return request.get(API.getUserPoints)
  }

  /**
   * 获取积分记录
   */
  getPointsHistory(page = 1, pageSize = 20) {
    return request.get(API.getPointsHistory, { page, pageSize })
  }

  /**
   * 登录
   * - 首次授权后可携带昵称/头像给后端，用于创建或更新用户资料
   */
  async login(profile?: { nickname?: string; avatar?: string }) {
    return new Promise((resolve, reject) => {
      wx.login({
        success: async (res) => {
          try {
            const payload: any = {
              code: res.code
            }

            if (profile?.nickname) payload.nickname = profile.nickname
            if (profile?.avatar) payload.avatar = profile.avatar

            // 发送 code（以及可选的昵称/头像）到后端换取 token
            const result = await request.post('/user/login', payload)

            console.log('result:', result.data)

            // 保存 token
            if (result?.data?.token) {
              wx.setStorageSync('token', result.data.token)
            }

            // 缓存用户信息（如果后端返回）
            if (result?.data?.userInfo) {
              wx.setStorageSync('userInfo', result.data.userInfo)
            }

            resolve(result)
          } catch (error) {
            reject(error)
          }
        },
        fail: (error) => {
          reject(error)
        }
      })
    })
  }
}

export default new UserAPI()
