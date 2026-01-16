// api/photo.ts - 照片相关 API
import request from '../utils/request'
import { API } from '../config/config'
import cosUploader from '../utils/cos-upload'

// 生成照片请求参数
export interface GeneratePhotoParams {
  photoUrl: string      // 上传后的照片 URL
  themeType: string     // 主题类型，如"经典九图"
  aspectRatio?: string  // 图片宽高比，如 "3:4", "1:1", "16:9"
  imageSize?: string    // 图片尺寸，如 "HD", "4K", "8K"
}

// 生成照片响应数据
export interface GeneratePhotoResult {
  taskId: string      // 任务ID
  status: string      // 状态：pending/processing/completed/failed
  resultUrl?: string  // 生成结果图片 URL
  progress?: number   // 进度百分比
  message?: string    // 错误信息
}

// 照片 API 类
class PhotoAPI {
  /**
   * 上传照片到腾讯云 COS
   * @param filePath 本地文件路径
   * @param onProgress 上传进度回调
   * @returns 上传后的文件 URL
   */
  async uploadPhotoToCOS(
    filePath: string,
    onProgress?: (progress: number) => void
  ): Promise<string> {
    try {
      const url = await cosUploader.uploadFile(filePath, (progressData) => {
        if (onProgress) {
          onProgress(progressData.percent)
        }
      })
      return url
    } catch (error) {
      console.error('上传到 COS 失败:', error)
      throw error
    }
  }

  /**
   * 上传照片（兼容旧接口，实际使用 COS）
   */
  async uploadPhoto(filePath: string) {
    const url = await this.uploadPhotoToCOS(filePath)
    
    // 返回标准格式
    return {
      code: 0,
      message: 'success',
      data: {
        url,
        fileId: url.split('/').pop() || ''
      }
    }
  }

  /**
   * 生成魔法照片
   */
  generatePhoto(params: GeneratePhotoParams) {
    return request.post(API.generatePhoto, params, true)
  }

  /**
   * 查询生成状态
   */
  getGenerateStatus(taskId: string) {
    return request.get(API.getGenerateStatus, { taskId })
  }

  /**
   * 获取生成结果
   */
  getGenerateResult(taskId: string) {
    return request.get(API.getGenerateResult, { taskId })
  }

  /**
   * 轮询查询生成状态
   * @param taskId 任务ID
   * @param onProgress 进度回调
   * @param maxRetry 最大重试次数
   * @param interval 轮询间隔(毫秒)
   */
  async pollGenerateStatus(
    taskId: string,
    onProgress?: (status: string, progress?: number) => void,
    maxRetry = 60,
    interval = 2000
  ): Promise<GeneratePhotoResult> {
    let retryCount = 0

    return new Promise((resolve, reject) => {
      const poll = async () => {
        try {
          const res = await this.getGenerateStatus(taskId)
          const result = res.data as GeneratePhotoResult

          // 调用进度回调
          if (onProgress) {
            onProgress(result.status, result.progress)
          }

          // 判断状态
          if (result.status === 'completed') {
            // 生成完成
            resolve(result)
          } else if (result.status === 'failed') {
            // 生成失败
            reject(new Error(result.message || '生成失败'))
          } else if (retryCount >= maxRetry) {
            // 超过最大重试次数
            reject(new Error('生成超时，请稍后重试'))
          } else {
            // 继续轮询
            retryCount++
            setTimeout(poll, interval)
          }
        } catch (error) {
          reject(error)
        }
      }

      poll()
    })
  }
}

export default new PhotoAPI()
