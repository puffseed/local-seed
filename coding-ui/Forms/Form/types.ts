import type { InjectionKey, Ref } from 'vue'

/** 表单布局：左右 · 上下 */
export type FormLayout = 'horizontal' | 'vertical'

/** 标题对齐：居左 · 居右（上下布局固定居左） */
export type FormLabelAlign = 'left' | 'right'

/** 单条校验规则 */
export interface FormRule {
  /** 必填 */
  required?: boolean
  /** 错误文案 */
  message?: string
  /** 触发时机 */
  trigger?: 'blur' | 'change'
  /** 字符串最小长度 / 数字最小值 */
  min?: number
  /** 字符串最大长度 / 数字最大值 */
  max?: number
  /** 类型校验 */
  type?: 'string' | 'number' | 'integer' | 'array' | 'boolean'
  /** 正则 */
  pattern?: RegExp
  /** 自定义校验（callback 或返回 Promise） */
  validator?: (
    rule: FormRule,
    value: unknown,
    callback: (error?: string | Error) => void,
  ) => void | Promise<void>
}

/** 字段规则表 */
export type FormRules = Record<string, FormRule | FormRule[]>

/** 校验失败项 */
export interface FormValidateError {
  prop: string
  message: string
}

/** FormItem 注册到 Form 的上下文 */
export interface FormItemContext {
  prop: string
  validate: (trigger?: FormRule['trigger']) => Promise<FormValidateError | null>
  clearValidate: () => void
}

/** Form → FormItem / 表单控件 注入 */
export interface FormContext {
  model: Ref<Record<string, unknown>>
  rules: Ref<FormRules>
  layout: Ref<FormLayout>
  labelAlign: Ref<FormLabelAlign>
  labelWidth: Ref<string>
  /** 整表禁用（子控件应合并自身 disabled） */
  disabled: Ref<boolean>
  addField: (field: FormItemContext) => void
  removeField: (field: FormItemContext) => void
}

export const FORM_CONTEXT_KEY: InjectionKey<FormContext> = Symbol('senro-form')
