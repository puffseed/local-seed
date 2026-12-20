/** 表格类型：带边框（默认）/ 斑马纹 */
export type TableType = 'bordered' | 'zebra'

/** 表格列配置 */
export interface TableColumn {
  /** 列标识（行数据字段名，同时也是单元格插槽名） */
  key: string
  /** 表头文案 */
  label: string
  /** 列宽（CSS 值，如 120px） */
  width?: string
  /** 允许换行（覆盖默认 nowrap；长无空格文案需配合业务侧 word-break） */
  wrap?: boolean
  /** 单元格对齐 */
  align?: 'left' | 'center' | 'right'
}
