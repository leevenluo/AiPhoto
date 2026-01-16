// profile.ts
import userAPI from '../../api/user'

Page({
  data: {
    statusBarHeight: 0,
    userPoints: 2,
    userAvatar: '',
    userNickname: ''
  },

  onLoad() {
    // 获取状态栏高度
    const systemInfo = wx.getSystemInfoSync()
    this.setData({
      statusBarHeight: systemInfo.statusBarHeight || 0
    })

    // 加载用户数据
    this.loadUserData()
  },

  onShow() {
    // 每次显示页面时刷新用户数据
    this.loadUserData()
  },

  /**
   * 加载用户数据
   */
  async loadUserData() {
    try {
      // 并行加载用户信息和积分
      await Promise.all([
        this.loadUserProfile(),
        this.loadUserPoints()
      ])
    } catch (error) {
      console.error('加载用户数据失败:', error)
    }
  },

  /**
   * 加载用户资料
   */
  loadUserProfile() {
    try {
      const cachedProfile = wx.getStorageSync('userProfile')
      if (cachedProfile) {
        this.setData({
          userAvatar: cachedProfile.avatar || '',
          userNickname: cachedProfile.nickname || ''
        })
        console.log('加载用户资料:', cachedProfile)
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
      // 失败时使用默认值
    }
  },

  /**
   * 查看我的作品
   */
  viewMyWorks() {
    wx.navigateTo({
      url: '/pages/works/works'
    })
  },

  /**
   * 查看积分记录
   */
  viewPointsHistory() {
    wx.navigateTo({
      url: '/pages/points/points'
    })
  },

  /**
   * 编辑个人资料
   */
  editProfile() {
    wx.showModal({
      title: '编辑资料',
      content: '是否要重新设置头像和昵称？',
      confirmText: '确定',
      cancelText: '取消',
      success: (res) => {
        if (res.confirm) {
          // 清除本地缓存，触发重新授权
          wx.removeStorageSync('userProfile')
          wx.removeStorageSync('token')
          
          wx.showToast({
            title: '请重新进入首页设置',
            icon: 'none',
            duration: 2000
          })
          
          // 跳转到首页重新授权
          setTimeout(() => {
            wx.reLaunch({
              url: '/pages/index/index'
            })
          }, 2000)
        }
      }
    })
  },

  /**
   * 下拉刷新
   */
  onPullDownRefresh() {
    this.loadUserData().finally(() => {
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
        // 当前就在个人中心，无需跳转
        break
      default:
        wx.showToast({
          title: `切换到${tab}`,
          icon: 'none'
        })
    }
  }
})