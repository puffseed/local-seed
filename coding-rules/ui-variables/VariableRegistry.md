---
description: 前端界面变量 · 唯一维护权威源（改此文件 → 同步 CSS 变量文件）
globs:
  - "**/ui-variables/**"
alwaysApply: false
---

<!-- !!!界面变量权威源 · 普菲森德开源 · ui-variables 插槽 -->

# 📖 变量维护权威源（VariableRegistry · 普菲森德开源）

> **定位**：本文件是前端界面变量（主题变量 / 系统变量）的**唯一维护权威源**——修改本文件的表格，再执行一次同步，即可让全部界面变量 CSS 文件更新到位，**一次更新，实时同步，解放双手**。
> **同步目标**：`ThemeVariable.css`（主题变量 · :root 浅色块）与 `SystemVariable.css`（系统变量 · :root 块）。
> **手工覆盖区**：`ThemeVariable.css` 的 `[data-theme='dark']` 深色覆盖块、`AppearanceVariable.css` 外观特色主题、`ProjectReset.css` 重置规则、`Animation.css` 动画工具类——这些**结构型内容不在表格登记**，按各自章节说明维护。
> **风格基线**：Apple 风格（macOS · Liquid Glass 液态玻璃）。协作语言：简体中文。品牌：senro。

---

## 🧪 0. 同步工作流（先改表，再同步，最后验收）

```text
① 编辑本文件表格（只改「值」，变量名保持稳定）
        ↓
② 执行同步：
   · 自动：npm run sync:vars（脚本读本表 → 覆盖 CSS :root 变量值）
   · 或对 AI 说：「根据 VariableRegistry.md 同步 ui-variables 变量文件」
        ↓
③ 运行时切换浅色 / 深色与特色外观验收（coding-ui Appearances）
```

**同步脚本规则**（`scripts/sync-ui-variables.mjs`，`npm run sync:vars`）：

1. 解析本文件全部表格行，提取「变量 → 值」映射（值取变量单元格左侧最近一格）；
2. 仅覆盖 `ThemeVariable.css` / `SystemVariable.css` 中 **`:root` 块内**的同名变量值（深色块 / 外观主题块不动）；
3. 登记了但 CSS 未定义的变量 → 报告为「待新增」；CSS 定义了但未登记的变量 → 报告为「未登记」（防漂移）；
4. `--check` 模式只检测漂移不写入（可挂 pre-commit）。

**表格规则：**

1. **新增 Token**：先在对应表格加一行（场景名 + 值 + 变量名），再同步 CSS。
2. **改值**：只改表格中的值，保持变量名稳定（业务代码已引用变量名）。
3. **重命名变量**：属破坏性变更；须同步改业务引用，并在提交说明中写明。
4. **删除变量**：确认无引用后再删表项并同步 CSS。
5. **禁止**只改 CSS 不改本表——否则下次同步会覆盖你的改动（漂移）。

**同步范围标记**：〔同步〕= 脚本自动覆盖 CSS；〔登记〕= 仅登记约定，CSS 手工维护。

---

## 📌 一、系统变量（〔同步〕→ SystemVariable.css）

### 🔹 1.1 元素尺寸

> `--size-*` 为通用尺寸 Token；仅允许用于：`width`、`height`、`border-radius`、`line-height`、`gap`、`padding`、`inset`、`right`、`left`、`top`、`bottom`、`margin`、`flex-shrink`、`opacity`、`flex`。禁止用于字阶、图标宽高、边框宽度、边框线型、阴影、以及页头/页脚/侧栏/版心等已有专用变量的场景。**业务代码禁止出现档位外的重复 px**（档位外的一次性布局值除外，需注释说明）。

|场景名称|尺寸|变量|
|---|---|---|
|清空元素|0px|--size-0|
|强关联|4px|--size-4|
|非关联、边框圆角|6px|--size-6|
|元素间距|8px|--size-8|
|紧凑间距|10px|--size-10|
|列间距、边框圆角|12px|--size-12|
|列间距|14px|--size-14|
|栏目间距|16px|--size-16|
|内容边距|20px|--size-20|
|模块间距、控件 small 档高度|24px|--size-24|
|标语间距、控件 default 档高度（按钮 / 输入框 / 选择器等）|30px|--size-30|
|次级间距刻度|32px|--size-32|
|控件 large 档高度（按钮 / 输入框加高档）|36px|--size-36|
|区块间距|40px|--size-40|
|单元间距|48px|--size-48|
|大尺寸通用|100px|--size-100|

### 🧩 1.2 布局尺寸

> `--layout-*` 为页面骨架布局 Token：页头/页脚用于 `height` / `min-height`，侧边栏用于 `width` / `min-width`，版心用于 `width` / `max-width`。禁止当作间距刻度 `--size-*` 使用。

|场景名称|尺寸|变量|
|---|---|---|
|页头高度|56px|--layout-header|
|页脚高度|168px|--layout-footer|
|侧边栏宽度|200px|--layout-aside|
|版心|1200px|--layout-content|
|底部标签栏最大宽度|520px|--layout-tabbar|

### 🔹 1.3 图标尺寸

> `--wh-*` 为宽度和高度的结合体；`width` / `height` 二者相辅相成缺一不可，仅在图标尺寸场景使用。

|场景名称|尺寸|变量|
|---|---|---|
|提示图标|12px|--wh-12|
|字体图标|16px|--wh-16|
|表格图标|20px|--wh-20|
|卡片小图标操作|24px|--wh-24|

### 🔹 1.4 字阶

> 仅在 `font-size: var(--fs-*)` 场景使用；每个字阶必须配对同行场景的行高（见 1.5）。

|场景名称|字号|变量|
|---|---|---|
|极小提示文字：消息提示条、脚注说明|10px|--fs-10|
|辅助文字：表单提示文字、标签文字|12px|--fs-12|
|正文：段落文本、列表内容|14px|--fs-14|
|小标题：卡片标题、表单分组标题|16px|--fs-16|
|大标题：页面主标题|20px|--fs-20|
|特大标题：登录页标题、欢迎页标题|24px|--fs-24|
|超大标题：首页 Banner 标题|30px|--fs-30|
|巨大标题：活动 / 营销主视觉|38px|--fs-38|
|展示标题：数据大屏展示标题|46px|--fs-46|
|展示标题：数据大屏主标题|56px|--fs-56|
|展示标题：数据大屏超大标题|68px|--fs-68|

### 🔹 1.5 行高（与字阶强制成对）

> 凡使用 `--fs-*`，必须同步设置对应 `--lh-*`；禁止只设字阶或错配行高。

|场景名称|行高|变量|
|---|---|---|
|极小提示文字（配 --fs-10）|18px|--lh-18|
|辅助文字（配 --fs-12）|20px|--lh-20|
|正文（配 --fs-14）|22px|--lh-22|
|小标题（配 --fs-16）|24px|--lh-24|
|大标题（配 --fs-20）|28px|--lh-28|
|特大标题（配 --fs-24）|32px|--lh-32|
|超大标题（配 --fs-30）|38px|--lh-38|
|巨大标题（配 --fs-38）|46px|--lh-46|
|展示标题（配 --fs-46）|54px|--lh-54|
|展示标题（配 --fs-56）|64px|--lh-64|
|展示标题（配 --fs-68）|76px|--lh-76|

### 🔹 1.6 字体栈

> `--font-*` 为字体族 Token；仅允许用于 `font-family`。业务组件不得自定义整套字体栈。

|场景名称|值|变量|
|---|---|---|
|正文字体栈（SF Pro → 苹方 → 系统兜底）|-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'SF Pro Text', 'Helvetica Neue', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', Roboto, Arial, sans-serif|--font-sans|
|等宽字体栈（代码 / 数据）|ui-monospace, 'SF Mono', SFMono-Regular, Menlo, Consolas, 'Courier New', monospace|--font-mono|

### 🔹 1.7 边框尺寸

> `--border-*` 为边框宽度 Token；仅允许用于 `border-width`（及单边宽度），或作为复合边框 Token 的宽度分量。

|场景名称|尺寸|变量|
|---|---|---|
|边框线|0.5px|--border-fine|
|常规线|1px|--border-1|

### 🔹 1.8 边框线

> `--line` / `--solid` / `--dashed` 为边框线型复合 Token（含 style、width、color）。仅允许以完整值写入 `border`（或 `border-top` 等单边属性），禁止拆开单独用于 `border-style` / `border-width` / `border-color`。

|场景名称|值|变量|
|---|---|---|
|基础实线|solid var(--border-fine) var(--border)|--line|
|常规实线|solid var(--border-1) var(--border)|--solid|
|常规虚线|dashed 2px var(--border)|--dashed|

### 🔹 1.9 圆角（Apple 连续曲率）

> `--radius-*` 仅用于 `border-radius`。控件小、卡片中、容器大；胶囊用于分段控件 / 徽标。

|场景名称|尺寸|变量|
|---|---|---|
|控件|6px|--radius-xs|
|小控件（按钮 / 标签）|8px|--radius-sm|
|卡片 / 输入框|14px|--radius-md|
|面板 / 弹窗|18px|--radius-lg|
|大容器 / 卡片组|24px|--radius-xl|
|胶囊（分段控件 / 徽标）|999px|--radius-pill|

### 🔹 1.10 阴影（Apple：大扩散、低透明度、外扩柔和）

> `--shadow*` 仅用于 `box-shadow`，禁止用于 `text-shadow`、`filter`、`border` 等场景。深色外观取值在 `ThemeVariable.css` 的 `[data-theme='dark']` 中覆盖。

|场景名称|值|变量|
|---|---|---|
|基础阴影（卡片默认）|0 8px 24px rgba(0, 0, 0, 0.06), 0 2px 6px rgba(0, 0, 0, 0.04)|--shadow|
|轻阴影（悬浮态之前 / 细边框卡片）|0 1px 2px rgba(0, 0, 0, 0.04), 0 0 1px rgba(0, 0, 0, 0.06)|--shadow-sm|
|中阴影（卡片悬停 / 下拉）|0 12px 32px rgba(0, 0, 0, 0.08), 0 2px 8px rgba(0, 0, 0, 0.04)|--shadow-md|
|重阴影（弹窗 / 抽屉）|0 24px 60px rgba(0, 0, 0, 0.12), 0 6px 16px rgba(0, 0, 0, 0.06)|--shadow-lg|
|上阴影|0px -20px 40px 0px rgba(0, 0, 0, 0.05)|--shadow-top|
|下阴影|0px 20px 40px 0px rgba(0, 0, 0, 0.05)|--shadow-bottom|
|左阴影|-20px 0px 40px 0px rgba(0, 0, 0, 0.05)|--shadow-left|
|右阴影|20px 0px 40px 0px rgba(0, 0, 0, 0.05)|--shadow-right|

### 🔹 1.11 动效（Apple 缓动与时长）

> `--ease-*` 仅用于 `transition-timing-function` / `animation-timing-function`；`--dur-*` 仅用于 `transition-duration` / `animation-duration`。禁止业务组件自定义整套缓动曲线。

|场景名称|值|变量|
|---|---|---|
|系统缓动（Apple 标准曲线）|cubic-bezier(0.32, 0.72, 0, 1)|--ease-apple|
|出场缓动|cubic-bezier(0.16, 1, 0.3, 1)|--ease-out|
|快|180ms|--dur-fast|
|中|250ms|--dur-base|
|慢|400ms|--dur-slow|

---

## 🎨 二、主题变量（〔同步〕→ ThemeVariable.css · :root 浅色块）

> 本节为 **浅色外观（:root）** 权威表；深色外观（`[data-theme='dark']`）为同名变量的覆盖集，直接维护在 `ThemeVariable.css` 中（取值沿用 Apple Dark 系统色），不在表中重复罗列。

### 🔹 2.1 标准色

|场景名称|颜色|变量|
|---|---|---|
|主题色（Apple CTA Blue）|#0071e3|--primary|
|悬停色|#0077ed|--primary-hover|
|激活色|#006edb|--primary-active|
|背景色|#eaf3ff|--primary-bg|
|边框色|#cfe3ff|--primary-border|

### 🔹 2.2 灵动色 · 系统色（图形 / 链接 / 高亮）

|场景名称|颜色|变量|
|---|---|---|
|系统蓝|#007aff|--accent|
|系统蓝悬停|#0a84ff|--accent-hover|
|链接色（浅底）|#0066cc|--link|
|链接悬停|#0071e3|--link-hover|

### 🔹 2.3 功能色 - 成功色（macOS systemGreen）

|场景名称|颜色|变量|
|---|---|---|
|成功色|#34c759|--success|
|悬停色|#30d158|--success-hover|
|激活色|#248a3d|--success-active|
|背景色|#eaf9ee|--success-bg|
|边框色|#c4efd1|--success-border|

### 🔹 2.4 功能色 - 警告色（macOS systemOrange）

|场景名称|颜色|变量|
|---|---|---|
|警告色|#ff9500|--warning|
|悬停色|#ffa424|--warning-hover|
|激活色|#f07f00|--warning-active|
|背景色|#fff6e9|--warning-bg|
|边框色|#ffe2b8|--warning-border|

### 🔹 2.5 功能色 - 信息色（macOS systemGray）

|场景名称|颜色|变量|
|---|---|---|
|信息色|#8e8e93|--info|
|悬停色|#a1a1a6|--info-hover|
|激活色|#6e6e73|--info-active|
|背景色|#f2f2f7|--info-bg|
|边框色|#e5e5ea|--info-border|

### 🔹 2.6 功能色 - 错误色（macOS systemRed）

|场景名称|颜色|变量|
|---|---|---|
|错误色|#ff3b30|--error|
|悬停色|#ff5147|--error-hover|
|激活色|#e33025|--error-active|
|背景色|#fff0ef|--error-bg|
|边框色|#ffd3cf|--error-border|

### 🔹 2.7 辅助色

|场景名称|颜色|变量|
|---|---|---|
|悬停色（次级系统背景）|#f2f2f7|--hover|
|边框色|#e5e5ea|--border|
|分隔线|#f2f2f7|--divider|
|背景色（Apple 官网浅灰底）|#f5f5f7|--bg|
|白色|#ffffff|--white|
|黑色|#000000|--black|

### 🎨 2.8 表面色（随外观变化）

|场景名称|颜色|变量|
|---|---|---|
|卡片 / 面板底色|#ffffff|--surface|
|次级表面（嵌套区块 / 表头）|#f5f5f7|--surface-secondary|
|浮层表面（弹窗 / 抽屉，比卡片高一档）|#ffffff|--surface-raised|

### 🔹 2.9 文本色 - 浅色背景

|场景名称|颜色|变量|
|---|---|---|
|标题|#1d1d1f|--title|
|主要文本|#515154|--main-text|
|次要文本|#6e6e73|--secondary-text|
|禁用文本|#a1a1a6|--disabled-text|

### 🔹 2.10 文本色 - 深色背景

|场景名称|颜色|变量|
|---|---|---|
|标题|#f5f5f7|--title-dark|
|主要文本|#d2d2d7|--main-text-dark|
|次要文本|#a1a1a6|--secondary-text-dark|
|禁用文本|#6e6e73|--disabled-text-dark|

### 🔹 2.11 材质 · 液态玻璃（Liquid Glass）

> `--glass-*` 仅用于页头、卡片、弹窗等半透明玻璃材质场景（配合 `backdrop-filter` 模糊与饱和度）。

|场景名称|值|变量|
|---|---|---|
|常规玻璃底（页头 / 浮层）|rgba(255, 255, 255, 0.72)|--glass-bg|
|薄玻璃底（大面积卡片 / 面板）|rgba(255, 255, 255, 0.55)|--glass-bg-thin|
|厚玻璃底（弹窗 / 抽屉，可读性优先）|rgba(255, 255, 255, 0.86)|--glass-bg-strong|
|玻璃描边（模拟玻璃边缘高光）|rgba(0, 0, 0, 0.06)|--glass-border|
|玻璃顶部高光|rgba(255, 255, 255, 0.75)|--glass-highlight|
|玻璃模糊半径|24px|--glass-blur|
|薄玻璃模糊半径|12px|--glass-blur-thin|
|玻璃饱和度提升（Apple 玻璃特征）|180%|--glass-saturate|

### 🔹 2.12 分隔线 / 填充 / 聚焦环 / 滚动条

|场景名称|值|变量|
|---|---|---|
|细分隔线（Apple 语义色）|rgba(0, 0, 0, 0.08)|--separator|
|四级填充（悬浮 / 轨道底）|rgba(0, 0, 0, 0.04)|--fill|
|聚焦环（Apple 焦点态：外扩柔光环）|rgba(0, 113, 227, 0.35)|--ring|
|滚动条滑块|rgba(0, 0, 0, 0.18)|--scrollbar-thumb|
|滚动条滑块悬停|rgba(0, 0, 0, 0.28)|--scrollbar-thumb-hover|
|遮罩层（弹窗 / 浮层全屏遮罩）|rgba(0, 0, 0, 0.45)|--overlay|
|轻遮罩层（毛玻璃弹窗 / 轻量浮层）|rgba(0, 0, 0, 0.24)|--overlay-thin|

### 🔹 2.13 文本选中色（::selection）

|场景名称|颜色|变量|
|---|---|---|
|选中高亮底|color-mix(in srgb, var(--primary) 24%, transparent)|--selection-bg|
|选中文字|var(--title)|--selection-color|
|页头底色（玻璃质感，随外观联动）|rgba(255, 255, 255, 0.74)|--header-bg|
|页脚底色（随外观联动）|#ffffff|--footer-bg|

---

## 🎨 三、外观特色主题登记（〔登记〕→ AppearanceVariable.css）

> 外观特色主题（森林 / 普菲森德开源AI生态 / 蝉鸣 / 枫叶 / 冰雪等浅色系）**继承 :root 浅色底座，仅覆盖外观相关 Token**；每个主题为独立的 `[data-theme='<key>']` 块，**不进同步脚本**（多主题取值差异大，按主题手工维护）。

### 🎨 3.1 主题登记表

| 主题键（data-theme） | 主题名 | 说明 |
|---|---|---|
| （以 `AppearanceVariable.css` 现有主题块为准） | 森林 / 普菲森德开源AI生态 / 蝉鸣 / 枫叶 / 冰雪 等 | 浅色系特色外观 |

### 🎨 3.2 新增外观主题三步

1. 在 `AppearanceVariable.css` 追加 `[data-theme='<key>'] { ... }` 块（继承浅色底座，仅覆盖外观相关 Token）；
2. 同步外观切换逻辑（外观清单常量 + `<html data-theme>` 写入，如仓库 `utils/appearance.ts`）与后端白名单（若有云端外观配置）；
3. 「全部主题」选择弹窗补卡片；运行时切换外观验收。

> 新增外观相关的基础 Token（如新的玻璃材质档位）时，先在 §2 登记并在 `ThemeVariable.css` `:root` 补浅色值、`[data-theme='dark']` 补深色值，再在主题块按需覆盖。

---

## 🧩 四、动画登记（〔登记〕→ Animation.css）

> 动画工具类与 `@keyframes` 为**结构型内容**（非变量值），不在表格登记数值；此处登记「类名 → 效果」目录，新增动效先在 `Animation.css` 增补类名与 keyframes（文件头有示例），再在业务组件引用类名。

| 工具类 | 效果 |
|---|---|
| `.fade-in` / `.fade-in-up` | 淡入 / 上浮淡入 |
| `.slide-in-*` | 方向滑入 |
| `.appear-*` | 滚动显现 |
| `.pulse` / `.spin` | 呼吸 / 旋转加载 |
| `.skeleton` / `.shimmer` | 骨架屏 / 扫光 |

（以 `Animation.css` 实际登记为准；新增后同步本表。）

---

## 🧩 五、重置规则（〔登记〕→ ProjectReset.css）

> 浏览器重置与 `html` / `body` 基础样式**不走变量表格**：仅在确有全局需求时直接修改 `ProjectReset.css`，并在提交说明写明动机；禁止把业务级样式塞入重置文件。

---

## 📌 六、同步自检

- [ ] 本表与两个 CSS **数值一致**（`npm run sync:vars -- --check` 无漂移）
- [ ] 变量名未无故破坏性重命名
- [ ] 深色块 / 外观主题块未被浅色值误覆盖
- [ ] `ProjectReset.css` / `Animation.css` 改动有明确动机
- [ ] 运行时浅色 / 深色与特色外观切换验收正常
- [ ] 业务组件仍使用 `var(--token)`；无档位外重复 px（一次性布局值需注释）

---

*普菲森德开源 · ui-variables 插槽 · 表是权威，CSS 是产物 · 2026-11-29*
