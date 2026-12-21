/** 内置布局取值（表格 / 卡片） */
export type LayoutMode = 'table' | 'card'

withDefaults(
  defineProps<{
    /** 无障碍组名 */
    ariaLabel?: string
    /** 禁用切换 */
    disabled?: boolean
  }>(),
  {
    ariaLabel: '列表布局',
    disabled: false,
  },
)
