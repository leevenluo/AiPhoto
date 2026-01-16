// config.ts - 配置文件
export const config = {
  // API 基础地址
  // 注意: baseURL 已包含 /api，所以 API 端点路径不需要再加 /api
  // 例如: baseURL + '/user/points' = 'http://43.160.205.93:3000/api/user/points'
  baseURL: 'https://lifeandai.tech/api', // 当前配置的服务器地址
  
  // 超时时间（毫秒）
  timeout: 30000,
  
  // API 版本
  apiVersion: 'v1',
  
  // 是否开启调试模式（开启后会在控制台打印请求和响应详情）
  debug: true,

  // 腾讯云 COS 配置
  cos: {
    bucket: 'wxminiproject-1255606235', // 存储桶名称，格式：BucketName-APPID
    region: 'ap-guangzhou', // 地域，例如：ap-guangzhou, ap-beijing
    folder: 'photos', // 上传文件夹路径（可选）
  }
}

// API 端点
export const API = {
  // 用户相关
  getUserInfo: '/user/info',
  getUserPoints: '/user/points',
  getPointsHistory: '/user/points/history', // 积分记录
  
  // COS 相关
  getCOSCredentials: '/cos/credentials', // 获取 COS 临时密钥
  
  // 照片生成相关
  uploadPhoto: '/photo/upload',
  generatePhoto: '/photo/generate',
  getGenerateStatus: '/photo/status',
  getGenerateResult: '/photo/result',
  
  // 作品相关
  getGallery: '/gallery/list', // 兼容性接口
  getPhotoDetail: '/gallery/detail', // 兼容性接口
  
  // 热点内容相关（首页）
  getHotspotList: '/gallery/hotspot',
  getHotspotDetail: '/gallery/hotspot/detail',
  
  // 个人作品相关（个人中心）
  getMyWorks: '/gallery/my-works',
  getMyWorksDetail: '/gallery/my-works/detail',
}
