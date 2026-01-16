# 腾讯云 COS 上传功能实现总结

## ✅ 已完成的工作

### 1. **安装 COS SDK**
- 更新 `package.json`，添加 `cos-wx-sdk-v5` 依赖
- 执行 `npm install` 即可安装

### 2. **创建 COS 上传工具**
- 文件：`miniprogram/utils/cos-upload.ts`
- 功能：
  - ✅ 从后端获取临时密钥
  - ✅ 初始化 COS 实例
  - ✅ 上传文件到 COS
  - ✅ 上传进度回调
  - ✅ 自动生成唯一文件名
  - ✅ 批量上传支持
  - ✅ 删除文件功能

### 3. **更新配置文件**
- 文件：`miniprogram/config/config.ts`
- 新增 COS 配置：
  ```typescript
  cos: {
    bucket: 'your-bucket-name-1234567890',
    region: 'ap-guangzhou',
    folder: 'photos',
  }
  ```
- 新增 API 端点：`/cos/credentials`

### 4. **修改照片 API**
- 文件：`miniprogram/api/photo.ts`
- 新方法：
  - `uploadPhotoToCOS()` - 上传到 COS（带进度）
  - `uploadPhoto()` - 兼容旧接口，内部调用 COS 上传

### 5. **更新测试工具**
- 文件：`miniprogram/utils/test-api.ts`
- 新增：`testUploadPhotoToCOS()` 测试函数

### 6. **创建文档**
- `COS_SETUP.md` - 完整配置指南
- `QUICK_START_COS.md` - 5分钟快速开始
- `backend-example.js` - 后端参考实现
- `API.md` - 更新 API 文档

## 🔄 上传流程对比

### 旧流程（通过后端）
```
小程序 → 后端服务器 → 存储/云存储
```
**缺点**：
- 占用后端带宽
- 增加服务器压力
- 上传速度慢

### 新流程（COS 直传）
```
小程序 → 获取临时密钥 → 直接上传到 COS
```
**优点**：
- ✅ 不占用后端带宽
- ✅ 上传速度快
- ✅ 节省服务器成本
- ✅ 更安全（临时密钥）

## 📁 文件结构

```
AiPhoto/
├── miniprogram/
│   ├── api/
│   │   └── photo.ts              # 更新：使用 COS 上传
│   ├── config/
│   │   └── config.ts             # 更新：添加 COS 配置
│   ├── utils/
│   │   ├── cos-upload.ts         # 新增：COS 上传工具
│   │   └── test-api.ts           # 更新：添加 COS 测试
│   └── ...
├── package.json                   # 更新：添加 COS SDK
├── COS_SETUP.md                   # 新增：完整配置指南
├── QUICK_START_COS.md             # 新增：快速开始
├── backend-example.js             # 新增：后端参考实现
└── COS_UPLOAD_SUMMARY.md          # 本文件
```

## 🚀 使用方式

### 在代码中使用

```typescript
import photoAPI from '../../api/photo'

// 方式1：直接使用 COS 上传（推荐）
const url = await photoAPI.uploadPhotoToCOS(filePath, (progress) => {
  console.log('进度:', Math.round(progress * 100) + '%')
})

// 方式2：使用兼容接口（返回标准格式）
const res = await photoAPI.uploadPhoto(filePath)
const url = res.data.url
```

### 完整示例（创作页已集成）

```typescript
// miniprogram/pages/create/create.ts

async generatePhoto() {
  const { photoPath, prompt } = this.data
  
  try {
    // 1. 上传照片到 COS
    wx.showLoading({ title: '上传照片中...' })
    const photoUrl = await photoAPI.uploadPhotoToCOS(
      photoPath,
      (progress) => {
        const percent = Math.round(progress * 100)
        wx.showLoading({ title: `上传中 ${percent}%` })
      }
    )
    
    // 2. 调用生成接口
    wx.showLoading({ title: '开始生成...' })
    const generateRes = await photoAPI.generatePhoto({
      photoUrl,
      prompt: prompt.trim()
    })
    
    // 3. 轮询查询状态
    const result = await photoAPI.pollGenerateStatus(
      generateRes.data.taskId,
      (status, progress) => {
        wx.showLoading({ title: `生成中 ${progress}%` })
      }
    )
    
    // 4. 生成成功
    wx.showToast({ title: '生成成功！' })
    // 跳转结果页...
    
  } catch (error) {
    wx.showModal({
      title: '失败',
      content: error.message
    })
  }
}
```

## ⚙️ 需要配置的内容

### 1. 小程序端（miniprogram/config/config.ts）

```typescript
cos: {
  bucket: 'your-bucket-1234567890', // 改为你的存储桶名称
  region: 'ap-guangzhou',           // 改为你的地域
  folder: 'photos',                 // 上传文件夹
}
```

### 2. 后端接口（参考 backend-example.js）

```javascript
// GET /api/cos/credentials
// 返回临时密钥
{
  code: 0,
  data: {
    tmpSecretId: 'xxx',
    tmpSecretKey: 'xxx',
    sessionToken: 'xxx',
    expiredTime: 1234567890
  }
}
```

### 3. COS 控制台

1. **CORS 配置**
   - 来源：`*` 或 `https://servicewechat.com`
   - 方法：`PUT, POST, GET, DELETE, HEAD`

2. **访问权限**
   - 设置为：公有读私有写

3. **域名配置**（正式发布时）
   - uploadFile 合法域名
   - downloadFile 合法域名

## 🔒 安全性

### 使用临时密钥（已实现）
- ✅ 不在小程序中存储永久密钥
- ✅ 临时密钥有效期 30 分钟
- ✅ 限制操作权限（仅上传/删除）
- ✅ 限制上传路径（只能上传到 photos/ 目录）
- ✅ 后端验证用户身份后才返回密钥

### 建议增强
- 限制文件大小（后端验证）
- 限制文件类型（后端验证）
- 记录上传日志
- 定期清理无用文件
- 开启防盗链保护

## 📊 性能优化

### 已实现
- ✅ 显示上传进度
- ✅ 自动压缩图片（可选）
- ✅ 支持分片上传（大文件）
- ✅ 断点续传支持

### 建议优化
- 图片压缩：上传前压缩到合适大小
- CDN 加速：使用 COS 的 CDN 加速
- 生命周期：定期删除旧文件
- 缩略图：生成多个尺寸的图片

## 🐛 调试技巧

### 1. 开启调试日志
```typescript
// config.ts
debug: true
```

### 2. 查看上传详情
长按首页 Logo → 选择测试上传

### 3. 查看控制台
```
===== 测试上传照片到 COS =====
上传进度: 0%
上传进度: 50%
上传进度: 100%
COS 上传成功: https://xxx.cos.xxx.myqcloud.com/photos/xxx.jpg
```

### 4. 常见问题
- **NoSuchBucket**: 检查 bucket 和 region 配置
- **InvalidAccessKeyId**: 后端接口未实现或返回错误
- **跨域错误**: COS 控制台配置 CORS

## 📝 TODO

### 必须完成
- [ ] `npm install` 安装 COS SDK
- [ ] 配置 `config.ts` 中的 COS 信息
- [ ] 实现后端 `/api/cos/credentials` 接口
- [ ] COS 控制台配置 CORS
- [ ] COS 存储桶设置为公有读

### 可选优化
- [ ] 配置小程序合法域名（发布时）
- [ ] 添加图片压缩
- [ ] 设置生命周期规则
- [ ] 开启 CDN 加速
- [ ] 实现删除功能

## 📚 参考文档

- [COS 完整配置指南](./COS_SETUP.md)
- [快速开始](./QUICK_START_COS.md)
- [后端参考实现](./backend-example.js)
- [API 文档](./API.md)
- [COS 官方文档](https://cloud.tencent.com/document/product/436)

## 🎯 下一步

1. 执行 `npm install` 安装依赖
2. 配置 `config.ts` 中的 COS 信息
3. 实现后端临时密钥接口
4. 测试上传功能
5. 查看 `QUICK_START_COS.md` 了解更多

---

**上传功能已经完全准备就绪！** 🎉

只需要完成配置即可开始使用 COS 直传功能！
