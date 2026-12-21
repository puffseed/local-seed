<!--
  业务说明：coding-ui · 【HTML 文件在线预览】组件
  - 用途：html / htm 网页文件内嵌在线预览（网页 · 平板 · 移动端）——渲染页面效果而非下载文件 / 展示源码
  - 能力：fetch 拉取 HTML 文本 → 相对资源地址改写为绝对地址（锚点 #xxx 保持原样，
    页内 location.href='#id' 锚点导航不被带偏——勿用 <base>，base 会把锚点跳转解析成跨文档导航）→
    注入兼容垫片（存储 / history 访问异常时降级，恢复按钮等交互）→
    Blob URL 经 iframe 加载（真实文档地址，页内锚点 / 重载 / 脚本导航等交互可用）；
    sandbox 含 allow-same-origin（帧与 Blob 同源，自导航 / 锚点 / 存储可用；
    无 allow-top-navigation，页内无法劫持顶页导航）；
    加载 / 失败缺省；失败兜底 Blob URL 新窗口在线打开（不触发下载）
  - 约定：src 须允许跨域拉取（同源或 CORS 放行）；上限 5MB（防大文件卡顿）；不引入第三方解析库

  ========== 使用示例 ==========
  <SeedHtmlPre src="https://cdn.example.com/page.html" title="活动页" />
  <SeedHtmlPre :html="inlineHtml" base-url="https://cdn.example.com/pages/" title="内联预览" />
  <ClientOnly>
    <SeedHtmlPre :src="fileUrl" height="60dvh" @error="notify" />
  </ClientOnly>
-->
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'

defineOptions({ name: 'SeedHtmlPre' })


/** 拉取上限（超过直接判失败，防内存与卡顿） */
const MAX_BYTES = 5 * 1024 * 1024

const props = withDefaults(
  defineProps<{
    /** 文件地址（须可跨域拉取；与 html 二选一，html 优先） */
    src?: string
    /** 内联 HTML 原文（已有正文时跳过 fetch，如帮助文档资产预览） */
    html?: string
    /**
     * 相对资源解析基址（目录或以 / 结尾的 URL）
     * - 缺省：取 src 所在目录；再缺省取当前页地址
     */
    baseUrl?: string
    /** 标题 */
    title?: string
    /** 预览区高度（CSS 值） */
    height?: string
  }>(),
  {
    src: '',
    html: '',
    baseUrl: '',
    title: '',
    height: '',
  },
)

const emit = defineEmits<{
  /** HTML 拉取渲染成功 */
  load: []
  /** 预览失败 / 无地址 */
  error: [message: string]
}>()

const hasInlineHtml = computed(() => Boolean(props.html?.trim()))
const hasSrc = computed(() => Boolean(props.src?.trim()))
const hasInput = computed(() => hasInlineHtml.value || hasSrc.value)

const resolvedTitle = computed(() => props.title || '网页预览')

const boxHeight = computed(() => props.height || 'clamp(320px, 56dvh, 680px)')

/** 相对路径解析基址（绝对 URL 且以 / 结尾，供 new URL 当目录用） */
function resolveBaseDir(): string {
  const origin = window.location.href
  const explicit = props.baseUrl?.trim()
  if (explicit) {
    const withSlash = explicit.endsWith('/') ? explicit : `${explicit}/`
    try {
      return new URL(withSlash, origin).href
    } catch {
      return withSlash
    }
  }
  const src = props.src?.trim()
  if (src) {
    try {
      const abs = new URL(src, origin)
      abs.hash = ''
      abs.search = ''
      const path = abs.pathname
      const cut = path.lastIndexOf('/')
      abs.pathname = cut >= 0 ? path.slice(0, cut + 1) : '/'
      return abs.href
    } catch {
      const cut = src.lastIndexOf('/')
      return cut >= 0 ? src.slice(0, cut + 1) : src
    }
  }
  return `${origin.replace(/[#?].*$/, '').replace(/[^/]*$/, '')}`
}

type LoadStatus = 'loading' | 'ok' | 'fail'

const status = ref<LoadStatus>('loading')
/** 拉取到的 HTML 原文 */
const html = ref('')
/** 实际加载的 iframe 地址（Blob URL：真实文档地址使页内锚点 / 重载 / 脚本导航等交互可用） */
const frameUrl = ref('')
let activeBlobUrl = ''

/** 兼容垫片脚本（仅命中异常环境时生效：storage / cookie / history 降级，保页内交互不中断） */
const SHIM_JS = `(function(){
function memoryStorage(){var m={};return{getItem:function(k){return Object.prototype.hasOwnProperty.call(m,k)?m[k]:null},setItem:function(k,v){m[k]=String(v)},removeItem:function(k){delete m[k]},clear:function(){m={}},key:function(i){return Object.keys(m)[i]||null},get length(){return Object.keys(m).length}}}
function usable(s){try{var t='__t'+Date.now();s.setItem(t,'1');s.removeItem(t);return s}catch(e){return memoryStorage()}}
['localStorage','sessionStorage'].forEach(function(name){try{Object.defineProperty(window,name,{value:usable(window[name]),configurable:true})}catch(e){try{Object.defineProperty(window,name,{value:memoryStorage(),configurable:true})}catch(e2){}}})
try{var jar={};Object.defineProperty(document,'cookie',{get:function(){return Object.keys(jar).map(function(k){return k+'='+jar[k]}).join('; ')},set:function(v){var i=v.indexOf('=');if(i<0)return;var k=v.slice(0,i).trim(),vv=v.slice(i+1).split(';')[0];if(/expires=|max-age=/i.test(v)&&/expires=Thu,|max-age=0/i.test(v)){delete jar[k]}else{jar[k]=vv}},configurable:true})}catch(e){}
['pushState','replaceState'].forEach(function(m){var orig=history[m];history[m]=function(){try{return orig.apply(this,arguments)}catch(e){try{if(arguments[2])location.hash=String(arguments[2]).replace(/^.*#/,'#')}catch(e2){}}}})
})();`

/** URL 相对→绝对（锚点 / 协议相对 / 绝对协议原样保留；锚点必须不动——
 *  页内 location.href='#id' 翻页依赖 Blob 地址上的锚点跳转，<base> 方案会把锚点解析成跨文档导航） */
function absolutizeUrl(u: string, baseDir: string): string {
  const t = u.trim()
  /* 站内绝对路径、锚点、协议 URL 原样保留（避免 blob 帧内被错误改写） */
  if (!t || t.startsWith('#') || t.startsWith('/') || /^[a-z][a-z0-9+.-]*:/i.test(t) || t.startsWith('//')) {
    return u
  }
  try {
    return new URL(t, baseDir).href
  } catch {
    return u
  }
}

/** 文档预处理：DOMParser 结构化处理（脚本文本节点零改动——正则方案会误改
 *  <script> 内的 href="..'/'+id" / url(...) 等 JS 片段导致整段脚本损坏、交互失效）：
 *  ① <head> 首位注入兼容垫片（先于页内脚本执行）
 *  ② 真实资源属性与 CSS url() 的相对地址 → 绝对地址（基于原文件目录） */
function processDocument(raw: string): string {
  const baseDir = resolveBaseDir()
  const doc = new DOMParser().parseFromString(raw, 'text/html')

  const head = doc.head || doc.documentElement
  const shim = doc.createElement('script')
  shim.textContent = SHIM_JS
  head.insertBefore(shim, head.firstChild)

  doc.querySelectorAll('[src],[href],[poster],[action]').forEach((el) => {
    for (const attr of ['src', 'href', 'poster', 'action'] as const) {
      const v = el.getAttribute(attr)
      if (v === null) continue
      el.setAttribute(attr, absolutizeUrl(v, baseDir))
    }
  })

  const rewriteCssUrls = (css: string) =>
    css.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/gi, (m, q, u) => `url(${q}${absolutizeUrl(u, baseDir)}${q})`)
  doc.querySelectorAll('[style]').forEach((el) => {
    const v = el.getAttribute('style')
    if (v && /url\(/i.test(v)) el.setAttribute('style', rewriteCssUrls(v))
  })
  doc.querySelectorAll('style').forEach((el) => {
    if (el.textContent && /url\(/i.test(el.textContent)) el.textContent = rewriteCssUrls(el.textContent)
  })

  return `<!DOCTYPE html>${doc.documentElement.outerHTML}`
}

function releaseBlob() {
  if (activeBlobUrl) {
    URL.revokeObjectURL(activeBlobUrl)
    activeBlobUrl = ''
  }
}

/** 由 HTML 原文构建 Blob 地址（等 iframe 完成布局后再赋给 src，避免页内脚本量到极小视口） */
function buildFrame() {
  releaseBlob()
  if (!html.value) {
    frameUrl.value = ''
    return
  }
  const doc = processDocument(html.value)
  activeBlobUrl = URL.createObjectURL(new Blob([doc], { type: 'text/html;charset=utf-8' }))
  frameUrl.value = activeBlobUrl
}

/** 等 iframe 元素挂载并完成两帧布局后再加载文档 */
async function commitFrame() {
  await nextTick()
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  if (status.value === 'ok') buildFrame()
}

/** 使用内联 HTML 直接渲染（跳过 fetch） */
function applyInlineHtml() {
  const body = props.html.trim()
  status.value = 'loading'
  releaseBlob()
  frameUrl.value = ''
  if (!body) {
    status.value = 'fail'
    html.value = ''
    emit('error', '未提供 HTML 内容')
    return
  }
  if (body.length > MAX_BYTES) {
    status.value = 'fail'
    html.value = ''
    emit('error', '文件过大')
    return
  }
  html.value = body
  status.value = 'ok'
  emit('load')
  void commitFrame()
}

async function fetchHtml() {
  if (!hasSrc.value) {
    status.value = 'fail'
    emit('error', '未提供文件地址')
    return
  }
  status.value = 'loading'
  html.value = ''
  releaseBlob()
  frameUrl.value = ''
  try {
    const res = await fetch(props.src, { credentials: 'omit' })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const length = Number(res.headers.get('content-length') || 0)
    if (length > MAX_BYTES) throw new Error('文件过大')
    const body = await res.text()
    if (body.length > MAX_BYTES) throw new Error('文件过大')
    html.value = body
    status.value = 'ok'
    emit('load')
    void commitFrame()
  } catch {
    status.value = 'fail'
    html.value = ''
    frameUrl.value = ''
    emit('error', '网页加载失败（地址无效、跨域受限或文件过大）')
  }
}

function loadPreview() {
  if (hasInlineHtml.value) {
    applyInlineHtml()
    return
  }
  void fetchHtml()
}

watch(
  () => [props.src, props.html, props.baseUrl] as const,
  () => {
    loadPreview()
  },
  { immediate: true },
)

/** 失败兜底：经 Blob URL 新窗口在线打开（浏览器直接渲染页面，不触发下载） */
function openInNewTab() {
  if (!html.value) return
  const blobUrl = URL.createObjectURL(new Blob([processDocument(html.value)], { type: 'text/html;charset=utf-8' }))
  window.open(blobUrl, '_blank', 'noopener')
  // puffseed：Blob URL 在新窗口完成加载后即失效可回收，延迟释放避免新窗口尚未读取
  setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000)
}

onBeforeUnmount(releaseBlob)
</script>

<template>
  <div class="senro-html-preview" :style="{ height: boxHeight }">    <!-- 在线渲染：Blob URL 真实文档加载（页内锚点 / 重载 / 脚本导航交互可用）。
         allow-same-origin 必须保留：Blob 属于站点源，opaque 沙箱下页内 location.href='blob:…#ch' /
         reload 会被 Chrome 以「Not allowed to load local resource」拦截；加回后帧与 Blob 同源，
         自导航 / 锚点 / 真实存储均可用（无 allow-top-navigation，页内仍无法劫持顶页导航） -->
    <iframe
      v-if="status === 'ok' && frameUrl"
      class="senro-html-preview__frame"
      :src="frameUrl"
      :title="resolvedTitle"
      sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
      @load="emit('load')"
    />

    <!-- 加载中（含 Blob 构建期） -->
    <div v-else-if="status === 'loading' || (status === 'ok' && !frameUrl)" class="senro-html-preview__fallback" role="status" aria-busy="true">
      <SeedLoading size="small" />
    </div>

    <!-- 失败 / 无地址缺省（兜底为 Blob URL 在线打开，不下载） -->
    <div v-else class="senro-html-preview__fallback" role="status">
      <SeedEmpty compact description="网页加载失败（地址无效、跨域受限或文件过大）" />
      <button v-if="html && hasInput" type="button" class="senro-html-preview__retry" @click="openInNewTab">在新窗口打开</button>
    </div>
  </div>
</template>

<style lang="scss" scoped src="./index.scss"></style>
