# 后端 API 接口文档

## 基础信息

- **Base URL**: `https://your-domain.com/api`
- **请求头**:
  - `Content-Type: application/json`
  - `Authorization: Bearer <token>`

## 响应格式

所有接口统一返回格式：

```json
{
  "code": 0,           // 0或200表示成功，其他表示失败
  "message": "success", // 提示信息
  "data": {}           // 响应数据
}
```

## 用户相关接口

### 1. 用户登录

**接口**: `POST /user/login`

**描述**: 微信小程序用户登录，通过微信登录凭证获取用户信息和访问令牌

**请求参数**:
```json
{
  "code": "wx_login_code",        // 必需：微信小程序 wx.login() 获取的登录凭证
  "nickname": "用户昵称",          // 可选：用户昵称
  "avatar": "https://..."         // 可选：用户头像URL
}
```

**响应数据**:
```json
{
  "code": 0,
  "message": "success",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIs...",  // JWT访问令牌，7天有效期
    "userInfo": {
      "id": "user_123",                   // 用户唯一ID
      "nickname": "用户昵称",              // 用户昵称（来自请求参数或默认生成）
      "avatar": "https://...",            // 用户头像URL（来自请求参数或默认头像）
      "points": 10                        // 用户积分
    }
  }
}
```

**错误响应**:
```json
{
  "code": 400,
  "message": "微信登录失败: invalid code",
  "data": null
}
```

**说明**:
- 新用户首次登录会自动创建账户并赠送10积分
- 如果提供了 `nickname` 和 `avatar`，会使用这些真实信息
- 老用户登录时会更新头像和昵称（如果有变化）
- 返回的token需要在后续API调用中携带
- 开发环境下微信API调用失败会自动降级到模拟模式
- 服务器会在日志中打印openid、nickname和avatar信息

### 2. 获取用户积分

**接口**: `GET /user/points`

**响应数据**:
```json
{
  "code": 0,
  "message": "success",
  "data": {
    "points": 10
  }
}
```

## 照片生成相关接口

### 3. 上传照片

**接口**: `POST /photo/upload`

**请求方式**: `multipart/form-data`

**请求参数**:
- `file`: 图片文件
- `type`: 图片类型（portrait）

**响应数据**:
```json
{
  "code": 0,
  "message": "success",
  "data": {
    "url": "https://cdn.example.com/photos/abc123.jpg",
    "fileId": "file_abc123"
  }
}
```

### 4. 生成魔法照片

**接口**: `POST /photo/generate`

**请求参数**:
```json
{
  "photoUrl": "https://cdn.example.com/photos/abc123.jpg",
  "themeType": "经典九图",     // 必填，主题类型
  "aspectRatio": "16:9",      // 可选，宽高比，支持: 1:1, 4:3, 3:4, 16:9, 9:16，默认16:9
  "imageSize": "4K"           // 可选，图片尺寸，支持: HD, 4K, 8K，默认4K
}
```

**参数说明**:
- `photoUrl`: 必填，原始照片URL
- `themeType`: 必填，主题类型，系统会根据主题自动生成对应的AI提示词
  - `经典九图`: 生成3x3照片网格，包含9种不同姿势和表情的专业照片
- `aspectRatio`: 可选，图片宽高比
  - `1:1`: 正方形，适合头像、社交媒体
  - `4:3`: 传统照片比例
  - `3:4`: 竖版照片比例
  - `16:9`: 宽屏比例，适合横屏展示
  - `9:16`: 竖屏比例，适合手机壁纸
- `imageSize`: 可选，图片分辨率
  - `HD`: 高清分辨率
  - `4K`: 超高清分辨率（默认）
  - `8K`: 极高清分辨率

**响应数据**:
```json
{
  "code": 0,
  "message": "success",
  "data": {
    "taskId": "task_xyz789",
    "status": "pending",
    "estimatedTime": 30,    // 预计生成时间（秒）
    "aspectRatio": "16:9",  // 使用的宽高比
    "imageSize": "4K"       // 使用的图片尺寸
  }
}
```

**错误响应示例**:
```json
{
  "code": 400,
  "message": "缺少必要参数",
  "data": null
}
```

```json
{
  "code": 400,
  "message": "不支持的主题类型",
  "data": null
}
```

### 5. 查询生成状态

**接口**: `GET /photo/status`

**请求参数**:
- `taskId`: 任务ID

**响应数据**:

**生成中**:
```json
{
  "code": 0,
  "message": "success",
  "data": {
    "taskId": "task_xyz789",
    "status": "processing",  // pending/processing/completed/failed
    "progress": 65,          // 进度百分比（0-100）
    "themeType": "经典九图",  // 主题类型
    "aspectRatio": "16:9",   // 宽高比
    "imageSize": "4K"        // 图片尺寸
  }
}
```

**生成完成**:
```json
{
  "code": 0,
  "message": "success",
  "data": {
    "taskId": "task_xyz789",
    "status": "completed",
    "progress": 100,
    "themeType": "经典九图",  // 主题类型
    "aspectRatio": "16:9",
    "imageSize": "4K",
    "resultUrl": "https://cdn.example.com/results/result_abc123.jpg",
    "thumbnailUrl": "https://cdn.example.com/results/thumb_abc123.jpg"
  }
}
```

**生成失败**:
```json
{
  "code": 0,
  "message": "success",
  "data": {
    "taskId": "task_xyz789",
    "status": "failed",
    "message": "生成失败原因描述"
  }
}
```

### 6. 获取生成结果

**接口**: `GET /photo/result`

**请求参数**:
- `taskId`: 任务ID

**响应数据**:
```json
{
  "code": 0,
  "message": "success",
  "data": {
    "taskId": "task_xyz789",
    "resultUrl": "https://cdn.example.com/results/result_abc123.jpg",
    "thumbnailUrl": "https://cdn.example.com/results/thumb_abc123.jpg",
    "themeType": "经典九图",   // 主题类型
    "aspectRatio": "16:9",    // 生成时使用的宽高比
    "imageSize": "4K",        // 生成时使用的图片尺寸
    "createTime": "2024-01-01 12:00:00"
  }
}
```

## 作品展厅相关接口

### 7. 获取首页热点内容列表

**接口**: `GET /gallery/hotspot`

**描述**: 获取首页展示的热点内容列表（不需要认证）

**请求参数**:
- `page`: 页码（默认1）
- `pageSize`: 每页数量（默认10）

**响应数据**:
```json
{
  "code": 0,
  "message": "success",
  "data": {
    "list": [
      {
        "id": "hotspot_001",
        "imageUrl": "https://cdn.example.com/hotspot/001.png",
        "thumbnailUrl": "https://cdn.example.com/hotspot/thumb_001.jpg",
        "description": "热点作品 1 - 精选推荐",
        "themeType": "经典九图",
        "aspectRatio": "16:9",
        "imageSize": "4K",
        "createTime": "2024-01-01 12:00:00",
        "isHotspot": true,
        "viewCount": 856,
        "likeCount": 42
      }
    ],
    "total": 4,
    "page": 1,
    "pageSize": 10
  }
}
```

### 8. 获取热点内容详情

**接口**: `GET /gallery/hotspot/detail`

**描述**: 获取热点内容详情（不需要认证）

**请求参数**:
- `id`: 热点内容ID

**响应数据**:
```json
{
  "code": 0,
  "message": "success",
  "data": {
    "id": "hotspot_001",
    "imageUrl": "https://cdn.example.com/hotspot/001.png",
    "thumbnailUrl": "https://cdn.example.com/hotspot/thumb_001.jpg",
    "originalUrl": "https://cdn.example.com/hotspot/original_001.jpg",
    "description": "热点作品 1 - 精选推荐",
    "themeType": "经典九图",
    "aspectRatio": "16:9",
    "imageSize": "4K",
    "createTime": "2024-01-01 12:00:00",
    "isHotspot": true,
    "viewCount": 856,
    "likeCount": 42
  }
}
```

### 9. 获取我的作品列表（个人中心）

**接口**: `GET /gallery/my-works`

**描述**: 获取当前用户的作品列表（需要认证）

**请求参数**:
- `page`: 页码（默认1）
- `pageSize`: 每页数量（默认10）

**响应数据**:
```json
{
  "code": 0,
  "message": "success",
  "data": {
    "list": [
      {
        "id": "photo_abc123",
        "imageUrl": "https://cdn.example.com/generated/result_abc123.png",
        "thumbnailUrl": "https://cdn.example.com/generated/thumb_abc123.jpg",
        "originalUrl": "https://cdn.example.com/photos/original_abc123.jpg",
        "themeType": "经典九图",     // 主题类型
        "aspectRatio": "16:9",
        "imageSize": "4K",
        "createTime": "2024-01-01 12:00:00",
        "userId": "user_123",
        "taskId": "task_xyz789"
      }
    ],
    "total": 15,
    "page": 1,
    "pageSize": 10
  }
}
```

### 10. 获取我的作品详情

**接口**: `GET /gallery/my-works/detail`

**描述**: 获取当前用户的作品详情（需要认证）

**请求参数**:
- `id`: 作品ID

**响应数据**:
```json
{
  "code": 0,
  "message": "success",
  "data": {
    "id": "photo_abc123",
    "imageUrl": "https://cdn.example.com/generated/result_abc123.png",
    "thumbnailUrl": "https://cdn.example.com/generated/thumb_abc123.jpg",
    "originalUrl": "https://cdn.example.com/photos/original_abc123.jpg",
    "themeType": "经典九图",       // 主题类型
    "aspectRatio": "16:9",
    "imageSize": "4K",
    "createTime": "2024-01-01 12:00:00",
    "userId": "user_123",
    "taskId": "task_xyz789"
  }
}
```

### 11. 获取作品列表（兼容性接口）

**接口**: `GET /gallery/list`

**描述**: 获取作品列表（保留原有接口，用于兼容性，需要认证）

**请求参数**:
- `page`: 页码（默认1）
- `pageSize`: 每页数量（默认10）

**响应数据**:
```json
{
  "code": 0,
  "message": "success",
  "data": {
    "list": [
      {
        "id": "photo_001",
        "imageUrl": "https://cdn.example.com/results/result_001.jpg",
        "thumbnailUrl": "https://cdn.example.com/results/thumb_001.jpg",
        "themeType": "经典九图",
        "createTime": "2024-01-01 12:00:00"
      }
    ],
    "total": 100,
    "page": 1,
    "pageSize": 10
  }
}
```

### 12. 获取作品详情（兼容性接口）

**接口**: `GET /gallery/detail`

**描述**: 获取作品详情（保留原有接口，用于兼容性，需要认证）

**请求参数**:
- `id`: 作品ID

**响应数据**:
```json
{
  "code": 0,
  "message": "success",
  "data": {
    "id": "photo_001",
    "imageUrl": "https://cdn.example.com/results/result_001.jpg",
    "thumbnailUrl": "https://cdn.example.com/results/thumb_001.jpg",
    "originalUrl": "https://cdn.example.com/photos/original_001.jpg",
    "themeType": "经典九图",
    "createTime": "2024-01-01 12:00:00",
    "userId": "user_123"
  }
}
```

## 错误码说明

| 错误码 | 说明 |
|-------|------|
| 0/200 | 成功 |
| 400   | 请求参数错误 |
| 401   | 未授权，需要登录 |
| 403   | 无权限访问 |
| 404   | 资源不存在 |
| 500   | 服务器内部错误 |
| 1001  | 积分不足 |
| 1002  | 文件格式不支持 |
| 1003  | 文件大小超限 |
| 2001  | 生成任务不存在 |
| 2002  | 生成任务已过期 |

## 注意事项

1. **接口认证**：
   - 热点内容接口（`/gallery/hotspot`）不需要认证，可直接访问
   - 个人作品接口（`/gallery/my-works`）需要在请求头中携带 `Authorization` token
   - 其他接口都需要认证（除登录接口外）

2. **作品展示架构**：
   - **首页热点内容**：系统初始化的精选作品，通过 `/gallery/hotspot` 接口获取
   - **个人中心作品**：用户生成的个人作品，通过 `/gallery/my-works` 接口获取
   - **兼容性接口**：保留原有 `/gallery/list` 和 `/gallery/detail` 接口用于向后兼容

3. **图片上传限制**：
   - 支持格式：jpg, jpeg, png
   - 文件大小：最大 10MB
   - 图片尺寸：建议 1024x1024 以内

4. **生成状态轮询建议**：
   - 轮询间隔：2-3秒
   - 最大轮询次数：60次（约2分钟）
   - 超时后提示用户稍后查看结果

5. **响应时间**：
   - 普通接口：< 1秒
   - 上传接口：根据文件大小，一般 < 5秒
   - 生成接口：异步处理，立即返回任务ID
   - 状态查询：< 500ms

6. **数据存储说明**：
   - 用户生成的图片会自动添加到个人作品中，不会出现在首页热点内容
   - 热点内容由系统管理员维护，展示精选推荐作品
   - 个人作品支持按时间倒序排列，最新生成的作品排在前面


### 获取积分记录

**接口**: `GET /user/points/history`

**描述**: 获取用户的积分使用和获得记录（需要认证）

**请求参数**:
- `page`: 页码（默认1）
- `pageSize`: 每页数量（默认20）

**响应数据**:
```json
{
  "code": 0,
  "message": "success",
  "data": {
    "list": [
      {
        "id": "record_001",
        "type": "consume",
        "amount": -5,
        "description": "生成AI写真",
        "relatedTaskId": "task_xyz789",
        "relatedImageUrl": "https://cdn.example.com/results/result_abc123.jpg",
        "themeType": "经典九图",
        "aspectRatio": "16:9",
        "imageSize": "4K",
        "createTime": "2024-01-01 14:30:00"
      },
      {
        "id": "record_002",
        "type": "earn",
        "amount": 10,
        "description": "新用户注册奖励",
        "createTime": "2024-01-01 12:00:00"
      }
    ],
    "total": 25,
    "page": 1,
    "pageSize": 20
  }
}
```

**字段说明**:
- `type`: 记录类型
  - `consume`: 积分消费
  - `earn`: 积分获得
- `amount`: 积分数量（消费为负数，获得为正数）
- `description`: 记录描述
- `relatedTaskId`: 关联的生成任务ID（仅消费记录）
- `relatedImageUrl`: 关联的生成图片URL（仅消费记录）
- `themeType`: 主题类型（仅消费记录，如"经典九图"、"证件照"、"艺术写真"等）
- `aspectRatio`: 图片宽高比（仅消费记录）
- `imageSize`: 图片尺寸（仅消费记录）
- `createTime`: 记录创建时间

## 业务逻辑说明

### 主题类型系统
系统采用主题类型驱动的生成方式：
1. 用户选择主题类型（如"经典九图"）
2. 系统根据主题类型自动映射对应的AI提示词
3. 生成过程中使用专业的英文提示词确保效果
4. 对外展示使用友好的中文主题名称

**当前支持的主题类型**：
- `经典九图`: 生成3x3照片网格，包含9种不同姿势和表情的专业照片

### 积分消费记录
当用户生成AI写真时，系统应该：
1. 扣除用户积分
2. 创建一条 `type: "consume"` 的积分记录
3. 记录关联的任务信息、生成参数、主题类型等

### 积分获得记录
当用户获得积分时（如注册奖励、活动奖励等），系统应该：
1. 增加用户积分
2. 创建一条 `type: "earn"` 的积分记录
3. 记录获得原因

### 数据存储建议
- 积分记录应该按时间倒序排列（最新的在前）
- 支持分页查询以提高性能
- 建议保留所有历史记录，不要删除

## 前端实现说明

前端已实现：
- 积分记录页面 (`/pages/points/points`)
- 积分统计（总获得、总消费、当前余额）
- 记录列表展示（包含图片预览）
- 下拉刷新和上拉加载更多
- 时间格式化显示（今天、昨天、具体日期）

## 测试数据示例

可以使用以下测试数据来验证功能：

```json
{
  "list": [
    {
      "id": "record_001",
      "type": "consume",
      "amount": -1,
      "description": "生成AI写真",
      "relatedTaskId": "task_001",
      "relatedImageUrl": "https://via.placeholder.com/400x600/8B7355/FFFFFF?text=AI+Photo",
      "themeType": "经典九图",
      "aspectRatio": "1:1",
      "imageSize": "4K",
      "createTime": "2024-01-13 14:30:00"
    },
    {
      "id": "record_002",
      "type": "earn",
      "amount": 10,
      "description": "新用户注册奖励",
      "createTime": "2024-01-13 12:00:00"
    }
  ],
  "total": 2,
  "page": 1,
  "pageSize": 20
}
```