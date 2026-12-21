/** 落点方位（按指针相对目标取最近侧 / 中点翻转） */
export type DragSortDropEdge = 'top' | 'bottom' | 'left' | 'right'

/** 落点可否接纳（同组校验等） */
export type DragSortCanDrop = (ctx: {
  from: number
  to: number
  fromItem: any
  toItem: any
}) => boolean

/** 拖拽触发模式 */
export type DragSortMode = 'handle' | 'armed' | 'gate'

/** 落点方位轴向 */
export type DragSortAxis = 'xy' | 'y' | 'x'
