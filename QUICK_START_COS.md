# COS 上传快速开始

## 🚀 5分钟快速配置

### 1️⃣ 安装 COS SDK

```bash
cd /Users/leeven/Desktop/WeChatProjects/AiPhoto
npm install
```

这会自动安装 `cos-wx-sdk-v5` 依赖。

### 2️⃣ 配置 COS 信息

编辑 `miniprogram/config/config.ts`：

```typescript
cos: {
  bucket: 'your-bucket-1234567890', // 改为你的存储桶
  region: 'ap-guangzhou', // 改为你的地域
  folder: 'photos',
}
```

**如何获取存储桶信息？**

1. 访问：https://console.cloud.tencent.com/cos
2. 找到存储桶名称（格式：`name-appid`）
3. 查看所属地域（如：广州 = ap-guangzhou）

### 3️⃣ 实现后端接口

后端需要实现 `/api/cos/credentials` 接口。

**Node.js 示例**：

```bash
# 安装依赖
npm install qcloud-cos-sts
```

```javascript
const STS = require('qcloud-cos-sts')

app.get('/api/cos/credentials', async (req, res) => {
  const config = {
    secretId: 'YOUR_SECRET_ID',
    secretKey: 'YOUR_SECRET_KEY',
    durationSeconds: 1800,
    bucket: 'your-bucket-1234567890',
    region: 'ap-guangzhou',
    allowPrefix: 'photos/*'
  }
  
  const credentials = await STS.getCredential({
    secretId: config.secretId,
    secretKey: config.secretKey,
    durationSeconds: config.durationSeconds,
    policy: {
      version: '2.0',
      statement: [{
        effect: 'allow',
        action: [
          'name/cos:PutObject',
          'name/cos:PostObject'
        ],
        resource: [
          `qcs::cos:${config.region}:uid/*:${config.bucket}/${config.allowPrefix}`
        ]
      }]
    }
  })
  
  res.json({
    code: 0,
    message: 'success',
    data: {
      tmpSecretId: credentials.credentials.tmpSecretId,
      tmpSecretKey: credentials.credentials.tmpSecretKey,
      sessionToken: credentials.credentials.sessionToken,
      expiredTime: credentials.expiredTime
    }
  })
})
```

### 4️⃣ 配置小程序域名（开发阶段可跳过）

在微信开发者工具中：
- 右上角"详情"
- 勾选"不校验合法域名"

**正式发布时需要配置**：
- uploadFile：`https://your-bucket.cos.ap-guangzhou.myqcloud.com`
- downloadFile：`https://your-bucket.cos.ap-guangzhou.myqcloud.com`

### 5️⃣ 测试上传

在创作页点击"上传照片"即可自动使用 COS 上传。

或长按首页 Logo → 选择"测试上传到 COS"。

## 📝 代码使用示例

### 基础用法

```typescript
import photoAPI from '../../api/photo'

// 选择并上传图片
wx.chooseImage({
  count: 1,
  success: async (res) => {
    const filePath = res.tempFilePaths[0]
    
    // 上传到 COS
    const url = await photoAPI.uploadPhotoToCOS(filePath)
    console.log('图片 URL:', url)
  }
})
```

### 带进度回调

```typescript
const url = await photoAPI.uploadPhotoToCOS(filePath, (progress) => {
  const percent = Math.round(progress * 100)
  console.log(`上传进度: ${percent}%`)
})
```

### 完整流程

```typescript
try {
  // 1. 上传照片到 COS
  wx.showLoading({ title: '上传中...' })
  const photoUrl = await photoAPI.uploadPhotoToCOS(filePath)
  
  // 2. 调用生成接口
  const generateRes = await photoAPI.generatePhoto({
    photoUrl,
    prompt: '用户输入的描述'
  })
  
  // 3. 轮询查询状态
  const result = await photoAPI.pollGenerateStatus(
    generateRes.data.taskId
  )
  
  console.log('生成成功:', result.resultUrl)
} catch (error) {
  console.error('失败:', error)
}
```

## ⚙️ COS 控制台配置

### 设置跨域规则

1. 进入 [COS 控制台](https://console.cloud.tencent.com/cos)
2. 选择存储桶 → 安全管理 → 跨域访问 CORS 设置
3. 添加规则：
   - 来源：`*`
   - 方法：`PUT, POST, GET, DELETE, HEAD`
   - Allow-Headers：`*`
   - Expose-Headers：`ETag`

### 设置访问权限

存储桶 → 权限管理 → 存储桶访问权限
- 设置为：**公有读私有写**

这样上传的图片可以直接访问。

## 🔍 调试技巧

### 查看上传日志

确保 `config.ts` 中 `debug: true`，然后在控制台查看：

```
===== 测试上传照片到 COS =====
文件路径: wxfile://...
上传进度: 0%
上传进度: 25%
上传进度: 50%
上传进度: 75%
上传进度: 100%
COS 上传成功: https://your-bucket.cos.ap-guangzhou.myqcloud.com/photos/xxx.jpg
✅ 上传成功
```

### 常见错误

**1. NoSuchBucket**
- 检查 bucket 名称是否正确
- 检查 region 是否匹配

**2. InvalidAccessKeyId**
- 后端接口未实现或返回错误
- SecretId/SecretKey 配置错误

**3. 上传进度卡住**
- 检查网络连接
- 查看开发者工具 Network 面板

## 📊 上传流程图

```
用户选择图片
    ↓
调用 uploadPhotoToCOS()
    ↓
请求 /api/cos/credentials
    ↓
获取临时密钥
    ↓
直接上传到 COS（不经过后端）
    ↓
返回图片 URL
    ↓
使用 URL 调用生成接口
```

## 💡 优化建议

### 1. 图片压缩

```typescript
// 先压缩再上传
wx.compressImage({
  src: filePath,
  quality: 80,
  success: async (res) => {
    const url = await photoAPI.uploadPhotoToCOS(res.tempFilePath)
  }
})
```

### 2. 限制文件大小

```typescript
wx.chooseImage({
  success: (res) => {
    wx.getFileInfo({
      filePath: res.tempFilePaths[0],
      success: async (info) => {
        if (info.size > 10 * 1024 * 1024) { // 10MB
          wx.showToast({ title: '图片过大', icon: 'none' })
          return
        }
        // 上传
        await photoAPI.uploadPhotoToCOS(res.tempFilePaths[0])
      }
    })
  }
})
```

### 3. 断点续传（大文件）

COS SDK 支持分片上传，适合大文件：

```typescript
// 在 cos-upload.ts 中可以配置
SliceSize: 1024 * 1024 * 5, // 大于5MB时使用分片上传
```

## 🆘 需要帮助？

- COS 文档：https://cloud.tencent.com/document/product/436
- SDK 文档：https://cloud.tencent.com/document/product/436/11459
- 问题反馈：查看 `COS_SETUP.md` 中的详细说明

## ✅ 检查清单

安装完成后，检查以下内容：

- [ ] npm install 成功
- [ ] config.ts 配置了 bucket 和 region
- [ ] 后端实现了 /api/cos/credentials 接口
- [ ] COS 控制台配置了 CORS
- [ ] COS 存储桶设置为公有读
- [ ] 测试上传成功

全部完成后，即可正常使用 COS 上传功能！🎉
