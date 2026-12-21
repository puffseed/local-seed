# 📖 插槽二 · 前端界面变量（ui-variables）

本插槽是 **普菲森德开源** 前端 **设计 Token 唯一维护处**（**Apple 风格**）。业务组件只引用 `var(--*)`，不复制色板。  
**按需加载**：改主题色 → `VariableRegistry.md` §二；改间距 / 字号 / 圆角 / 阴影 / 动效曲线 → §一；**新增外观特色主题** → §三 + `AppearanceVariable.css`；**禁止**一次读入本目录全部 CSS 文件。  
协作语言：简体中文。

---

## 📁 1. 目录里有什么

| 文件 | 职责 | 谁改 |
|------|------|------|
| **`VariableRegistry.md`** | **权威源**：系统变量（尺寸 / 布局 / 图标 / 字阶+行高 / 字体栈 / 边框 / 圆角 / 阴影 / 动效）+ 主题变量（标准色 / 功能色 / 辅助色 / 表面色 / 文本色 / 玻璃材质等）的表格定义；另含外观主题 / 动画 / 重置的登记目录 | **先改这里** |
| **`ThemeVariable.css`** | 主题色 · 功能色 · 辅助色 · 表面色 · 文本色 · 玻璃材质 · 聚焦环 · 滚动条，**仅基础双外观**：浅色（:root）+ 深色（`[data-theme='dark']`） | 由权威表同步（`npm run sync:vars`），深色块手工维护 |
| **`AppearanceVariable.css`** | **外观特色主题**（森林 / 普菲森德开源AI生态 / 蝉鸣 / 枫叶 / 冰雪等浅色系 `[data-theme='...']` Token 块；继承 :root 浅色底座，仅覆盖外观相关 Token） | 外观拓展时手工改；新增主题见 `VariableRegistry.md` §三 |
| **`SystemVariable.css`** | 间距 · 布局 · 图标 · 字阶+行高 · 字体栈 · 边框 · 边框线 · 圆角 · 阴影 · 动效曲线 | 由权威表同步 |
| **`ProjectReset.css`** | 浏览器重置与 `html`/`body` 基础样式 | 仅全局 reset 需求时手工改（不走表格） |
| **`Animation.css`** | 全局动画工具类（淡入 / 滑入 / pulse / spin / 骨架屏等）；AI 编码优先复用，不重复造 `@keyframes` | UI / 动效需求时手工改；登记见 `VariableRegistry.md` §四 |

引入顺序（业务入口固定）：

```text
ThemeVariable.css → AppearanceVariable.css → SystemVariable.css → ProjectReset.css → Animation.css → 应用级 CSS
```

视觉验收：运行时切换浅色 / 深色与特色外观（`coding-ui` Appearances），或打开帮助「视觉组件」预览；勿通读 Token CSS 全文。

---

## 📌 2. 核心工作流：一次更新，实时同步

```text
编辑 VariableRegistry.md 表格
        ↓
npm run sync:vars           # 脚本读表 → 覆盖 ThemeVariable.css / SystemVariable.css 的 :root 变量值
（或对 AI 说：「根据 VariableRegistry.md 同步 ui-variables 变量文件」）
        ↓
运行时切换浅 / 深色与特色外观验收
```

- **自动同步脚本**：仓库根 `scripts/sync-ui-variables.mjs`（`npm run sync:vars`）；`npm run sync:vars -- --check` 仅检测漂移不写入（可挂 pre-commit）。
- 脚本只覆盖 **:root**（浅色）块；深色块 / 外观主题块不受影响。
- 报告三类结果：已同步 / 待新增（表里有 CSS 无）/ 未登记（CSS 有表里无，防漂移）。

### 📁 2.1 表格结构

`VariableRegistry.md` 分为：

| 章节 | 同步目标 |
|------|----------|
| 一、系统变量（尺寸 / 布局 / 图标 / 字阶 / 行高 / 字体栈 / 边框 / 圆角 / 阴影 / 动效） | `SystemVariable.css` |
| 二、主题变量（标准色 / 系统色 / 功能色 / 辅助色 / 表面色 / 文本色 / 玻璃材质等） | `ThemeVariable.css` |
| 三、外观特色主题登记 | `AppearanceVariable.css`（手工） |
| 四、动画登记 | `Animation.css`（手工） |
| 五、重置规则说明 | `ProjectReset.css`（手工） |

表格列约定：`场景名称 | 值 | 变量`（字阶 / 行高已拆为两张表，便于脚本解析与成对维护）。

---

## 📌 3. 如何对 Agent 说明（推荐话术）

在编辑器中 `@VariableRegistry.md`，并视情况 `@ThemeVariable.css` `@SystemVariable.css`，然后使用下列指令。

### 🔹 3.1 全量同步（改完表格后）

```text
请根据 @VariableRegistry.md 对 ui-variables 下的 ThemeVariable.css、SystemVariable.css 进行更新同步：
1. 以 VariableRegistry 表格为唯一权威，覆盖对应 :root CSS 变量值；
2. 保持现有 CSS 分区注释风格（标准色 / 功能色 / 字体 / 阴影等）；
3. 不要改 [data-theme='dark'] 深色块、AppearanceVariable.css 与 ProjectReset.css（除非我明确要求）；
4. 同步后列出变更的变量清单。
```

### 🎨 3.2 只改主题色 / 品牌色（团队换肤）

```text
我们团队要统一品牌色。请先把 @VariableRegistry.md §二「标准色」与相关功能色改成：
- 主色 --primary: #______
- hover / active / bg / border 按主色生成合理梯度（或使用我给出的完整色值表）
然后同步 ThemeVariable.css，并提醒我运行时切换浅 / 深色外观验收。
不要改系统间距与字号，除非我另附尺寸表。
```

### 🔹 3.3 只改间距 / 字号（系统变量）

```text
请按我提供的尺寸表更新 @VariableRegistry.md §一对应行，再同步到 SystemVariable.css。
ThemeVariable.css 保持不动。同步后列出变更项。
```

### 🧩 3.4 用团队规范整体替换当前默认

适用于：fork 本仓库后，把 senro 默认 Token **整体换成团队设计系统**。

```text
请将本项目界面变量切换为「我司 / 我团队」设计规范，步骤：
1. 按我提供的色板与尺寸表，重写 @VariableRegistry.md（保留表格结构：系统变量 + 主题变量）；
2. 运行 npm run sync:vars 全量同步 ThemeVariable.css、SystemVariable.css；
3. 变量名尽量保持与现有 --primary / --size-* / --fs-* 兼容，便于业务少改代码；
   若必须新增变量，在表中补行并说明用途；
4. 不要在业务组件里硬编码色值；
5. 同步完成后给出：变更摘要 + 运行时外观验收提示 + 业务侧是否需要改引用。
```

### 🔹 3.5 扩展套件（不改核心表，追加风格）

```text
请在 ui-variables 同级新增 BrandTheme.css（或指定文件名），
覆盖/追加若干 CSS 变量；不要修改核心 CSS 文件。
并说明业务入口如何在核心五件套之后追加 import。
```

---

## 📌 4. 团队定制化路径（选一种）

### 🧩 路径 A：改权威表（推荐 · 团队统一规范）

1. 编辑 `VariableRegistry.md` 色值与尺寸 → 2. `npm run sync:vars` 同步 CSS → 3. 运行时切换外观验收 → 4. 业务仓继续引用同一变量名。

### 🔹 路径 B：扩展 CSS 拔插

1. 新增 `BrandTheme.css`（或 `Extensions/Xxx.css`）；
2. 入口在核心五件套**之后**再 `import`；
3. 用同名变量覆盖，或新增带前缀变量（如 `--brand-primary`）；
4. **明确要求前**，AI 不得擅自改核心文件、不得私自加扩展。

### 🔹 路径 C：仅业务仓覆盖（不推荐作长期方案）

在应用入口之后的本地 CSS 覆盖 `var`。易漂移，难以与权威表对齐；仅作临时演示。

---

## 🧪 5. 验收清单

- [ ] `VariableRegistry.md` 与 CSS **数值一致**（`npm run sync:vars -- --check` 通过）
- [ ] 变量名未无故破坏性重命名
- [ ] 深色块 / 外观主题块未被浅色值误覆盖；`ProjectReset.css` 未被误改（除非有意）
- [ ] 运行时切换浅色 / 深色与特色外观，主色、文本、间距、阴影正常
- [ ] 业务组件仍使用 `var(--token)`，无新增硬编码色板；**无档位外重复 px**（`--size-*` 档位外的值需为一次性布局值并注释）
- [ ] 若有扩展套件，入口引入顺序正确

---

## ⚠️ 6. 常见问题

**Q：能不能直接改 CSS？**  
A：紧急热修可以，但必须立刻回写 `VariableRegistry.md`，否则下次同步会覆盖你的热修。

**Q：脚本同步后注释乱了？**  
A：脚本只替换变量值，不动注释与结构；若手工让 AI 同步，在指令中要求「保持现有分区注释风格」。

**Q：深色模式怎么办？**  
A：基础双外观维护在 `ThemeVariable.css`（`:root` 浅色 + `[data-theme='dark']` 深色）；特色主题维护在 `AppearanceVariable.css`。仓库外观切换逻辑在 `<html>` 写入 `data-theme`；深色块与主题块**不进同步脚本**，手工维护。

**Q：与 Design.md 冲突？**  
A：Token **色值与尺寸以本插槽（VariableRegistry → CSS）为准**；用法与禁令见 code-rules 插槽 `Design.md`。

---

## 📌 7. 一句话原则

> **表是权威，CSS 是产物；先改 `VariableRegistry.md`，再 `npm run sync:vars` 同步，最后用运行时外观验收。**

---

*普菲森德开源 · ui-variables 插槽 · 2026-12-12*
