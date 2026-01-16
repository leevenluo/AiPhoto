// request.ts - HTTP 请求封装
import { config } from '../config/config'

// 请求参数接口
interface RequestOptions {
  url: string
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  data?: any
  header?: any
  showLoading?: boolean
  loadingText?: string
}

// 响应数据接口
interface ResponseData {
  code: number
  message: string
  data: any
}

class Request {
  private baseURL: string
  private timeout: number

  constructor() {
    this.baseURL = config.baseURL
    this.timeout = config.timeout
  }

  /**
   * 发起请求
   */
  request(options: RequestOptions): Promise<ResponseData> {
    const {
      url,
      method = 'GET',
      data = {},
      header = {},
      showLoading = false,
      loadingText = '加载中...'
    } = options

    // 调试日志
    if (config.debug) {
      console.log('=== API Request ===')
      console.log('URL:', this.baseURL + url)
      console.log('Method:', method)
      console.log('Data:', data)
      console.log('Headers:', {
        'Content-Type': 'application/json',
        'Authorization': `${this.getToken()}`,
        ...header
      })
    }

    // 显示加载提示
    if (showLoading) {
      wx.showLoading({
        title: loadingText,
        mask: true
      })
    }

    return new Promise((resolve, reject) => {
      wx.request({
        url: this.baseURL + url,
        method,
        data,
        header: {
          'Content-Type': 'application/json',
          'Authorization': `${this.getToken()}`,
          ...header
        },
        timeout: this.timeout,
        success: (res: any) => {
          if (showLoading) {
            wx.hideLoading()
          }

          // 调试日志
          if (config.debug) {
            console.log('=== API Response ===')
            console.log('Status:', res.statusCode)
            console.log('Data:', res.data)
          }

          const responseData = res.data as ResponseData

          // 请求成功
          if (res.statusCode === 200) {
            // 业务成功
            if (responseData.code === 0 || responseData.code === 200) {
              resolve(responseData)
            } else {
              // 业务失败
              this.handleError(responseData)
              reject(responseData)
            }
          } else {
            // HTTP 错误
            this.handleHttpError(res.statusCode)
            reject(res)
          }
        },
        fail: (error) => {
          if (showLoading) {
            wx.hideLoading()
          }
          
          console.error('请求失败:', error)
          wx.showToast({
            title: '网络请求失败',
            icon: 'none'
          })
          reject(error)
        }
      })
    })
  }

  /**
   * GET 请求
   */
  get(url: string, data?: any, showLoading = false): Promise<ResponseData> {
    return this.request({
      url,
      method: 'GET',
      data,
      showLoading
    })
  }

  /**
   * POST 请求
   */
  post(url: string, data?: any, showLoading = false): Promise<ResponseData> {
    return this.request({
      url,
      method: 'POST',
      data,
      showLoading
    })
  }

  /**
   * 上传文件
   */
  upload(url: string, filePath: string, formData?: any): Promise<ResponseData> {
    return new Promise((resolve, reject) => {
      wx.showLoading({
        title: '上传中...',
        mask: true
      })

      wx.uploadFile({
        url: this.baseURL + url,
        filePath,
        name: 'file',
        formData,
        header: {
          'Authorization': `${this.getToken()}`
        },
        success: (res: any) => {
          wx.hideLoading()
          
          try {
            const data = JSON.parse(res.data) as ResponseData
            if (data.code === 0 || data.code === 200) {
              resolve(data)
            } else {
              this.handleError(data)
              reject(data)
            }
          } catch (error) {
            console.error('解析上传响应失败:', error)
            reject(error)
          }
        },
        fail: (error) => {
          wx.hideLoading()
          console.error('上传失败:', error)
          wx.showToast({
            title: '上传失败',
            icon: 'none'
          })
          reject(error)
        }
      })
    })
  }

  /**
   * 获取 token
   */
  private getToken(): string {
    try {
      return wx.getStorageSync('token') || ''
    } catch (error) {
      return ''
    }
  }

  /**
   * 处理业务错误
   */
  private handleError(response: ResponseData) {
    const { code, message } = response

    // 根据错误码处理
    switch (code) {
      case 401:
        // 未登录或 token 过期
        wx.showToast({
          title: '请先登录',
          icon: 'none'
        })
        // 跳转到登录页
        // wx.navigateTo({ url: '/pages/login/login' })
        break
      case 403:
        // 无权限
        wx.showToast({
          title: '无权限访问',
          icon: 'none'
        })
        break
      case 500:
        // 服务器错误
        wx.showToast({
          title: '服务器错误',
          icon: 'none'
        })
        break
      default:
        // 显示后端返回的错误信息
        wx.showToast({
          title: message || '请求失败',
          icon: 'none'
        })
    }
  }

  /**
   * 处理 HTTP 错误
   */
  private handleHttpError(statusCode: number) {
    let message = '请求失败'
    
    switch (statusCode) {
      case 400:
        message = '请求参数错误'
        break
      case 401:
        message = '未授权，请登录'
        break
      case 403:
        message = '拒绝访问'
        break
      case 404:
        message = '请求地址不存在'
        break
      case 500:
        message = '服务器错误'
        break
      case 502:
        message = '网关错误'
        break
      case 503:
        message = '服务不可用'
        break
      case 504:
        message = '网关超时'
        break
    }

    wx.showToast({
      title: message,
      icon: 'none'
    })
  }
}

// 导出实例
export default new Request()
