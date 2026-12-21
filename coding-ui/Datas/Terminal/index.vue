<!--
  【组件】Terminal 终端设备框
  【说明】移动端（仅竖版）/ 平板端（竖横）/ 网页端（仅横版）外壳；默认插槽为屏幕内容。
    mobile 为实体 iPhone 外壳 SVG 完整还原（金属中框 + 侧键 + 天线断点 + 听筒/前摄 +
    屏幕玻璃渐变），插槽内容经玻璃覆层渲染其上。
  【注意】web 的开合动画由 animate 控制，默认关闭。

  【用法】
  <SeedTerminal type="mobile" />
  <SeedTerminal type="tablet" orientation="landscape" />
  <SeedTerminal type="web" :animate="true">屏幕内容</SeedTerminal>
-->
<script lang="ts">
export type { TerminalOrientation, TerminalType } from './types'
</script>
<template>
  <div
    class="senro-terminal"
    :class="[
      `senro-terminal--${resolvedType}`,
      `is-${resolvedOrientation}`,
      { 'is-animate': resolvedType === 'web' && animate },
    ]"
  >
    <!-- 移动端：实体 iPhone 外壳完整还原（参考 SVG：金属中框 + 侧键 + 天线断点 + 听筒/前摄 + 屏幕玻璃渐变） -->
    <div v-if="resolvedType === 'mobile'" class="senro-terminal__device">
      <svg
        class="senro-terminal__shell"
        xmlns="http://www.w3.org/2000/svg"
        width="186.55"
        height="376.93"
        viewBox="0 0 186.5491027832 376.9284057617"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="uuid-f4928981" x1="9.44" y1="288.33" x2="-5.51" y2="303.27" gradientTransform="translate(0 378) scale(1 -1)" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#000"/><stop offset=".0901" stop-color="#282d27"/><stop offset=".1357" stop-color="#383f37"/><stop offset=".5035" stop-color="#fff4f2"/><stop offset=".5396" stop-color="#f9efed"/><stop offset=".5838" stop-color="#eae1de"/><stop offset=".6323" stop-color="#d1cac7"/><stop offset=".684" stop-color="#aeaba6"/><stop offset=".7381" stop-color="#82827c"/><stop offset=".7934" stop-color="#4c514a"/><stop offset=".8125" stop-color="#383f37"/><stop offset=".8368" stop-color="#2f342e"/><stop offset=".878" stop-color="#171916"/><stop offset=".9106" stop-color="#000"/></linearGradient>
          <linearGradient id="uuid-c6ad7038" x1="1.966" y1="309.03" x2="1.966" y2="282.67" gradientTransform="translate(0 378) scale(1 -1)" gradientUnits="userSpaceOnUse"><stop offset=".0293" stop-color="#000"/><stop offset=".13" stop-color="#383f37"/><stop offset=".4705" stop-color="#b6bfb1"/><stop offset=".6131" stop-color="#b3bcae"/><stop offset=".7067" stop-color="#abb3a6"/><stop offset=".786" stop-color="#9da498"/><stop offset=".8576" stop-color="#898f84"/><stop offset=".9232" stop-color="#6f746b"/><stop offset=".9836" stop-color="#51544e"/></linearGradient>
          <linearGradient id="uuid-6dff96c9" x1="4.5505" y1="320.12" x2="-.6179" y2="325.29" gradientTransform="translate(0 378) scale(1 -1)" gradientUnits="userSpaceOnUse" xlink:href="#uuid-f4928981"/>
          <linearGradient id="uuid-f6db15d2" y1="326.78" x2="1.966" y2="318.66" gradientTransform="translate(0 378) scale(1 -1)" gradientUnits="userSpaceOnUse" xlink:href="#uuid-c6ad7038"/>
          <linearGradient id="uuid-bcf1fb18" x1="9.44" y1="250.21" x2="-5.5074" y2="265.16" gradientTransform="translate(0 378) scale(1 -1)" gradientUnits="userSpaceOnUse" xlink:href="#uuid-f4928981"/>
          <linearGradient id="uuid-209ff760" y1="270.91" y2="244.55" gradientTransform="translate(0 378) scale(1 -1)" gradientUnits="userSpaceOnUse" xlink:href="#uuid-c6ad7038"/>
          <linearGradient id="uuid-0f35db72" x1="191.26" y1="272.04" x2="172.32" y2="290.99" gradientTransform="translate(0 378) scale(1 -1)" gradientUnits="userSpaceOnUse" xlink:href="#uuid-f4928981"/>
          <linearGradient id="uuid-feb679c5" x1="181.79" y1="298.48" x2="181.79" y2="264.68" gradientTransform="translate(0 378) scale(1 -1)" gradientUnits="userSpaceOnUse" xlink:href="#uuid-c6ad7038"/>
          <linearGradient id="uuid-0ae5d341" x1="192.06" y1="277.83" x2="177.11" y2="292.78" gradientTransform="translate(0 378) scale(1 -1)" gradientUnits="userSpaceOnUse" xlink:href="#uuid-f4928981"/>
          <linearGradient id="uuid-f8b32f07" x1="184.58" y1="298.53" x2="184.58" y2="272.17" gradientTransform="translate(0 378) scale(1 -1)" gradientUnits="userSpaceOnUse" xlink:href="#uuid-c6ad7038"/>
          <linearGradient id="uuid-195d4897" x1="1.9663" y1="189.54" x2="184.58" y2="189.54" gradientTransform="translate(0 378) scale(1 -1)" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#b6bfb1"/><stop offset=".0538" stop-color="#b3bcae"/><stop offset=".0892" stop-color="#aab3a6"/><stop offset=".1191" stop-color="#9ba497"/><stop offset=".1461" stop-color="#878f83"/><stop offset=".1711" stop-color="#6c7469"/><stop offset=".1943" stop-color="#4b5249"/><stop offset=".2061" stop-color="#383f37"/><stop offset=".496" stop-color="#020302"/><stop offset=".5607" stop-color="#000"/><stop offset=".7609" stop-color="#313730"/><stop offset=".9836" stop-color="#51544e"/></linearGradient>
          <linearGradient id="uuid-14e32c1d" x1="2.5482" y1="189.54" x2="184" y2="189.54" gradientTransform="translate(0 378) scale(1 -1)" gradientUnits="userSpaceOnUse"><stop offset=".0382" stop-color="#bdbdbd"/><stop offset=".0476" stop-color="#b5b5b5"/><stop offset=".0885" stop-color="#989898"/><stop offset=".1343" stop-color="gray"/><stop offset=".186" stop-color="#6d6d6d"/><stop offset=".247" stop-color="#606060"/><stop offset=".3264" stop-color="#595959"/><stop offset=".4918" stop-color="#575757"/><stop offset=".9236" stop-color="#969696"/></linearGradient>
          <linearGradient id="uuid-8d25fffb" x1="5.3165" y1="189.54" x2="181.23" y2="189.54" gradientTransform="translate(0 378) scale(1 -1)" gradientUnits="userSpaceOnUse"><stop offset=".0799" stop-color="#40403f"/><stop offset=".5001" stop-color="#40403f"/><stop offset=".745" stop-color="#3e3e3d"/><stop offset=".8332" stop-color="#373736"/><stop offset=".8961" stop-color="#2b2b2a"/><stop offset=".9469" stop-color="#1a1a1a"/><stop offset=".9899" stop-color="#040404"/><stop offset=".9979" stop-color="#000"/></linearGradient>
          <linearGradient id="uuid-133c47f7" x1="6.4255" y1="189.54" x2="180.12" y2="189.54" gradientTransform="translate(0 378) scale(1 -1)" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#000"/><stop offset=".13" stop-color="#010101"/><stop offset=".2692" stop-color="#080808"/><stop offset=".562" stop-color="#111"/><stop offset="1" stop-color="#141414"/></linearGradient>
          <linearGradient id="uuid-6107f5e9" x1="88.49" y1="363.42" x2="88.49" y2="359.5" gradientTransform="translate(0 378) scale(1 -1)" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#272728"/><stop offset=".6757" stop-color="#4d4c4d"/><stop offset=".9867" stop-color="#615f61"/></linearGradient>
          <linearGradient id="uuid-de2b7b5a" x1="110.02" y1="364.18" x2="110.02" y2="359.23" gradientTransform="translate(0 378) scale(1 -1)" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#101012"/><stop offset=".4947" stop-color="#363537"/><stop offset=".9867" stop-color="#615f61"/></linearGradient>
          <radialGradient id="uuid-101cec06" cx="110.02" cy="361.83" fx="110.02" fy="361.83" r="1.7099" gradientTransform="translate(0 378) scale(1 -1)" gradientUnits="userSpaceOnUse"><stop offset=".1294" stop-color="#333242"/><stop offset=".8787" stop-color="#100028"/></radialGradient>
          <linearGradient id="uuid-e9ccc3bb" x1="-29.96" y1="317.15" x2="216.51" y2="61.92" gradientTransform="translate(0 378) scale(1 -1)" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#056ed0"/><stop offset=".5503" stop-color="#5eb0a6"/><stop offset=".8233" stop-color="#71d4da"/><stop offset="1" stop-color="#7feeff"/></linearGradient>
        </defs>

        <!-- 左侧实体键：音量上 / 静音 / 音量下 -->
        <g>
          <path d="M1.9663,96.3373c-1.0815,0-1.9663-.8849-1.9663-1.9663v-24.34c0-1.0814,.8848-1.9662,1.9662-1.9662s1.9663,.8848,1.9663,1.9662v24.34c0,1.0814-.8848,1.9663-1.9663,1.9663Z" style="fill:url(#uuid-f4928981);"/>
          <path d="M1.9661,95.9403c-.8703,0-1.5783-.7252-1.5783-1.6163v-24.2461c0-.891,.708-1.6162,1.5783-1.6162s1.5782,.7252,1.5782,1.6162v24.2461c0,.8911-.7079,1.6163-1.5782,1.6163Z" style="fill:url(#uuid-c6ad7038);"/>
        </g>
        <g>
          <path d="M1.9663,59.6548c-1.0815,0-1.9663-.8848-1.9663-1.9663v-4.7821c0-1.0814,.8848-1.9662,1.9662-1.9662s1.9663,.8848,1.9663,1.9662v4.7821c0,1.0815-.8848,1.9663-1.9663,1.9663Z" style="fill:url(#uuid-6dff96c9);"/>
          <path d="M1.9661,59.5324c-.8703,0-1.5783-.2235-1.5783-.4982v-7.4735c0-.2747,.708-.4982,1.5783-.4982s1.5782,.2235,1.5782,.4982v7.4735c0,.2747-.7079,.4982-1.5782,.4982Z" style="fill:url(#uuid-f6db15d2);"/>
        </g>
        <g>
          <path d="M1.9663,134.4537c-1.0815,0-1.9663-.8848-1.9663-1.9663v-24.34c0-1.0814,.8848-1.9662,1.9662-1.9662s1.9663,.8848,1.9663,1.9662v24.34c0,1.0815-.8848,1.9663-1.9663,1.9663Z" style="fill:url(#uuid-bcf1fb18);"/>
          <path d="M1.9661,134.0568c-.8703,0-1.5783-.7253-1.5783-1.6163v-24.2462c0-.891,.708-1.6161,1.5783-1.6161s1.5782,.7251,1.5782,1.6161v24.2462c0,.891-.7079,1.6163-1.5782,1.6163Z" style="fill:url(#uuid-209ff760);"/>
        </g>

        <!-- 右侧实体键：电源 -->
        <g>
          <path d="M181.7927,114.616c-1.0815,0-1.9663-.8848-1.9663-1.9662v-32.332c0-1.0814,.8848-1.9662,1.9662-1.9662s1.9663,.8848,1.9663,1.9662v32.332c0,1.0814-.8849,1.9662-1.9663,1.9662Z" style="fill:url(#uuid-0f35db72);"/>
          <path d="M181.7924,114.1069c-.8702,0-1.5782-.9302-1.5782-2.0732v-31.0999c0-1.1429,.708-2.0731,1.5782-2.0731s1.5783,.9302,1.5783,2.0731v31.0999c0,1.143-.708,2.0732-1.5783,2.0732Z" style="fill:url(#uuid-feb679c5);"/>
        </g>
        <g>
          <path d="M184.5828,106.8332c-1.0815,0-1.9663-.8848-1.9663-1.9663v-24.34c0-1.0814,.8848-1.9662,1.9663-1.9662s1.9662,.8848,1.9662,1.9662v24.34c0,1.0815-.8848,1.9663-1.9662,1.9663Z" style="fill:url(#uuid-0ae5d341);"/>
          <path d="M184.5826,106.4362c-.8703,0-1.5783-.7252-1.5783-1.6162v-24.2462c0-.891,.708-1.6162,1.5783-1.6162s1.5782,.7252,1.5782,1.6162v24.2462c0,.891-.7079,1.6162-1.5782,1.6162Z" style="fill:url(#uuid-f8b32f07);"/>
        </g>

        <!-- 外框：金属中框 → 银灰机身 → 天线断点 → 内层暗环 → 内框 -->
        <rect x="1.9663" width="182.62" height="376.93" rx="25.92" ry="25.92" style="fill:url(#uuid-195d4897);"/>
        <path d="M27.8838,.5818H158.6651c13.9832,0,25.3358,11.3526,25.3358,25.3358V351.0118c0,13.9828-11.3523,25.3351-25.3351,25.3351H27.8841c-13.9833,0-25.3359-11.3526-25.3359-25.3359V25.9174c0-13.9831,11.3525-25.3356,25.3356-25.3356Z" style="fill:url(#uuid-14e32c1d);"/>
        <rect x="1.9663" y="29.474" width="182.62" height="2.9482" style="fill:#aaabac;"/>
        <rect x="5.3165" y="3.3505" width="175.92" height="370.23" rx="22.57" ry="22.57" style="fill:url(#uuid-8d25fffb);"/>
        <path d="M27.8836,4.4592H158.6652c11.8432,0,21.4584,9.6152,21.4584,21.4584V351.0113c0,11.8432-9.6152,21.4584-21.4584,21.4584H27.8842c-11.8434,0-21.4587-9.6153-21.4587-21.4587V25.9173c0-11.843,9.6151-21.4581,21.4581-21.4581Z" style="fill:url(#uuid-133c47f7);"/>

        <!-- 听筒 / 前摄 -->
        <path d="M102.1072,14.464h-27.243c-.9444,0-1.7098,.7654-1.7098,1.7098s.7654,1.7099,1.7098,1.7099h27.243c.9444,0,1.7099-.7654,1.7099-1.7099s-.7655-1.7098-1.7099-1.7098Z" style="fill:url(#uuid-6107f5e9);"/>
        <g>
          <circle cx="110.019" cy="16.1738" r="2.4396" style="fill:url(#uuid-de2b7b5a);"/>
          <path d="M111.729,16.1738c0,.9444-.7656,1.7099-1.7099,1.7099s-1.7098-.7655-1.7098-1.7099,.7655-1.7099,1.7098-1.7099,1.7099,.7655,1.7099,1.7099Z" style="fill:url(#uuid-101cec06);"/>
        </g>

        <!-- 屏幕玻璃（渐变底，屏幕内容经覆层渲染其上） -->
        <path d="M157.7752,10.3062h-22.5551c-.6958,0-1.2598,.5666-1.2598,1.2654v5.9708c0,4.1883-3.3805,7.5835-7.5505,7.5835H60.1393c-4.17,0-7.5505-3.3952-7.5505-7.5835v-5.9708c0-.6988-.564-1.2654-1.2598-1.2654H28.7739c-8.7655,0-15.8713,7.137-15.8713,15.9408V350.6818c0,8.8038,7.1058,15.9407,15.8713,15.9407H157.7752c8.7655,0,15.8713-7.1369,15.8713-15.9407V26.247c0-8.8038-7.1058-15.9408-15.8713-15.9408Z" style="fill:url(#uuid-e9ccc3bb); isolation:isolate; opacity:.86;"/>
      </svg>

      <!-- 屏幕内容覆层：锚定玻璃区域，默认插槽渲染其上 -->
      <div class="senro-terminal__screen-body senro-terminal__screen-glass">
        <slot>
          <div class="senro-terminal__placeholder">Mobile</div>
        </slot>
      </div>
    </div>

    <!-- 平板端 -->
    <div v-else-if="resolvedType === 'tablet'" class="senro-terminal__device">
      <div class="senro-terminal__bezel">
        <span class="senro-terminal__camera" aria-hidden="true" />
        <div class="senro-terminal__screen-body">
          <slot>
            <div class="senro-terminal__placeholder">Tablet</div>
          </slot>
        </div>
      </div>
    </div>

    <!-- 网页端（笔记本） -->
    <div v-else class="senro-terminal__laptop">
      <div class="senro-terminal__lid">
        <span class="senro-terminal__lid-edge" aria-hidden="true" />
        <span class="senro-terminal__webcam" aria-hidden="true" />
        <div class="senro-terminal__display">
          <div class="senro-terminal__screen-body">
            <slot>
              <div class="senro-terminal__placeholder">Web</div>
            </slot>
          </div>
        </div>
        <span class="senro-terminal__chin" aria-hidden="true" />
      </div>
      <div class="senro-terminal__keyboard" aria-hidden="true" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { TerminalOrientation, TerminalType } from './types'

defineOptions({ name: 'SeedTerminal' })

const props = withDefaults(
  defineProps<{
    /** 终端类型 */
    type?: TerminalType
    /** 屏幕方向（mobile 强制竖版；web 强制横版） */
    orientation?: TerminalOrientation
    /** 网页端是否播放开合动画（默认关） */
    animate?: boolean
  }>(),
  {
    type: 'mobile',
    orientation: 'portrait',
    animate: false,
  },
)

const resolvedType = computed<TerminalType>(() => props.type)

const resolvedOrientation = computed<TerminalOrientation>(() => {
  if (props.type === 'mobile') return 'portrait'
  if (props.type === 'web') return 'landscape'
  return props.orientation
})
</script>

<style scoped lang="scss">
@use './index.scss';

.senro-terminal__placeholder {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  min-height: 100%;
  padding: 12px;
  font-size: 12px;
  letter-spacing: 0.04em;
  color: rgba(255, 255, 255, 0.72);
  background: linear-gradient(160deg, #1e293b 0%, #0f172a 55%, #111827 100%);
}
</style>
