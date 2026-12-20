# 🧩 coding-ui · 组件库规则（COMPONENTS.md）

> **何时加载**：仅 **新增 / 修改 coding-ui 可复用组件** 时加载本文件。业务页「选用已有组件」优先只读 `README.md` 速查表。  
> **定位**：普菲森德开源 coding-ui 唯一规则入口（归类、命名、尺寸、样式、文档）；**专属 Vue 3 + TypeScript + SCSS / Nuxt.js**。  
> **调度**：`AGENTS.md` 场景表。配套：`README.md` · `coding-rules/code-rules/Design.md` · `coding-rules/ui-variables/`（按需）。  
> **语言**：简体中文 · **品牌**：senro / coding-ui

---

## ⚠️ 1. 库定位与边界

| 判定 | 落点 |
|------|------|
| **可复用型 UI**（普菲森德开源生态内 Vue 3 / Nuxt 3 可拷贝复用） | `coding-ui/<分类>/`（本库） |
| **单页面 / 单业务模块专属**（如 PortfolioCover、ToolsCover） | `components/<业务域>/` |
| **纯业务数据渲染**（绑定业务 json 结构的视图） | `components/<业务域>/` |

**可复用铁律**

1. **不写死站点业务**：禁止 `@/config`、`@/api`、业务路由（如 `/admin`）、站点品牌文案作为组件必选依赖
2. **品牌 / 路由 / 二维码等由调用方注入**：props、`configure*`、或业务仓 `plugins` 注入
3. **业务逻辑单文件自包含**：组件专属逻辑（剪贴板 / 农历 / 验证码底图 / 字体加载 / 组合式 / 状态机）一律内联进组件 SFC——纯函数与实例态放 `<script setup>`，模块级单例与对外组合式 API 放普通 `<script>` 块具名导出（如 `Toast/index.vue` 导出 useToast）；不设独立 .ts 文件暴露在目录下，复制单个组件目录即开箱即用。例外：`Others/Appearances/`（外观业务：组件 + 逻辑 + 统一出口 index.ts 成套维护）
4. **行为型组件只提供能力**：打开窗口、关标签、幕布计数等；站点规则在业务仓配置
5. **Token 依赖 ui-variables**：目标项目需引入 `coding-rules/ui-variables` 五件套（或经 `coding-ui` 根插件自动引入）

**新增组件流程**：优先封装进 coding-ui → 由使用者指定分类目录 → 按本规则编写 → 同步更新 `coding-ui/README.md` 组件速查表。

---

## 📁 2. 目录分类规范（七大类）

| 目录 | 职责 | 组件 |
|------|------|------|
| `Basics/` | 基础元素：按钮、标题、分类选择、筛选、图标类原子件 | 各组件均为 `Component/index.vue`（+ 同名 `.scss`）；**SectionTitle/** 另含 `Exquisite.vue` |
| `Forms/` | 表单录入：一切带 v-model 的输入型组件 | 各组件目录化；**Switch/** / **Upload/** / **Form/** / **Datetime/** / **Counter/** / ColorPicker · ColorGroup |
| `Datas/` | 数据展示：卡片、标签、分页、进度、表格、缺省页等数据承载件 | 各组件目录化；**Cards/** · **CornerMark/** · **Pagination/** · **Skeleton/** · **AudioPlayer/** · **Statistic/** · **Tree/**（含 `TreeBranch.vue`）· CodeBlock 等 |
| `Navigations/` | 导航类：底部标签栏、下拉菜单、面包屑、侧栏菜单、分组导航、标签页、步骤条 | 各组件目录化（含 **Tabs/**） |
| `Notices/` | 反馈提示：浮层提示、加载、轻切换 | 各组件目录化；**Loading/**（组件 + loadingTiming） |
| `Others/` | 组合交互件：弹窗、抽屉、幕布、验证码、外观、时间线、分割线、日历、图片等 | 各组件目录化；另 `Others/Appearances/` |
| `FilePreview/` | 文件预览：图片 / PDF / Office / 音视频 / 字体 / 文本 / Markdown / 网页内嵌预览 | 各组件目录化 |
| `ConceptualEle/` | 概念元素：**可选**装饰件 | Robot · Time · Background（目录化） |
| `Forms/ColorPicker/` | 取色器 + 色值类型同目录 | `ColorPicker.vue` · `ColorPicker.scss` · `types.ts` · `index.ts` |
| `Forms/ColorGroup/` | 方块/渐变面板（供 ColorPicker） | `ColorGroup.vue` · `ColorGroup.scss` · `types.ts` · `index.ts` |
| `LargeModel/` | 大模型对话：回答加载指示、问答输入框、模型管理、点赞点踩 | AnswerLoading · PromptBar（模型徽章快捷选择/模式开关（仅客户端）+ `#style-entry` 插槽）· ModelManager（目录化：密钥增删清/连接测试，宿主 `#offline` 插槽注入离线面板成双页签）· LikeUnlike（目录化） |
| `Animation/` | 过渡动画件：全屏 / 区域切换动效（行为型 `play()` API） | BlurWipe（目录化） |

归类原则：**按职责归类，不按使用页面归类**。一个组件只属于一个目录；拿不准时归 `Others/` 并在使用者确认后调整。

---

## 🧩 3. 命名规范

- **目录 / 文件**：每个组件一个目录 `Component/index.vue`（入口）+ 同目录样式 `index.scss`（或子模块 `Foo.vue` + `Foo.scss`）；通用语义名（`Button/`、`Cards/`），禁带业务前缀（✗ `PortfolioButton`）；多模板组件可再分子目录（如 `Cards/Text`、`Cards/Teletext`）
- **组件名（全局注册名）**：插件以 `Seed*` 注册（对齐 Element Plus 的 `El*`），模板用 `<seed-button>` / `<SeedButton>`；`defineOptions({ name: 'SeedXxx' })` 与目录名对应（`Button/` → `SeedButton`）；**新增前必须先全局搜重名**
- **类型导出**：对外类型与组件同名语义（`ButtonSize`、`TagType`），**不加**品牌前缀；在 `<script setup>` 顶层 `export type`
- **样式类**：`senro-` 前缀 + BEM：块 `senro-button`、元素 `senro-button__text`、修饰 `senro-button--primary`；同一组件内禁出现第二前缀
- **事件**：业务语义事件用具名词（`change` / `enter` / `clear` / `close` / `action` / `detail`），动作回调函数 `handle` 前缀

---

## 📌 4. 尺寸体系（强制）

| 档位 | 高度 | 字号 | 适用 |
|------|------|------|------|
| `large` | `--size-36`（36px） | `--fs-14` / `--lh-22` | 页面主操作、封面进入按钮 |
| `default` | `--size-30`（30px） | `--fs-12`~`14` | 常规表单与操作（Button 默认档） |
| `small` | `--size-24`（24px） | **`--fs-12`（强制 12px）** | 密集工具页、卡片行内操作 |

- 尺寸枚举统一 `'large' | 'default' | 'small'`（仅两档的组件允许省略 `large`，禁止新增第四档）
- **small 档文字一律 12px**；同排布局的控件必须同档位对齐
- 尺寸只走 `--size-*` 档位 Token，禁止档位外裸写 px（如 `height: 28px`）；一次性大值须先在 `ui-variables/VariableRegistry.md` 登记档位

---

## 🧩 5. 样式规范（强制）

1. **Token 唯一来源**：颜色 / 文字 / 间距 / 圆角 / 阴影 / 动效一律引用 `coding-rules/ui-variables/` 的 CSS 变量（`--primary`、`--title`、`--size-*`、`--radius-*`、`--dur-*`、`--ease-apple`…），**禁止硬编码整套色板**；语义未知色（如遮罩 `rgba`）允许字面量但需注释；改值先改 `VariableRegistry.md` 再 `npm run sync:vars` 同步
2. **1:1 作用域 + 外置样式**：样式拆到同目录 `.scss` / `.css`，SFC 仅保留 `<style lang="scss" scoped src="./index.scss">`（子模块用 `./Foo.scss`）；全局 Token / reset / 动画只在 ui-variables 维护，组件内不重复定义
3. **深色外观**：只用语义 Token（`--title` / `--surface`…），**禁止自行覆盖主题 Token**；`[data-theme='dark']` 适配由 Token 层自动完成，组件不需要写深色分支
4. **动效**：过渡用 `--dur-fast` / `--dur-base` + `--ease-apple`；入场复用全局 `anim` 工具类；`@keyframes` 用 `senro-` 前缀命名；复杂动效需响应 `prefers-reduced-motion`
5. **浮层规范**：任何弹层（下拉 / 气泡 / 弹窗 / 预览）必须 `Teleport to="body"` + `fixed` 定位 + 主动计算视口边界（参照 Tooltip / Select / Cards 描述浮层）；层级档位：Tooltip/下拉 `200~1400`，弹窗类参照 Dialog
6. **外观业务约定（2026-11）**：
   - 基础双外观（浅 / 深）Token 维护在 `ThemeVariable.css`；特色主题（森林 / 普菲森德开源AI生态 / 蝉鸣 / 枫叶 / 冰雪）维护在 `AppearanceVariable.css`——组件一律不感知具体主题，只引用 Token
   - **遮罩层**统一走 `--overlay`（弹窗全屏遮罩）/ `--overlay-thin`（毛玻璃轻遮罩），禁止各自字面量
   - **主色光晕 / 发光**用 `color-mix(in srgb, var(--primary…) N%, transparent)` 生成，随主题联动，禁止写死品牌蓝 `rgba`
   - 功能固定色（验证码 canvas 风景、取色器色板、代码高亮语法色、时钟 / 机器人拟物、沉浸式查看器黑底白 UI 等「组件内容实体」）允许固定，但须注释说明刻意不随主题
   - `var(--token, #fallback)` 形式的 fallback 值应对齐站点默认主题取值（如主色 fallback 用 `#0071e3`）

---

## 🧩 6. 组件编写规范（强制）

1. **文档头**：每个 `.vue` 顶部必须有 `<!-- 业务说明 -->` 块：职责、能力清单、约定，附 **使用示例**（含必填 props 与事件）
2. **Props**：必填项前置、可选项集中；布尔默认 `false`；所有 props 带单行注释；复杂结构用接口导出（如 `SelectOption`）；模板用到的 props **必须**经 `defineProps` / `withDefaults` 声明（禁止模板引用未声明标识）
2.1 **类型文件（强制）**：每个组件目录必须有同级 `types.ts`（对外 `export type` / `export interface` 放此处）；`index.vue` 再导出：若已有普通 `<script>`（组合式 / 模块配置），把 `export type { … } from './types'` 写进**同一块**；否则可单独一块普通 `<script>` + `<script setup>`（**禁止两个普通 `<script>`**）；`<script setup>` 内 `import type` 引用；暂无对外类型时保留空模块：`export {}`
2.2 **`<script setup>` 语句序（强制 · 防 TS1232）**：所有 `import` / `import type` **必须排在文件顶**，其后再写 `defineOptions` / `defineProps` / `defineModel` 等；**禁止** `defineOptions` 夹在 import 中间或写在 import 前。双 `<script>` 时：普通块与 setup 块**勿重复**导入同名绑定（如 Toast：`ref` / 类型只在普通块导入，setup 复用）。
2.3 **类型完整（强制）**：`types.ts` 使用 `Component` 须 `import type { Component } from 'vue'`；`size` 等枚举须 `import type` 进 setup；模板绑定数字用 `:speed="40"` 勿写 `speed="40"`；函数式 `ref` 参数用 `unknown` 再收窄为 `HTMLElement`；递归树插槽用 `defineSlots<{ … }>()` 显式作用域类型；第三方 API 以当前类型定义为准。
2.4 **收尾门禁**：改 / 增组件后跑 `npm run typecheck`（或 `vue-tsc --noEmit`）；需要产物时再 `npm run build`；本地 / UUMit 生产托管用 `npm start`（须已有 `dist/`，云端勿现编）。禁止引入未使用的 `defineAsyncComponent` 仅「防循环」却模板走全局注册名（会触发 Vite 动静混用告警）。
3. **v-model**：输入型组件用 `defineModel` / `update:modelValue` + `change` 事件组合（参照 Input / Select / Slider）；行为型组件用显式事件（如 Cards 的 `@action`）
4. **副作用**：`window` / `document` 访问必须在 `onMounted` 之后（SSR 安全），监听器在 `onBeforeUnmount` / 浮层关闭时成对移除
5. **无障碍**：可交互元素提供 `aria-label`、`:focus-visible` 焦点环（`outline: 2px solid var(--primary)`）、键盘可达（Enter/Space/方向键参照 Select / DeleteConfirm）
6. **图标**：内联 SVG（`currentColor` 描边、`aria-hidden="true"`）或 iconfont 类；独立图标封装为 `*Icon.vue` 原子件放 `Basics/`
7. **禁止事项**：✗ 业务文案 / 业务路由 / 业务数据结构写死为必选依赖 ✗ 从 `@/config`·`@/api`·业务 `components/` 硬导入 ✗ 在组件内请求业务接口 ✗ `defineOptions` 写在 `import` 之前
8. **库内组合**：允许相对 / `@/coding-ui/...` 引用同库组件与 utils（Nuxt 亦可依赖 pathPrefix 自动导入）；跨库禁止倒依赖业务仓

---

## 📖 7. 使用规则（业务侧）

1. **直接调用**：模板内写全局名即可（`<Button type="primary" variant="pearl" size="large">`），无需 import；如需类型引用优先：`import type { ButtonSize } from '@/coding-ui/Basics/Button/types'`（亦可从 `index.vue` 再导出路径引用）
2. **业务接管行为**：展示型组件（如 Cards）只派发语义事件（`@action`），跳转 / 弹窗等业务行为由调用方决定，禁止组件内写死路由
3. **样式覆盖**：优先用 props / CSS 变量（如 Search 的 `--senro-search-expand`）；确需穿透时用 `:deep()` 并注释原因，禁止全局污染
4. **间距与布局**：组件不自带外边距（Block 间距由父级布局负责）；确需内置节奏的（如 SectionTitle 的 `spacing`）以 props 开关暴露

---

## 📌 8. 维护约定

- 新增 / 修改组件后**必须同步** `coding-ui/README.md` 的速查表
- 破坏性 props / 事件变更需在文档头标注「历史」说明迁移方式
- 废弃组件：先确认全项目零引用再物理删除，不留空壳文件
- AI 协作时先读 `AGENTS.md` → `CodeConduct` → 本文件 → `DESIGN` / WebVariable

---

*普菲森德开源 coding-ui · 与 AGENTS.md / coding-rules 配套 · 2026-12-16*
