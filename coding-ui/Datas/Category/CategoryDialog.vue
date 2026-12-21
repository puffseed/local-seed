<!--
  业务说明：coding-ui · Category 内置【分类 CRUD】弹窗
  - 增：底部输入 +「添加分类」；改：行内改名称 / 可选标识；删：二次确认；查：列表 + 拖拽排序
  - 打开时克隆 props.categories 为草稿；保存只派发 save，不自动关窗（异步落库由业务关闭）
  - 不请求接口、不写死业务文案依赖；hint / title / 上限均可配
-->
<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { CategoryDraftItem, CategoryItem } from './types'
import SeedButton from '../../Basics/Button/index.vue'
import SeedDragSort from '../DragSort/index.vue'
import SeedEmpty from '../Empty/index.vue'
import SeedInput from '../../Forms/Input/index.vue'
import SeedConfirmBox from '../../Notices/ConfirmBox/index.vue'
import SeedTooltip from '../../Notices/Tooltip/index.vue'
import { useToast } from '../../Notices/Toast/index.vue'
import SeedDialog from '../../Others/Dialog/index.vue'

defineOptions({ name: 'SeedCategoryDialog' })


const CATEGORY_KEY_RE = /^[a-z][a-z0-9_-]*$/

const visible = defineModel<boolean>({ default: false })

const props = withDefaults(
  defineProps<{
    /** 源分类清单（打开时克隆为草稿） */
    categories?: CategoryItem[]
    /** 弹窗标题 */
    title?: string
    /** 顶部说明 */
    hint?: string
    /** 无障碍标签 */
    ariaLabel?: string
    /** 分类数量上限（0 = 不限） */
    maxCount?: number
    /** 名称最大长度 */
    nameMaxLength?: number
    /** 是否展示分类标识列 */
    showKey?: boolean
    /** 标识输入占位 */
    keyPlaceholder?: string
    /** 标识 Tooltip */
    keyTooltip?: string
    /** 名称输入占位 */
    namePlaceholder?: string
    /** 新增输入占位 */
    addPlaceholder?: string
    /** 保存中 */
    saving?: boolean
    /** 弹窗 z-index */
    zIndex?: number
    /** 弹窗宽度 */
    width?: string
  }>(),
  {
    categories: () => [],
    title: '管理分类',
    hint: '删除分类点「保存」后生效；按住 ⠿ 可调整顺序。',
    ariaLabel: '',
    maxCount: 20,
    nameMaxLength: 20,
    showKey: false,
    keyPlaceholder: '分类标识',
    keyTooltip: '分类标识：小写字母开头的 slug（字母 / 数字 / - / _）',
    namePlaceholder: '分类名称',
    addPlaceholder: '新分类名称',
    saving: false,
    zIndex: 3200,
    width: 'min(640px, 100%)',
  },
)

const emit = defineEmits<{
  /** 校验通过后的分类清单（业务落库；成功后自行关窗） */
  save: [categories: CategoryItem[]]
  /** 取消 / 关闭 */
  cancel: []
}>()

const { notify } = useToast()

const draft = ref<CategoryDraftItem[]>([])
const newName = ref('')
const removeTarget = ref<{ index: number; name: string } | null>(null)

const removeConfirmVisible = computed({
  get: () => removeTarget.value !== null,
  set: (visible: boolean) => {
    if (!visible) removeTarget.value = null
  },
})

const dialogAria = computed(() => props.ariaLabel || props.title)

const canAdd = computed(() => props.maxCount <= 0 || draft.value.length < props.maxCount)

let uidSeq = 0
function nextUid(seed?: string): string {
  uidSeq += 1
  return seed && seed.trim() ? `${seed.trim()}#${uidSeq}` : `cat-${uidSeq}`
}

function makeKey(name: string, existing: string[]): string {
  const base =
    name
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-_]/g, '')
      .replace(/^[^a-z]+/, '') || 'category'
  let key = base
  let i = 2
  const seen = new Set(existing)
  while (seen.has(key)) {
    key = `${base}-${i}`
    i += 1
  }
  return key
}

function cloneToDraft(list: CategoryItem[]): CategoryDraftItem[] {
  return list.map((item, index) => {
    const key = typeof item.key === 'string' ? item.key : ''
    const name = typeof item.name === 'string' ? item.name : ''
    return {
      ...item,
      name,
      key,
      keyDraft: key,
      _uid: nextUid(key || `row-${index}`),
    }
  })
}

function toPublicItems(rows: CategoryDraftItem[]): CategoryItem[] {
  return rows
    .map((row) => {
      const { _uid: _u, keyDraft, ...rest } = row
      const name = String(rest.name ?? '').trim().slice(0, props.nameMaxLength)
      if (!name) return null
      const next: CategoryItem = { ...rest, name }
      if (props.showKey) {
        const key = (keyDraft || String(rest.key ?? '')).trim().toLowerCase()
        next.key = key
      } else if ('key' in next && (next.key === '' || next.key == null)) {
        delete next.key
      }
      return next
    })
    .filter((item): item is CategoryItem => item !== null)
}

watch(
  visible,
  (open) => {
    if (!open) return
    draft.value = cloneToDraft(props.categories)
    newName.value = ''
    removeTarget.value = null
  },
  { immediate: true },
)

function closeDialog() {
  if (props.saving) return
  visible.value = false
  emit('cancel')
}

function addCategory() {
  const name = newName.value.trim().slice(0, props.nameMaxLength)
  if (!name) {
    notify('请输入分类名称')
    return
  }
  if (draft.value.some((row) => row.name.trim() === name)) {
    notify('分类名称已存在')
    return
  }
  if (props.maxCount > 0 && draft.value.length >= props.maxCount) {
    notify('分类数量已达上限')
    return
  }
  const existingKeys = draft.value.map((row) => (row.keyDraft || row.key || '').trim()).filter(Boolean)
  const key = props.showKey ? makeKey(name, existingKeys) : ''
  draft.value.push({
    name,
    key,
    keyDraft: key,
    _uid: nextUid(key || name),
  })
  newName.value = ''
}

function updateDraftField(index: number, field: 'name' | 'keyDraft', value: string) {
  const hit = draft.value[index]
  if (!hit) return
  hit[field] = value
}

function requestRemove(index: number) {
  const hit = draft.value[index]
  if (!hit) return
  removeTarget.value = { index, name: hit.name }
}

function confirmRemove() {
  const target = removeTarget.value
  if (!target) return
  draft.value.splice(target.index, 1)
  removeTarget.value = null
}

function handleSave() {
  if (props.saving) return
  if (props.showKey) {
    const keyDrafts = draft.value.map((row) => row.keyDraft.trim().toLowerCase())
    for (const key of keyDrafts) {
      if (key && !CATEGORY_KEY_RE.test(key)) {
        notify('分类标识须为小写字母开头的 slug（字母 / 数字 / - / _）')
        return
      }
    }
    const seen = new Set<string>()
    for (const key of keyDrafts) {
      if (!key) continue
      if (seen.has(key)) {
        notify(`分类标识重复：${key}`)
        return
      }
      seen.add(key)
    }
  }
  const names = draft.value.map((row) => row.name.trim()).filter(Boolean)
  if (new Set(names).size !== names.length) {
    notify('分类名称重复')
    return
  }
  const next = toPublicItems(draft.value)
  if (props.showKey) {
    const keys = next.map((item) => String(item.key || ''))
    const filled = keys.filter(Boolean)
    if (filled.length !== next.length) {
      notify('请填写分类标识')
      return
    }
    if (new Set(filled).size !== filled.length) {
      notify('分类标识重复')
      return
    }
  }
  emit('save', next)
}
</script>

<template>
  <SeedDialog
    v-model="visible"
    :title="title"
    :width="width"
    max-height="86vh"
    :z-index="zIndex"
    :aria-label="dialogAria"
    :close-disabled="saving"
    @close="closeDialog"
  >
    <div class="senro-category-dialog">
      <p v-if="hint" class="senro-category-dialog__hint">{{ hint }}</p>
      <div class="senro-category-dialog__list">
        <SeedDragSort v-model="draft" mode="armed" item-key="_uid" axis="y" indicator>
          <template #default="{ item: row, index, itemAttrs, handleAttrs, dragging, dropTarget }">
            <div
              class="senro-category-dialog__row"
              v-bind="itemAttrs"
              :class="{
                'senro-category-dialog__row--dragging': dragging,
                'senro-category-dialog__row--drop': dropTarget,
              }"
            >
              <span class="senro-category-dialog__drag" v-bind="handleAttrs">⠿</span>
              <SeedTooltip
                v-if="showKey"
                :content="keyTooltip"
                placement="top"
                :z-index="(zIndex || 3200) + 200"
              >
                <SeedInput
                  class="senro-category-dialog__key"
                  :model-value="row.keyDraft"
                  :name="`senroCategoryKey-${index}`"
                  :placeholder="keyPlaceholder"
                  aria-label="分类标识"
                  size="small"
                  guard-autofill
                  @update:model-value="updateDraftField(index, 'keyDraft', String($event))"
                />
              </SeedTooltip>
              <SeedInput
                class="senro-category-dialog__name"
                :model-value="row.name"
                :name="`senroCategoryName-${index}`"
                :placeholder="namePlaceholder"
                aria-label="分类名称"
                size="small"
                :maxlength="nameMaxLength"
                guard-autofill
                @update:model-value="updateDraftField(index, 'name', String($event))"
              />
              <SeedButton type="danger" size="small" @click="requestRemove(index)">删除</SeedButton>
            </div>
          </template>
        </SeedDragSort>
        <SeedEmpty v-if="!draft.length" compact description="暂无分类，请在下方新增。" />
      </div>
      <div v-if="canAdd" class="senro-category-dialog__add">
        <SeedInput
          v-model="newName"
          name="senroCategoryNew"
          :placeholder="addPlaceholder"
          aria-label="新分类名称"
          size="small"
          :maxlength="nameMaxLength"
          guard-autofill
          @enter="addCategory"
        />
        <SeedButton type="secondary" size="small" @click="addCategory">添加分类</SeedButton>
      </div>
    </div>
    <template #footer>
      <SeedButton type="secondary" :disabled="saving" @click="closeDialog">取消</SeedButton>
      <SeedButton type="primary" :loading="saving" @click="handleSave">保存</SeedButton>
    </template>
  </SeedDialog>

  <SeedConfirmBox
    v-model="removeConfirmVisible"
    type="danger"
    aria-label="删除分类确认"
    :z-index="(zIndex || 3200) + 100"
    @confirm="confirmRemove"
  >
    此操作将删除分类「<strong class="senro-category-dialog__strong">{{ removeTarget?.name }}</strong>」（点「保存」后生效），是否继续？
  </SeedConfirmBox>
</template>

<style lang="scss" scoped src="./CategoryDialog.scss"></style>
