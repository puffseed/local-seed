<!--
  业务说明：coding-ui · 全局【标签】组件
  - 业务参考 Element Plus Tag：type（primary/success/info/warning/danger）+ effect（light/dark/plain）
  - 能力：高度统一 24px · 圆角 · 自定义色值
  - 增删改：
    · 删除：closable + @close
    · 编辑：editable + v-model，点击文案进入行内编辑（Enter / blur 确认，Esc 取消）
    · 新增：addable 虚线入口，确认后派发 @add
  - 下拉选择：options 传入即进入下拉形态（v-model 绑定选中 value），点击展开
    玻璃浮层单选，选项以标签（胶囊）形态展示、颜色从五档语义色随机分配且同组互不重复，
    选中项反白高亮；选中回写 v-model 并派发 @change；浮层 Teleport 至 body、
    fixed 定位跟随标签（滚动 / 缩放重算），Esc / 外点收起（与 FilterIcon 同范式）
  - 效果：light 软底无描边（默认）/ dark 实心 / plain 描边淡底（基座样式，无额外修饰类）
  - 约定：样式统一走站点 Token

  ========== 使用示例 ==========
  <SeedTag type="primary" effect="plain" round closable @close="handleClose">计算器</SeedTag>
  <SeedTag v-model="name" editable closable @close="remove" />
  <SeedTag addable @add="(v) => tags.push(v)" />
  <SeedTag v-model="status" :options="[{ value: 'on', label: '启用' }, { value: 'off', label: '停用' }]" @change="onChange" />
-->
<script lang="ts">
export type { TagType, TagEffect, TagOption } from './types'
</script>

<script setup lang="ts">
import type { TagType, TagEffect, TagOption } from './types'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

defineOptions({ name: 'SeedTag' })




const model = defineModel<string>({ default: '' })

const props = withDefaults(
  defineProps<{
    /** 语义色 */
    type?: TagType
    /** 圆角胶囊 */
    round?: boolean
    /** 可关闭（删除） */
    closable?: boolean
    /** 可编辑（需 v-model） */
    editable?: boolean
    /** 新增入口（虚线 + 号；与展示态互斥） */
    addable?: boolean
    /** 编辑 / 新增输入占位；addable 未编辑时按钮文案 */
    placeholder?: string
    /** 效果：light 浅底 / dark 深底 / plain 描边 */
    effect?: TagEffect
    /** 关闭时是否禁用过渡动画 */
    disableTransitions?: boolean
    /** 自定义主色（覆盖 type 对应色值） */
    color?: string
    /** 下拉选项（传入即进入下拉选择形态，v-model 绑定选中 value） */
    options?: TagOption[]
    /** 下拉形态无障碍组名 */
    ariaLabel?: string
  }>(),
  {
    type: 'primary',
    round: false,
    closable: false,
    editable: false,
    addable: false,
    placeholder: '',
    effect: 'light',
    disableTransitions: false,
    color: '',
    options: () => [],
    ariaLabel: '',
  },
)

const emit = defineEmits<{
  /** 点击关闭（删除） */
  close: [event: MouseEvent]
  /** 新增确认（trim 后非空） */
  add: [value: string]
  /** 下拉选中变化（与 v-model 同步后再派发） */
  change: [value: string]
}>()

const editing = ref(false)
const draft = ref('')
const inputRef = ref<HTMLInputElement | null>(null)

/** 下拉形态（options 非空即生效） */
const selectable = computed(() => props.options.length > 0)
const open = ref(false)
/** 触发元素节点（浮层定位 / 外点判定基准） */
const rootRef = ref<HTMLElement | null>(null)
/** 下拉浮层节点（视口钳制用） */
const menuRef = ref<HTMLElement | null>(null)
/** 下拉 fixed 定位样式（Teleport 至 body，按触发标签矩形实时计算） */
const menuStyle = ref<Record<string, string>>({})

const EDGE = 8
/** 触发标签 → 浮层的垂直间距 */
const MENU_GAP = 8

/** 下拉形态展示文案（选中项 label，缺省回退 value） */
const selectedLabel = computed(() => {
  const hit = props.options.find((item) => item.value === model.value)
  return hit?.label || (model.value ? String(model.value) : props.placeholder)
})

/** 下拉选项配色池：五档语义色洗牌分配，同组互不重复 */
const OPTION_COLORS: TagType[] = ['primary', 'success', 'info', 'warning', 'danger']

/** 选项 → 语义色映射（洗牌后按序取用；选项多于五色时循环，但同组 UI 可见项尽量不重复） */
const optionColors = computed<TagType[]>(() => {
  const pool = [...OPTION_COLORS]
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  return props.options.map((_, index) => pool[index % pool.length])
})

/** 依据标签矩形计算下拉 fixed 定位（左缘对齐标签） */
function updateMenuPosition() {
  const root = rootRef.value
  if (!root) return
  const rect = root.getBoundingClientRect()
  menuStyle.value = {
    position: 'fixed',
    top: `${rect.bottom + MENU_GAP}px`,
    left: `${rect.left}px`,
    zIndex: '2200',
  }
  void nextTick(() => clampMenuToViewport())
}

/** 将已渲染浮层平移进视口（窄屏不裁切） */
function clampMenuToViewport() {
  const el = menuRef.value
  if (!el) return
  const box = el.getBoundingClientRect()
  const vw = window.innerWidth
  let dx = 0
  if (box.right > vw - EDGE) dx = vw - EDGE - box.right
  if (box.left + dx < EDGE) dx = EDGE - box.left
  if (!dx) return
  const prev = menuStyle.value
  const left = Number.parseFloat(String(prev.left ?? '0')) || 0
  menuStyle.value = { ...prev, left: `${left + dx}px` }
}

function toggleMenu() {
  if (!selectable.value) return
  open.value = !open.value
}

/** 下拉选中：回写 v-model 并派发 change（同值不重复派发） */
function handleSelect(value: string) {
  open.value = false
  if (value === model.value) return
  model.value = value
  emit('change', value)
}

function onDocPointerDown(event: PointerEvent) {
  if (!open.value) return
  const target = event.target as Node | null
  if (rootRef.value?.contains(target)) return
  // 浮层已 Teleport 至 body：点击浮层内部不关闭
  if (menuRef.value?.contains(target)) return
  open.value = false
}

function onEscKeydown(event: KeyboardEvent) {
  if (open.value && event.key === 'Escape') open.value = false
}

/** 开合期间跟随滚动 / 缩放重算定位（捕获阶段监听，覆盖内部滚动容器） */
watch(open, (value) => {
  if (value) {
    updateMenuPosition()
    window.addEventListener('scroll', updateMenuPosition, true)
    window.addEventListener('resize', updateMenuPosition)
  } else {
    window.removeEventListener('scroll', updateMenuPosition, true)
    window.removeEventListener('resize', updateMenuPosition)
  }
})

onMounted(() => {
  document.addEventListener('pointerdown', onDocPointerDown)
  document.addEventListener('keydown', onEscKeydown)
})

onBeforeUnmount(() => {
  // 卸载时同步收起浮层并解除监听（防孤儿浮层残留）
  open.value = false
  document.removeEventListener('pointerdown', onDocPointerDown)
  document.removeEventListener('keydown', onEscKeydown)
  window.removeEventListener('scroll', updateMenuPosition, true)
  window.removeEventListener('resize', updateMenuPosition)
})

/** 新增入口默认文案 */
const addLabel = computed(() => props.placeholder || '新增')

/** 编辑 / 新增输入占位 */
const inputPlaceholder = computed(() => {
  if (props.placeholder) return props.placeholder
  return props.addable ? '请输入标签' : '请输入'
})

/** 自定义色值派生样式（覆盖语义色） */
const customStyle = computed(() => {
  if (!props.color) return undefined
  const style: Record<string, string> = { '--senro-tag-color': props.color }
  if (props.effect === 'light') {
    style['--senro-tag-bg'] = `color-mix(in srgb, ${props.color} 12%, transparent)`
    style['--senro-tag-border'] = `color-mix(in srgb, ${props.color} 30%, transparent)`
  } else if (props.effect === 'dark') {
    style['--senro-tag-bg'] = props.color
    style['--senro-tag-border'] = props.color
  }
  return style
})

/** 进入行内编辑 */
async function startEdit() {
  if (!props.editable && !props.addable) return
  draft.value = props.addable ? '' : model.value
  editing.value = true
  await nextTick()
  inputRef.value?.focus()
  inputRef.value?.select()
}

/** 确认编辑 / 新增 */
function confirmEdit() {
  if (!editing.value) return
  const value = draft.value.trim()
  editing.value = false
  if (props.addable) {
    draft.value = ''
    if (value) emit('add', value)
    return
  }
  if (props.editable) model.value = value
}

/** 取消编辑 */
function cancelEdit() {
  editing.value = false
  draft.value = ''
}

/** 输入键盘 */
function onInputKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter') {
    event.preventDefault()
    confirmEdit()
  } else if (event.key === 'Escape') {
    event.preventDefault()
    cancelEdit()
  }
}

/** 关闭（删除） */
function handleClose(event: MouseEvent) {
  event.stopPropagation()
  emit('close', event)
}
</script>

<template>
  <span
    ref="rootRef"
    class="senro-tag"
    :class="[
      `senro-tag--${type}`,
      {
        'senro-tag--light': effect === 'light',
        'senro-tag--dark': effect === 'dark',
        'senro-tag--round': round,
        'senro-tag--addable': addable,
        'senro-tag--editing': editing,
        'senro-tag--no-transition': disableTransitions,
        'senro-tag--selectable': selectable,
        'senro-tag--select-open': selectable && open,
      },
    ]"
    :style="customStyle"
    :role="selectable ? 'combobox' : undefined"
    :aria-expanded="selectable ? open : undefined"
    :aria-haspopup="selectable ? 'listbox' : undefined"
    :aria-label="selectable ? ariaLabel || '选择标签' : undefined"
    :tabindex="selectable ? 0 : undefined"
    @keydown.enter.prevent="selectable ? toggleMenu() : undefined"
    @keydown.space.prevent="selectable ? toggleMenu() : undefined"
  >
    <input
      v-if="editing"
      ref="inputRef"
      v-model="draft"
      class="senro-tag__input"
      type="text"
      :placeholder="inputPlaceholder"
      :aria-label="addable ? '新增标签' : '编辑标签'"
      @keydown="onInputKeydown"
      @blur="confirmEdit"
    />

    <template v-else-if="addable">
      <button type="button" class="senro-tag__add" @click="startEdit">
        <svg class="senro-tag__add-icon" viewBox="0 0 12 12" width="12" height="12" fill="none" aria-hidden="true">
          <path d="M6 2.5v7M2.5 6h7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
        </svg>
        <span class="senro-tag__add-label">{{ addLabel }}</span>
      </button>
    </template>

    <template v-else>
      <span
        class="senro-tag__text"
        :class="{ 'senro-tag__text--editable': editable }"
        :tabindex="editable ? 0 : undefined"
        :role="editable ? 'button' : undefined"
        :aria-label="editable ? '编辑标签' : undefined"
        @click="editable ? startEdit() : selectable ? toggleMenu() : undefined"
        @keydown.enter.prevent="editable ? startEdit() : undefined"
      >
        <slot>{{ selectable ? selectedLabel : model }}</slot>
      </span>
      <button
        v-if="closable && !selectable"
        type="button"
        class="senro-tag__close"
        aria-label="删除标签"
        @click="handleClose"
      >
        <svg viewBox="0 0 24 24" width="12" height="12" fill="none" aria-hidden="true">
          <path d="m7 7 10 10M17 7 7 17" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
        </svg>
      </button>
      <svg
        v-if="selectable"
        class="senro-tag__caret"
        viewBox="0 0 24 24"
        width="12"
        height="12"
        fill="none"
        aria-hidden="true"
      >
        <path d="m6 9 6 6 6-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    </template>

    <!-- 下拉浮层 Teleport 至 body：fixed 定位跟随标签，规避层叠上下文遮挡（与 FilterIcon 同范式） -->
    <Teleport to="body">
      <div
        v-if="open && selectable"
        ref="menuRef"
        class="senro-tag__menu"
        role="listbox"
        :aria-label="ariaLabel || '选择标签'"
        :style="menuStyle"
      >
        <button
          v-for="(opt, index) in options"
          :key="opt.value"
          type="button"
          class="senro-tag__menu-item"
          :class="{ 'senro-tag__menu-item--active': model === opt.value }"
          role="option"
          :aria-selected="model === opt.value"
          @click="handleSelect(opt.value)"
        >
          <span class="senro-tag__option-tag" :class="`senro-tag--${optionColors[index]}`">{{ opt.label }}</span>
        </button>
      </div>
    </Teleport>
  </span>
</template>

<style lang="scss" scoped src="./index.scss"></style>
