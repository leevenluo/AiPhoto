// create.ts
import photoAPI from '../../api/photo'

// 主题配置
const THEMES = {
  classic_nine: {
    name: '经典九图',
    themeType: '经典九图'
  }
}

Component({
  data: {
    statusBarHeight: 0,
    photoPath: '', // 选中的照片路径
    croppedPhotoPath: '', // 裁剪后的照片路径
    selectedTheme: '', // 选中的主题
    isGenerating: false, // 是否正在生成中
    taskId: '', // 生成任务ID
    
    // 裁剪相关数据
    cropBox: {
      left: 50,
      top: 50,
      width: 200,
      height: 200
    },
    isDragging: false,
    isResizing: false,
    dragStartX: 0,
    dragStartY: 0,
    dragStartLeft: 0,
    dragStartTop: 0,
    resizeStartWidth: 0,
    resizeStartHeight: 0,
    resizeHandle: '', // 当前缩放手柄类型
    minCropSize: 80, // 最小裁剪框尺寸
    aspectRatio: 3 / 4, // 3:4比例
    containerSize: { width: 0, height: 0 } // 容器尺寸缓存
  },

  lifetimes: {
    attached() {
      // 获取状态栏高度
      const systemInfo = wx.getSystemInfoSync()
      this.setData({
        statusBarHeight: systemInfo.statusBarHeight || 0
      })
    }
  },

  methods: {
    // 返回上一页
    goBack() {
      // 如果正在生成，提示用户
      if (this.data.isGenerating) {
        wx.showModal({
          title: '提示',
          content: '照片正在生成中，确定要离开吗？',
          success: (res) => {
            if (res.confirm) {
              wx.navigateBack()
            }
          }
        })
      } else {
        wx.navigateBack()
      }
    },

    // 选择图片
    chooseImage() {
      wx.chooseImage({
        count: 1,
        sizeType: ['compressed'],
        sourceType: ['album', 'camera'],
        success: (res) => {
          const tempFilePath = res.tempFilePaths[0]
          
          this.setData({
            photoPath: tempFilePath,
            croppedPhotoPath: '', // 重置裁剪后的图片
          })
          
          // 延迟设置裁剪框，等待DOM渲染完成
          setTimeout(() => {
            this.initCropBox()
          }, 100)
          
          wx.showToast({
            title: '照片已选择',
            icon: 'success'
          })
        },
        fail: (err) => {
          console.error('选择图片失败', err)
        }
      })
    },

    // 初始化裁剪框位置 (3:4比例)
    initCropBox() {
      const query = wx.createSelectorQuery().in(this)
      query.select('.crop-container').boundingClientRect((rect) => {
        if (rect) {
          const containerWidth = rect.width
          const containerHeight = rect.height
          
          // 缓存容器尺寸
          this.setData({
            containerSize: { width: containerWidth, height: containerHeight }
          })
          
          // 计算3:4比例的裁剪框尺寸
          const aspectRatio = 3 / 4 // 宽高比
          let boxWidth, boxHeight
          
          // 根据容器尺寸确定裁剪框大小，保持3:4比例
          const maxWidth = containerWidth * 0.7
          const maxHeight = containerHeight * 0.7
          
          if (maxWidth / maxHeight > aspectRatio) {
            // 容器较宽，以高度为准
            boxHeight = maxHeight
            boxWidth = boxHeight * aspectRatio
          } else {
            // 容器较高，以宽度为准
            boxWidth = maxWidth
            boxHeight = boxWidth / aspectRatio
          }
          
          console.log('裁剪容器尺寸:', { containerWidth, containerHeight })
          console.log('3:4裁剪框尺寸:', { boxWidth, boxHeight })
          
          this.setData({
            cropBox: {
              left: (containerWidth - boxWidth) / 2,
              top: (containerHeight - boxHeight) / 2,
              width: boxWidth,
              height: boxHeight
            }
          })
        }
      }).exec()
    },

    // 裁剪框触摸开始
    onCropTouchStart(e: any) {
      const touch = e.touches[0]
      this.setData({
        isDragging: true,
        dragStartX: touch.clientX,
        dragStartY: touch.clientY,
        dragStartLeft: this.data.cropBox.left,
        dragStartTop: this.data.cropBox.top
      })
    },

    // 裁剪框触摸移动
    onCropTouchMove(e: any) {
      // 如果正在缩放，则交给缩放处理函数
      if (this.data.isResizing) {
        this.onResizeHandleTouchMove(e)
        return
      }
      
      // 处理拖动
      if (!this.data.isDragging) return

      const touch = e.touches[0]
      const deltaX = touch.clientX - this.data.dragStartX
      const deltaY = touch.clientY - this.data.dragStartY

      // 动态获取裁剪容器的边界限制
      const query = wx.createSelectorQuery().in(this)
      query.select('.crop-container').boundingClientRect((rect) => {
        if (rect) {
          const containerWidth = rect.width
          const containerHeight = rect.height
          const boxWidth = this.data.cropBox.width
          const boxHeight = this.data.cropBox.height

          // 计算新位置，确保裁剪框不超出容器边界
          const newLeft = Math.max(0, Math.min(containerWidth - boxWidth, this.data.dragStartLeft + deltaX))
          const newTop = Math.max(0, Math.min(containerHeight - boxHeight, this.data.dragStartTop + deltaY))

          this.setData({
            cropBox: {
              ...this.data.cropBox,
              left: newLeft,
              top: newTop
            }
          })
        }
      }).exec()
    },

    // 裁剪框触摸结束
    onCropTouchEnd() {
      this.setData({
        isDragging: false,
        isResizing: false,
        resizeHandle: ''
      })
    },

    // 缩放手柄触摸开始
    onResizeHandleTouchStart(e: any) {
      const handle = e.currentTarget.dataset.handle
      const touch = e.touches[0]
      
      console.log('缩放手柄触摸开始:', handle, { x: touch.clientX, y: touch.clientY })
      
      this.setData({
        isResizing: true,
        resizeHandle: handle,
        dragStartX: touch.clientX,
        dragStartY: touch.clientY,
        resizeStartWidth: this.data.cropBox.width,
        resizeStartHeight: this.data.cropBox.height,
        dragStartLeft: this.data.cropBox.left,
        dragStartTop: this.data.cropBox.top
      })
    },

    // 缩放手柄触摸移动
    onResizeHandleTouchMove(e: any) {
      if (!this.data.isResizing) {
        console.log('缩放状态未激活，跳过')
        return
      }
      
      const touch = e.touches[0]
      if (!touch) {
        console.log('无法获取触摸点信息')
        return
      }
      
      const deltaX = touch.clientX - this.data.dragStartX
      const handle = this.data.resizeHandle
      
      console.log('缩放手柄移动:', handle, { deltaX })
      
      // 使用缓存的容器尺寸
      const containerWidth = this.data.containerSize.width
      const containerHeight = this.data.containerSize.height
      
      if (containerWidth === 0 || containerHeight === 0) {
        console.log('容器尺寸未初始化，跳过缩放')
        return
      }
      
      let newWidth = this.data.resizeStartWidth
      let newHeight = this.data.resizeStartHeight
      let newLeft = this.data.dragStartLeft
      let newTop = this.data.dragStartTop
      
      // 根据手柄类型计算新尺寸
      switch (handle) {
        case 'br': // 右下角
          newWidth = Math.max(this.data.minCropSize, this.data.resizeStartWidth + deltaX)
          newHeight = newWidth / this.data.aspectRatio
          break
        case 'bl': // 左下角
          newWidth = Math.max(this.data.minCropSize, this.data.resizeStartWidth - deltaX)
          newHeight = newWidth / this.data.aspectRatio
          newLeft = this.data.dragStartLeft + (this.data.resizeStartWidth - newWidth)
          break
        case 'tr': // 右上角
          newWidth = Math.max(this.data.minCropSize, this.data.resizeStartWidth + deltaX)
          newHeight = newWidth / this.data.aspectRatio
          newTop = this.data.dragStartTop + (this.data.resizeStartHeight - newHeight)
          break
        case 'tl': // 左上角
          newWidth = Math.max(this.data.minCropSize, this.data.resizeStartWidth - deltaX)
          newHeight = newWidth / this.data.aspectRatio
          newLeft = this.data.dragStartLeft + (this.data.resizeStartWidth - newWidth)
          newTop = this.data.dragStartTop + (this.data.resizeStartHeight - newHeight)
          break
        default:
          console.log('未知的缩放手柄类型:', handle)
          return
      }
      
      // 边界检测
      if (newLeft < 0) {
        newWidth += newLeft
        newHeight = newWidth / this.data.aspectRatio
        newLeft = 0
      }
      if (newTop < 0) {
        newHeight += newTop / (this.data.aspectRatio)
        newWidth = newHeight * this.data.aspectRatio
        newTop = 0
      }
      if (newLeft + newWidth > containerWidth) {
        newWidth = containerWidth - newLeft
        newHeight = newWidth / this.data.aspectRatio
      }
      if (newTop + newHeight > containerHeight) {
        newHeight = containerHeight - newTop
        newWidth = newHeight * this.data.aspectRatio
      }
      
      // 确保最小尺寸
      if (newWidth < this.data.minCropSize) {
        newWidth = this.data.minCropSize
        newHeight = newWidth / this.data.aspectRatio
      }
      
      console.log('新的裁剪框尺寸:', { newWidth, newHeight, newLeft, newTop })
      
      this.setData({
        cropBox: {
          left: newLeft,
          top: newTop,
          width: newWidth,
          height: newHeight
        }
      })
    },

    // 取消裁剪
    cancelCrop() {
      this.setData({
        photoPath: '',
        croppedPhotoPath: ''
      })
    },

    // 确定裁剪
    async confirmCrop() {
      const { photoPath, cropBox } = this.data
      
      if (!photoPath) {
        wx.showToast({
          title: '请先选择照片',
          icon: 'none'
        })
        return
      }

      wx.showLoading({
        title: '裁剪中...',
        mask: true
      })

      try {
        // 获取图片信息
        const imageInfo = await this.getImageInfo(photoPath)
        console.log('原图信息:', imageInfo)
        
        // 获取裁剪容器的实际尺寸
        const query = wx.createSelectorQuery().in(this)
        const cropContainerInfo = await new Promise((resolve, reject) => {
          query.select('.crop-container').boundingClientRect((rect) => {
            if (rect) {
              resolve(rect)
            } else {
              reject(new Error('无法获取裁剪容器信息'))
            }
          }).exec()
        }) as any
        
        console.log('裁剪容器信息:', cropContainerInfo)
        console.log('裁剪框信息:', cropBox)
        
        // 重新计算裁剪坐标映射
        // 图片在容器中的显示方式是 aspectFit，需要正确计算实际显示区域
        const containerAspectRatio = cropContainerInfo.width / cropContainerInfo.height
        const imageAspectRatio = imageInfo.width / imageInfo.height
        
        let displayWidth, displayHeight, offsetX, offsetY
        
        if (imageAspectRatio > containerAspectRatio) {
          // 图片较宽，以容器宽度为准
          displayWidth = cropContainerInfo.width
          displayHeight = cropContainerInfo.width / imageAspectRatio
          offsetX = 0
          offsetY = (cropContainerInfo.height - displayHeight) / 2
        } else {
          // 图片较高，以容器高度为准
          displayHeight = cropContainerInfo.height
          displayWidth = cropContainerInfo.height * imageAspectRatio
          offsetX = (cropContainerInfo.width - displayWidth) / 2
          offsetY = 0
        }
        
        console.log('图片显示信息:', {
          displayWidth,
          displayHeight,
          offsetX,
          offsetY,
          containerAspectRatio,
          imageAspectRatio
        })
        
        // 计算裁剪框相对于实际图片显示区域的位置
        const relativeLeft = cropBox.left - offsetX
        const relativeTop = cropBox.top - offsetY
        
        // 转换为原图坐标
        const scaleX = imageInfo.width / displayWidth
        const scaleY = imageInfo.height / displayHeight
        
        const cropData = {
          x: Math.max(0, Math.round(relativeLeft * scaleX)),
          y: Math.max(0, Math.round(relativeTop * scaleY)),
          width: Math.min(imageInfo.width, Math.round(cropBox.width * scaleX)),
          height: Math.min(imageInfo.height, Math.round(cropBox.height * scaleY))
        }
        
        console.log('最终裁剪数据:', cropData)
        console.log('裁剪比例验证:', {
          cropRatio: cropData.width / cropData.height,
          expectedRatio: 9 / 16,
          isCorrect: Math.abs((cropData.width / cropData.height) - (9 / 16)) < 0.01
        })
        
        // 验证裁剪数据的有效性
        if (cropData.width <= 0 || cropData.height <= 0) {
          throw new Error('裁剪区域无效，请调整裁剪框位置')
        }
        
        if (cropData.x + cropData.width > imageInfo.width || cropData.y + cropData.height > imageInfo.height) {
          throw new Error('裁剪区域超出图片范围，请调整裁剪框位置')
        }
        
        // 使用Canvas进行裁剪
        const croppedImagePath = await this.cropImageWithCanvas(photoPath, cropData)
        
        wx.hideLoading()
        
        console.log('裁剪完成，新图片路径:', croppedImagePath)
        
        // 验证裁剪后的图片是否有效
        try {
          const croppedImageInfo = await this.getImageInfo(croppedImagePath)
          console.log('裁剪后图片信息:', croppedImageInfo)
        } catch (error) {
          console.error('裁剪后图片无效:', error)
          throw new Error('裁剪后的图片无效，请重试')
        }
        
        this.setData({
          croppedPhotoPath: croppedImagePath
        })
        
        wx.showToast({
          title: '裁剪完成',
          icon: 'success'
        })
        
      } catch (error: any) {
        wx.hideLoading()
        console.error('裁剪失败:', error)
        wx.showToast({
          title: error.message || '裁剪失败，请重试',
          icon: 'none'
        })
      }
    },

    // 获取图片信息
    getImageInfo(src: string): Promise<any> {
      return new Promise((resolve, reject) => {
        wx.getImageInfo({
          src,
          success: resolve,
          fail: reject
        })
      })
    },

    // 使用 Canvas 裁剪图片
    cropImageWithCanvas(imagePath: string, cropData: any): Promise<string> {
      return new Promise((resolve, reject) => {
        const canvasId = 'cropCanvas'
        
        console.log('开始Canvas裁剪，参数:', {
          imagePath,
          cropData
        })
        
        // 验证裁剪参数
        if (!cropData || cropData.width <= 0 || cropData.height <= 0) {
          reject(new Error('无效的裁剪参数'))
          return
        }
        
        // 验证裁剪区域是否合理
        if (cropData.x < 0 || cropData.y < 0) {
          console.warn('裁剪区域坐标为负数，自动调整为0')
          cropData.x = Math.max(0, cropData.x)
          cropData.y = Math.max(0, cropData.y)
        }
        
        try {
          const canvas = wx.createCanvasContext(canvasId, this)
          
        // 使用固定的输出尺寸，保持3:4比例
        const outputWidth = 480  // 3的倍数
        const outputHeight = 640 // 4的倍数，保持3:4比例
          
          console.log('Canvas设置:', {
            outputWidth,
            outputHeight,
            canvasId
          })
          
          // 设置画布尺寸并清空
          canvas.clearRect(0, 0, outputWidth, outputHeight)
          
          // 绘制裁剪后的图片
          console.log('绘制图片参数:', {
            imagePath,
            sx: cropData.x,
            sy: cropData.y,
            sWidth: cropData.width,
            sHeight: cropData.height,
            dx: 0,
            dy: 0,
            dWidth: outputWidth,
            dHeight: outputHeight
          })
          
          canvas.drawImage(
            imagePath,
            cropData.x,      // sx - 源图片的裁剪起始x坐标
            cropData.y,      // sy - 源图片的裁剪起始y坐标
            cropData.width,  // sWidth - 源图片的裁剪宽度
            cropData.height, // sHeight - 源图片的裁剪高度
            0,               // dx - 目标画布的x坐标
            0,               // dy - 目标画布的y坐标
            outputWidth,     // dWidth - 目标画布的宽度
            outputHeight     // dHeight - 目标画布的高度
          )
          
          // 绘制完成
          canvas.draw(false, () => {
            console.log('Canvas绘制完成，准备导出...')
            
            // 延迟导出，确保绘制完成
            setTimeout(() => {
              console.log('开始导出Canvas内容...')
              
              wx.canvasToTempFilePath({
                canvasId: canvasId,
                x: 0,
                y: 0,
                width: outputWidth,
                height: outputHeight,
                destWidth: outputWidth,
                destHeight: outputHeight,
                success: (res) => {
                  console.log('Canvas导出成功:', {
                    tempFilePath: res.tempFilePath,
                    outputSize: { width: outputWidth, height: outputHeight }
                  })
                  
                  // 验证导出的文件是否存在
                  wx.getFileInfo({
                    filePath: res.tempFilePath,
                    success: (fileInfo) => {
                      console.log('导出文件信息:', fileInfo)
                      if (fileInfo.size > 0) {
                        resolve(res.tempFilePath)
                      } else {
                        reject(new Error('导出的文件大小为0'))
                      }
                    },
                    fail: (err) => {
                      console.error('无法获取导出文件信息:', err)
                      reject(new Error('导出的文件无效'))
                    }
                  })
                },
                fail: (err) => {
                  console.error('Canvas导出失败:', err)
                  reject(new Error('Canvas导出失败: ' + (err.errMsg || JSON.stringify(err))))
                }
              }, this)
            }, 2000) // 增加等待时间到2秒
          })
          
        } catch (error) {
          console.error('Canvas裁剪过程出错:', error)
          reject(new Error('Canvas裁剪过程出错: ' + error))
        }
      })
    },

    // 重新裁剪
    editCrop() {
      this.setData({
        croppedPhotoPath: '', // 清除裁剪结果，回到裁剪状态
      })
      
      // 重新初始化裁剪框
      setTimeout(() => {
        this.initCropBox()
      }, 100)
    },

    // 选择主题
    selectTheme(e: any) {
      const theme = e.currentTarget.dataset.theme
      if (theme === 'classic_nine') {
        this.setData({
          selectedTheme: theme,
          useCustomPrompt: false
        })
        wx.showToast({
          title: '已选择经典九图主题',
          icon: 'success'
        })
      }
    },

    // 获取当前使用的主题类型
    getCurrentThemeType() {
      const { selectedTheme } = this.data
      
      if (selectedTheme && THEMES[selectedTheme as keyof typeof THEMES]) {
        return THEMES[selectedTheme as keyof typeof THEMES].themeType
      }
      
      return ''
    },

    // 生成照片
    async generatePhoto() {
      const { croppedPhotoPath, isGenerating } = this.data
      
      // 防止重复提交
      if (isGenerating) {
        return
      }

      // 验证输入
      if (!croppedPhotoPath) {
        wx.showToast({
          title: '请先选择并裁剪照片',
          icon: 'none'
        })
        return
      }

      const currentThemeType = this.getCurrentThemeType()
      if (!currentThemeType) {
        wx.showToast({
          title: '请选择主题',
          icon: 'none'
        })
        return
      }

      try {
        // 标记为生成中
        this.setData({ isGenerating: true })

        // 步骤1: 上传照片
        wx.showLoading({
          title: '上传照片中...',
          mask: true
        })

        const uploadRes = await photoAPI.uploadPhoto(croppedPhotoPath)
        const photoUrl = uploadRes.data.url

        console.log('照片上传成功:', photoUrl)

        // 步骤2: 调用生成接口
        wx.showLoading({
          title: '开始生成...',
          mask: true
        })

        const generateRes = await photoAPI.generatePhoto({
          photoUrl,
          themeType: currentThemeType,
          aspectRatio: '3:4',  // 使用3:4比例，匹配裁剪框比例
          imageSize: '4K'  // 使用4K高质量
        })

        const taskId = generateRes.data.taskId
        this.setData({ taskId })

        console.log('生成任务已创建:', taskId)
        console.log('使用主题类型:', currentThemeType)

        // 步骤3: 轮询查询生成状态
        wx.showLoading({
          title: '魔法生成中 0%',
          mask: true
        })

        const result = await photoAPI.pollGenerateStatus(
          taskId,
          (status, progress) => {
            // 更新进度
            const progressText = progress ? `${Math.round(progress)}%` : '...'
            wx.showLoading({
              title: `魔法生成中 ${progressText}`,
              mask: true
            })
            console.log('生成状态:', status, '进度:', progress)
          },
          60,  // 最多轮询60次
          2000 // 每2秒轮询一次
        )

        wx.hideLoading()

        // 生成成功
        console.log('生成成功:', result)
        console.log('结果图片URL:', result.resultUrl)
        console.log('原图URL:', photoUrl)
        
        wx.showToast({
          title: '生成成功！',
          icon: 'success',
          duration: 2000
        })

        // 跳转到结果页面
        setTimeout(() => {
          const resultUrl = result.resultUrl || ''
          
          console.log('准备跳转到结果页面:')
          console.log('- 原始resultUrl:', result.resultUrl)
          console.log('- 处理后resultUrl:', resultUrl)
          console.log('- 原图URL:', photoUrl)
          
          if (!resultUrl) {
            console.error('生成结果URL为空，无法跳转')
            wx.showModal({
              title: '生成异常',
              content: '生成结果异常，请重试',
              showCancel: false
            })
            return
          }
          
          const imageUrl = encodeURIComponent(resultUrl)
          const originalUrl = encodeURIComponent(photoUrl)
          
          console.log('跳转参数:')
          console.log('- taskId:', taskId)
          console.log('- imageUrl (编码后):', imageUrl)
          console.log('- originalUrl (编码后):', originalUrl)
          
          const targetUrl = `/pages/result/result?taskId=${taskId}&imageUrl=${imageUrl}&originalUrl=${originalUrl}`
          console.log('完整跳转URL:', targetUrl)
          
          wx.navigateTo({
            url: targetUrl,
            success: () => {
              console.log('跳转成功')
            },
            fail: (err) => {
              console.error('跳转失败:', err)
              wx.showToast({
                title: '跳转失败',
                icon: 'none'
              })
            }
          })
        }, 2000)

      } catch (error: any) {
        wx.hideLoading()
        
        console.error('生成失败:', error)
        
        wx.showModal({
          title: '生成失败',
          content: error.message || '生成失败，请稍后重试',
          showCancel: false
        })
      } finally {
        // 重置生成状态
        this.setData({ isGenerating: false })
      }
    }
  }
})

