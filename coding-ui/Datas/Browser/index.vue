<!--
  业务说明：coding-ui · 全局【浏览器窗口】组件（Datas · 可跨项目复用）
  - 用途：另开浏览器标签进入目标页；在目标页触发返回时关闭该标签，回到触发前页面
  - 能力：
    1. 模板：Browser to="..." 包装点击触发器
    2. openBrowser / closeBrowser
    3. configureBrowser({ routes }) 由业务仓注入「返回关标签」路径（组件默认空规则）
    4. isBrowserRoute / handleBrowserBack
  - 约定：window.close 仅对脚本打开的窗口生效；失败时走 fallback

  ========== 使用示例 ==========
  业务仓启动时注入规则（如 plugins 或 app 入口）：
    configureBrowser({ routes: [{ path: '/admin', prefix: true }] })
  模板另开：Browser to="/admin" → 内嵌触发器
  脚本打开：openBrowser('/admin')
  页头返回：handleBrowserBack(event, route.path, () => router.push('/'))
  页内关标签：closeBrowser()
-->
<script lang="ts">
import type { BrowserRule } from './types'

export type { BrowserRule } from './types'

/** 运行时路由规则（由 configureBrowser 注入，默认空 = 不拦截返回） */
let runtimeRoutes: readonly BrowserRule[] = []

/**
 * 注入本应用的「另开窗口 + 返回关标签」路由规则
 * - 跨项目复用：各业务仓自行配置，组件不写死站点路径
 */
export function configureBrowser(options: {
  routes?: readonly BrowserRule[]
}): void {
  runtimeRoutes = options.routes ? [...options.routes] : []
}

/** 当前已注入的路由规则（只读快照） */
export function getBrowserRoutes(): readonly BrowserRule[] {
  return runtimeRoutes
}

/** 另开浏览器标签（SSR 空操作；noopener） */
export function openBrowser(url: string): Window | null {
  if (typeof window === 'undefined') return null
  const href = String(url || '').trim()
  if (!href) return null
  return window.open(href, '_blank', 'noopener')
}

/**
 * 关闭当前浏览器标签；关闭失败时执行 fallback
 * - 成功关闭时原标签仍停留在触发前页面
 * - puffseed：浏览器仅允许脚本关闭「由脚本打开的窗口」（window.opener）或历史仅一页的窗口；
 *   其余场景（直接地址栏打开的页面，如登录页）调用会触发浏览器控制台报错，
 *   此处先判定再调 close，关闭不了时直接走 fallback（行为一致、控制台干净）
 */
export function closeBrowser(fallback?: () => void): void {
  if (typeof window === 'undefined') return
  if (window.opener !== null || window.history.length <= 1) {
    window.close()
  }
  fallback?.()
}

/** 按规则判定路径是否属于另开窗口业务页 */
export function matchBrowserRoute(
  path: string,
  rules: readonly BrowserRule[],
): boolean {
  const current = String(path || '')
  return rules.some((rule) => {
    const target = String(rule.path || '')
    if (!target) return false
    return rule.prefix ? current.startsWith(target) : current === target
  })
}

/**
 * 当前路径是否命中已配置的另开窗口路由
 * - 可传 extraRules 临时追加
 */
export function isBrowserRoute(
  path: string,
  extraRules?: readonly BrowserRule[],
): boolean {
  const rules = extraRules?.length
    ? [...runtimeRoutes, ...extraRules]
    : runtimeRoutes
  return matchBrowserRoute(path, rules)
}

/**
 * 页头返回一键处理：命中配置路由则拦截并关标签
 * @returns 是否已接管
 */
export function handleBrowserBack(
  event: { preventDefault(): void },
  path: string,
  fallback?: () => void,
): boolean {
  if (!isBrowserRoute(path)) return false
  event.preventDefault()
  closeBrowser(fallback)
  return true
}
</script>

<script setup lang="ts">
defineOptions({ name: 'SeedBrowser' })

const props = withDefaults(
  defineProps<{
    /** 另开窗口目标地址（站内路径或完整 URL） */
    to: string
    /** 禁用点击打开 */
    disabled?: boolean
  }>(),
  {
    disabled: false,
  },
)

const emit = defineEmits<{
  /** 已发起另开窗口 */
  open: [url: string]
  /** 打开失败（空地址 / 浏览器拦截等） */
  fail: []
}>()

function handleClick(event: MouseEvent) {
  event.preventDefault()
  event.stopPropagation()
  if (props.disabled) return
  const win = openBrowser(props.to)
  if (win) emit('open', props.to)
  else emit('fail')
}
</script>

<template>
  <span class="senro-browser-window" role="presentation" @click="handleClick">
    <slot />
  </span>
</template>

<style lang="scss" scoped src="./index.scss"></style>
