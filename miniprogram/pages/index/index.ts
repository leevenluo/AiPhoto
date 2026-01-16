// index.ts
// 获取应用实例
import galleryAPI from '../../api/gallery'
import userAPI from '../../api/user'
import photoAPI from '../../api/photo'
import { config } from '../../config/config'

Component({
  data: {
    statusBarHeight: 0,
    userPoints: 2, // 用户积分
    userAvatar: '', // 用户头像
    isDebug: config.debug, // 是否调试模式
    galleryImages: [
      // 示例数据，实际数据从后端获取
      // 'https://via.placeholder.com/400x600/8B7355/FFFFFF?text=Sample+1',
      // 'https://via.placeholder.com/400x600/4A90E2/FFFFFF?text=Sample+2',
      // 'https://via.placeholder.com/400x600/F5A623/FFFFFF?text=Sample+3',
      // 'https://via.placeholder.com/400x600/7ED321/FFFFFF?text=Sample+4',
    ],

    // 登录授权
    needAuth: false,
    isLoggingIn: false,
    
    // 临时资料（用户正在填写的）
    tempAvatar: '',
    tempNickname: '',
    canSubmit: false,
    
    // 头像上传状态
    isUploadingAvatar: false
  },

  lifetimes: {
    attached() {
      // 获取状态栏高度
      const systemInfo = wx.getSystemInfoSync()
      this.setData({
        statusBarHeight: systemInfo.statusBarHeight || 0
      })

      // 加载数据
      this.loadData()
      
      // 加载用户头像
      this.loadUserAvatar()
    }
  },

  methods: {
    /**
     * 加载用户头像
     */
    loadUserAvatar() {
      try {
        const cachedProfile = wx.getStorageSync('userProfile')
        if (cachedProfile && cachedProfile.avatar) {
          this.setData({
            userAvatar: cachedProfile.avatar
          })
          console.log('加载用户头像:', cachedProfile.avatar)
        }
      } catch (error) {
        console.error('加载用户头像失败:', error)
      }
    },

    /**
     * 加载页面数据
     */
    async loadData() {
      try {
        // 热点内容不需要登录，可以直接加载
        const loadHotspotPromise = this.loadGallery()
        
        const ok = await this.ensureLoggedIn()
        if (!ok) {
          // 未授权：只加载热点内容，不加载需要认证的数据
          await loadHotspotPromise
          return
        }

        // 已授权：并行加载用户积分和热点内容
        await Promise.all([
          this.loadUserPoints(),
          loadHotspotPromise
        ])

        console.log('数据加载成功')
      } catch (error) {
        console.error('数据加载失败:', error)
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
        return res
      } catch (error) {
        console.error('加载积分失败:', error)
        // 失败时使用默认值，不影响页面展示
        return null
      }
    },

    /**
     * 加载作品展厅（首页热点内容）
     */
    async loadGallery() {
      try {
        // 使用热点内容接口，不需要认证
        const res = await galleryAPI.getHotspotList(1, 4)
        const images = res.data.list.map((item: any) => item.imageUrl || item.thumbnailUrl)
        
        if (images.length > 0) {
          this.setData({
            galleryImages: images
          })
        }
        return res
      } catch (error) {
        console.error('加载热点内容失败:', error)
        // 失败时使用默认示例图片
        return null
      }
    },

    /**
     * 下拉刷新
     */
    onPullDownRefresh() {
      this.loadData().finally(() => {
        wx.stopPullDownRefresh()
      })
    },

    // 预览图片
    previewImage(e: any) {
      const src = e.currentTarget.dataset.src
      wx.previewImage({
        current: src,
        urls: this.data.galleryImages
      })
    },

    // 创建照片
    async createPhoto() {
      const ok = await this.ensureLoggedIn(true)
      if (!ok) return

      wx.navigateTo({
        url: '/pages/create/create'
      })
    },

    // 测试结果页面（仅调试模式）
    testResultPage() {
      if (!this.data.isDebug) return
      
      // 使用示例数据跳转到结果页面
      const testImageUrl = 'https://via.placeholder.com/400x600/8B7355/FFFFFF?text=AI+Generated'
      const testOriginalUrl = 'https://via.placeholder.com/400x600/4A90E2/FFFFFF?text=Original'
      
      wx.navigateTo({
        url: `/pages/result/result?taskId=test123&imageUrl=${encodeURIComponent(testImageUrl)}&originalUrl=${encodeURIComponent(testOriginalUrl)}`
      })
    },

    // 切换Tab
    async switchTab(e: any) {
      const tab = e.currentTarget.dataset.tab
      
      switch (tab) {
        case 'home':
          // 当前就在首页，无需跳转
          break
        case 'create': {
          const ok = await this.ensureLoggedIn(true)
          if (!ok) return
          // 跳转到魔法实验室（创建页面）
          wx.navigateTo({
            url: '/pages/create/create'
          })
          break
        }
        case 'profile':
          wx.navigateTo({
            url: '/pages/profile/profile'
          })
          break
        default:
          wx.showToast({
            title: `切换到${tab}`,
            icon: 'none'
          })
      }
    },

    /**
     * 确保已登录
     * - fromUserAction: 是否来自用户点击行为（暂未使用，保留以备后续扩展）
     */
    async ensureLoggedIn(fromUserAction = false) {
      if (this.data.isLoggingIn) return false

      const cachedProfile = wx.getStorageSync('userProfile')
      const hasProfile = !!(cachedProfile && cachedProfile.nickname && cachedProfile.avatar)

      // 首次进入：没有授权资料时，提示授权
      if (!hasProfile) {
        this.setData({ 
          needAuth: true,
          tempAvatar: '',
          tempNickname: '',
          canSubmit: false,
          isUploadingAvatar: false
        })
        
        // 延迟检查输入框默认值（给系统时间填充默认昵称）
        setTimeout(() => {
          this.checkInitialValues()
        }, 500)
        
        return false // 直接返回false，让用户在弹层中完成资料填写
      }

      // 有授权资料：尝试登录（可不依赖 token 是否存在，后端可刷新 token）
      try {
        this.setData({ isLoggingIn: true, needAuth: false })
        await userAPI.login({
          nickname: cachedProfile.nickname,
          avatar: cachedProfile.avatar
        })
        return true
      } catch (e) {
        console.error('登录失败:', e)
        wx.showToast({
          title: '登录失败，请稍后重试',
          icon: 'none'
        })
        return false
      } finally {
        this.setData({ isLoggingIn: false })
      }
    },

    /**
     * 授权登录：获取昵称/头像并登录
     * 注意：wx.getUserProfile 必须由用户点击触发
     */
    async onAuthorize() {
      try {
        this.setData({ isLoggingIn: true })

        const profileRes: any = await new Promise((resolve, reject) => {
          wx.getUserProfile({
            desc: '用于完善会员资料（昵称、头像）',
            success: resolve,
            fail: reject
          })
        })

        const userInfo = profileRes?.userInfo || {}
        const nickname = userInfo.nickName
        const avatar = userInfo.avatarUrl

        if (!nickname || !avatar) {
          wx.showToast({
            title: '未获取到用户信息',
            icon: 'none'
          })
          return false
        }

        // 缓存授权资料，避免下次重复弹窗
        wx.setStorageSync('userProfile', { nickname, avatar })

        // 登录并刷新页面数据
        await userAPI.login({ nickname, avatar })

        this.setData({ needAuth: false })
        // 授权成功后重新拉取需要认证的数据（热点内容已经加载过了）
        await this.loadUserPoints()

        return true
      } catch (e) {
        console.error('用户授权失败:', e)
        wx.showToast({
          title: '需要授权后才能使用',
          icon: 'none'
        })
        this.setData({ needAuth: true })
        return false
      } finally {
        this.setData({ isLoggingIn: false })
      }
    },

    /**
     * 选择头像
     */
    async onChooseAvatar(e: any) {
      const avatarUrl = e.detail.avatarUrl
      console.log('选择的头像:', avatarUrl)
      
      if (!avatarUrl) {
        wx.showToast({
          title: '头像选择失败',
          icon: 'none'
        })
        return
      }

      try {
        // 显示上传状态
        this.setData({
          isUploadingAvatar: true,
          tempAvatar: avatarUrl // 先显示本地头像
        })

        wx.showLoading({
          title: '准备上传...',
          mask: true
        })

        // 确保已经有token（先进行匿名登录）
        await this.ensureTokenForUpload()

        wx.showLoading({
          title: '上传头像中...',
          mask: true
        })

        // 上传头像到COS
        console.log('开始上传头像到COS:', avatarUrl)
        const cosUrl = await photoAPI.uploadPhotoToCOS(avatarUrl, (progress) => {
          console.log('头像上传进度:', progress + '%')
        })

        console.log('头像上传成功，COS URL:', cosUrl)

        // 更新为COS URL
        this.setData({
          tempAvatar: cosUrl,
          isUploadingAvatar: false
        })

        wx.hideLoading()
        wx.showToast({
          title: '头像上传成功',
          icon: 'success',
          duration: 1500
        })

        this.checkCanSubmit()

      } catch (error) {
        console.error('头像上传失败:', error)
        
        this.setData({
          isUploadingAvatar: false,
          tempAvatar: '' // 清空头像
        })

        wx.hideLoading()
        wx.showToast({
          title: '头像上传失败，请重试',
          icon: 'none',
          duration: 2000
        })

        this.checkCanSubmit()
      }
    },

    /**
     * 确保有token用于上传（进行匿名登录）
     */
    async ensureTokenForUpload() {
      const token = wx.getStorageSync('token')
      if (token) {
        console.log('已有token，可以直接上传')
        return
      }

      console.log('没有token，先进行匿名登录获取token')
      try {
        // 进行匿名登录（不传用户资料）
        await userAPI.login()
        console.log('匿名登录成功，获得token')
      } catch (error) {
        console.error('匿名登录失败:', error)
        throw new Error('获取上传权限失败')
      }
    },

    /**
     * 输入昵称
     */
    onNicknameInput(e: any) {
      const nickname = e.detail.value.trim()
      console.log('输入的昵称:', nickname, '长度:', nickname.length)
      
      this.setData({
        tempNickname: nickname
      })
      
      this.checkCanSubmit()
    },

    /**
     * 昵称输入框失去焦点
     */
    onNicknameBlur(e: any) {
      const nickname = e.detail.value ? e.detail.value.trim() : ''
      console.log('昵称失去焦点:', nickname, '长度:', nickname.length)
      
      // 如果事件中没有值，尝试通过选择器获取输入框实际值
      if (!nickname) {
        console.log('事件中无昵称值，尝试通过选择器获取')
        this.getNicknameFromInput()
      } else {
        // 更新昵称并检查提交条件
        this.setData({
          tempNickname: nickname
        })
        this.checkCanSubmit()
      }
    },

    /**
     * 昵称输入框获得焦点
     */
    onNicknameFocus(e: any) {
      const nickname = e.detail.value ? e.detail.value.trim() : ''
      console.log('昵称获得焦点:', nickname, '长度:', nickname.length)
      
      // 如果输入框有值但tempNickname为空，说明是系统填充的默认值
      if (nickname && !this.data.tempNickname) {
        console.log('检测到系统默认昵称，更新tempNickname')
        this.setData({
          tempNickname: nickname
        })
        this.checkCanSubmit()
      } else if (!nickname) {
        // 如果事件中没有值，延迟获取（给系统时间填充）
        setTimeout(() => {
          this.getNicknameFromInput()
        }, 100)
      }
    },

    /**
     * 昵称审核完成事件（当用户选择系统推荐昵称时触发）
     */
    onNicknameReview(e: any) {
      const nickname = e.detail.pass ? e.detail.nickname : ''
      console.log('昵称审核事件:', {
        pass: e.detail.pass,
        nickname: nickname,
        length: nickname ? nickname.length : 0
      })
      
      if (nickname) {
        this.setData({
          tempNickname: nickname
        })
        this.checkCanSubmit()
      }
    },

    /**
     * 检查是否可以提交
     */
    checkCanSubmit() {
      const { tempAvatar, tempNickname, isUploadingAvatar } = this.data
      const canSubmit = !!(tempAvatar && tempNickname && tempNickname.length >= 2 && !isUploadingAvatar)
      
      console.log('检查提交条件:', {
        tempAvatar: !!tempAvatar,
        tempNickname,
        nicknameLength: tempNickname ? tempNickname.length : 0,
        isUploadingAvatar,
        canSubmit
      })
      
      this.setData({ canSubmit })
    },

    /**
     * 提交个人资料并登录
     */
    async onSubmitProfile() {
      if (!this.data.canSubmit || this.data.isLoggingIn) return

      try {
        this.setData({ isLoggingIn: true })

        const { tempAvatar, tempNickname } = this.data

        wx.showLoading({
          title: '保存资料中...',
          mask: true
        })

        // 缓存用户资料
        wx.setStorageSync('userProfile', { 
          nickname: tempNickname, 
          avatar: tempAvatar 
        })

        // 重新登录并上传完整资料到后端（使用COS头像URL）
        await userAPI.login({ 
          nickname: tempNickname, 
          avatar: tempAvatar 
        })

        this.setData({ 
          needAuth: false,
          tempAvatar: '',
          tempNickname: '',
          canSubmit: false,
          isUploadingAvatar: false
        })

        wx.hideLoading()

        // 登录成功后重新拉取需要认证的数据（热点内容已经加载过了）
        await this.loadUserPoints()

        // 更新用户头像显示
        this.loadUserAvatar()

        wx.showToast({
          title: '设置成功',
          icon: 'success'
        })

        return true
      } catch (e) {
        console.error('提交资料失败:', e)
        wx.hideLoading()
        wx.showToast({
          title: '设置失败，请重试',
          icon: 'none'
        })
        return false
      } finally {
        this.setData({ isLoggingIn: false })
      }
    },

    /**
     * 检查输入框的初始值（处理系统默认填充的昵称）
     */
    checkInitialValues() {
      console.log('检查输入框初始值')
      this.getNicknameFromInput()
    },

    /**
     * 通过选择器获取昵称输入框的实际值
     */
    getNicknameFromInput() {
      console.log('通过选择器获取昵称输入框值')
      
      // 通过选择器获取输入框的当前值
      const query = wx.createSelectorQuery().in(this)
      query.select('.nickname-input').fields({
        properties: ['value']
      }).exec((res) => {
        console.log('选择器查询结果:', res)
        
        if (res && res[0] && res[0].value) {
          const nickname = res[0].value.trim()
          console.log('检测到输入框实际值:', nickname, '长度:', nickname.length)
          
          if (nickname) {
            // 强制更新昵称和界面显示
            this.setData({
              tempNickname: nickname
            })
            this.checkCanSubmit()
            
            console.log('已更新tempNickname为:', nickname)
          }
        } else {
          console.log('选择器未获取到输入框值')
        }
      })
    },

    noop() {}
  },
})

