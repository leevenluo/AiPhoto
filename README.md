# 儿童艺术照小程序

一款基于 AI 技术的儿童艺术照生成小程序，支持上传照片并通过 AI 生成各种风格的艺术照片。

## 项目结构

```
AiPhoto/
├── miniprogram/                # 小程序源码目录
│   ├── api/                    # API 接口封装
│   │   ├── photo.ts           # 照片相关接口
│   │   ├── user.ts            # 用户相关接口
│   │   └── gallery.ts         # 作品展厅接口
│   ├── config/                 # 配置文件
│   │   └── config.ts          # 全局配置
│   ├── utils/                  # 工具函数
│   │   ├── request.ts         # HTTP 请求封装
│   │   └── util.ts            # 通用工具函数
│   ├── pages/                  # 页面
│   │   ├── index/             # 首页
│   │   └── create/            # 创作页
│   ├── app.ts                  # 小程序入口
│   ├── app.json               # 小程序配置
│   └── app.scss               # 全局样式
├── API.md                      # 后端 API 接口文档
└── README.md                   # 项目说明
```

## 功能特性

### ✅ 已实现功能

1. **首页**
   - 品牌展示（Logo + 名称）
   - 用户积分显示
   - 主宣传横幅
   - 作品展厅（2列网格）
   - 图片预览功能
   - 下拉刷新

2. **创作页**
   - 照片上传（相册/拍照）
   - 提示词输入（多行文本）
   - 生成按钮（动态激活状态）
   - 与后端 API 交互
   - 进度显示和轮询

3. **API 交互框架**
   - 完整的 HTTP 请求封装
   - 统一的错误处理
   - Token 管理
   - 文件上传支持
   - 轮询机制

## 快速开始

### 1. 配置后端地址

修改 `miniprogram/config/config.ts`：

```typescript
export const config = {
  baseURL: 'https://your-domain.com/api', // 替换为实际服务器地址
  timeout: 30000,
  apiVersion: 'v1',
  debug: true,
}
```

### 2. 安装依赖

```bash
# 如果有 npm 依赖
npm install
```

### 3. 导入项目

1. 打开微信开发者工具
2. 选择"导入项目"
3. 选择项目目录：`/Users/leeven/Desktop/WeChatProjects/AiPhoto`
4. 填写 AppID（已配置：wxd6bf87039e3301ff）

### 4. 编译运行

点击"编译"按钮即可在模拟器中预览

## API 接口说明

完整的后端 API 接口文档请查看 [API.md](./API.md)

### 核心接口

1. **用户登录**: `POST /user/login`
2. **上传照片**: `POST /photo/upload`
3. **生成照片**: `POST /photo/generate`
4. **查询状态**: `GET /photo/status`
5. **获取作品**: `GET /gallery/list`

### 请求示例

```typescript
import photoAPI from './api/photo'

// 上传照片
const uploadRes = await photoAPI.uploadPhoto(filePath)

// 生成魔法照片
const generateRes = await photoAPI.generatePhoto({
  photoUrl: uploadRes.data.url,
  prompt: '宇宙星际者古风...'
})

// 轮询查询状态
const result = await photoAPI.pollGenerateStatus(
  taskId,
  (status, progress) => {
    console.log('进度:', progress)
  }
)
```

## 代码架构

### HTTP 请求封装

`utils/request.ts` 提供了完整的 HTTP 请求封装：

- ✅ 统一的请求拦截
- ✅ 统一的响应处理
- ✅ 统一的错误处理
- ✅ Token 自动携带
- ✅ 加载提示管理
- ✅ 文件上传支持

### API 模块化

所有 API 接口按业务模块分类：

- `api/photo.ts` - 照片生成相关
- `api/user.ts` - 用户相关
- `api/gallery.ts` - 作品展厅相关

### 状态轮询

`api/photo.ts` 提供了智能轮询机制：

```typescript
await photoAPI.pollGenerateStatus(
  taskId,
  (status, progress) => {
    // 进度回调
  },
  60,   // 最大重试次数
  2000  // 轮询间隔(ms)
)
```

## 页面功能详解

### 首页 (pages/index)

**功能**:
- 展示品牌信息和用户积分
- 显示作品展厅（默认4张）
- 支持下拉刷新
- 点击"立即创作"跳转创作页

**数据加载**:
```typescript
// 页面加载时自动请求
- getUserPoints() // 获取用户积分
- getGalleryList() // 获取作品列表
```

### 创作页 (pages/create)

**功能**:
- 选择照片（相册/拍照）
- 输入创作描述
- 上传照片到服务器
- 调用 AI 生成接口
- 轮询查询生成状态
- 显示生成进度

**交互流程**:
1. 用户选择照片
2. 输入提示词
3. 点击"开始生成"
4. 上传照片 → 调用生成接口 → 轮询状态
5. 生成完成后跳转结果页

## 配置项说明

### config.ts

```typescript
export const config = {
  baseURL: 'https://your-domain.com/api',  // API 基础地址
  timeout: 30000,                           // 请求超时时间(ms)
  apiVersion: 'v1',                         // API 版本
  debug: true,                              // 调试模式
}
```

### 小程序配置 (app.json)

```json
{
  "pages": [
    "pages/index/index",   // 首页
    "pages/create/create"  // 创作页
  ],
  "window": {
    "navigationStyle": "custom"  // 自定义导航栏
  }
}
```

## 注意事项

### 1. 服务器域名配置

在微信小程序后台配置服务器域名：
- **request 合法域名**: `https://your-domain.com`
- **uploadFile 合法域名**: `https://your-domain.com`
- **downloadFile 合法域名**: `https://cdn.your-domain.com`

### 2. 图片上传限制

- 支持格式：jpg, jpeg, png
- 文件大小：最大 10MB
- 建议尺寸：1024x1024 以内

### 3. 生成超时处理

- 默认最多轮询 60 次（约 2 分钟）
- 超时后提示用户稍后查看
- 可在 `api/photo.ts` 中调整参数

### 4. Token 管理

Token 存储在本地缓存中：
```typescript
// 保存 token
wx.setStorageSync('token', token)

// 获取 token
const token = wx.getStorageSync('token')
```

## 开发建议

### 调试模式

在 `config.ts` 中设置 `debug: true` 可以查看详细日志：
```typescript
export const config = {
  debug: true,  // 开启调试日志
}
```

### Mock 数据

在后端接口未就绪时，可以在 API 文件中返回 Mock 数据：

```typescript
// api/photo.ts
async uploadPhoto(filePath: string) {
  // Mock 数据
  if (config.debug) {
    return Promise.resolve({
      code: 0,
      message: 'success',
      data: { url: 'https://mock.com/photo.jpg' }
    })
  }
  
  // 实际请求
  return request.upload(API.uploadPhoto, filePath)
}
```

## 技术栈

- **小程序框架**: 微信原生小程序
- **开发语言**: TypeScript
- **样式语言**: SCSS
- **构建工具**: 微信开发者工具
- **UI 组件**: 原生组件

## 后续优化

- [ ] 添加结果页面
- [ ] 实现作品详情页
- [ ] 添加用户中心页
- [ ] 实现多风格选择
- [ ] 添加历史记录
- [ ] 实现分享功能
- [ ] 添加收藏功能

## 联系方式

如有问题，请联系开发团队。
