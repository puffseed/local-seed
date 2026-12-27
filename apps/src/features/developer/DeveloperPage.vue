<script setup lang="ts">
import type { RuntimeInfo } from '../../api/client';

defineProps<{ runtime: RuntimeInfo | null }>();
</script>

<template>
  <section class="panel">
    <h1>开发者</h1>
    <p>第三方进程与 UI 走同一套本地 HTTP。把 OpenAI SDK 的 base_url 指向下面的地址即可。</p>
    <dl v-if="runtime" class="kv">
      <div><dt>base_url</dt><dd><code>{{ runtime.base_url }}/v1</code></dd></div>
      <div><dt>token</dt><dd><code>{{ runtime.token }}</code></dd></div>
      <div><dt>api_version</dt><dd>{{ runtime.api_version }}</dd></div>
    </dl>
    <pre>curl -H "Authorization: Bearer $TOKEN" {{ runtime?.base_url }}/api/v1/system/capabilities</pre>
  </section>
</template>

<style scoped lang="scss">
.panel { @include card; padding: $space-4; }
h1 { margin: 0 0 $space-3; font-size: 18px; }
.kv div { display: grid; grid-template-columns: 120px 1fr; gap: $space-2; margin-bottom: $space-2; }
dt { color: var(--ls-text-tertiary); }
dd, pre, code { user-select: text; }
pre { background: var(--ls-bg-subtle); padding: $space-3; overflow: auto; }
</style>
