<!--
  业务说明：coding-ui · 【Form 表单】
  - 布局：horizontal 左右（左标题 + 右控件）· vertical 上下（上标题居左 + 下控件）
  - 左右布局标题对齐：labelAlign left 居左 / right 居右
  - 能力：校验（含自定义 validator）· 动态项 · 整表禁用 · 行内 inline
  - 方法：validate / validateField / clearValidate / resetFields（defineExpose）

  ========== 使用示例 ==========
  <SeedForm ref="formRef" :model="form" :rules="rules" layout="horizontal" label-align="right" @submit="onSubmit">
    <SeedFormItem label="密码" prop="password" required>
      <SeedInput v-model="form.password" type="password" />
    </SeedFormItem>
  </SeedForm>
  <SeedForm :model="form" layout="vertical">
    <SeedFormItem label="昵称" prop="name"><SeedInput v-model="form.name" /></SeedFormItem>
  </SeedForm>
-->
<script lang="ts">
export type {
  FormLayout,
  FormLabelAlign,
  FormRule,
  FormRules,
  FormValidateError,
  FormItemContext,
  FormContext,
} from './types'
export { FORM_CONTEXT_KEY } from './types'
</script>

<script setup lang="ts">
import { computed, provide, ref, toRef } from 'vue'
import {
  FORM_CONTEXT_KEY,
  type FormContext,
  type FormItemContext,
  type FormLabelAlign,
  type FormLayout,
  type FormRules,
  type FormValidateError,
} from './types'

defineOptions({ name: 'SeedForm' })

const props = withDefaults(
  defineProps<{
    /** 表单数据对象 */
    model: Record<string, unknown>
    /** 校验规则 */
    rules?: FormRules
    /** 布局：左右 / 上下 */
    layout?: FormLayout
    /** 标题对齐（左右布局生效；上下布局固定居左） */
    labelAlign?: FormLabelAlign
    /** 标签宽度（左右布局生效） */
    labelWidth?: string
    /** 行内表单（水平排列表单项） */
    inline?: boolean
    /** 禁用整表 */
    disabled?: boolean
  }>(),
  {
    rules: () => ({}),
    layout: 'horizontal',
    labelAlign: 'right',
    labelWidth: '100px',
    inline: false,
    disabled: false,
  },
)

const emit = defineEmits<{
  /** 原生 submit（已 preventDefault）；校验通过后触发 */
  submit: [model: Record<string, unknown>]
  /** 校验失败 */
  validateError: [errors: FormValidateError[]]
}>()

const fields = ref<FormItemContext[]>([])

function addField(field: FormItemContext) {
  fields.value.push(field)
}

function removeField(field: FormItemContext) {
  fields.value = fields.value.filter((f) => f !== field)
}

provide(FORM_CONTEXT_KEY, {
  model: toRef(props, 'model') as FormContext['model'],
  rules: toRef(props, 'rules') as FormContext['rules'],
  layout: toRef(props, 'layout') as FormContext['layout'],
  labelAlign: toRef(props, 'labelAlign') as FormContext['labelAlign'],
  labelWidth: toRef(props, 'labelWidth') as FormContext['labelWidth'],
  disabled: toRef(props, 'disabled') as FormContext['disabled'],
  addField,
  removeField,
})

async function validate(): Promise<boolean> {
  const results = await Promise.all(fields.value.map((f) => f.validate()))
  const errors = results.filter(Boolean) as FormValidateError[]
  if (errors.length) {
    emit('validateError', errors)
    return false
  }
  return true
}

async function validateField(prop: string): Promise<boolean> {
  const field = fields.value.find((f) => f.prop === prop)
  if (!field) return true
  const err = await field.validate()
  return !err
}

function clearValidate(propsList?: string | string[]) {
  const set = propsList
    ? new Set(Array.isArray(propsList) ? propsList : [propsList])
    : null
  for (const f of fields.value) {
    if (!set || set.has(f.prop)) f.clearValidate()
  }
}

function resetFields() {
  clearValidate()
}

async function onSubmit(event: Event) {
  event.preventDefault()
  if (props.disabled) return
  const ok = await validate()
  if (ok) emit('submit', props.model)
}

const formClass = computed(() => ({
  'senro-form--inline': props.inline,
  'senro-form--disabled': props.disabled,
  [`senro-form--${props.layout}`]: true,
}))

defineExpose({ validate, validateField, clearValidate, resetFields })
</script>

<template>
  <form
    class="senro-form"
    :class="formClass"
    :aria-disabled="disabled || undefined"
    @submit="onSubmit"
  >
    <fieldset :disabled="disabled" class="senro-form__fieldset">
      <slot />
    </fieldset>
  </form>
</template>

<style lang="scss" scoped src="./index.scss"></style>
