# 纸墨手绘风 · 主题（paper-ink-handdrawn-ui）

从 `paper-ink-handdrawn-ui` 登记的风格描述（纸墨、手绘、奶油纸底、墨线、硬影、模块卡、大数字、贴纸感、小程序）提炼出的可复用皮肤。
一句话：**带纤维的纸底 + 一根抖动的墨线 + 单层硬影 + 高饱和单主色 + 粗黑数字**，五件事同时成立才像，缺一件就退回普通「圆角卡片」。

| 项 | 值 |
|---|---|
| theme_id | `paper-ink-handdrawn-ui` |
| 分类 | handcraft-tool |
| 变体 | `sky`（默认）/ `cream` / `tomato` / `rose` / `sketch` / `mint` / `obsidian` |
| 画布 | 375 × 812（小程序单屏），全部尺寸以 `--pi-u` 缩放 |
| 文件 | `themes/paper-ink-handdrawn-ui/theme.css`、`starter.html` |

---

## 1. 设计语法

1. **纸是真的纸**：底不必是白的，但必须有纤维。一层 `feTurbulence` 噪声以 `multiply` 压在内容下（不透明度 .5），曜石变体换 `screen`。没有这层噪声，底色就只是一块浅色块。
2. **线要抖，不要直**：边框 `2px` 实线，但圆角四角不等（`14/10/15/9` 斜杠半径），看起来像手画的边。禁止用纯 1px hairline，也禁止给边框加透明度。
3. **体积只有一种硬影**：`3px 4px 0` 墨色，零模糊零扩散，像贴纸压在纸上。全套只有两档：`--pi-hard`（卡、主按钮）、`--pi-hard-sm`（贴纸、图标块、进度条、tabbar）。
4. **颜色只占一成面积**：底色是纸，卡是纸的提亮版，主色只出现在「已经完成的东西」上——按钮、填充进度、今天、选中态、贴纸。主色面积一超三成就变成糖果风。
5. **数字比文字重要**：金额、时长、计数用 `800–900` + `tabular-nums` + 负字距，字号是同级正文的 3–5 倍；中文保持系统黑体，不换字体就不会「像 PPT 里的手写体」。
6. **一切可按压**：按钮 `:active` 位移就是影子的偏移量，影子归零——按下去是「压进纸里」，不是缩放。

## 2. Token

### 纸与墨（七个变体只换 7 个值）

| Token | sky 默认 | cream | tomato | rose | sketch | mint | obsidian |
|---|---|---|---|---|---|---|---|
| `--pi-bg` | `#EFF6FE` | `#FBF3DF` | `#FFF4E4` | `#FFF1F3` | `#F5F0E6` | `#EAF6F2` | `#12100C` |
| `--pi-card` | `#FCFDFF` | `#FFFEF9` | `#FFFCF5` | `#FFFAFB` | `#FFFDF8` | `#FBFFFD` | `#1B1813` |
| `--pi-primary` | `#5EB0E8` | `#FFC94D` | `#F2603C` | `#FF9FB6` | `#7FA3BD` | `#6ACFB4` | `#E7C066` |
| `--pi-ink` | `#1E3A52` | `#4B3A2A` | `#3D1F18` | `#4A2A31` | `#3B3832` | `#17403A` | `#F0E2C0` |
| 墨 62% | `--pi-ink-2` | 各变体 ink 的 62% 透明 | | | | | |
| hair 22% | `--pi-hair` | 各变体 ink 的 22%（环形轨道、分隔） | | | | | |
| shadow | `--pi-shadow` | 各变体 ink 约 18–20% | | | | | `rgba(0,0,0,.5)` |

`--pi-danger: #E2685A` 是唯一跨变体固定的语义色，只用于「放弃 / 删除」这类反向动作。

### 线 / 影 / 圆角 / 字

| Token | 值 | 用途 |
|---|---|---|
| `--pi-line` | `2px solid var(--pi-ink)` | 所有边框，唯一线宽 |
| `--pi-hard` | `calc(3u) calc(4u) 0 ink` | 卡、主按钮 |
| `--pi-hard-sm` | `calc(2u) calc(3u) 0 ink` | 贴纸、图标、进度、tabbar |
| `--pi-r-xs/sm/md/lg` | `8 / 12 / 16 / 20 u` | 小件 / 按钮 / tabbar / 大卡 |
| `--pi-font` | 系统黑体栈 | 正文与标题 |
| `--pi-font-num` | SF Pro Display / Helvetica Neue | 所有数字 |

`--pi-u` 由容器决定：`.pi-screen` 内 `--pi-u: calc(100cqw / 375)`，`--u: var(--pi-u)`，所以**写构件时只用 `calc(n * var(--u))`，不要写 px**——屏宽一变整套等比。

## 3. 字阶（375 画布下的 px）

| 类 | 字号 / 字重 / 行高 | 用途 |
|---|---|---|
| `.pi-h1` | 30 / 800 / 1.15 / -0.02em | 页面主标题（「今天」「本周报告」） |
| `.pi-title` | 24 / 800 / 1.2 | 卡片标题（常压到 15–16） |
| `.pi-kicker` | 11 / 700 / 大写字距 .14em | 眉标（Thu · 12.06） |
| `.pi-body` | 14 / 1.6 / ink-2 | 说明 |
| `.pi-small` | 12 / 1.5 / ink-2 | 副标题、脚注 |
| `.pi-num` | 900 / tabular / -0.04em / 行高 .95 | 金额、时长、计数 |

数字后面跟单位时，单位用 `font-size: 20–40%`、`font-weight: 800`，**不要用 `<sup>`**（会飘）。

## 4. 构件

| 类 | 说明 |
|---|---|
| `.pi-sheet` | 带纤维的纸面容器（桌面展示用，不带 375 约束） |
| `.pi-screen` | 手机画布：`aspect-ratio: 375/812` + container query 缩放 + 同一层纤维 |
| `.pi-statusbar / .pi-navbar / .pi-bodyarea / .pi-tabbar` | 四段骨架；`.pi-bodyarea` 是 `flex:1; overflow:hidden`，内容超了就是超了，别塞 |
| `.pi-card` | 白卡 + 不等圆角 + 硬影；`--flat` 去影、`--tilt / --tiltR` 各 ±0.6°、`--accent` 主色面 |
| `.pi-sticker` | 主色胶囊贴纸，默认 `rotate(-4deg)`，用于「连续 21 天」这类战绩 |
| `.pi-tag` | 空心胶囊标签，`--on` 变主色填充 |
| `.pi-btn` | 44 高主色按钮 + 硬影 + `:active` 下沉；`--ghost` / `--danger` / `--block` / `--sm` |
| `.pi-progress` | 墨线胶囊轨道，`<i style="--v:68%">` 填充；填充内缩 2u，两端全圆 |
| `.pi-dots` | 7 列打卡格，`i.on` 主色填充 + 硬影，`i.today` 主色描边 |
| `.pi-ring` | SVG 双圆环进度，`.bar` 用 `--dash` 控制弧长，起点转 -94° |
| `.pi-list / .pi-row` | 列表行 + 手画分隔线（`background-size: 150u × 4u` 的 SVG 抖动线，**只贴在行顶**） |
| `.pi-icon` | 34 方形图标块，主色底 + 不等圆角 + 硬影，内嵌 2px 描边 SVG |
| `.pi-squiggle` | 手写下划线（SVG 抖动线），曜石变体自动换浅色 |
| `.pi-mark` | 主色底的行内高亮（黄底划重点） |

## 5. 页面骨架（六类）

1. **Dashboard**：状态栏 → 大标题 + 贴纸 → 主进度卡（环或大数字）→ 月度打卡格 → 今日待办 → tabbar
2. **List**：大金额卡 + 进度 → 「最近」列表（4–5 行，行首图标、行末金额）→ 主按钮吸底
3. **Report**：主色大数字卡 → 手绘柱状图卡 → 三行分类统计 → 一句评语（带 `squiggle`）
4. **Focus**：全屏计时环 + 底部两个动作
5. **Settings**：分组卡 + 开关行 + 危险操作（`--danger`）
6. **Empty**：一张贴纸 + 一句手写感文案 + 主按钮

## 6. 动效

只三件事，全部 ≤ 200ms：按钮 `:active` 下沉（120ms）、贴纸默认 −4°（不转，别做无休止摆动）、列表行入场最多淡入。`prefers-reduced-motion` 下关掉按钮过渡。

## 7. 桌面展示

`.pi-page` 是台面（`#E7E1D4`），手机用 `.frame` 包一层圆角 + 长投影，`.pi-screen` 自身不投影——影子的方向必须和卡片的硬影一致（都在右下），否则整页会「两套光」。

## 8. 禁用清单

- ❌ 高斯模糊、柔和投影、发光
- ❌ 渐变（底色、按钮、图表柱都不行）
- ❌ 1px hairline 边框、虚线边框
- ❌ 三种以上同时出现的主色
- ❌ 圆角全等（会失去手画感）、纯圆形卡片
- ❌ 手写中文字体（只靠「不等圆角 + 抖动线 + 硬影」表达手作感，换字体立刻变文创周边）
- ❌ 玻璃拟态、暗色霓虹

## 9. 与登记描述的关系

`themes.csv` 的 surface 写「奶油纸 / 雾蓝 / 薄荷」，落地为 `cream / sky / mint` 三个主力变体，另加 `tomato / rose / sketch` 三个同族纸色与 `obsidian` 一个暗纸；`accent` 写「高饱和单主色（约 10% 面积）」按第 1 节第 4 条执行；`--radius 24–40rpx` 换算到 375 画布就是本文件的 `8–20u` 四档（rpx 是 750 画布，除 2 得 px）；`--shadow 5rpx 6rpx 0` 换算为 `2.5u 3u 0`，取值 `2/3` 与 `3/4` 两档。
