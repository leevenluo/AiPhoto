// works.ts
import userAPI from '../../api/user'
import galleryAPI from '../../api/gallery'

Page({
  data: {
    statusBarHeight: 0,
    userPoints: 2,
    userAvatar: '',
    isLoading: true,
    totalWorks: 0,
    recentWorks: 0,
    myWorks: [
      // 示例数据，实际应该从后端获取用户的作品
    ],
    // 用于图片预览的URL数组
    previewUrls: []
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

  onShow() {
    // 每次显示页面时刷新数据
    this.loadUserProfile()
  },

  /**
   * 加载页面数据
   */
  async loadData() {
    try {
      this.setData({ isLoading: true })

      // 确保用户已登录（个人作品需要认证）
      const isLoggedIn = await this.ensureLoggedIn()
      if (!isLoggedIn) {
        // 未登录时显示空状态
        this.setData({
          myWorks: [],
          previewUrls: [],
          totalWorks: 0,
          recentWorks: 0,
          isLoading: false
        })
        return
      }

      // 并行加载用户信息和作品数据
      await Promise.all([
        this.loadUserProfile(),
        this.loadUserPoints(),
        this.loadMyWorks()
      ])

      console.log('我的作品页面数据加载成功')
    } catch (error) {
      console.error('数据加载失败:', error)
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
        console.log('用户未登录，无法加载个人作品')
        wx.showToast({
          title: '请先完成登录',
          icon: 'none'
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
        userPoints: res.data.points || 2
      })
    } catch (error) {
      console.error('加载积分失败:', error)
    }
  },

  /**
   * 加载我的作品
   */
  async loadMyWorks() {
    try {
      // 使用个人作品接口
      const res = await galleryAPI.getMyWorks(1, 20)
      const works = res.data.list || []
      
      // 处理作品数据，添加时间格式化
      const processedWorks = works.map((item: any, index: number) => ({
        id: item.id || `work_${index}`,
        imageUrl: item.imageUrl,
        thumbnailUrl: item.thumbnailUrl,
        createTime: this.formatDate(item.createTime || new Date()),
        originalUrl: item.originalUrl || '',
        themeType: item.themeType || '',
        aspectRatio: item.aspectRatio || '16:9',
        imageSize: item.imageSize || '4K'
      }))

      // 提取预览URL数组
      const previewUrls = processedWorks.map((item: any) => item.imageUrl)

      this.setData({
        myWorks: processedWorks,
        previewUrls: previewUrls,
        totalWorks: res.data.total || processedWorks.length,
        recentWorks: Math.min(processedWorks.length, 3) // 假设最近3个是本月新增
      })

      console.log('加载我的作品成功:', processedWorks.length, '张，总计:', res.data.total)
    } catch (error) {
      console.error('加载我的作品失败:', error)
      // 失败时显示空状态
      this.setData({
        myWorks: [],
        previewUrls: [],
        totalWorks: 0,
        recentWorks: 0
      })
    }
  },

  /**
   * 格式化日期
   */
  formatDate(date: string | Date) {
    const d = new Date(date)
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    return `${month}-${day}`
  },

  /**
   * 图片加载完成
   */
  onImageLoad(e: any) {
    console.log('图片加载成功')
  },

  /**
   * 图片加载失败
   */
  onImageError(e: any) {
    console.error('图片加载失败:', e)
  },

  /**
   * 预览图片
   */
  previewImage(e: any) {
    const index = e.currentTarget.dataset.index
    const src = e.currentTarget.dataset.src
    
    wx.previewImage({
      current: src,
      urls: this.data.previewUrls
    })
  },

  /**
   * 返回上一页
   */
  goBack() {
    wx.navigateBack()
  },

  /**
   * 前往创作页面
   */
  goToCreate() {
    wx.navigateTo({
      url: '/pages/create/create'
    })
  },

  /**
   * 下拉刷新
   */
  onPullDownRefresh() {
    this.loadData().finally(() => {
      wx.stopPullDownRefresh()
    })
  },

  /**
   * 切换Tab
   */
  switchTab(e: any) {
    const tab = e.currentTarget.dataset.tab
    
    switch (tab) {
      case 'home':
        wx.reLaunch({
          url: '/pages/index/index'
        })
        break
      case 'create':
        wx.navigateTo({
          url: '/pages/create/create'
        })
        break
      case 'profile':
        wx.navigateBack()
        break
      default:
        wx.showToast({
          title: `切换到${tab}`,
          icon: 'none'
        })
    }
  }
})