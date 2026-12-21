<!--
  业务说明：coding-ui · Others/Appearances【全部主题选择弹窗】（AppearanceThemeDialog · 全局单例）
  - 主题清单（弹窗渲染共源）：appearance.ts 的 APPEARANCE_THEMES / APPEARANCE_THEME_LABELS
  - 切换动效：选中后自右上角圆心径向放大铺满（目标主题底色 → 应用主题 → 温馨文案驻留渐隐）；卡片选中仅示右上角标
  - 持久化：useAppearance.setMode（localStorage，存储键可经 configureAppearance 配置）
  - ⚠️ 相辅相成：特色主题 Token 覆写维护在 coding-rules/ui-variables/AppearanceVariable.css，
    本组件必须与 coding-rules/ui-variables 五件套一同引入，缺一不可

  ========== 使用示例 ==========
  <SeedAppearanceThemeDialog v-model="appearanceVisible" />
-->
<script setup lang="ts">
import { computed, onBeforeUnmount, watch } from 'vue'
import { useAppearance } from './useAppearance'
import { playAppearanceSwitch } from './switchAppearance'
import AppearanceThemeCard from './AppearanceThemeCard.vue'
import AppearanceThemePreview from './AppearanceThemePreview.vue'
import {
  APPEARANCE_THEME_LABELS,
  type Appearance,
  type AppearanceMode,
} from './appearance'

defineOptions({ name: 'SeedAppearanceThemeDialog' })

const visible = defineModel<boolean>({ default: false })

const { mode, setMode } = useAppearance()

function closeDialog() {
  visible.value = false
}

const cards = computed(() => {
  const base: Array<{ key: AppearanceMode; label: string }> = [
    { key: 'light', label: APPEARANCE_THEME_LABELS.light },
    { key: 'dark', label: APPEARANCE_THEME_LABELS.dark },
    { key: 'auto', label: APPEARANCE_THEME_LABELS.auto },
  ]
  const featured = (['forest', 'senro-ai', 'cicada', 'maple', 'ice'] as Appearance[]).map(
    (key) => ({ key: key as AppearanceMode, label: APPEARANCE_THEME_LABELS[key] }),
  )
  return [...base, ...featured]
})

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') closeDialog()
}

watch(visible, (open) => {
  if (open) document.addEventListener('keydown', onKeydown)
  else document.removeEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => document.removeEventListener('keydown', onKeydown))

function handleSelect(theme: AppearanceMode) {
  closeDialog()
  if (theme === mode.value) return

  /* 切换动效抽离为共享模块（switchAppearance.ts）：独立弹窗与聚合设置内嵌清单共用同一套径向放大 + 文案驻留 */
  playAppearanceSwitch(theme, setMode)
}
</script>

<template>
  <Teleport to="body">
    <Transition name="senro-appearance-dialog">
      <div v-if="visible" class="senro-appearance-dialog" role="dialog" aria-modal="true" aria-label="全部主题">
        <div class="senro-appearance-dialog__mask" @click="closeDialog" />
        <div class="senro-appearance-dialog__panel">
          <div class="senro-appearance-dialog__head">
            <h2 class="senro-appearance-dialog__title">全部主题</h2>
            <button
              type="button"
              class="senro-appearance-dialog__close"
              aria-label="关闭主题选择"
              @click="closeDialog"
            >
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
                <path
                  d="m6 6 12 12M18 6 6 18"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                />
              </svg>
            </button>
          </div>

          <div class="senro-appearance-dialog__grid" role="listbox" aria-label="主题清单">
            <AppearanceThemeCard
              v-for="card in cards"
              :key="card.key"
              :theme="card.key"
              :label="card.label"
              :selected="card.key === mode"
              @select="handleSelect(card.key)"
            />

            <!-- 敬请期待占位卡 -->
            <div class="senro-appearance-card senro-appearance-card--pending" aria-hidden="true">
              <span class="senro-appearance-card__frame">
                <AppearanceThemePreview theme="pending" />
              </span>
              <span class="senro-appearance-card__name">&nbsp;</span>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style lang="scss" scoped src="./AppearanceThemeDialog.scss"></style>
