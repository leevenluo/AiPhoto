// result.ts
import userAPI from '../../api/user'

Page({
  data: {
    statusBarHeight: 0,
    taskId: '',
    imageUrl: '',
    originalImageUrl: '',
    showOriginalImage: false,
    userPoints: 2,
    userAvatar: '', // 用户头像
    isImageLoaded: false,
    // 图片缩放相关数据
    scale: 1,
    translateX: 0,
    translateY: 0,
    lastTouchDistance: 0,
    lastTouchX: 0,
    lastTouchY: 0,
    isScaling: false
  },

  onLoad(options: any) {
    console.log('结果页面参数:', options)
    
    // 获取状态栏高度
    const systemInfo = wx.getSystemInfoSync()
    this.setData({
      statusBarHeight: systemInfo.statusBarHeight || 0
    })

    // 获取页面参数
    if (options.taskId) {
      console.log('设置taskId:', options.taskId)
      this.setData({
        taskId: options.taskId
      })
    }
    
    if (options.imageUrl) {
      const imageUrl = decodeURIComponent(options.imageUrl)
      console.log('解码后的图片URL:', imageUrl)
      
      // 验证URL是否有效
      if (imageUrl && imageUrl !== 'undefined' && imageUrl !== 'null' && imageUrl.trim() !== '') {
        this.setData({
          imageUrl: imageUrl
        })
        console.log('图片URL设置成功:', imageUrl)
      } else {
        console.error('图片URL无效:', imageUrl)
        wx.showToast({
          title: '图片链接无效',
          icon: 'none'
        })
      }
    } else {
      console.error('未收到图片URL参数')
      wx.showToast({
        title: '未收到图片参数',
        icon: 'none'
      })
    }

    if (options.originalUrl) {
      const originalUrl = decodeURIComponent(options.originalUrl)
      console.log('解码后的原图URL:', originalUrl)
      
      if (originalUrl && originalUrl !== 'undefined' && originalUrl !== 'null' && originalUrl.trim() !== '') {
        this.setData({
          originalImageUrl: originalUrl
        })
        console.log('原图URL设置成功:', originalUrl)
      }
    }

    // 输出当前数据状态
    console.log('页面数据状态:', {
      taskId: this.data.taskId,
      imageUrl: this.data.imageUrl,
      originalImageUrl: this.data.originalImageUrl
    })

    // 加载用户积分
    this.loadUserPoints()
    
    // 加载用户头像
    this.loadUserAvatar()
  },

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
      // 使用默认值
    }
  },

  /**
   * 图片加载完成
   */
  onImageLoad() {
    console.log('图片加载成功')
    this.setData({
      isImageLoaded: true
    })
  },

  /**
   * 图片加载失败
   */
  onImageError(e: any) {
    console.error('图片加载失败:', e)
    console.error('当前图片URL:', this.data.imageUrl)
    wx.showToast({
      title: '图片加载失败',
      icon: 'none'
    })
  },

  /**
   * 显示原图（长按开始）
   */
  showOriginal() {
    if (this.data.originalImageUrl) {
      this.setData({
        showOriginalImage: true
      })
      
      // 触觉反馈
      wx.vibrateShort({
        type: 'light'
      })
    }
  },

  /**
   * 隐藏原图（长按结束）
   */
  hideOriginal() {
    this.setData({
      showOriginalImage: false
    })
  },

  /**
   * 计算两点间距离
   */
  getDistance(touch1: any, touch2: any) {
    const dx = touch1.clientX - touch2.clientX
    const dy = touch1.clientY - touch2.clientY
    return Math.sqrt(dx * dx + dy * dy)
  },

  /**
   * 获取两点中心坐标
   */
  getCenter(touch1: any, touch2: any) {
    return {
      x: (touch1.clientX + touch2.clientX) / 2,
      y: (touch1.clientY + touch2.clientY) / 2
    }
  },

  /**
   * 触摸开始事件
   */
  onTouchStart(e: any) {
    const touches = e.touches
    
    if (touches.length === 1) {
      // 单指触摸，记录初始位置
      this.setData({
        lastTouchX: touches[0].clientX,
        lastTouchY: touches[0].clientY,
        isScaling: false
      })
    } else if (touches.length === 2) {
      // 双指触摸，记录初始距离
      const distance = this.getDistance(touches[0], touches[1])
      this.setData({
        lastTouchDistance: distance,
        isScaling: true
      })
    }
  },

  /**
   * 触摸移动事件
   */
  onTouchMove(e: any) {
    const touches = e.touches
    
    if (touches.length === 1 && !this.data.isScaling && this.data.scale > 1.1) {
      // 单指拖拽（仅在放大状态下，给一个小的缓冲值1.1）
      const deltaX = touches[0].clientX - this.data.lastTouchX
      const deltaY = touches[0].clientY - this.data.lastTouchY
      
      let newTranslateX = this.data.translateX + deltaX
      let newTranslateY = this.data.translateY + deltaY
      
      // 根据缩放比例动态计算拖拽范围
      // 缩放越大，允许的拖拽范围越大
      const maxTranslateX = 150 * (this.data.scale - 1)
      const maxTranslateY = 150 * (this.data.scale - 1)
      
      // 限制拖拽范围，防止图片拖出容器太远
      newTranslateX = Math.max(-maxTranslateX, Math.min(maxTranslateX, newTranslateX))
      newTranslateY = Math.max(-maxTranslateY, Math.min(maxTranslateY, newTranslateY))
      
      this.setData({
        translateX: newTranslateX,
        translateY: newTranslateY,
        lastTouchX: touches[0].clientX,
        lastTouchY: touches[0].clientY
      })
    } else if (touches.length === 2) {
      // 双指缩放
      const distance = this.getDistance(touches[0], touches[1])
      const scale = this.data.scale * (distance / this.data.lastTouchDistance)
      
      // 限制缩放范围：0.5倍到3倍
      const newScale = Math.max(0.5, Math.min(3, scale))
      
      this.setData({
        scale: newScale,
        lastTouchDistance: distance
      })
      
      // 如果缩放回到接近1倍，重置位移
      if (newScale <= 1.1) {
        this.setData({
          translateX: 0,
          translateY: 0
        })
      } else {
        // 在缩放过程中，按比例调整位移，避免图片跳跃
        const scaleRatio = newScale / this.data.scale
        this.setData({
          translateX: this.data.translateX * scaleRatio,
          translateY: this.data.translateY * scaleRatio
        })
      }
    }
  },

  /**
   * 触摸结束事件
   */
  onTouchEnd(e: any) {
    this.setData({
      isScaling: false
    })
    
    // 只有当缩放小于0.8时才重置（给一个缓冲区间）
    if (this.data.scale < 0.8) {
      this.setData({
        scale: 1,
        translateX: 0,
        translateY: 0
      })
    }
    // 如果缩放接近1（0.8-1.2之间），则吸附到1
    else if (this.data.scale >= 0.8 && this.data.scale <= 1.2) {
      this.setData({
        scale: 1,
        translateX: 0,
        translateY: 0
      })
    }
    // 其他情况保持当前缩放状态，不自动重置
  },

  /**
   * 双击智能缩放
   */
  onDoubleTap() {
    // 如果当前是原始大小，则放大到2倍
    if (this.data.scale <= 1.2) {
      this.setData({
        scale: 2,
        translateX: 0,
        translateY: 0
      })
    } else {
      // 如果已经放大，则重置到原始大小
      this.setData({
        scale: 1,
        translateX: 0,
        translateY: 0
      })
    }
    
    // 触觉反馈
    wx.vibrateShort({
      type: 'light'
    })
  },

  /**
   * 保存图片到相册
   */
  async saveImage() {
    if (!this.data.imageUrl) {
      wx.showToast({
        title: '没有可保存的图片',
        icon: 'none'
      })
      return
    }

    try {
      // 请求保存到相册权限
      const authRes = await wx.getSetting()
      
      if (!authRes.authSetting['scope.writePhotosAlbum']) {
        await wx.authorize({
          scope: 'scope.writePhotosAlbum'
        }).catch(() => {
          // 用户拒绝授权，引导到设置页面
          wx.showModal({
            title: '需要相册权限',
            content: '保存图片需要访问您的相册，请在设置中开启权限',
            confirmText: '去设置',
            success: (res) => {
              if (res.confirm) {
                wx.openSetting()
              }
            }
          })
          throw new Error('用户拒绝授权')
        })
      }

      // 显示保存中
      wx.showLoading({
        title: '保存中...',
        mask: true
      })

      // 下载图片
      wx.downloadFile({
        url: this.data.imageUrl,
        success: async (downloadRes) => {
          if (downloadRes.statusCode === 200) {
            try {
              // 保存到相册
              await wx.saveImageToPhotosAlbum({
                filePath: downloadRes.tempFilePath
              })

              wx.hideLoading()
              wx.showToast({
                title: '保存成功',
                icon: 'success'
              })
            } catch (saveError) {
              wx.hideLoading()
              console.error('保存到相册失败:', saveError)
              wx.showToast({
                title: '保存失败',
                icon: 'none'
              })
            }
          } else {
            wx.hideLoading()
            wx.showToast({
              title: '下载失败',
              icon: 'none'
            })
          }
        },
        fail: (error) => {
          wx.hideLoading()
          console.error('下载失败:', error)
          wx.showToast({
            title: '下载失败',
            icon: 'none'
          })
        }
      })

    } catch (error: any) {
      wx.hideLoading()
      console.error('保存失败:', error)
      
      if (error.message !== '用户拒绝授权') {
        wx.showToast({
          title: '保存失败',
          icon: 'none'
        })
      }
    }
  },

  /**
   * 分享图片
   */
  shareImage() {
    if (!this.data.imageUrl) {
      wx.showToast({
        title: '没有可分享的图片',
        icon: 'none'
      })
      return
    }

    // 触觉反馈
    wx.vibrateShort({
      type: 'medium'
    })

    // 显示分享选项
    wx.showActionSheet({
      itemList: [
        '分享给朋友',
        '分享到朋友圈',
        '复制图片链接'
      ],
      success: (res) => {
        switch (res.tapIndex) {
          case 0:
            this.shareToFriend()
            break
          case 1:
            this.shareToMoments()
            break
          case 2:
            this.copyImageUrl()
            break
        }
      }
    })
  },

  /**
   * 分享给朋友
   */
  shareToFriend() {
    // 小程序内分享
    wx.showShareMenu({
      withShareTicket: true,
      menus: ['shareAppMessage']
    })
    
    wx.showToast({
      title: '点击右上角分享',
      icon: 'none'
    })
  },

  /**
   * 分享到朋友圈
   */
  shareToMoments() {
    // 小程序分享到朋友圈
    wx.showShareMenu({
      withShareTicket: true,
      menus: ['shareTimeline']
    })
    
    wx.showToast({
      title: '点击右上角分享',
      icon: 'none'
    })
  },

  /**
   * 复制图片链接
   */
  copyImageUrl() {
    wx.setClipboardData({
      data: this.data.imageUrl,
      success: () => {
        wx.showToast({
          title: '链接已复制',
          icon: 'success'
        })
      }
    })
  },

  /**
   * 再来一张（重新生成）
   */
  regeneratePhoto() {
    wx.showModal({
      title: '再来一张',
      content: '确定要重新生成一张照片吗？',
      confirmText: '确定',
      cancelText: '取消',
      success: (res) => {
        if (res.confirm) {
          // 返回到创建页面
          wx.navigateBack({
            delta: 1
          })
        }
      }
    })
  },

  /**
   * 前往商城（实体冲印）
   */
  goToMall() {
    wx.showToast({
      title: '功能开发中',
      icon: 'none'
    })
    
    // TODO: 后续可以跳转到小程序商城或外部链接
    // wx.navigateToMiniProgram({
    //   appId: 'mall-mini-program-appid',
    //   path: 'pages/print/index',
    //   extraData: {
    //     imageUrl: this.data.imageUrl
    //   }
    // })
  },

  /**
   * 页面分享配置
   */
  onShareAppMessage() {
    return {
      title: '我用AI生成了一张超棒的照片！',
      path: `/pages/result/result?taskId=${this.data.taskId}&imageUrl=${encodeURIComponent(this.data.imageUrl)}`,
      imageUrl: this.data.imageUrl
    }
  },

  /**
   * 分享到朋友圈配置
   */
  onShareTimeline() {
    return {
      title: '见证奇迹时刻！AI生成的神奇照片',
      imageUrl: this.data.imageUrl
    }
  },

  /**
   * 底部菜单切换
   */
  switchTab(e: any) {
    const tab = e.currentTarget.dataset.tab
    
    switch (tab) {
      case 'home':
        // 跳转到首页，清空页面栈
        wx.reLaunch({
          url: '/pages/index/index'
        })
        break
      case 'create':
        // 跳转到创作页面
        wx.navigateTo({
          url: '/pages/create/create'
        })
        break
      case 'profile':
        // 跳转到个人中心
        wx.navigateTo({
          url: '/pages/profile/profile'
        })
        break
    }
  }
})