<!--
  业务说明：coding-ui · 【字体文件预览】组件
  - 用途：ttf / otf / woff / woff2 / eot / ttc / zip(内含字体) 内嵌预览
  - 能力：fetch 二进制 → 魔数校验 → zip 内取首个字体 → blob URL 注册 FontFace → document.fonts.load
    （加载逻辑内联于本组件，规避云存储 Content-Disposition:attachment）；失败缺省
  - 约定：样式走站点 Token；不引入第三方字体解析库

  ========== 使用示例 ==========
  <SeedFontPre src="https://example.com/Basteleur.ttf" title="Basteleur" />
  <SeedFontPre :src="fontUrl" ext="ttf" height="60dvh" @error="notify" />
  <SeedFontPre :src="fontUrl" :sample-lines="['品牌样张', 'The quick brown fox']" />
-->
<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'

defineOptions({ name: 'SeedFontPre' })


/** 默认中英文 pangram 样张（无品牌硬编码；业务可经 sampleLines 全量覆盖） */
const DEFAULT_SAMPLE_LINES: readonly string[] = [
  'Aa Bb Cc 0123',
  'The quick brown fox jumps over the lazy dog',
  '独在异乡为异客，每逢佳节倍思亲。',
  'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  'abcdefghijklmnopqrstuvwxyz',
  '0123456789 ％ ￥ ＆ ＠ ＃',
]

/* ===== 字体二进制加载（内联；调用方负责卸载时 delete + revokeObjectURL） ===== */

const FONT_FILE_EXTS = ['ttf', 'otf', 'woff', 'woff2', 'eot', 'ttc'] as const

const FONT_EXT_RE = /\.(ttf|otf|woff2?|eot|ttc)$/i

type LoadFontFaceResult = {
  face: FontFace
  /** blob: URL；卸载时需 URL.revokeObjectURL */
  objectUrl: string
  family: string
}

function extOfName(name: string): string {
  const m = String(name || '')
    .toLowerCase()
    .match(/\.([a-z0-9]+)$/)
  return m?.[1] || ''
}

function mimeForExt(ext: string): string {
  const map: Record<string, string> = {
    ttf: 'font/ttf',
    otf: 'font/otf',
    woff: 'font/woff',
    woff2: 'font/woff2',
    eot: 'application/vnd.ms-fontobject',
    ttc: 'font/collection',
  }
  return map[ext] || 'application/octet-stream'
}

function formatForExt(ext: string): string {
  const map: Record<string, string> = {
    ttf: 'truetype',
    otf: 'opentype',
    woff: 'woff',
    woff2: 'woff2',
    eot: 'embedded-opentype',
    ttc: 'truetype',
  }
  return map[ext] || ''
}

/** 是否为字体容器 / 字体文件魔数 */
function detectFontKind(buf: ArrayBuffer): 'ttf' | 'otf' | 'woff' | 'woff2' | 'ttc' | 'zip' | '' {
  const u = new Uint8Array(buf)
  if (u.length < 4) return ''
  // ZIP
  if (u[0] === 0x50 && u[1] === 0x4b) return 'zip'
  // woff2
  if (u[0] === 0x77 && u[1] === 0x4f && u[2] === 0x46 && u[3] === 0x32) return 'woff2'
  // woff
  if (u[0] === 0x77 && u[1] === 0x4f && u[2] === 0x46 && u[3] === 0x46) return 'woff'
  // otf (OTTO)
  if (u[0] === 0x4f && u[1] === 0x54 && u[2] === 0x54 && u[3] === 0x4f) return 'otf'
  // ttc (ttcf)
  if (u[0] === 0x74 && u[1] === 0x74 && u[2] === 0x63 && u[3] === 0x66) return 'ttc'
  // ttf (00 01 00 00) / true / typ1
  if (u[0] === 0x00 && u[1] === 0x01 && u[2] === 0x00 && u[3] === 0x00) return 'ttf'
  if (u[0] === 0x74 && u[1] === 0x72 && u[2] === 0x75 && u[3] === 0x65) return 'ttf'
  return ''
}

/** ZIP 本地头字段为小端 */
function readU16LE(u: Uint8Array, o: number): number {
  return u[o] | (u[o + 1] << 8)
}

function readU32LE(u: Uint8Array, o: number): number {
  return (u[o] | (u[o + 1] << 8) | (u[o + 2] << 16) | (u[o + 3] << 24)) >>> 0
}

/** 从 zip 中取出第一个字体文件（支持 store / deflate） */
async function extractFontFromZip(buf: ArrayBuffer): Promise<{ data: ArrayBuffer; ext: string }> {
  const u = new Uint8Array(buf)
  let offset = 0
  while (offset + 30 < u.length) {
    // Local file header
    if (readU32LE(u, offset) !== 0x04034b50) break
    const method = readU16LE(u, offset + 8)
    const compSize = readU32LE(u, offset + 18)
    const nameLen = readU16LE(u, offset + 26)
    const extraLen = readU16LE(u, offset + 28)
    const nameStart = offset + 30
    const nameBytes = u.subarray(nameStart, nameStart + nameLen)
    const name = new TextDecoder().decode(nameBytes)
    const dataStart = nameStart + nameLen + extraLen
    const dataEnd = dataStart + compSize
    if (dataEnd > u.length) break

    const isDir = name.endsWith('/')
    const ext = extOfName(name)
    const isFont = !isDir && FONT_FILE_EXTS.includes(ext as (typeof FONT_FILE_EXTS)[number])

    if (isFont) {
      const sliced = u.subarray(dataStart, dataEnd)
      if (method === 0) {
        return { data: sliced.slice().buffer, ext }
      }
      if (method === 8 && typeof DecompressionStream !== 'undefined') {
        const ds = new DecompressionStream('deflate-raw')
        const stream = new Blob([sliced]).stream().pipeThrough(ds)
        const raw = await new Response(stream).arrayBuffer()
        return { data: raw, ext }
      }
    }

    offset = dataEnd
  }
  throw new Error('zip 内未找到字体文件')
}

async function withTimeout<T>(p: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([
      p,
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${label} 超时`)), ms)
      }),
    ])
  } finally {
    if (timer) clearTimeout(timer)
  }
}

/**
 * 加载并注册字体
 * @param src 公网直链（需 CORS）
 * @param family 唯一 font-family 名
 * @param extHint 后缀提示（url 无后缀时用；zip 时用于提示）
 */
async function loadFontFaceFromUrl(
  src: string,
  family: string,
  extHint = '',
): Promise<LoadFontFaceResult> {
  if (!src?.trim()) throw new Error('未提供字体地址')

  const res = await withTimeout(
    fetch(src, { mode: 'cors', credentials: 'omit' }),
    20000,
    '字体下载',
  )
  if (!res.ok) throw new Error(`字体下载失败 HTTP ${res.status}`)
  const raw = await res.arrayBuffer()
  if (!raw.byteLength) throw new Error('字体文件为空')

  let data = raw
  let ext = String(extHint || '')
    .toLowerCase()
    .replace(/^\./, '')

  const kind = detectFontKind(data)
  if (kind === 'zip' || ext === 'zip') {
    const extracted = await extractFontFromZip(data)
    data = extracted.data
    ext = extracted.ext
  } else if (kind) {
    ext = kind === 'ttf' || kind === 'otf' || kind === 'woff' || kind === 'woff2' || kind === 'ttc' ? kind : ext
  }

  if (!detectFontKind(data) && !FONT_FILE_EXTS.includes(ext as (typeof FONT_FILE_EXTS)[number])) {
    throw new Error('不是可识别的字体文件')
  }

  const objectUrl = URL.createObjectURL(new Blob([data], { type: mimeForExt(ext || 'ttf') }))
  const fmt = formatForExt(ext || 'ttf')
  const source = fmt ? `url("${objectUrl}") format('${fmt}')` : `url("${objectUrl}")`

  try {
    const face = new FontFace(family, source, { display: 'block' })
    await withTimeout(face.load(), 15000, '字体解析')
    document.fonts.add(face)
    // 显式 load 一次，确保样张节点立即切到新字型（避免仅靠自动回落）
    await document.fonts.load(`24px "${family}"`)
    return { face, objectUrl, family }
  } catch (err) {
    URL.revokeObjectURL(objectUrl)
    throw err
  }
}

const props = withDefaults(
  defineProps<{
    /** 字体文件地址（建议公网可访问 HTTPS） */
    src: string
    /** 字体名（缺省从 URL 文件名推断） */
    title?: string
    /** 文件后缀（云存储 URL 无后缀 / zip 包时传入） */
    ext?: string
    /** 预览区高度（CSS 值） */
    height?: string
    /**
     * 样张文案行（全量替换默认 pangram）
     * - 不传 / 空数组：使用通用中英文默认样张
     * - 业务品牌文案由此注入，组件内不写死产品名
     */
    sampleLines?: string[]
  }>(),
  {
    title: '',
    ext: '',
    height: '',
    sampleLines: undefined,
  },
)

const lines = computed(() => {
  const custom = props.sampleLines?.map((s) => s.trim()).filter(Boolean)
  return custom?.length ? custom : [...DEFAULT_SAMPLE_LINES]
})

const emit = defineEmits<{
  load: []
  error: [message: string]
}>()

type LoadStatus = 'loading' | 'ok' | 'fail'

const status = ref<LoadStatus>('loading')
const familyId = `senro-font-preview-${Math.random().toString(36).slice(2, 11)}`

let loadedFace: FontFace | null = null
let objectUrl = ''

const hasSrc = computed(() => Boolean(props.src?.trim()))

const boxHeight = computed(() => props.height || 'clamp(320px, 56dvh, 680px)')

function clearFace() {
  if (loadedFace) {
    document.fonts.delete(loadedFace)
    loadedFace = null
  }
  if (objectUrl) {
    URL.revokeObjectURL(objectUrl)
    objectUrl = ''
  }
}

async function loadFont() {
  clearFace()
  if (!hasSrc.value) {
    status.value = 'fail'
    emit('error', '未提供字体地址')
    return
  }
  status.value = 'loading'
  try {
    const result = await loadFontFaceFromUrl(props.src, familyId, props.ext)
    loadedFace = result.face
    objectUrl = result.objectUrl
    status.value = 'ok'
    emit('load')
  } catch (err) {
    status.value = 'fail'
    emit('error', err instanceof Error ? err.message : '字体加载失败，请稍后重试')
  }
}

watch(
  () => [props.src, props.ext] as const,
  () => {
    void loadFont()
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  clearFace()
})

function openInNewTab() {
  if (hasSrc.value) window.open(props.src, '_blank', 'noopener')
}
</script>

<template>
  <div class="senro-font-preview" :style="{ height: boxHeight }">
    <div
      v-if="status !== 'fail'"
      class="senro-font-preview__samples"
      :class="{ 'senro-font-preview__samples--loading': status === 'loading' }"
      :style="status === 'ok' ? { fontFamily: `'${familyId}', serif` } : undefined"
      role="status"
      :aria-label="title ? `字体样张：${title}` : '字体样张'"
      :aria-busy="status === 'loading'"
    >
      <p
        v-for="(line, index) in lines"
        :key="`${index}-${line.slice(0, 12)}`"
        class="senro-font-preview__line"
        :class="{
          'senro-font-preview__line--xl': index === 0,
          'senro-font-preview__line--md': index > 0 && index < 3,
          'senro-font-preview__line--sm': index >= 3,
        }"
      >
        {{ line }}
      </p>
    </div>

    <div v-else class="senro-font-preview__fallback" role="status">
      <SeedEmpty compact description="字体加载失败或地址无效" />
      <button v-if="hasSrc" type="button" class="senro-font-preview__retry" @click="openInNewTab">
        在新窗口打开
      </button>
    </div>
  </div>
</template>

<style lang="scss" scoped src="./index.scss"></style>
