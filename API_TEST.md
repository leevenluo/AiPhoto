# API 接口测试指南

## 快速测试

### 在小程序中测试

1. **启用调试模式**
   
   确保 `miniprogram/config/config.ts` 中 `debug: true`

2. **长按 Logo 触发测试菜单**
   
   在首页长按 "Nano Banana" Logo 区域，会弹出测试菜单：
   - 测试获取积分
   - 测试获取作品列表
   - 完整流程测试

3. **查看控制台日志**
   
   打开微信开发者工具的控制台（Console），可以看到详细的请求和响应日志

## 接口调整说明

### getUserPoints 接口

**调整后的请求格式**：

```bash
curl -X GET http://localhost:3000/api/user/points \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**对应的代码实现**：

```typescript
// miniprogram/utils/request.ts
header: {
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${this.getToken()}`, // 使用 Bearer 格式
  ...header
}
```

**调用方式**：

```typescript
// miniprogram/api/user.ts
getUserPoints() {
  return request.get(API.getUserPoints) // GET /user/points
}
```

**完整请求 URL**：
```
https://30.22.180.19:3000/api/user/points
```

## 调试日志格式

当 `debug: true` 时，每次请求都会输出：

```javascript
=== API Request ===
URL: https://30.22.180.19:3000/api/user/points
Method: GET
Data: {}
Headers: {
  'Content-Type': 'application/json',
  'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIs...'
}

=== API Response ===
Status: 200
Data: {
  code: 0,
  message: "success",
  data: {
    points: 10
  }
}
```

## Token 管理

### 获取 Token

Token 在登录后会自动保存到本地缓存：

```typescript
// 登录
await userAPI.login()

// Token 会自动保存
wx.setStorageSync('token', result.data.token)
```

### 手动设置 Token（用于测试）

在控制台执行：

```javascript
wx.setStorageSync('token', 'your_test_token_here')
```

### 查看当前 Token

在控制台执行：

```javascript
console.log(wx.getStorageSync('token'))
```

## 测试工具函数

所有测试函数都在 `miniprogram/utils/test-api.ts` 中：

### 1. 测试获取积分

```typescript
import testAPI from '../../utils/test-api'

// 调用测试
await testAPI.testGetUserPoints()
```

**预期输出**：
```javascript
===== 测试获取用户积分 =====
=== API Request ===
URL: https://30.22.180.19:3000/api/user/points
Method: GET
...
=== API Response ===
✅ 成功: { code: 0, data: { points: 10 } }
积分数: 10
```

### 2. 测试获取作品列表

```typescript
await testAPI.testGetGallery()
```

### 3. 测试上传照片

```typescript
// 先选择图片
wx.chooseImage({
  success: async (res) => {
    await testAPI.testUploadPhoto(res.tempFilePaths[0])
  }
})
```

### 4. 完整流程测试

```typescript
await testAPI.testCompleteFlow()
```

这会依次测试：
1. 获取用户积分
2. 获取作品列表

## 常见问题

### 1. 请求失败：网络错误

**原因**：
- 服务器地址不可访问
- 本地网络环境限制

**解决**：
- 检查 `config.ts` 中的 `baseURL`
- 确保开发者工具允许 HTTP 请求（不校验合法域名）
- 在小程序后台配置服务器域名

### 2. 401 未授权

**原因**：
- Token 未设置或已过期

**解决**：
```typescript
// 先登录获取 Token
await userAPI.login()

// 或手动设置测试 Token
wx.setStorageSync('token', 'your_token')
```

### 3. 404 接口不存在

**原因**：
- API 路径拼接错误
- 后端接口未实现

**检查**：
```typescript
// 查看实际请求的 URL
console.log(config.baseURL + API.getUserPoints)
// 应该输出: https://30.22.180.19:3000/api/user/points
```

### 4. CORS 跨域错误

**原因**：
- 后端未配置 CORS
- 只在 H5 环境会遇到，小程序不受 CORS 限制

**解决**：
后端需要添加 CORS 响应头：
```javascript
Access-Control-Allow-Origin: *
Access-Control-Allow-Methods: GET, POST, PUT, DELETE
Access-Control-Allow-Headers: Content-Type, Authorization
```

## 配置项说明

### baseURL 配置

```typescript
// miniprogram/config/config.ts
export const config = {
  // ❌ 错误: 重复 /api
  baseURL: 'https://domain.com/api/api',
  
  // ✅ 正确: 只在 baseURL 中包含 /api
  baseURL: 'https://domain.com/api',
  
  // API 端点路径不需要 /api 前缀
  // /user/points 会自动拼接为 https://domain.com/api/user/points
}
```

### API 端点配置

```typescript
export const API = {
  // ❌ 错误
  getUserPoints: '/api/user/points',
  
  // ✅ 正确
  getUserPoints: '/user/points',
}
```

## 真实环境部署

### 1. 修改配置

```typescript
export const config = {
  baseURL: 'https://your-production-domain.com/api', // 改为生产环境地址
  debug: false, // 关闭调试日志
}
```

### 2. 配置服务器域名

在微信小程序后台 → 开发 → 开发管理 → 开发设置 → 服务器域名：

- **request 合法域名**: `https://your-production-domain.com`
- **uploadFile 合法域名**: `https://your-production-domain.com`
- **downloadFile 合法域名**: `https://cdn.your-domain.com`（如果使用 CDN）

### 3. 重新编译上传

关闭调试模式后重新编译上传代码审核。
