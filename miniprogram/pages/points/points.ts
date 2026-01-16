// points.ts - 积分记录页面
import userAPI, { PointsHistoryItem } from '../../api/user'

Page({
  data: {
    statusBarHeight: 0,
    userPoints: 0,
    userAvatar: '',
    isLoading: true,
    hasMore: true,
    currentPage: 1,
    pageSize: 20,
    pointsHistory: [] as PointsHistoryItem[],
    totalRecords: 0,
    // 统计信息
    totalEarned: 0, // 总获得积分
    totalConsumed: 0, // 总消费积分
  },

  onLoad() {
    // 获取状态栏高度
    const systemInfo = wx.getSystemInfoSync()
    this.setData({
      statusBarHeight: systemInfo.statusBarHeight || 0
    })

    // 加载数据
    this.loadData()
  },

  /**
   * 加载页面数据
   */
  async loadData() {
    try {
      this.setData({ isLoading: true })

      // 确保用户已登录
      const isLoggedIn = await this.ensureLoggedIn()
      if (!isLoggedIn) {
        this.setData({ isLoading: false })
        return
      }

      // 并行加载用户信息和积分记录
      await Promise.all([
        this.loadUserProfile(),
        this.loadUserPoints(),
        this.loadPointsHistory(1, true) // 重新加载
      ])

      console.log('积分记录页面数据加载成功')
    } catch (error) {
      console.error('数据加载失败:', error)
      wx.showToast({
        title: '数据加载失败',
        icon: 'none'
      })
    } finally {
      this.setData({ isLoading: false })
    }
  },

  /**
   * 确保用户已登录
   */
  async ensureLoggedIn() {
    try {
      const cachedProfile = wx.getStorageSync('userProfile')
      const hasProfile = !!(cachedProfile && cachedProfile.nickname && cachedProfile.avatar)

      if (!hasProfile) {
        console.log('用户未登录，无法查看积分记录')
        wx.showModal({
          title: '需要登录',
          content: '请先完成登录后查看积分记录',
          confirmText: '去登录',
          cancelText: '取消',
          success: (res) => {
            if (res.confirm) {
              wx.reLaunch({
                url: '/pages/index/index'
              })
            } else {
              wx.navigateBack()
            }
          }
        })
        return false
      }

      // 尝试登录
      await userAPI.login({
        nickname: cachedProfile.nickname,
        avatar: cachedProfile.avatar
      })
      
      return true
    } catch (error) {
      console.error('登录验证失败:', error)
      wx.showToast({
        title: '登录验证失败',
        icon: 'none'
      })
      return false
    }
  },

  /**
   * 加载用户资料
   */
  loadUserProfile() {
    try {
      const cachedProfile = wx.getStorageSync('userProfile')
      if (cachedProfile && cachedProfile.avatar) {
        this.setData({
          userAvatar: cachedProfile.avatar
        })
        console.log('加载用户头像:', cachedProfile.avatar)
      }
    } catch (error) {
      console.error('加载用户资料失败:', error)
    }
  },

  /**
   * 加载用户积分
   */
  async loadUserPoints() {
    try {
      const res = await userAPI.getUserPoints()
      this.setData({
        userPoints: res.data.points || 0
      })
    } catch (error) {
      console.error('加载积分失败:', error)
    }
  },

  /**
   * 加载积分记录
   */
  async loadPointsHistory(page = 1, reset = false) {
    try {
      const res = await userAPI.getPointsHistory(page, this.data.pageSize)
      const newHistory = res.data.list || []
      
      // 处理积分记录数据
      const processedHistory = newHistory.map((item: PointsHistoryItem) => ({
        ...item,
        createTime: this.formatDate(item.createTime),
        displayAmount: item.type === 'consume' ? `-${Math.abs(item.amount)}` : `+${item.amount}`,
        amountClass: item.type === 'consume' ? 'amount-consume' : 'amount-earn'
      }))

      let finalHistory
      if (reset) {
        // 重新加载，替换所有数据
        finalHistory = processedHistory
        this.setData({ currentPage: 1 })
      } else {
        // 加载更多，追加数据
        finalHistory = [...this.data.pointsHistory, ...processedHistory]
        this.setData({ currentPage: page })
      }

      // 计算统计信息
      const stats = this.calculateStats(finalHistory)

      this.setData({
        pointsHistory: finalHistory,
        totalRecords: res.data.total || finalHistory.length,
        hasMore: finalHistory.length < (res.data.total || finalHistory.length),
        ...stats
      })

      console.log('加载积分记录成功:', processedHistory.length, '条，总计:', res.data.total)
    } catch (error) {
      console.error('加载积分记录失败:', error)
      if (reset) {
        // 重新加载失败时显示空状态
        this.setData({
          pointsHistory: [],
          totalRecords: 0,
          hasMore: false,
          totalEarned: 0,
          totalConsumed: 0
        })
      }
    }
  },

  /**
   * 计算统计信息
   */
  calculateStats(history: any[]) {
    let totalEarned = 0
    let totalConsumed = 0

    history.forEach(item => {
      if (item.type === 'earn') {
        totalEarned += item.amount
      } else if (item.type === 'consume') {
        totalConsumed += Math.abs(item.amount)
      }
    })

    return { totalEarned, totalConsumed }
  },

  /**
   * 格式化日期
   */
  formatDate(dateStr: string) {
    const date = new Date(dateStr)
    const now = new Date()
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000)
    const itemDate = new Date(date.getFullYear(), date.getMonth(), date.getDate())

    if (itemDate.getTime() === today.getTime()) {
      return `今天 ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`
    } else if (itemDate.getTime() === yesterday.getTime()) {
      return `昨天 ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`
    } else {
      const month = (date.getMonth() + 1).toString().padStart(2, '0')
      const day = date.getDate().toString().padStart(2, '0')
      const hours = date.getHours().toString().padStart(2, '0')
      const minutes = date.getMinutes().toString().padStart(2, '0')
      return `${month}-${day} ${hours}:${minutes}`
    }
  },

  /**
   * 预览生成的图片
   */
  previewImage(e: any) {
    const imageUrl = e.currentTarget.dataset.url
    if (imageUrl) {
      wx.previewImage({
        current: imageUrl,
        urls: [imageUrl]
      })
    }
  },

  /**
   * 返回上一页
   */
  goBack() {
    wx.navigateBack()
  },

  /**
   * 下拉刷新
   */
  onPullDownRefresh() {
    this.loadPointsHistory(1, true).finally(() => {
      wx.stopPullDownRefresh()
    })
  },

  /**
   * 上拉加载更多
   */
  onReachBottom() {
    if (this.data.hasMore && !this.data.isLoading) {
      const nextPage = this.data.currentPage + 1
      this.loadPointsHistory(nextPage, false)
    }
  }
})