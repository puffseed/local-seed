/** 另开窗口可关闭路由匹配规则 */
export type BrowserRule = {
  /** 匹配路径（如 `/about` 或 `/admin`） */
  path: string
  /** 是否按前缀匹配（默认 false = 精确相等） */
  prefix?: boolean
}
