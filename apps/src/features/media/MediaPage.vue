<script setup lang="ts">
import type { Capabilities } from '@localseed/shared-types';

defineProps<{ caps: Capabilities | null }>();
</script>

<template>
  <section class="panel">
    <h1>多模态</h1>
    <p class="hint">ASR / TTS / VLM / 文生图依赖对应 sidecar。能力未就绪时隐藏入口并给出安装引导。</p>
    <ul>
      <li>ASR：{{ caps?.features.asr ? '可用' : '未安装 whisper-server' }}</li>
      <li>TTS：{{ caps?.features.tts ? '可用' : '未安装 piper' }}</li>
      <li>文生图：{{ caps?.features.image_gen ? '可用' : '未安装 sd' }}</li>
      <li>视觉理解：{{ caps?.features.vision ? '可用' : '需要带 mmproj 的 VLM' }}</li>
    </ul>
  </section>
</template>

<style scoped lang="scss">
.panel { @include card; padding: $space-4; }
h1 { margin: 0 0 $space-3; font-size: 18px; }
.hint { color: var(--ls-text-tertiary); }
</style>
