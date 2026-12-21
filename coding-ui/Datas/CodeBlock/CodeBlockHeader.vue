<!--
  CodeBlock 标题栏：折叠 / 名称 / 语言 / 风格 / 复制 / 更多 + 显隐标题栏
-->
<script setup lang="ts">
import SeedButton from '../../Basics/Button/index.vue'
import SeedCopyIcon from '../../Basics/CopyIcon/index.vue'

defineOptions({ name: 'CodeBlockHeader' })

defineProps<{
  collapsed: boolean
  headerHidden: boolean
  toolbarVisible: boolean
  isPreviewMode: boolean
  isEditMode: boolean
  disabled: boolean
  readonly: boolean
  blockTitle: string
  titlePlaceholder: string
  activeLanguageLabel: string
  activeThemeLabel: string
  primaryMenuKind: 'lang' | 'theme' | 'more' | null
  code: string
}>()

const emit = defineEmits<{
  toggleCollapsed: []
  titleInput: [event: Event]
  clearTitle: []
  hideHeader: []
  showHeader: []
  openPrimary: [key: 'lang' | 'theme' | 'more', trigger: HTMLElement]
  scheduleClosePrimary: []
  primaryClick: [key: 'lang' | 'theme' | 'more', event: MouseEvent]
  copied: [success: boolean]
}>()
</script>

<template>
  <div v-show="!headerHidden" class="senro-code-block__header">
    <button
      type="button"
      class="senro-code-block__fold"
      :aria-expanded="!collapsed"
      :aria-label="collapsed ? '展开代码块' : '折叠代码块'"
      @click="emit('toggleCollapsed')"
    >
      <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true">
        <path
          d="m6 9 6 6 6-6"
          fill="none"
          stroke="currentColor"
          stroke-width="2.4"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </button>

    <div class="senro-code-block__toolbar" :class="{ 'is-visible': toolbarVisible }">
      <div class="senro-code-block__title-wrap">
        <span
          v-if="isPreviewMode"
          class="senro-code-block__title senro-code-block__title--static"
          :title="blockTitle"
        >{{ blockTitle || '—' }}</span>
        <input
          v-else
          class="senro-code-block__title"
          type="text"
          :value="blockTitle"
          :placeholder="titlePlaceholder"
          :disabled="disabled"
          :readonly="readonly"
          aria-label="代码块名称"
          @input="emit('titleInput', $event)"
        />
        <button
          v-if="isEditMode && blockTitle && !disabled && !readonly"
          type="button"
          class="senro-code-block__title-clear"
          aria-label="清空代码块名称"
          @click="emit('clearTitle')"
        >
          <svg viewBox="0 0 24 24" width="12" height="12" fill="none" aria-hidden="true">
            <path
              d="m7 7 10 10M17 7 7 17"
              stroke="currentColor"
              stroke-width="1.9"
              stroke-linecap="round"
            />
          </svg>
        </button>
      </div>

      <div class="senro-code-block__actions">
        <button
          v-if="isEditMode"
          type="button"
          class="senro-code-block__select"
          :class="{ 'is-open': primaryMenuKind === 'lang' }"
          :disabled="disabled"
          aria-haspopup="listbox"
          :aria-expanded="primaryMenuKind === 'lang'"
          aria-label="切换语言"
          @mouseenter="emit('openPrimary', 'lang', $event.currentTarget as HTMLElement)"
          @mouseleave="emit('scheduleClosePrimary')"
          @focus="emit('openPrimary', 'lang', $event.currentTarget as HTMLElement)"
          @click="emit('primaryClick', 'lang', $event)"
        >
          <span>{{ activeLanguageLabel }}</span>
          <svg class="senro-code-block__chevron" viewBox="0 0 24 24" width="12" height="12" aria-hidden="true">
            <path
              d="m6 9 6 6 6-6"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>
        <span v-else class="senro-code-block__lang-static" :title="activeLanguageLabel">
          {{ activeLanguageLabel }}
        </span>

        <span class="senro-code-block__divider" aria-hidden="true" />

        <button
          type="button"
          class="senro-code-block__select"
          :class="{ 'is-open': primaryMenuKind === 'theme' }"
          :disabled="disabled"
          aria-haspopup="listbox"
          :aria-expanded="primaryMenuKind === 'theme'"
          aria-label="切换风格"
          @mouseenter="emit('openPrimary', 'theme', $event.currentTarget as HTMLElement)"
          @mouseleave="emit('scheduleClosePrimary')"
          @focus="emit('openPrimary', 'theme', $event.currentTarget as HTMLElement)"
          @click="emit('primaryClick', 'theme', $event)"
        >
          <span>{{ activeThemeLabel }}</span>
          <svg class="senro-code-block__chevron" viewBox="0 0 24 24" width="12" height="12" aria-hidden="true">
            <path
              d="m6 9 6 6 6-6"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>

        <span class="senro-code-block__divider" aria-hidden="true" />

        <SeedCopyIcon
          class="senro-code-block__copy"
          :text="code"
          size="small"
          label="复制代码"
          success-label="已复制"
          :disabled="disabled || !code"
          @copied="emit('copied', $event)"
        />

        <button
          v-if="isEditMode"
          type="button"
          class="senro-code-block__more"
          :class="{ 'is-open': primaryMenuKind === 'more' }"
          :disabled="disabled"
          aria-haspopup="menu"
          :aria-expanded="primaryMenuKind === 'more'"
          aria-label="更多设置"
          @mouseenter="emit('openPrimary', 'more', $event.currentTarget as HTMLElement)"
          @mouseleave="emit('scheduleClosePrimary')"
          @focus="emit('openPrimary', 'more', $event.currentTarget as HTMLElement)"
          @click="emit('primaryClick', 'more', $event)"
        >
          <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
            <circle cx="5" cy="12" r="1.6" fill="currentColor" />
            <circle cx="12" cy="12" r="1.6" fill="currentColor" />
            <circle cx="19" cy="12" r="1.6" fill="currentColor" />
          </svg>
        </button>
      </div>
    </div>

    <SeedButton
      type="secondary"
      category="circle"
      size="small"
      class="senro-code-block__hide-header"
      aria-label="隐藏标题栏"
      title="隐藏标题栏"
      @click="emit('hideHeader')"
    >
      <template #icon>
        <svg viewBox="0 0 24 24" width="12" height="12" fill="none" aria-hidden="true">
          <path
            d="m6 15 6-6 6 6"
            stroke="currentColor"
            stroke-width="2.2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </template>
    </SeedButton>
  </div>

  <SeedButton
    v-if="headerHidden"
    type="secondary"
    category="circle"
    size="small"
    class="senro-code-block__show-header"
    aria-label="显示标题栏"
    title="显示标题栏"
    @click="emit('showHeader')"
  >
    <template #icon>
      <svg viewBox="0 0 24 24" width="12" height="12" fill="none" aria-hidden="true">
        <path
          d="m6 9 6 6 6-6"
          stroke="currentColor"
          stroke-width="2.2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </template>
  </SeedButton>
</template>
