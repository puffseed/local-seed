# 🧩 UI 组件接入标准（coding-ui）

> **定位**：`coding-ui/` 全量组件的**接入标准与复用规则**——AI 开发时「选组件、接组件」的唯一依据。  
> **加载时机**：编写 / 修改业务代码需要选用或接入 coding-ui 组件时，按需载入本文件（速查表可整读，禁通读组件源码）。  
> **配套**：组件速查（说明 / props 细节）见 `coding-ui/README.md`；组件实现规范见 `coding-ui/COMPONENTS.md`；视觉 Token 见本插槽 [`Design.md`](./Design.md) + [`../ui-variables/`](../ui-variables/README.md)。  
> **语言**：简体中文。

---

## 📌 一、通用接入标准（总则）

1. **复用优先**：业务中需要 UI 能力时，**先查本标准与 `coding-ui/README.md` 速查表**，已有组件直接复用；确认无适配组件才允许新封装。
2. **自动导入**：采用自动导入的仓库（如 Nuxt `nuxt.config.ts` 配置，`pathPrefix: false`）模板内**直接用文件名调用**，无需 import；类型（如 `ViewerImage`、`LayoutMode`）经 `import type { ... } from '.../coding-ui/<目录>/<组件>.vue'` 引入。关闭自动导入的仓库按路径显式 import。
3. **Token 强制**：组件内样式一律走站点 Token（`--title` / `--surface` / `--primary` 系等，权威源 `../ui-variables/`），禁止硬编码色值 / 间距；外观（浅 / 深色 + 特色主题）通过 Token 自动联动。
4. **业务不写死**：组件不得内置业务路由 / 品牌文案；品牌、文案、图源一律经 props / 插槽注入。
5. **无障碍**：交互组件保留 `aria-label` / `role` / 键盘可达；图标按钮必须有语义标签。
6. **新组件同步（强制）**：每次封装新组件（或能力重大变更），**必须同步更新本文件的对应目录接入标准条目**，并同步 `coding-ui/README.md` 速查表与（实现层面的）`coding-ui/COMPONENTS.md` 登记目录。漏登记视为未完成。

---

## 📌 二、悬停提示标准（强制）

业务中一切「鼠标悬停显示提示文字」的场景，**统一使用 `coding-ui/Notices/Tooltip/index.vue`**：

1. **禁用原生 `title` 属性**：原生元素（`span` / `div` / `button` / `code` / `h*` 等）上的 `title` / `:title` 悬停显示的是浏览器原生气泡（样式不可控、深浅色不联动），**一律改用 Tooltip 包裹触发元素**。
2. **组件 attr 透传同样算原生 title**：`Button` / `Select` 等 coding-ui 组件无 `title` prop，写 `:title` 会透传到内部原生元素产生同款原生气泡——同样禁止，改用 Tooltip 包裹。
3. **条件提示传空串**：Tooltip `content` 为空串或 `disabled` 时**不弹泡**（`hasContent` 守卫），条件提示直接 `:content="cond ? '提示文案' : ''"`，无需 `v-if` 分支复制按钮。
4. **弹窗内使用**：Tooltip 浮层默认 `zIndex: 1500`，低于弹窗遮罩（3100）——在弹窗内使用必须传 `:z-index="3200"`（低于 ConfirmBox 3300），否则气泡被遮罩遮挡。
5. **截断文本提示**：表格单元格 / 标题栏等做了单行省略（ellipsis）的文本，用 Tooltip 包裹展示完整内容；Tooltip 包裹层经 class 透传转块级（如 `display: block`）以保持内部省略号截断宽度。
6. **内置 Tooltip 的组件无需重复包裹**：`HelpIcon` / `RefreshIcon` / `FilterIcon` / `LayoutSwitch` / `SkillItem` 等组件内部已集成 Tooltip，业务直接传提示文案 prop 即可。

```vue
<!-- 标准：条件提示 + 禁用按钮解释 -->
<Tooltip :content="isBuiltinAdmin(row) ? '内置管理员不可删除' : ''">
 <Button type="danger" size="small" variant="pearl" :disabled="isBuiltinAdmin(row)" @click="del(row)">删除</Button>
</Tooltip>

<!-- 标准：截断文本完整提示 -->
<Tooltip :content="row.url" class="cell-clip"><!-- cell-clip: display:block -->
  <code class="res-code">{{ row.url }}</code>
</Tooltip>
```

---

## 📁 三、组件接入标准清单

> 「接入标准」= 何时必须复用该组件 + 接入注意点；实现细节见各组件文档头与 `coding-ui/README.md`。

### 🔹 Basics · 基础元素

| 组件 | 接入标准（何时复用） | 注意点 |
|------|---------------------|--------|
| `Button` | 一切按钮动作（页面 / 弹窗 / 卡片操作列） | 分类 rounded（默认）/ circle；风格 basic / pearl / plain；可选 `pulse` 外圈闪动；语义色 primary/secondary/danger 等 |
| `FilterIcon` | 列表筛选（漏斗 + 下拉单选） | 尺寸两档 default 30×30 / small 24×24；空串 = 全部；与搜索关键词叠加过滤 |
| `SectionTitle/` | 章节标题目录（`type` classic/ears/underline/exquisite · `level` 1/2/3 · `align`） | 经典族在 `index.vue`；精美套件拆 `Exquisite.vue`（后续套件同目录扩展）；字号 20/16/14 |
| `CopyIcon` | 一键复制场景 | 尺寸两档 default 30×30 / small 24×24；库内 clipboard；可选 `notify` 抛 Toast |
| `DeleteIcon` / `CloseIcon` | 删除 / 关闭图标原子件 | 尺寸两档 default 30×30 / small 24×24；必须传 `label`（无障碍）；`CloseIcon` 默认不弹悬停气泡（关闭叉号语义自明，label 仅作 aria-label），个别场景确需气泡可显式传 `tooltip` 并配 `tooltip-z-index` 高于所在遮罩层级 |
| `HelpIcon` | 字段 / 标题旁的帮助提示 | 尺寸两档 default 30×30 / small 24×24；内置 Tooltip，传文案即可 |
| `RefreshIcon` | 列表 / 数据刷新入口 | 尺寸两档 default 30×30 / small 24×24；内置 Tooltip；`disabled` 联动加载态 |
| `Eyedropper` | 从屏幕取色（EyeDropper API） | 尺寸两档 default 30×30 / small 24×24；`@pick` 回抛 hex；不支持的浏览器自行降级 |
| `ClickPop` | 首页彩蛋装饰 | 不承载业务语义 |
| `Grid` | 卡片 / 列表响应式栅格 | `:mobile/:tablet/:desktop/:wide` 四档列数 |

### 🔹 Forms · 表单录入

| 组件 | 接入标准（何时复用） | 注意点 |
|------|---------------------|--------|
| `Input` | 一切单行输入（含 password / number / tel / email；多行用 Textarea） | 输入长度限制：`maxlength` + `show-word-limit`；复合型 `#prepend` / `#append`；**「文本框 + 密码框」须 `guard-autofill`** |
| `Textarea` | 多行文本（描述 / 简介 / 逐行清单；承接原 Input 文本域样式） | 基础默认清空（在字数左）· 字数与自适应 · 禁用（含 Form 上下文） |
| `Select` | 下拉单选（自绘下拉，Teleport 到 body） | 分组 / 键盘 / 清空；展开间距统一；贴近视口底部时 `placement="top"` 向上展开防遮挡 |
| `Search` | 搜索框（折叠图标芯片 ↔ 展开输入） | 尺寸 `default` 30px / `small` 24px；展开宽度可用 `--senro-search-expand` 覆盖 |
| `Slider` | 数值滑杆（百分比 / 范围） | `unit` 后缀展示 |
| `Counter` | 步进计数（min / max / step） | 与 Slider 二选一，小空间用 Counter |
| `ColorPicker` | 取色（disc / square / gradient 变体） | 表单内直出（inline）或触发弹层 |
| `Datetime` | 日期 / 月份 / 时间选择 | 清空表示「至今」等语义由业务解释 |
| `Switch/` | 布尔开关目录（经典 Pearl + 精美套件） | `index.vue` 经典；`Exquisite.vue` 精美（success 绿胶囊 + 左侧状态圆点）；尺寸 default 20px / small 16px |
| `Upload/` | 上传目录（`type`：image / file） | `ImageDrop` / `ImageButton` / `FileBag`；`v-model` File[]；`maxCount` / `maxSizeMB`；`@error`；预览见 FilePre |
| `Checkbox` / `Radio` | 多选 / 单选原子件 | 表单分组时配合 label |
| `Form/` | 表单容器 + 表单项（`Form/index.vue` · `Form/FormItem.vue`） | `layout` 左右/上下；左右 `labelAlign` 居左/居右；rules 校验；`disabled` 下传 |

### 🔹 Datas · 数据展示

| 组件 | 接入标准（何时复用） | 注意点 |
|------|---------------------|--------|
| `Cards/` | 卡片目录（`Text/` 文字 · `Teletext/` 图文） | `type` + `variant`；新增模板按子目录扩展；`@action` 业务接管 |
| `Tag` | 状态 / 分类标签（格式徽标、语义状态）；带选项的状态切换 | 高度统一 24px；五语义色 × light/dark/plain；closable 删除 / editable+v-model 编辑 / addable+@add 新增 / `options`+v-model 下拉单选（玻璃浮层 Teleport，`@change` 派发） |
| `Avatar` | 用户 / 角色头像 | 图片/字符/图标；editable 上传更换 · closable 清除 · `@change(File)` 业务可接云上传 |
| `Pagination/` | 列表分页目录（`type` default / simple / background） | 总数 + 翻页 + 每页档位；simple 精简一体框；background 页码方块（当前页主色）；`hide-on-single-page` 仅一页隐藏 |
| `Skeleton/` | 骨架屏占位（`type` table / card） | table 行条；card 封面+文案；默认脉冲动画 |
| `AudioPlayer/` | 紧凑音频播放器（播放/暂停 + 波形 + 时长） | `src` 音频地址；`@play` / `@pause` / `@ended` |
| `ProgressBar` | 进度展示（line / circle / dashboard；text-inside 内显） | 线形默认右侧百分比；环形 / 仪表盘中心百分比 |
| `Table` | 数据表格（`bordered` / `zebra`；可选多选） | `type` 默认 bordered；zebra 仅表体；行悬停；`selectable` + `v-model:selected` 需 `row-key`；长文本列省略见组件文档；`sortable` 经 `@row-drop` |
| `Banner` | 横幅（标题 + 可选描述 / 按钮 / 图标；可轮播） | `icon`：iconfont 或 png/jpeg/webp/svg；`items`≥2 轮播；`show-arrows` 悬停显隐上一页/下一页；`#icon` / `#action` 插槽优先 |
| `LayoutSwitch` | 表格 / 卡片布局切换 | 仅 ≥1025px 显示；偏好持久化由业务接管（后端白名单需同步） |
| `Empty` | 空态（整页 / 卡片 / 单元格内嵌 compact） | — |
| `LazyLoad` | 大列表懒加载 | 首批建议约一屏；触底续载参数见组件文档头 |
| `ActionBar` | 批量操作吸底栏（默认标题「批量操作」；`#title` / `#actions` 自定义） | `title` 是 prop；`#actions` 有内容才显示竖线 |
| `Browser` | 另开窗口页 | 业务仓先 `configureBrowser({ routes })` |
| `CodeBlock` | 代码 / JSON 展示与编辑（`Datas/CodeBlock/`） | `mode=edit\|preview`；预览标题只读、不可切语言、无「更多」；`maxRows=0` 随内容撑满 |
| `ColorCard` | 色板预览 / 一键复制色值 | `colors` 色值或 `{ color, label }`；悬停放大 · 点击复制 |
| `Terminal` | 终端设备框（mobile / tablet / web） | mobile 仅竖版；tablet 竖/横；web 仅横版；默认插槽为屏幕内容；`animate` 控制笔记本开合（默认关） |
| `DragSort` | 拖拽排序（handle / armed / gate）；默认插入线 | 表格行传 `:indicator="false"` 保留 contents；`indicator-target` 测内层卡片 |
| `Category` | 分类管理入口 + CRUD 弹窗骨架（`Datas/Category/`） | 默认内置增删改排；`trigger-only` 仅 `@click`；落库由 `@save` / `v-model:categories` 接管 |
| `Markdown` | Markdown 编辑 | — |
| `SocialMedia` | 社交媒体图标组 | 默认四项；图标：`#icon` / `svg` / `icon`（阿里 iconfont）/ `path`；`items` 可自定义 |

### 📁 FilePre · 文件预览

| 组件 | 接入标准（何时复用） | 注意点 |
|------|---------------------|--------|
| `FilePre` | **文件预览统一入口**（业务只接这一个即可，auto 按扩展名分发） | 覆盖图片 / PDF / Word / PPT / Excel / 音视频 / 字体 / 文本；Office 系需公网 HTTPS；SSR 建议 ClientOnly |
| `ImagePre` | 图片全屏灯箱（缩放 / 旋转 / 裁剪导出）；业务遇到图片预览可直接开灯箱 | `v-model:visible` + `v-model:index` + `:images`；弹窗场景 `:z-index="3200"` |
| `PdfPre` | PDF 内嵌（iframe 原生） | 移动端受限时工具栏新窗口兜底 |
| `WordPre` | Word / PPT / Excel（Office Online embed） | **src 必须公网 HTTPS** |
| `MediaPre` | 音频 / 视频内嵌（原生 media） | `kind` 缺省按扩展名推断 |
| `FontPre` | 字体样张（FontFace；`sampleLines` 可注入） | 卸载自动移除注册 |
| `TextPre` | 文本 / 网页（fetch / iframe sandbox） | src 须可跨域拉取；2MB 上限 |

### 🔹 Notices · 反馈提示

| 组件 | 接入标准（何时复用） | 注意点 |
|------|---------------------|--------|
| `Tooltip` | **一切悬停提示（强制，见第二节）** | 空内容不弹泡；弹窗内传 `:z-index="3200"`；触发元素经默认插槽；`placement` 支持 12 向（`top` / `top-left` / `top-right` / `bottom*` / `left*` / `right*`） |
| `Toast` + `useToast` | 一切操作结果反馈（成功 / 失败 / 校验提示） | 根节点挂 `<seed-toast />`；`position`：顶部 / 底部 / 左上 / 右上 / 左下 / 右下（默认）/ 居中；`notify(文案, position?)` 可临时覆盖 |
| `ConfirmBox` | 危险 / 重要操作二次确认 | 破坏性操作 `type="danger"`；弹窗内 `:z-index="3300"` |
| `Loading` | 加载层（默认 brand） | `type`：brand / dots / squares / wifi / bar / orbit / bike / heart / keyboard；`siteName` 业务注入 |
| `Message` | 页内静态提示条（四类语义色） | 不自动消失（区别于 Toast） |

### 🔹 Navigations · 导航

| 组件 | 接入标准（何时复用） | 注意点 |
|------|---------------------|--------|
| `Tabbar` | 移动端底部标签栏（苹果玻璃风格悬浮胶囊） | 毛玻璃底 + 顶部高光 + 选中态玻璃药丸；默认仅图标；`label` 可选上图标下文字；`featured` 中心凸起玻璃钮；桌面自动隐藏；选中态业务接管 |
| `Dropdown` | 下拉菜单（基础 / hover·click） | `items` 或 `#dropdown`；`@command` |
| `Tabs` | 统一切换（基础 / 副文案 / 滑块 / chip / 精美 / 禁用） | `variant=basic\|slider\|chip\|exquisite`；`v-model` 绑定 name；exquisite 主题色底栏+凹角；禁用、面板插槽 |
| `Steps` | 步骤条 | 水平 / 竖直；简易模式 |
| `Breadcrumb` | 面包屑（基础 / 图标 / 下拉 / 分隔符） | 仅图标项用圆形按钮（SeedButton circle） |
| `PageHeader` | 详情页头（返回 + 分隔 + 标题） | 返回默认「图标+文字」；`back-shape="icon"` 可选仅图标（SeedButton 圆形按钮，文案转 aria-label）；`@back` |
| `NavMenu` | 导航菜单（top 胶囊 / top underline 上下结构 · side 侧边手风琴） | 顶部 `top-shape="underline"` 文字上+短横线下居中；侧边可搭配 SidebarMenu；`@select` |

### 🔹 Others · 组合交互件

| 组件 | 接入标准（何时复用） | 注意点 |
|------|---------------------|--------|
| `Dialog` | **一切标准弹窗（强制）**：页头标题 + 可滚动内容 + 页脚操作的模态业务（后台表单弹窗、查看弹窗、提示弹窗） | `v-model` 显隐；页脚传 footer 插槽或 `show-footer` 缺省【取消/确定】（confirm 不自动关闭，保存成功后业务自行关闭）；`zIndex` 档位：前台缺省 1000、后台业务 3100、弹窗之上叠层 3200（叠层之上的 ConfirmBox 传 3300、弹窗内 Tooltip 3400+）；宽度经 `width`、超长内容经 `maxHeight` 内部滚动；默认仅右上角关闭 / 页脚取消 / Esc 可关（点遮罩需显式 `maskClosable`）；遮罩 dim / blur、卡片 glass 毛玻璃；**正文区默认四边 `padding: var(--size-16)`**（业务无需再包一层同值边距，避免叠距；需贴边全出血时在正文容器上显式 `padding: 0` 覆盖） |
| `Drawer` | **侧滑 / 底滑面板**（管理抽屉、类型 CRUD、辅助配置） | `placement`：`left` / `right`（默认）/ `top` / `bottom`；`size` 控宽或高；`v-model` 显隐；页头 + 默认插槽 + `#footer`；**正文区默认四边 `padding: var(--size-16)`**（同 Dialog；全出血时插槽根上 `padding: 0`）；叠在弹窗之上时 `:z-index="3300"`；点遮罩 / Esc 可关 |
| `CoverCurtain` | 频道封面幕布（壁纸 + 进入） | 藏页脚用 `useCoverCurtainVisible` |
| `CaptchaDialog` + `SlideCaptcha` | 滑块验证码 | — |
| `DeleteConfirm` | 轻量删除确认气泡 | 重量级确认用 ConfirmBox |
| `BackToTop` | 返回顶部 | 默认 Teleport 视口右下；`target` 监听滚动容器；`inline` 锚定容器内右下角（容器需 `position: relative`） |
| `SiteIntro` | 进站开场动画 | props 业务注入 |
| `SkillItem` | 软件技能图标项 | 内置 Tooltip 全名 |
| `QrOverlay` | 二维码弹窗 | 自建 Teleport 壳 |
| `VisitNotice` | 外链访问提示缺省页（跳转第三方链接前的安全提示层） | 整页缺省态；`targetUrl` 仅放行 http(s)，非法时按钮禁用；`continue` 事件由宿主页决定跳转方式 |
| `Clock` / `Keyboard` | 概念装饰元素 | 不承载业务语义 |

### 🔹 ConceptualEle · 概念元素

| 组件 | 接入标准（何时复用） | 注意点 |
|------|---------------------|--------|
| `Robot` | IP 形象装饰（单击气泡 / 双击变形） | 不承载业务语义 |
| `Ballerina` | 概念装饰件【跳芭蕾舞的小女孩】。蒲公英芭蕾 · Canvas 骨骼动画：双段肢体姿态插值（呼吸待机 ↔ 阿拉贝斯克周期编排）+ 光尘粒子 + 单击足尖旋转彩蛋；size / offsetX / offsetY / ariaLabel | 
| `Background` | 细密方格背景纹（首页同款） | 父级需 `position: relative`；`masked` 顶部径向渐隐；可选装饰 |

### 🔹 utils · 库内纯工具

| 工具 | 接入标准 |
|------|---------|
| `clipboard` | 复制能力（CopyIcon 内部依赖） |
| `lunar` | 农历换算 |
| `captchaBackground` / `captchaBingWallpaper` | 验证码底图 |
| `loadFontFace` | 字体预览辅助（FontPre 内部依赖） |

### 🔹 LargeModel · 大模型对话

| 组件 | 接入标准（何时复用） | 注意点 |
|------|---------------------|--------|
| `AnswerLoading` | 对话流式生成中的「回答中」指示（贴在 AI 内容末尾） | `text` / `size`（默认 16）；字色 `--title`，扫光斑 `color-mix(--primary, --bg)` 随外观主题联动；支持 `prefers-reduced-motion` |
| `PromptBar` | 创作空间等对话底栏——问答输入框（输入 + 模型徽章 + 联网搜索 + 附件 + 发送/停止） | `v-model:webSearch`；发送中 `loading` 时发送位变停止；模型探测与上传由业务接管；模型徽章下拉列出当前模式可用模型供快捷选择；**模式切换开关仅客户端显示（网页端仅密钥模型）**，均保留「模型管理」入口（无可用模型时点击 / 切换引导至模型管理） |
| `LikeUnlike` | 回答点赞 / 点踩反馈 | `v-model`：`like` / `unlike` / `''`；文案可覆写 |
| `ModelManager` | 模型管理弹窗（密钥与离线模型统一管理入口） | `v-model` 显隐；密钥行仅展示（使用中标记 + 编辑 / 删除小图标，删除走二次确认），模型选择经输入条模型徽章下拉完成；新增密钥表单含服务商（DeepSeek 推荐徽标）/ base_url / model / api_key + 连接测试；宿主经 `#offline` 插槽注入本机离线面板成双页签（插槽注入即启用；网页端宿主注入「下载桌面客户端」引导内容——离线仅客户端可用），`offline-downloading` 传入下载态以拦截关闭（Esc / 右上角 / 遮罩）；接入教程经 `open-guide` 事件由宿主承接；嵌套子弹层（新增密钥 / 确认框 3300 / Tooltip 3400）z-index 须高于父弹窗 3200 |

---

## 🧩 四、新组件同步规则（强制）

每次封装新组件 / 组件能力重大变更时，**同一批次内**完成三处同步，缺一视为未完成：

1. **本文件**：在对应目录的接入标准清单中新增 / 修订条目（组件名 + 接入标准 + 注意点）；
2. **`coding-ui/README.md`**：同步组件速查表与目录树注释；
3. **`coding-ui/COMPONENTS.md`**：同步登记目录（实现规范视角）。

同时自检：是否命中「悬停提示标准」（组件内置 Tooltip 则在注意点注明）；样式是否全 Token（外观联动）；有无写死业务。

---

*普菲森德开源 · code-rules 插槽 · 2026-11-29*
