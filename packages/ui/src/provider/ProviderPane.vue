<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { BUILTIN_PROVIDER_KINDS, type ProviderKind } from '@local-seed/types'
import { useProviders } from '@local-seed/composables'

defineOptions({ name: 'LocalSeedProviderPane' })

const { store, refresh, handleSave, handleProbe } = useProviders()
const kind = ref<ProviderKind>('openai')
const label = ref('OpenAI')
const apiKey = ref('')
const probeText = ref('')

onMounted(() => {
  void refresh()
})

async function handleSubmit() {
  await handleSave({
    kind: kind.value,
    label: label.value,
    apiKey: apiKey.value || undefined,
    authMode: 'bearer',
  })
  apiKey.value = ''
}

async function handleCheck(id: string) {
  const report = await handleProbe(id)
  probeText.value = report.ok ? `连通 ${report.latencyMs}ms，模型 ${report.modelCount} 个` : report.error?.message ?? '探测失败'
}
</script>

<template>
  <section class="ls-provider">
    <h1>厂商与密钥</h1>
    <p>密钥只提交给运行时保险箱，界面仅展示掩码。</p>
    <form class="ls-provider__form" @submit.prevent="handleSubmit">
      <label>
        类型
        <select v-model="kind">
          <option v-for="item in BUILTIN_PROVIDER_KINDS" :key="item.kind" :value="item.kind">{{ item.label }}</option>
        </select>
      </label>
      <label>
        显示名
        <input v-model="label" />
      </label>
      <label>
        API Key
        <input v-model="apiKey" type="password" autocomplete="off" />
      </label>
      <button type="submit">保存</button>
    </form>
    <ul>
      <li v-for="item in store.providers" :key="item.id">
        <strong>{{ item.label }}</strong>
        <span>{{ item.kind }}</span>
        <span>{{ item.maskedKey ?? '未配置密钥' }}</span>
        <button type="button" @click="handleCheck(item.id)">探测</button>
      </li>
    </ul>
    <p v-if="probeText">{{ probeText }}</p>
  </section>
</template>

<style lang="scss" scoped>
.ls-provider {
  display: flex;
  flex-direction: column;
  gap: var(--size-16);

  h1 {
    margin: 0;
    color: var(--title);
    font-size: var(--fs-24);
    line-height: var(--lh-32);
  }

  p,
  li,
  label {
    color: var(--main-text);
    font-size: var(--fs-14);
    line-height: var(--lh-22);
  }

  &__form,
  ul {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--size-12);
    padding: var(--size-16);
  }

  &__form {
    display: grid;
    gap: var(--size-12);
    max-width: 480px;
  }

  input,
  select,
  button {
    margin-top: var(--size-4);
    width: 100%;
    border: 1px solid var(--border);
    border-radius: var(--size-8);
    padding: var(--size-8);
    background: var(--bg);
    color: var(--title);
  }

  ul {
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: var(--size-8);
  }

  li {
    display: flex;
    gap: var(--size-12);
    align-items: center;
  }
}
</style>
