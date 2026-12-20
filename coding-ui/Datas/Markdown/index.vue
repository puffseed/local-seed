<!--
  业务说明：coding-ui · 全局【Markdown 编辑器】（纯手写，零 md-editor-v3）
  - 形态：顶部模式条（Tabs slider：编辑 / 对比 / 预览）+ 工具栏 + 主体
  - 编辑区：原生 textarea；预览：本目录 renderMarkdown 轻量渲染
  - 工具栏：加粗 / 斜体 / 删除线 / 标题 / 引用 / 列表 / 代码 / 链接 / 图片 /
    表格 / 保存 / 导入 / 导出（选区改写参考 cm-md-editor / SimpleMDE 思路）
  - 快捷键：Ctrl/Cmd+B 加粗 · Ctrl/Cmd+I 斜体 · Ctrl/Cmd+S 保存
  - 图片：本地选择经 uploadImage 上传后插入；未配置时提示 upload-error
  - v-model 双向绑定 Markdown 源；theme 可选，缺省跟随站点外观

  ========== 使用示例 ==========
  <SeedMarkdown v-model="content" placeholder="请输入…" :height="420" :upload-image="uploadImage" @save="onSave" @upload-error="notify" />
  <SeedMarkdown v-model="content" theme="dark" />
-->
<script lang="ts">
export type { MarkdownViewMode } from './types'
</script>

<script setup lang="ts">
import SeedTabs from '../../Navigations/Tabs/index.vue'
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { renderMarkdown } from './renderMarkdown'
import { insertSnippet, prefixLine, wrapSelection } from './useMarkdownToolbar'
import type { MarkdownViewMode } from './types'

defineOptions({ name: 'SeedMarkdown' })

const content = defineModel<string>({ default: '' })

const props = withDefaults(
  defineProps<{
    placeholder?: string
    /** 编辑器高度（px）；不传则撑满父容器 */
    height?: number
    /** 图片上传（返回公网 URL）；未传则本地选图会 upload-error */
    uploadImage?: (file: File) => Promise<string>
    theme?: 'light' | 'dark'
  }>(),
  {
    placeholder: '请输入内容…（支持 Markdown 语法与快捷键）',
    height: undefined,
    uploadImage: undefined,
    theme: undefined,
  },
)

const emit = defineEmits<{
  save: []
  'upload-error': [message: string]
}>()

const viewMode = ref<MarkdownViewMode>('compare')
const viewModeOptions = [
  { name: 'edit', label: '编辑' },
  { name: 'compare', label: '对比' },
  { name: 'preview', label: '预览' },
]

const textareaRef = ref<HTMLTextAreaElement | null>(null)
const importInput = ref<HTMLInputElement | null>(null)
const imageInput = ref<HTMLInputElement | null>(null)

const IMAGE_SIZE_LIMIT = 2 * 1024 * 1024

const editorBodyStyle = computed(() =>
  props.height != null ? { height: `${props.height}px` } : undefined,
)

const previewHtml = computed(() => renderMarkdown(content.value || ''))

const charCount = computed(() => (content.value || '').length)

/* ===== 主题 ===== */
function readDomTheme(): 'light' | 'dark' {
  if (typeof document === 'undefined') return 'light'
  const attr = document.documentElement.getAttribute('data-theme')
  if (attr === 'dark' || attr === 'light') return attr
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

const autoTheme = ref<'light' | 'dark'>('light')
let themeObserver: MutationObserver | null = null

const editorTheme = computed(() => props.theme ?? autoTheme.value)

onMounted(() => {
  autoTheme.value = readDomTheme()
  if (typeof document === 'undefined') return
  themeObserver = new MutationObserver(() => {
    autoTheme.value = readDomTheme()
  })
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  })
})

onBeforeUnmount(() => {
  themeObserver?.disconnect()
  themeObserver = null
})

/* ===== 选区改写 ===== */
async function applyEdit(result: { value: string; selectionStart: number; selectionEnd: number }) {
  content.value = result.value
  await nextTick()
  const el = textareaRef.value
  if (!el) return
  el.focus()
  el.setSelectionRange(result.selectionStart, result.selectionEnd)
}

function withSelection(
  mutate: (value: string, start: number, end: number) => { value: string; selectionStart: number; selectionEnd: number },
) {
  const el = textareaRef.value
  if (!el) return
  void applyEdit(mutate(el.value, el.selectionStart, el.selectionEnd))
}

function onBold() {
  withSelection((v, s, e) => wrapSelection(v, s, e, '**', '**', '加粗文本'))
}
function onItalic() {
  withSelection((v, s, e) => wrapSelection(v, s, e, '*', '*', '斜体文本'))
}
function onStrike() {
  withSelection((v, s, e) => wrapSelection(v, s, e, '~~', '~~', '删除线'))
}
function onHeading() {
  withSelection((v, s, e) => prefixLine(v, s, e, '## '))
}
function onQuote() {
  withSelection((v, s, e) => prefixLine(v, s, e, '> '))
}
function onUl() {
  withSelection((v, s, e) => prefixLine(v, s, e, '- '))
}
function onOl() {
  withSelection((v, s, e) => prefixLine(v, s, e, '1. '))
}
function onInlineCode() {
  withSelection((v, s, e) => wrapSelection(v, s, e, '`', '`', 'code'))
}
function onCodeBlock() {
  withSelection((v, s, e) =>
    insertSnippet(v, s, e, `\n\`\`\`\n${v.slice(s, e) || 'code'}\n\`\`\`\n`, 5),
  )
}
function onLink() {
  withSelection((v, s, e) => {
    const selected = v.slice(s, e) || '链接文案'
    return wrapSelection(v, s, e, '[', '](https://)', selected)
  })
}
function onTable() {
  withSelection((v, s, e) =>
    insertSnippet(v, s, e, '\n| 列1 | 列2 |\n| --- | --- |\n| 内容 | 内容 |\n'),
  )
}

function triggerImage() {
  imageInput.value?.click()
}

async function handleImageFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  if (!props.uploadImage) {
    emit('upload-error', '当前未配置图片上传，请手动插入 ![说明](图片地址)')
    return
  }
  if (file.size > IMAGE_SIZE_LIMIT) {
    emit('upload-error', `图片 ${file.name} 超过 2MB，已跳过`)
    return
  }
  try {
    const url = await props.uploadImage(file)
    if (!url) return
    withSelection((v, s, e) => insertSnippet(v, s, e, `![${file.name}](${url})`))
  } catch (err) {
    const message = err instanceof Error && err.message ? err.message : `图片 ${file.name} 上传失败`
    emit('upload-error', message)
  }
}

function triggerImport() {
  importInput.value?.click()
}

async function handleImportFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  content.value = await file.text()
}

function handleExport() {
  const blob = new Blob([content.value], { type: 'text/markdown;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `${new Date().toISOString().slice(0, 10)}.md`
  anchor.click()
  URL.revokeObjectURL(url)
}

function onSave() {
  emit('save')
}

/** 工具栏图标按钮（Element/SimpleMDE 风格 SVG，均走 currentColor） */
type IconTool = { key: string; label: string; paths: string[]; run: () => void }
/** 加粗 / 斜体 / 删除线：与其余工具栏按钮统一为图标 */
const formatIconTools: IconTool[] = [
  {
    key: 'bold',
    label: '加粗',
    paths: ['M6 4h7a4 4 0 0 1 0 8H6z', 'M6 12h8a4 4 0 0 1 0 8H6z'],
    run: onBold,
  },
  {
    key: 'italic',
    label: '斜体',
    paths: ['M19 4h-9', 'M14 20H5', 'M15 4l-6 16'],
    run: onItalic,
  },
  {
    key: 'strike',
    label: '删除线',
    paths: ['M16 4H9a3 3 0 0 0-2.83 4', 'M14 12a4 4 0 0 1 0 8H6', 'M4 12h16'],
    run: onStrike,
  },
]
const iconToolGroups: IconTool[][] = [
  [
    {
      key: 'quote',
      label: '引用',
      paths: [
        'M16 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2c-1.9 0-3.5 1.1-4.2 2.7',
        'M5 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2c-1.9 0-3.5 1.1-4.2 2.7',
      ],
      run: onQuote,
    },
    {
      key: 'ul',
      label: '无序列表',
      paths: ['M3 6h.01', 'M3 12h.01', 'M3 18h.01', 'M8 6h13', 'M8 12h13', 'M8 18h13'],
      run: onUl,
    },
    {
      key: 'ol',
      label: '有序列表',
      paths: [
        'M10 6h11',
        'M10 12h11',
        'M10 18h11',
        'M4 6h1v4',
        'M4 10h2',
        'M6 18H4c0-1 2-2 2-3s-1-1.5-2-1',
      ],
      run: onOl,
    },
  ],
  [
    {
      key: 'inline-code',
      label: '行内代码',
      paths: ['m16 18 6-6-6-6', 'M8 6l-6 6 6 6'],
      run: onInlineCode,
    },
    {
      key: 'code-block',
      label: '代码块',
      paths: [
        'M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z',
        'm10 9-2 3 2 3',
        'm14 9 2 3-2 3',
      ],
      run: onCodeBlock,
    },
    {
      key: 'link',
      label: '链接',
      paths: [
        'M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71',
        'M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71',
      ],
      run: onLink,
    },
    {
      key: 'image',
      label: '图片',
      paths: [
        'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z',
        'M8.5 7a1.5 1.5 0 1 0 0 3 1.5 1.5 0 1 0 0-3',
        'm21 15-5-5L5 21',
      ],
      run: triggerImage,
    },
    {
      key: 'table',
      label: '表格',
      paths: [
        'M4 4h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Z',
        'M9 4v16',
        'M15 4v16',
        'M3 10h18',
        'M3 15h18',
      ],
      run: onTable,
    },
  ],
  [
    {
      key: 'save',
      label: '保存',
      paths: [
        'M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z',
        'M17 21v-8H7v8',
        'M7 3v5h8',
      ],
      run: onSave,
    },
    {
      key: 'import',
      label: '导入',
      paths: ['M12 3v12', 'm7 10 5 5 5-5', 'M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2'],
      run: triggerImport,
    },
    {
      key: 'export',
      label: '导出',
      paths: ['M12 15V3', 'm7 8 5-5 5 5', 'M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2'],
      run: handleExport,
    },
  ],
]

function onKeydown(event: KeyboardEvent) {
  const mod = event.metaKey || event.ctrlKey
  if (!mod) return
  const key = event.key.toLowerCase()
  if (key === 'b') {
    event.preventDefault()
    onBold()
  } else if (key === 'i') {
    event.preventDefault()
    onItalic()
  } else if (key === 's') {
    event.preventDefault()
    onSave()
  }
}
</script>

<template>
  <div
    class="senro-md-editor"
    :class="{
      'senro-md-editor--fill': height == null,
      'senro-md-editor--dark': editorTheme === 'dark',
    }"
  >
    <div class="senro-md-editor__bar">
      <SeedTabs
        v-model="viewMode"
        variant="slider"
        size="small"
        aria-label="编辑器视图模式"
        :items="viewModeOptions"
      />
      <input ref="importInput" type="file" accept=".md,.markdown,.txt" hidden @change="handleImportFile">
      <input ref="imageInput" type="file" accept="image/*" hidden @change="handleImageFile">
    </div>

    <div
      v-show="viewMode !== 'preview'"
      class="senro-md-editor__toolbar"
      role="toolbar"
      aria-label="Markdown 工具栏"
    >
      <SeedTooltip
        v-for="tool in formatIconTools"
        :key="tool.key"
        :content="tool.label"
        placement="top"
      >
        <button type="button" class="senro-md-editor__tool" :aria-label="tool.label" @click="tool.run">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path v-for="(d, pathIndex) in tool.paths" :key="pathIndex" :d="d" />
          </svg>
        </button>
      </SeedTooltip>
      <span class="senro-md-editor__sep" />
      <button type="button" class="senro-md-editor__tool" title="标题" @click="onHeading">H</button>
      <template v-for="(group, groupIndex) in iconToolGroups" :key="groupIndex">
        <span v-if="groupIndex > 0" class="senro-md-editor__sep" />
        <SeedTooltip
          v-for="tool in group"
          :key="tool.key"
          :content="tool.label"
          placement="top"
        >
          <button type="button" class="senro-md-editor__tool" :aria-label="tool.label" @click="tool.run">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path v-for="(d, pathIndex) in tool.paths" :key="pathIndex" :d="d" />
            </svg>
          </button>
        </SeedTooltip>
      </template>
    </div>

    <div class="senro-md-editor__main" :style="editorBodyStyle">
      <div
        v-show="viewMode !== 'preview'"
        class="senro-md-editor__pane senro-md-editor__pane--edit"
        :class="{ 'senro-md-editor__pane--half': viewMode === 'compare' }"
      >
        <textarea
          ref="textareaRef"
          v-model="content"
          class="senro-md-editor__textarea"
          :placeholder="placeholder"
          spellcheck="false"
          @keydown="onKeydown"
        />
      </div>

      <div
        v-show="viewMode !== 'edit'"
        class="senro-md-editor__pane senro-md-editor__pane--preview"
        :class="{ 'senro-md-editor__pane--half': viewMode === 'compare' }"
      >
        <div class="senro-md-html" v-html="previewHtml" />
      </div>
    </div>

    <div class="senro-md-editor__footer">
      <span>{{ charCount }} 字符</span>
    </div>
  </div>
</template>

<style lang="scss" scoped src="./index.scss"></style>
<style lang="scss" src="./mdHtml.scss"></style>
