/** 查看器图片项 */
export interface ViewerImage {
  /** 图片地址（未使用 resolveUrl 时生效） */
  url: string
  /** 标题 */
  title?: string
  /** 副标题 / 说明 */
  description?: string
  /** 来源署名 */
  source?: string
}

/** 裁剪比例项 */
export interface ViewerRatio {
  /** 比例 key */
  key: string
  /** 比例文案 */
  label: string
  /** 宽高比；0 表示按图片原始比例 */
  value: number
}
