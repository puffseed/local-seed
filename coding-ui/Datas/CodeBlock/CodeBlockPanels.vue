<!--
  CodeBlock Teleport 浮层：语言 / 风格 / 更多 + 字号/缩进子菜单
-->
<script setup lang="ts">
import { languageSupportsHighlight } from './highlight'
import { FONT_SIZE_OPTIONS, INDENT_WIDTH_OPTIONS } from './constants'
import {
  SENRO_CODE_BLOCK_THEMES,
  type CodeBlockIndentMode,
  type CodeBlockLanguage,
  type CodeBlockTheme,
} from './types'
import type { CodeBlockFontSize, CodeBlockIndentWidth } from './constants'
import type { CodeBlockMenuKey } from './useCodeBlockMenus'

defineOptions({ name: 'CodeBlockPanels' })

defineProps<{
  showPrimaryPanel: boolean
  showSubmenuPanel: boolean
  primaryMenuKind: 'lang' | 'theme' | 'more' | null
  openMenu: CodeBlockMenuKey
  menuStyle: Record<string, string>
  submenuStyle: Record<string, string>
  filteredLanguages: readonly CodeBlockLanguage[]
  activeLanguage: string
  activeTheme: CodeBlockTheme
  languageHighlightReady: boolean
}>()

const emit = defineEmits<{
  cancelClosePrimary: []
  scheduleClosePrimary: []
  cancelCloseSubmenu: []
  scheduleCloseSubmenu: []
  openSubmenu: [key: 'font' | 'indentMode' | 'indentWidth', trigger: HTMLElement]
  selectLanguage: [value: string]
  selectTheme: [value: CodeBlockTheme]
  autoIndent: []
  closeMenus: []
}>()

const menuPanelRef = defineModel<HTMLElement | null>('menuPanelRef', { default: null })
const submenuPanelRef = defineModel<HTMLElement | null>('submenuPanelRef', { default: null })
const languageSearchRef = defineModel<HTMLInputElement | null>('languageSearchRef', { default: null })
const languageQuery = defineModel<string>('languageQuery', { default: '' })
const wordWrap = defineModel<boolean>('wordWrap', { default: true })
const showLineNumbers = defineModel<boolean>('showLineNumbers', { default: true })
const syntaxHighlight = defineModel<boolean>('syntaxHighlight', { default: true })
const fontSize = defineModel<CodeBlockFontSize>('fontSize', { default: 13 })
const indentMode = defineModel<CodeBlockIndentMode>('indentMode', { default: 'space' })
const indentWidth = defineModel<CodeBlockIndentWidth>('indentWidth', { default: 2 })

function asHtmlEl(el: unknown): HTMLElement | null {
  return el instanceof HTMLElement ? el : null
}
function setMenuPanelRef(el: unknown) {
  menuPanelRef.value = asHtmlEl(el)
}
function setSubmenuPanelRef(el: unknown) {
  submenuPanelRef.value = asHtmlEl(el)
}
function setLanguageSearchRef(el: unknown) {
  const node = asHtmlEl(el)
  languageSearchRef.value = node instanceof HTMLInputElement ? node : null
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="showPrimaryPanel && primaryMenuKind"
      :ref="setMenuPanelRef"
      class="senro-code-block__panel"
      :class="`senro-code-block__panel--${primaryMenuKind}`"
      :style="menuStyle"
      :role="primaryMenuKind === 'more' ? 'menu' : 'listbox'"
      @mouseenter="emit('cancelClosePrimary')"
      @mouseleave="emit('scheduleClosePrimary')"
    >
      <template v-if="primaryMenuKind === 'lang'">
        <div class="senro-code-block__lang-search" @mousedown.stop>
          <svg
            class="senro-code-block__lang-search-icon"
            viewBox="0 0 24 24"
            width="14"
            height="14"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2" />
            <path
              d="m20 20-3.5-3.5"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
            />
          </svg>
          <input
            :ref="setLanguageSearchRef"
            v-model="languageQuery"
            type="search"
            class="senro-code-block__lang-search-input"
            placeholder="搜索语言"
            aria-label="快捷搜索语言"
            autocomplete="off"
            @keydown.stop
            @keydown.enter.prevent
          />
        </div>
        <div class="senro-code-block__lang-list" role="presentation">
          <button
            v-for="item in filteredLanguages"
            :key="item.value"
            type="button"
            class="senro-code-block__option"
            :class="{ 'is-active': item.value === activeLanguage }"
            role="option"
            :aria-selected="item.value === activeLanguage"
            @click="emit('selectLanguage', item.value)"
          >
            <span class="senro-code-block__check" aria-hidden="true">
              <svg v-if="item.value === activeLanguage" viewBox="0 0 24 24" width="14" height="14">
                <path
                  d="M20 6 9 17l-5-5"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2.4"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </span>
            <span class="senro-code-block__lang-label">{{ item.label }}</span>
            <span
              v-if="languageSupportsHighlight(item.value)"
              class="senro-code-block__lang-hl"
              title="支持语法高亮"
            >高亮</span>
          </button>
          <p v-if="filteredLanguages.length === 0" class="senro-code-block__lang-empty">无匹配语言</p>
        </div>
      </template>

      <template v-else-if="primaryMenuKind === 'theme'">
        <button
          v-for="item in SENRO_CODE_BLOCK_THEMES"
          :key="item.value"
          type="button"
          class="senro-code-block__option"
          :class="{ 'is-active': item.value === activeTheme }"
          role="option"
          :aria-selected="item.value === activeTheme"
          @click="emit('selectTheme', item.value)"
        >
          <span class="senro-code-block__check" aria-hidden="true">
            <svg v-if="item.value === activeTheme" viewBox="0 0 24 24" width="14" height="14">
              <path
                d="M20 6 9 17l-5-5"
                fill="none"
                stroke="currentColor"
                stroke-width="2.4"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </span>
          <span>{{ item.label }}</span>
        </button>
      </template>

      <template v-else>
        <button
          type="button"
          class="senro-code-block__menu-item"
          role="menuitem"
          @mouseenter="emit('openSubmenu', 'font', $event.currentTarget as HTMLElement)"
          @mouseleave="emit('scheduleCloseSubmenu')"
        >
          <span>字号</span>
          <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true">
            <path
              d="m9 6 6 6-6 6"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>
        <button
          type="button"
          class="senro-code-block__menu-item"
          role="menuitem"
          @mouseenter="emit('openSubmenu', 'indentMode', $event.currentTarget as HTMLElement)"
          @mouseleave="emit('scheduleCloseSubmenu')"
        >
          <span>缩进模式</span>
          <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true">
            <path
              d="m9 6 6 6-6 6"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>
        <button
          type="button"
          class="senro-code-block__menu-item"
          role="menuitem"
          @mouseenter="emit('openSubmenu', 'indentWidth', $event.currentTarget as HTMLElement)"
          @mouseleave="emit('scheduleCloseSubmenu')"
        >
          <span>缩进宽度</span>
          <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true">
            <path
              d="m9 6 6 6-6 6"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>

        <div class="senro-code-block__menu-sep" role="separator" />

        <div class="senro-code-block__menu-item senro-code-block__menu-item--toggle" role="menuitem">
          <span>自动换行</span>
          <button
            type="button"
            class="senro-code-block__switch"
            :class="{ 'is-on': wordWrap }"
            :aria-pressed="wordWrap"
            aria-label="自动换行"
            @click="wordWrap = !wordWrap"
          />
        </div>
        <div class="senro-code-block__menu-item senro-code-block__menu-item--toggle" role="menuitem">
          <span>行号</span>
          <button
            type="button"
            class="senro-code-block__switch"
            :class="{ 'is-on': showLineNumbers }"
            :aria-pressed="showLineNumbers"
            aria-label="行号"
            @click="showLineNumbers = !showLineNumbers"
          />
        </div>
        <div class="senro-code-block__menu-item senro-code-block__menu-item--toggle" role="menuitem">
          <span>语法高亮</span>
          <button
            type="button"
            class="senro-code-block__switch"
            :class="{ 'is-on': syntaxHighlight }"
            :aria-pressed="syntaxHighlight"
            :aria-disabled="!languageHighlightReady"
            aria-label="语法高亮"
            :title="languageHighlightReady ? '切换语法高亮' : '当前语言无语法高亮态'"
            @click="syntaxHighlight = !syntaxHighlight"
          />
        </div>

        <div class="senro-code-block__menu-sep" role="separator" />

        <button
          type="button"
          class="senro-code-block__menu-item"
          role="menuitem"
          @click="emit('autoIndent')"
        >
          <span>自动缩进</span>
          <kbd class="senro-code-block__kbd">Ctrl+Shift+F</kbd>
        </button>
      </template>
    </div>
  </Teleport>

  <Teleport to="body">
    <div
      v-if="showSubmenuPanel"
      :ref="setSubmenuPanelRef"
      class="senro-code-block__panel senro-code-block__panel--sub"
      :style="submenuStyle"
      role="menu"
      @mouseenter="emit('cancelCloseSubmenu')"
      @mouseleave="emit('scheduleCloseSubmenu')"
    >
      <template v-if="openMenu === 'font'">
        <button
          v-for="size in FONT_SIZE_OPTIONS"
          :key="size"
          type="button"
          class="senro-code-block__option"
          :class="{ 'is-active': fontSize === size }"
          role="menuitemradio"
          :aria-checked="fontSize === size"
          @click="fontSize = size; emit('closeMenus')"
        >
          <span class="senro-code-block__check" aria-hidden="true">
            <svg v-if="fontSize === size" viewBox="0 0 24 24" width="14" height="14">
              <path
                d="M20 6 9 17l-5-5"
                fill="none"
                stroke="currentColor"
                stroke-width="2.4"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </span>
          <span>{{ size }}px</span>
        </button>
      </template>
      <template v-else-if="openMenu === 'indentMode'">
        <button
          type="button"
          class="senro-code-block__option"
          :class="{ 'is-active': indentMode === 'space' }"
          role="menuitemradio"
          :aria-checked="indentMode === 'space'"
          @click="indentMode = 'space'; emit('closeMenus')"
        >
          <span class="senro-code-block__check" aria-hidden="true">
            <svg v-if="indentMode === 'space'" viewBox="0 0 24 24" width="14" height="14">
              <path
                d="M20 6 9 17l-5-5"
                fill="none"
                stroke="currentColor"
                stroke-width="2.4"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </span>
          <span>空格</span>
        </button>
        <button
          type="button"
          class="senro-code-block__option"
          :class="{ 'is-active': indentMode === 'tab' }"
          role="menuitemradio"
          :aria-checked="indentMode === 'tab'"
          @click="indentMode = 'tab'; emit('closeMenus')"
        >
          <span class="senro-code-block__check" aria-hidden="true">
            <svg v-if="indentMode === 'tab'" viewBox="0 0 24 24" width="14" height="14">
              <path
                d="M20 6 9 17l-5-5"
                fill="none"
                stroke="currentColor"
                stroke-width="2.4"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </span>
          <span>Tab</span>
        </button>
      </template>
      <template v-else-if="openMenu === 'indentWidth'">
        <button
          v-for="width in INDENT_WIDTH_OPTIONS"
          :key="width"
          type="button"
          class="senro-code-block__option"
          :class="{ 'is-active': indentWidth === width }"
          role="menuitemradio"
          :aria-checked="indentWidth === width"
          @click="indentWidth = width; emit('closeMenus')"
        >
          <span class="senro-code-block__check" aria-hidden="true">
            <svg v-if="indentWidth === width" viewBox="0 0 24 24" width="14" height="14">
              <path
                d="M20 6 9 17l-5-5"
                fill="none"
                stroke="currentColor"
                stroke-width="2.4"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </span>
          <span>{{ width }}</span>
        </button>
      </template>
    </div>
  </Teleport>
</template>
