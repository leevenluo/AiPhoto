// backend-example.js - 后端 COS 临时密钥接口参考实现

/**
 * 需要安装的依赖：
 * npm install qcloud-cos-sts express dotenv
 */

const STS = require('qcloud-cos-sts')
const express = require('express')
require('dotenv').config()

const app = express()

// 配置（建议使用环境变量）
const COS_CONFIG = {
  secretId: process.env.COS_SECRET_ID || 'YOUR_SECRET_ID',
  secretKey: process.env.COS_SECRET_KEY || 'YOUR_SECRET_KEY',
  bucket: process.env.COS_BUCKET || 'your-bucket-1234567890',
  region: process.env.COS_REGION || 'ap-guangzhou',
  appId: process.env.COS_APP_ID || '1234567890',
  durationSeconds: 1800, // 临时密钥有效期（秒）
  allowPrefix: 'photos/*', // 允许上传的路径前缀
}

/**
 * 获取 COS 临时密钥
 * GET /api/cos/credentials
 */
app.get('/api/cos/credentials', async (req, res) => {
  try {
    // 1. 验证用户身份（示例，实际需要根据业务实现）
    const token = req.headers.authorization?.replace('Bearer ', '')
    if (!token) {
      return res.json({
        code: 401,
        message: '未登录'
      })
    }

    // TODO: 验证 token 有效性
    // const user = await verifyToken(token)
    // if (!user) {
    //   return res.json({ code: 401, message: 'token 无效' })
    // }

    // 2. 获取临时密钥
    const credentials = await getSTSCredentials()

    // 3. 返回临时密钥
    res.json({
      code: 0,
      message: 'success',
      data: {
        tmpSecretId: credentials.tmpSecretId,
        tmpSecretKey: credentials.tmpSecretKey,
        sessionToken: credentials.sessionToken,
        expiredTime: credentials.expiredTime,
        // 额外返回 COS 配置信息（可选）
        bucket: COS_CONFIG.bucket,
        region: COS_CONFIG.region,
      }
    })
  } catch (error) {
    console.error('获取临时密钥失败:', error)
    res.json({
      code: 500,
      message: error.message || '获取临时密钥失败'
    })
  }
})

/**
 * 获取 STS 临时密钥
 */
async function getSTSCredentials() {
  return new Promise((resolve, reject) => {
    // 定义策略
    const policy = {
      version: '2.0',
      statement: [{
        effect: 'allow',
        action: [
          // 允许上传文件
          'name/cos:PutObject',
          'name/cos:PostObject',
          // 允许删除文件（可选）
          'name/cos:DeleteObject',
          // 允许初始化分片上传（大文件上传需要）
          'name/cos:InitiateMultipartUpload',
          'name/cos:UploadPart',
          'name/cos:CompleteMultipartUpload',
          'name/cos:AbortMultipartUpload',
        ],
        resource: [
          // 限制上传路径
          `qcs::cos:${COS_CONFIG.region}:uid/${COS_CONFIG.appId}:${COS_CONFIG.bucket}/${COS_CONFIG.allowPrefix}`
        ]
      }]
    }

    // 获取临时密钥
    STS.getCredential({
      secretId: COS_CONFIG.secretId,
      secretKey: COS_CONFIG.secretKey,
      durationSeconds: COS_CONFIG.durationSeconds,
      policy: policy
    }, (err, credential) => {
      if (err) {
        reject(err)
        return
      }

      resolve({
        tmpSecretId: credential.credentials.tmpSecretId,
        tmpSecretKey: credential.credentials.tmpSecretKey,
        sessionToken: credential.credentials.sessionToken,
        expiredTime: credential.expiredTime
      })
    })
  })
}

/**
 * 照片生成接口（参考）
 * POST /api/photo/generate
 */
app.post('/api/photo/generate', async (req, res) => {
  try {
    const { photoUrl, prompt } = req.body

    // 验证参数
    if (!photoUrl || !prompt) {
      return res.json({
        code: 400,
        message: '参数错误'
      })
    }

    // 验证 photoUrl 是否来自我们的 COS
    if (!isValidCOSUrl(photoUrl)) {
      return res.json({
        code: 400,
        message: '图片 URL 无效'
      })
    }

    // TODO: 调用 AI 服务生成照片
    // const taskId = await aiService.generate(photoUrl, prompt)

    // 模拟返回
    const taskId = `task_${Date.now()}`

    res.json({
      code: 0,
      message: 'success',
      data: {
        taskId,
        status: 'pending',
        estimatedTime: 30
      }
    })
  } catch (error) {
    console.error('生成失败:', error)
    res.json({
      code: 500,
      message: error.message
    })
  }
})

/**
 * 验证是否为合法的 COS URL
 */
function isValidCOSUrl(url) {
  try {
    const urlObj = new URL(url)
    const expectedHost = `${COS_CONFIG.bucket}.cos.${COS_CONFIG.region}.myqcloud.com`
    return urlObj.host === expectedHost
  } catch (error) {
    return false
  }
}

// 启动服务器
const PORT = process.env.PORT || 3000
app.listen(PORT, () => {
  console.log(`服务器运行在 http://localhost:${PORT}`)
  console.log(`COS 配置:`)
  console.log(`  - Bucket: ${COS_CONFIG.bucket}`)
  console.log(`  - Region: ${COS_CONFIG.region}`)
  console.log(`  - 允许路径: ${COS_CONFIG.allowPrefix}`)
})

// ============================================
// 环境变量配置示例（.env 文件）
// ============================================
/*
# 腾讯云密钥（在 https://console.cloud.tencent.com/cam/capi 获取）
COS_SECRET_ID=AKIDxxxxxxxxxxxxxxxx
COS_SECRET_KEY=xxxxxxxxxxxxxxxxxxxxxxxx

# COS 存储桶配置
COS_BUCKET=your-bucket-1234567890
COS_REGION=ap-guangzhou
COS_APP_ID=1234567890

# 服务器端口
PORT=3000
*/

// ============================================
// 使用说明
// ============================================
/*
1. 安装依赖：
   npm install qcloud-cos-sts express dotenv

2. 创建 .env 文件，配置环境变量

3. 运行服务器：
   node backend-example.js

4. 测试接口：
   curl -X GET http://localhost:3000/api/cos/credentials \
     -H "Authorization: Bearer test_token"

5. 响应示例：
   {
     "code": 0,
     "message": "success",
     "data": {
       "tmpSecretId": "AKIDxxx",
       "tmpSecretKey": "xxx",
       "sessionToken": "xxx",
       "expiredTime": 1234567890,
       "bucket": "your-bucket-1234567890",
       "region": "ap-guangzhou"
     }
   }
*/

module.exports = app
