<!--
  业务说明：coding-ui · 【FormItem 表单项】（配合 Form）
  - 能力：标签 · 必填星号 · 错误文案 · 继承 Form 的 layout / labelAlign
  - 约定：prop 对应 model 字段名；自定义规则可写在 Form rules 或本项 rules

  ========== 使用示例 ==========
  <SeedFormItem label="用户名" prop="name" required>
    <SeedInput v-model="form.name" />
  </SeedFormItem>
-->
<script setup lang="ts">
import { computed, inject, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  FORM_CONTEXT_KEY,
  type FormContext,
  type FormItemContext,
  type FormRule,
  type FormValidateError,
} from './types'

defineOptions({ name: 'SeedFormItem' })


const props = withDefaults(
  defineProps<{
    /** 标签文案 */
    label?: string
    /** 对应 Form model 字段名 */
    prop?: string
    /** 是否必填（展示星号；校验仍以 rules 为准） */
    required?: boolean
    /** 本项规则（与 Form.rules[prop] 合并） */
    rules?: FormRule | FormRule[]
    /** 标签宽度（覆盖 Form labelWidth） */
    labelWidth?: string
  }>(),
  {
    label: '',
    prop: '',
    required: false,
    rules: undefined,
    labelWidth: undefined,
  },
)

const form = inject<FormContext | null>(FORM_CONTEXT_KEY, null)

const validateState = ref<'' | 'error' | 'success'>('')
const validateMessage = ref('')

const layout = computed(() => form?.layout.value ?? 'horizontal')
const labelAlign = computed(() => {
  if (layout.value === 'vertical') return 'left'
  return form?.labelAlign.value ?? 'right'
})
const width = computed(() => props.labelWidth || form?.labelWidth.value || '100px')

function collectRules(): FormRule[] {
  const list: FormRule[] = []
  if (props.rules) list.push(...(Array.isArray(props.rules) ? props.rules : [props.rules]))
  if (props.prop && form?.rules.value?.[props.prop]) {
    const r = form.rules.value[props.prop]
    list.push(...(Array.isArray(r) ? r : [r]))
  }
  if (props.required && !list.some((r) => r.required)) {
    list.unshift({ required: true, message: `${props.label || props.prop || '该项'}不能为空` })
  }
  return list
}

function readValue() {
  if (!props.prop || !form) return undefined
  return form.model.value?.[props.prop]
}

async function runValidate(trigger?: FormRule['trigger']): Promise<FormValidateError | null> {
  if (!props.prop) return null
  const rules = collectRules().filter((r) => !trigger || !r.trigger || r.trigger === trigger || r.trigger === 'change')
  if (!rules.length) {
    validateState.value = ''
    validateMessage.value = ''
    return null
  }
  const value = readValue()
  for (const rule of rules) {
    if (rule.required) {
      const empty =
        value == null ||
        value === '' ||
        (Array.isArray(value) && value.length === 0)
      if (empty) {
        validateState.value = 'error'
        validateMessage.value = rule.message || '不能为空'
        return { prop: props.prop, message: validateMessage.value }
      }
    }
    if (rule.type === 'number' || rule.type === 'integer') {
      const n = typeof value === 'number' ? value : Number(value)
      if (value !== '' && value != null && Number.isNaN(n)) {
        validateState.value = 'error'
        validateMessage.value = rule.message || '请输入数字'
        return { prop: props.prop, message: validateMessage.value }
      }
      if (rule.type === 'integer' && !Number.isInteger(n)) {
        validateState.value = 'error'
        validateMessage.value = rule.message || '请输入整数'
        return { prop: props.prop, message: validateMessage.value }
      }
      if (rule.min != null && n < rule.min) {
        validateState.value = 'error'
        validateMessage.value = rule.message || `不能小于 ${rule.min}`
        return { prop: props.prop, message: validateMessage.value }
      }
      if (rule.max != null && n > rule.max) {
        validateState.value = 'error'
        validateMessage.value = rule.message || `不能大于 ${rule.max}`
        return { prop: props.prop, message: validateMessage.value }
      }
    }
    if (rule.min != null && typeof value === 'string' && value.length < rule.min) {
      validateState.value = 'error'
      validateMessage.value = rule.message || `至少 ${rule.min} 个字符`
      return { prop: props.prop, message: validateMessage.value }
    }
    if (rule.max != null && typeof value === 'string' && value.length > rule.max) {
      validateState.value = 'error'
      validateMessage.value = rule.message || `最多 ${rule.max} 个字符`
      return { prop: props.prop, message: validateMessage.value }
    }
    if (rule.pattern && typeof value === 'string' && value && !rule.pattern.test(value)) {
      validateState.value = 'error'
      validateMessage.value = rule.message || '格式不正确'
      return { prop: props.prop, message: validateMessage.value }
    }
    if (rule.validator) {
      try {
        await new Promise<void>((resolve, reject) => {
          const ret = rule.validator!(rule, value, (err?: string | Error) => {
            if (err) reject(typeof err === 'string' ? new Error(err) : err)
            else resolve()
          })
          if (ret && typeof (ret as Promise<void>).then === 'function') {
            ;(ret as Promise<void>).then(resolve).catch(reject)
          }
        })
      } catch (e) {
        validateState.value = 'error'
        validateMessage.value = e instanceof Error ? e.message : String(e)
        return { prop: props.prop, message: validateMessage.value }
      }
    }
  }
  validateState.value = 'success'
  validateMessage.value = ''
  return null
}

function clearValidate() {
  validateState.value = ''
  validateMessage.value = ''
}

const itemCtx: FormItemContext = {
  prop: props.prop,
  validate: runValidate,
  clearValidate,
}

onMounted(() => {
  itemCtx.prop = props.prop
  form?.addField(itemCtx)
})
onBeforeUnmount(() => form?.removeField(itemCtx))

watch(
  () => props.prop,
  (v) => {
    itemCtx.prop = v
  },
)

watch(
  () => (props.prop && form ? form.model.value?.[props.prop!] : undefined),
  () => {
    if (validateState.value === 'error') void runValidate('change')
  },
)

defineExpose({ validate: runValidate, clearValidate })
</script>

<template>
  <div
    class="senro-form-item"
    :class="[
      `senro-form-item--${layout}`,
      `senro-form-item--label-${labelAlign}`,
      {
        'senro-form-item--error': validateState === 'error',
      },
    ]"
  >
    <label
      v-if="label || $slots.label"
      class="senro-form-item__label"
      :style="layout === 'horizontal' ? { width } : undefined"
    >
      <span v-if="required" class="senro-form-item__star" aria-hidden="true">*</span>
      <slot name="label">{{ label }}</slot>
    </label>
    <div class="senro-form-item__content">
      <slot />
      <div v-if="validateMessage" class="senro-form-item__error" role="alert">{{ validateMessage }}</div>
    </div>
  </div>
</template>

<style lang="scss" scoped src="./FormItem.scss"></style>
