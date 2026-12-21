<!--
  业务说明：coding-ui · 大模型【点赞 / 点踩】反馈
  - 互斥单选：like / unlike；空串为未选
  - v-model 绑定取值；文案可经 like-label / unlike-label 覆盖
  - 选中主色高亮 + 轻量缩放动画；悬停图标放大
  - 用 button + role=radio，避免隐藏 input 聚焦导致页面跳动留白

  ========== 使用示例 ==========
  <SeedLikeUnlike v-model="feedback" />
  <SeedLikeUnlike v-model="feedback" like-label="有帮助" unlike-label="没帮助" />
-->
<script lang="ts">
export type { LikeUnlikeValue } from './types'
</script>

<script setup lang="ts">
import type { LikeUnlikeValue } from './types'

defineOptions({ name: 'SeedLikeUnlike' })

const props = withDefaults(
  defineProps<{
    /** 点赞文案 */
    likeLabel?: string
    /** 点踩文案 */
    unlikeLabel?: string
    /** 禁用 */
    disabled?: boolean
  }>(),
  {
    likeLabel: '点赞',
    unlikeLabel: '点踩',
    disabled: false,
  },
)

const model = defineModel<LikeUnlikeValue>({ default: '' })

function onPick(value: LikeUnlikeValue) {
  if (props.disabled) return
  model.value = value
}
</script>

<template>
  <div
    class="senro-like-unlike"
    :class="{ 'senro-like-unlike--disabled': disabled }"
    role="radiogroup"
    aria-label="回答反馈"
  >
    <button
      type="button"
      class="senro-like-unlike__btn"
      :class="{ 'senro-like-unlike__btn--active': model === 'like' }"
      role="radio"
      :aria-checked="model === 'like'"
      :disabled="disabled"
      @click="onPick('like')"
    >
      <svg class="senro-like-unlike__icon" width="16" height="16" viewBox="0 0 27 27" fill="currentColor" aria-hidden="true">
        <path
          fill-rule="evenodd"
          clip-rule="evenodd"
          d="M0.7229 26.5H5.92292V10.9008H0.7229V26.5ZM26.6299 15.2618L24.372 23.7566C23.9989 25.3696 22.5621 26.5 20.9072 26.5H8.52293V10.9278L10.7573 2.87293C10.9669 1.50799 12.1418 0.5 13.524 0.5C15.0699 0.5 16.323 1.7527 16.323 3.29837V10.8998H23.1651C25.4519 10.9009 27.1453 13.0335 26.6299 15.2618Z"
        />
      </svg>
      <span>{{ likeLabel }}</span>
    </button>

    <button
      type="button"
      class="senro-like-unlike__btn"
      :class="{ 'senro-like-unlike__btn--active': model === 'unlike' }"
      role="radio"
      :aria-checked="model === 'unlike'"
      :disabled="disabled"
      @click="onPick('unlike')"
    >
      <svg class="senro-like-unlike__icon" width="16" height="16" viewBox="0 0 27 27" fill="currentColor" aria-hidden="true">
        <path
          fill-rule="evenodd"
          clip-rule="evenodd"
          d="M26.7229 0.5L21.5229 0.5L21.5229 16.0992L26.7229 16.0992L26.7229 0.5ZM0.815853 11.7382L3.07376 3.24339C3.44687 1.63037 4.88372 0.500027 6.53861 0.500027L18.9229 0.500028L18.9229 16.0722L16.6885 24.1271C16.4789 25.492 15.304 26.5 13.9218 26.5C12.3759 26.5 11.1228 25.2473 11.1228 23.7016L11.1228 16.1002L4.28068 16.1002C1.99391 16.0991 0.300502 13.9664 0.815853 11.7382Z"
        />
      </svg>
      <span>{{ unlikeLabel }}</span>
    </button>
  </div>
</template>

<style lang="scss" scoped src="./index.scss"></style>
