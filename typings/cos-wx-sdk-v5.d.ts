// cos-wx-sdk-v5 类型声明文件
declare module 'cos-wx-sdk-v5' {
  interface COSAuthData {
    TmpSecretId: string
    TmpSecretKey: string
    SecurityToken: string
    ExpiredTime: number
  }

  interface COSOptions {
    SecretId?: string
    SecretKey?: string
    SecurityToken?: string
    getAuthorization?: (
      options: any, 
      callback: (authData: COSAuthData | null) => void
    ) => void
  }

  interface COSProgressData {
    percent: number
    loaded: number
    total: number
  }

  interface COSUploadOptions {
    Bucket: string
    Region: string
    Key: string
    FilePath: string
    onProgress?: (progressData: COSProgressData) => void
  }

  interface COSDeleteOptions {
    Bucket: string
    Region: string
    Key: string
  }

  interface COSUploadResult {
    Location: string
    Bucket: string
    Key: string
    ETag: string
  }

  interface COSError {
    error: any
    statusCode?: number
    message?: string
  }

  class COS {
    constructor(options: COSOptions)
    
    postObject(
      options: COSUploadOptions,
      callback: (err: COSError | null, data: COSUploadResult) => void
    ): void

    deleteObject(
      options: COSDeleteOptions,
      callback: (err: COSError | null, data: any) => void
    ): void

    // 其他常用方法可以根据需要添加
    putObject?(
      options: COSUploadOptions,
      callback: (err: COSError | null, data: COSUploadResult) => void
    ): void

    getObject?(
      options: { Bucket: string; Region: string; Key: string },
      callback: (err: COSError | null, data: any) => void
    ): void
  }

  export = COS
}