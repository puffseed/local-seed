<script setup lang="ts">
import type { Capabilities } from '@localseed/shared-types';
import type { RuntimeInfo } from '../../api/client';

defineProps<{ caps: Capabilities | null; runtime: RuntimeInfo | null }>();
</script>

<template>
  <section class="panel">
    <h1>首次使用</h1>
    <p class="hint">LocalSeed 是本机 AI 底座：模型、知识库、插件与审计都留在这台机器上。</p>
    <dl v-if="caps" class="kv">
      <div><dt>平台</dt><dd>{{ caps.platform }} / {{ caps.arch }}</dd></div>
      <div><dt>CPU / 内存</dt><dd>{{ caps.hardware.cpu_cores }} 核 · {{ caps.hardware.ram_gb }} GB</dd></div>
      <div>
        <dt>GPU</dt>
        <dd>
          <template v-if="caps.hardware.gpu.length">
            {{ caps.hardware.gpu.map((g) => `${g.name} (${g.backend}, ${g.vram_gb}GB)`).join('，') }}
          </template>
          <template v-else>未检测到可用 GPU，将使用 CPU 推理</template>
        </dd>
      </div>
      <div><dt>策略</dt><dd>{{ caps.policy_profile }}</dd></div>
    </dl>
    <div v-if="caps" class="chips">
      <span v-for="(on, name) in caps.features" :key="name" class="chip" :class="{ 'chip--on': on }">
        {{ name }}
      </span>
    </div>
    <p class="hint">对话前请先在「模型」页导入 GGUF，并放置真实的 llama-server。灰色能力表示对应 sidecar 尚未就绪。</p>
  </section>
</template>

<style scoped lang="scss">
.panel { @include card; padding: $space-4; }
h1 { margin: 0 0 $space-3; font-size: 18px; }
.kv { display: grid; gap: $space-2; margin: 0 0 $space-3; }
.kv div { display: grid; grid-template-columns: 120px 1fr; gap: $space-3; }
dt { color: var(--ls-text-tertiary); }
dd { margin: 0; }
.chips { display: flex; flex-wrap: wrap; gap: $space-2; }
.chip {
  padding: 2px $space-2;
  font-size: 12px;
  border-radius: $radius-full;
  border: 1px solid var(--ls-border);
  color: var(--ls-text-tertiary);
  &--on {
    color: var(--ls-success);
    border-color: color-mix(in srgb, var(--ls-success) 40%, transparent);
  }
}
.hint { color: var(--ls-text-tertiary); font-size: 12px; }
</style>
