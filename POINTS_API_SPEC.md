# 积分记录API接口规范

## 接口概述

为了支持积分记录功能，需要在现有API基础上添加积分记录相关接口。

## 新增接口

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

### 积分消费记录
当用户生成AI写真时，系统应该：
1. 扣除用户积分
2. 创建一条 `type: "consume"` 的积分记录
3. 记录关联的任务信息、生成参数等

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
      "amount": -5,
      "description": "生成AI写真",
      "relatedTaskId": "task_001",
      "relatedImageUrl": "https://via.placeholder.com/400x600/8B7355/FFFFFF?text=AI+Photo",
      "themeType": "经典九图",
      "aspectRatio": "16:9",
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