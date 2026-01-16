# 腾讯云 COS 上传配置指南

## 1. 安装 COS SDK

### 方式一：npm 安装（推荐）

```bash
cd /Users/leeven/Desktop/WeChatProjects/AiPhoto
npm install cos-wx-sdk-v5 --save
```

### 方式二：手动下载

1. 下载 SDK：https://github.com/tencentyun/cos-wx-sdk-v5
2. 将 `cos-wx-sdk-v5.min.js` 复制到 `miniprogram/libs/` 目录
3. 在需要使用的文件中引入：
   ```typescript
   const COS = require('../../libs/cos-wx-sdk-v5.min.js')
   ```

## 2. 配置 COS 信息

### 2.1 修改 config.ts

编辑 `miniprogram/config/config.ts`，配置你的 COS 信息：

```typescript
export const config = {
  // ... 其他配置
  
  // 腾讯云 COS 配置
  cos: {
    bucket: 'your-bucket-name-1234567890', // 改为你的存储桶名称
    region: 'ap-guangzhou', // 改为你的存储桶地域
    folder: 'photos', // 上传文件夹（可选）
  }
}
```

### 2.2 获取存储桶信息

1. 登录 [腾讯云 COS 控制台](https://console.cloud.tencent.com/cos)
2. 找到你的存储桶
3. 查看存储桶名称和所属地域

**存储桶名称格式**：`BucketName-APPID`
例如：`my-photos-1234567890`

**地域代码**：
- 广州：`ap-guangzhou`
- 北京：`ap-beijing`
- 上海：`ap-shanghai`
- 成都：`ap-chengdu`
- 更多地域：https://cloud.tencent.com/document/product/436/6224

## 3. 配置后端 API

### 3.1 实现临时密钥接口

后端需要实现 `/api/cos/credentials` 接口，返回 COS 临时密钥。

**接口**：`GET /api/cos/credentials`

**响应格式**：
```json
{
  "code": 0,
  "message": "success",
  "data": {
    "tmpSecretId": "AKIDxxx",
    "tmpSecretKey": "xxxxx",
    "sessionToken": "xxxxx",
    "expiredTime": 1234567890
  }
}
```

### 3.2 后端实现示例（Node.js）

```javascript
const STS = require('qcloud-cos-sts')

app.get('/api/cos/credentials', async (req, res) => {
  try {
    const credentials = await STS.getCredential({
      secretId: process.env.COS_SECRET_ID,
      secretKey: process.env.COS_SECRET_KEY,
      durationSeconds: 1800, // 有效期30分钟
      policy: {
        version: '2.0',
        statement: [{
          effect: 'allow',
          action: [
            'name/cos:PutObject',
            'name/cos:PostObject',
            'name/cos:DeleteObject'
          ],
          resource: [
            `qcs::cos:${region}:uid/${appId}:${bucket}/*`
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
  } catch (error) {
    res.json({
      code: 500,
      message: error.message
    })
  }
})
```

### 3.3 安装后端依赖

```bash
npm install qcloud-cos-sts --save
```

## 4. 配置小程序合法域名

### 4.1 添加 COS 域名

在微信小程序后台配置：

**开发** → **开发管理** → **开发设置** → **服务器域名**

添加以下域名：

**uploadFile 合法域名**：
- `https://your-bucket-name-1234567890.cos.ap-guangzhou.myqcloud.com`

**downloadFile 合法域名**：
- `https://your-bucket-name-1234567890.cos.ap-guangzhou.myqcloud.com`

**request 合法域名**：
- 你的后端 API 域名

### 4.2 开发阶段临时方案

在微信开发者工具中：
1. 点击右上角"详情"
2. 勾选"不校验合法域名、web-view（业务域名）、TLS 版本以及 HTTPS 证书"

**注意**：正式发布前必须配置合法域名！

## 5. 测试上传功能

### 5.1 在创作页测试

```typescript
import photoAPI from '../../api/photo'

// 选择图片后上传
wx.chooseImage({
  success: async (res) => {
    const filePath = res.tempFilePaths[0]
    
    // 上传到 COS
    const url = await photoAPI.uploadPhotoToCOS(filePath, (progress) => {
      console.log('上传进度:', Math.round(progress * 100) + '%')
    })
    
    console.log('上传成功，URL:', url)
  }
})
```

### 5.2 查看上传日志

在控制台查看上传详情：
```
上传中 0%
上传中 25%
上传中 50%
上传中 75%
上传中 100%
COS 上传成功: https://your-bucket.cos.ap-guangzhou.myqcloud.com/photos/1234567890_abc123.jpg
```

## 6. 配置 COS 跨域（CORS）

### 6.1 进入 COS 控制台

1. 登录 [COS 控制台](https://console.cloud.tencent.com/cos)
2. 选择你的存储桶
3. 点击"安全管理" → "跨域访问 CORS 设置"

### 6.2 添加规则

点击"添加规则"，填写：

- **来源 Origin**：`*` 或 `https://servicewechat.com`
- **操作 Methods**：`PUT, GET, POST, DELETE, HEAD`
- **Allow-Headers**：`*`
- **Expose-Headers**：`ETag, Content-Length`
- **超时 Max-Age**：`600`

## 7. 设置存储桶权限

### 7.1 公共读私有写（推荐）

1. 进入存储桶 → 权限管理 → 存储桶访问权限
2. 设置为"公有读私有写"
3. 这样上传的图片可以直接通过 URL 访问

### 7.2 私有读写（更安全）

如果需要更高安全性：
1. 设置为"私有读写"
2. 访问图片时需要生成签名 URL
3. 在后端实现签名生成接口

## 8. 文件上传流程

```
用户选择图片
    ↓
小程序调用 uploadPhotoToCOS()
    ↓
请求后端 /api/cos/credentials 获取临时密钥
    ↓
使用临时密钥直接上传到 COS
    ↓
返回图片 URL
    ↓
将 URL 传给后端进行 AI 处理
```

## 9. 常见问题

### Q1: 上传失败，提示 "NoSuchBucket"

**原因**：存储桶名称或地域配置错误

**解决**：
- 检查 `config.cos.bucket` 格式是否正确（包含 APPID）
- 检查 `config.cos.region` 是否与存储桶地域一致

### Q2: 上传失败，提示 "InvalidAccessKeyId"

**原因**：临时密钥获取失败或过期

**解决**：
- 检查后端 `/api/cos/credentials` 接口是否正常
- 检查后端 SecretId 和 SecretKey 是否配置正确

### Q3: 上传成功但无法访问图片

**原因**：存储桶权限设置为私有

**解决**：
- 将存储桶设置为"公有读私有写"
- 或在后端生成签名 URL

### Q4: 开发工具能上传，真机无法上传

**原因**：未配置合法域名

**解决**：
- 在小程序后台配置 COS 域名为合法域名

## 10. 成本优化建议

### 10.1 设置生命周期

1. COS 控制台 → 数据管理 → 生命周期
2. 设置规则：例如 30 天后删除或转为低频存储

### 10.2 图片压缩

上传前进行图片压缩：

```typescript
wx.compressImage({
  src: filePath,
  quality: 80, // 压缩质量
  success: (res) => {
    // 使用压缩后的图片上传
    await photoAPI.uploadPhotoToCOS(res.tempFilePath)
  }
})
```

### 10.3 CDN 加速

1. 开启 COS 的 CDN 加速
2. 使用 CDN 域名访问图片
3. 降低访问延迟和流量成本

## 11. 安全建议

1. ✅ 使用临时密钥（已实现）
2. ✅ 限制临时密钥权限（只允许上传、删除）
3. ✅ 设置临时密钥有效期（30分钟）
4. ✅ 后端验证用户身份
5. ✅ 限制上传文件大小和类型
6. ⚠️ 定期清理无用文件
7. ⚠️ 开启防盗链保护

## 12. 下一步

- [ ] 安装 COS SDK
- [ ] 配置 config.ts 中的 COS 信息
- [ ] 实现后端临时密钥接口
- [ ] 配置小程序合法域名
- [ ] 测试上传功能
- [ ] 配置 COS 跨域
- [ ] 设置存储桶权限
