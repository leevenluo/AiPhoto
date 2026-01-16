// cos-upload.ts - 腾讯云 COS 上传工具
const COS = require('cos-wx-sdk-v5')
import { config } from '../config/config'
import request from './request'

// COS 配置接口
export interface COSConfig {
  bucket: string      // 存储桶名称
  region: string      // 地区
  folder?: string     // 上传文件夹路径
}

// 上传进度回调
export interface UploadProgress {
  percent: number     // 上传进度 0-1
  loaded: number      // 已上传大小（字节）
  total: number       // 总大小（字节）
}

// 临时密钥接口
interface TempCredentials {
  tmpSecretId: string
  tmpSecretKey: string
  sessionToken: string
  expiredTime: number
}

class COSUploader {
  private cos: any
  private config: COSConfig

  constructor() {
    this.config = config.cos
    this.cos = null
  }

  /**
   * 获取临时密钥
   * 从后端获取 COS 临时密钥（推荐方式，更安全）
   */
  private async getTempCredentials(): Promise<TempCredentials> {
    try {
      console.log('开始获取 COS 临时密钥...')
      const res = await request.get('/cos/credentials')
      console.log('临时密钥响应:', res)
      
      // 检查响应数据格式
      if (!res.data) {
        throw new Error('后端响应数据为空')
      }
      
      // 解析嵌套的 credentials 结构
      const responseData = res.data
      const credentials = responseData.credentials
      
      if (!credentials) {
        throw new Error('响应中缺少 credentials 字段')
      }
      
      // 验证必需字段
      if (!credentials.tmpSecretId || !credentials.tmpSecretKey || !credentials.sessionToken) {
        console.error('临时密钥数据不完整:', credentials)
        throw new Error('临时密钥数据不完整，缺少必需字段')
      }
      
      // 构建标准格式的临时密钥对象
      const tempCredentials: TempCredentials = {
        tmpSecretId: credentials.tmpSecretId,
        tmpSecretKey: credentials.tmpSecretKey,
        sessionToken: credentials.sessionToken,
        expiredTime: responseData.expiredTime
      }
      
      console.log('临时密钥获取成功:', {
        tmpSecretId: tempCredentials.tmpSecretId ? '已设置' : '未设置',
        tmpSecretKey: tempCredentials.tmpSecretKey ? '已设置' : '未设置',
        sessionToken: tempCredentials.sessionToken ? '已设置' : '未设置',
        expiredTime: tempCredentials.expiredTime
      })
      
      return tempCredentials
    } catch (error) {
      console.error('获取临时密钥失败:', error)
      throw new Error('获取上传凭证失败: ' + (error instanceof Error ? error.message : String(error)))
    }
  }

  /**
   * 初始化 COS 实例 
   */
  private async initCOS(): Promise<any> {
    if (this.cos) return this.cos

    this.cos = new COS({
      // 使用临时密钥方式（推荐）
      getAuthorization: async (_options: any, callback: (authData: any) => void) => {
        try {
          console.log('COS 请求授权...')
          const credentials = await this.getTempCredentials()
          
          const authData = {
            TmpSecretId: credentials.tmpSecretId,
            TmpSecretKey: credentials.tmpSecretKey,
            SecurityToken: credentials.sessionToken,
            ExpiredTime: credentials.expiredTime,
          }
          
          console.log('COS 授权数据准备完成:', {
            TmpSecretId: authData.TmpSecretId ? '已设置' : '未设置',
            TmpSecretKey: authData.TmpSecretKey ? '已设置' : '未设置',
            SecurityToken: authData.SecurityToken ? '已设置' : '未设置',
            ExpiredTime: authData.ExpiredTime
          })
          
          callback(authData)
        } catch (error) {
          console.error('获取授权失败:', error)
          
          // 显示用户友好的错误信息
          wx.showToast({
            title: '获取上传授权失败',
            icon: 'none',
            duration: 2000
          })
          
          callback(null)
        }
      }
    })

    return this.cos
  }

  /**
   * 测试 COS 连接和授权
   */
  async testConnection(): Promise<boolean> {
    try {
      console.log('开始测试 COS 连接...')
      
      // 测试获取临时密钥
      const credentials = await this.getTempCredentials()
      console.log('临时密钥测试成功:', {
        hasSecretId: !!credentials.tmpSecretId,
        hasSecretKey: !!credentials.tmpSecretKey,
        hasToken: !!credentials.sessionToken,
        expiredTime: credentials.expiredTime
      })
      
      // 测试初始化 COS
      await this.initCOS()
      console.log('COS 初始化测试成功')
      
      wx.showToast({
        title: 'COS 连接测试成功',
        icon: 'success'
      })
      
      return true
    } catch (error) {
      console.error('COS 连接测试失败:', error)
      wx.showToast({
        title: 'COS 连接测试失败',
        icon: 'none'
      })
      return false
    }
  }

  /**
   * 生成唯一文件名
   */
  private generateFileName(filePath: string): string {
    const timestamp = Date.now()
    const random = Math.random().toString(36).substring(2, 15)
    const ext = filePath.substring(filePath.lastIndexOf('.'))
    return `${timestamp}_${random}${ext}`
  }

  /**
   * 上传文件到 COS
   * @param filePath 本地文件路径
   * @param onProgress 进度回调
   * @returns 上传后的文件 URL
   */
  async uploadFile(
    filePath: string,
    onProgress?: (progress: UploadProgress) => void
  ): Promise<string> {
    try {
      // 初始化 COS
      await this.initCOS()

      // 生成文件名
      const fileName = this.generateFileName(filePath)
      const folder = this.config.folder || 'photos'
      const key = `${folder}/${fileName}`

      // 显示上传提示
      wx.showLoading({
        title: '上传中 0%',
        mask: true
      })

      // 上传到 COS
      return new Promise((resolve, reject) => {
        this.cos.postObject({
          Bucket: this.config.bucket,
          Region: this.config.region,
          Key: key,
          FilePath: filePath,
          onProgress: (progressData: any) => {
            const percent = progressData.percent || 0
            const loaded = progressData.loaded || 0
            const total = progressData.total || 0

            // 更新加载提示
            wx.showLoading({
              title: `上传中 ${Math.round(percent * 100)}%`,
              mask: true
            })

            // 调用进度回调
            if (onProgress) {
              onProgress({ percent, loaded, total })
            }
          }
        }, (err: any, data: any) => {
          wx.hideLoading()

          if (err) {
            console.error('COS 上传失败:', err)
            wx.showToast({
              title: '上传失败',
              icon: 'none'
            })
            reject(err)
            return
          }

          // 构建文件 URL
          const url = `https://${data.Location}`
          
          console.log('COS 上传成功:', url)
          
          wx.showToast({
            title: '上传成功',
            icon: 'success',
            duration: 1000
          })

          resolve(url)
        })
      })
    } catch (error) {
      wx.hideLoading()
      console.error('上传失败:', error)
      throw error
    }
  }

  /**
   * 批量上传文件
   */
  async uploadFiles(
    filePaths: string[],
    onProgress?: (index: number, progress: UploadProgress) => void
  ): Promise<string[]> {
    const urls: string[] = []

    for (let i = 0; i < filePaths.length; i++) {
      const url = await this.uploadFile(filePaths[i], (progress) => {
        if (onProgress) {
          onProgress(i, progress)
        }
      })
      urls.push(url)
    }

    return urls
  }

  /**
   * 删除 COS 文件
   */
  async deleteFile(fileUrl: string): Promise<boolean> {
    try {
      await this.initCOS()

      // 从 URL 中提取 Key（小程序环境兼容方式）
      const urlParts = fileUrl.split('/')
      const domainIndex = urlParts.findIndex(part => part.includes('.cos.'))
      const key = urlParts.slice(domainIndex + 1).join('/')

      return new Promise((resolve, reject) => {
        this.cos.deleteObject({
          Bucket: this.config.bucket,
          Region: this.config.region,
          Key: key
        }, (err: any, _data: any) => {
          if (err) {
            console.error('删除失败:', err)
            reject(err)
            return
          }
          resolve(true)
        })
      })
    } catch (error) {
      console.error('删除文件失败:', error)
      return false
    }
  }
}

export default new COSUploader()
