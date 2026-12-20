/**
 * Category · 分类条目（弹窗 CRUD 骨架通用结构）
 * - name 必填；key 在 showKey 场景使用（slug）
 * - 允许业务扩展字段，保存时原样带回（除内部草稿字段）
 */
export interface CategoryItem {
  /** 分类名称 */
  name: string
  /** 分类标识（slug；showKey 时维护） */
  key?: string
  /** 业务扩展字段 */
  [extra: string]: unknown
}

/** 弹窗内草稿行（含拖拽稳定键与标识编辑态） */
export interface CategoryDraftItem extends CategoryItem {
  /** 拖拽 / 行 key（不落库） */
  _uid: string
  /** 分类标识编辑值（showKey） */
  keyDraft: string
}
