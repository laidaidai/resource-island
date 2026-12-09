# theme-ui-spec

一套可直接落地的 **UI 主题规范库 + 前端布局／交互标准**。既可以当作 Agent Skill（Claude Code、Codex、豆包等）来检索主题、导出设计 token，也可以只拿其中的 `theme.css` 当前端皮肤用。

四套成品主题都已带 `SPEC.md`（设计规则）、`theme.css`（零依赖样式）、`starter.html`（可直接双击预览的示例页）。

---

## 一、怎么下载

### 方式 1：git clone（推荐，方便后续更新）

```bash
git clone https://github.com/laidaidai/theme-ui-spec.git
cd theme-ui-spec
```

只有一个 `main` 分支，没有子模块、没有 npm 依赖，clone 完即可用。

以后要更新（拉到最新主题和 token）：

```bash
cd theme-ui-spec
git pull
```

### 方式 2：下载 ZIP（电脑上没装 Git 时用）

1. 打开 <https://github.com/laidaidai/theme-ui-spec>
2. 点右上角绿色 **Code** 按钮 → **Download ZIP**
3. 解压得到一个 `theme-ui-spec-main` 文件夹，重命名为 `theme-ui-spec` 即可

也可以直接用这个固定地址下载最新 `main`：

```
https://github.com/laidaidai/theme-ui-spec/archive/refs/heads/main.zip
```

命令行下载：

```bash
curl -L -o theme-ui-spec.zip https://github.com/laidaidai/theme-ui-spec/archive/refs/heads/main.zip
unzip theme-ui-spec.zip
```

### 方式 3：只取某一套主题（不想要整个仓库）

单套主题只由三个文件组成（`SPEC.md` / `theme.css` / `starter.html`），直接下载那个文件夹就够了：

```bash
# 需要 Node.js；只拉取一个子目录，不克隆历史
npx degit laidaidai/theme-ui-spec/themes/margin-editorial-ui ./margin-editorial-ui
```

或者在 GitHub 网页里进入 `themes/<主题名>/`，逐个点开文件 → 右上角 **Raw** → 右键另存为。

---

## 二、装成 Agent Skill（可选）

如果你用的 Agent 支持本地 Skill，把整个目录放进（或软链接到）它的 skills 目录即可，之后说「用 paper-ink-handdrawn-ui 做一个打卡页」就会自动命中。

```bash
git clone https://github.com/laidaidai/theme-ui-spec.git ~/theme-ui-spec

# 以 Claude Code 为例（换成你自己的 skills 目录）
ln -sfn ~/theme-ui-spec ~/.claude/skills/theme-ui-spec
```

Windows（PowerShell）：

```powershell
New-Item -ItemType SymbolicLink -Path "$env:USERPROFILE\.claude\skills\theme-ui-spec" -Target "$env:USERPROFILE\theme-ui-spec"
```

---

## 三、下载后怎么用

依赖只有 Python 3.8+ 标准库，无需 `pip install`。在仓库根目录执行：

```bash
# 1. 看有哪些主题（含适用 / 避开场景）
python3 scripts/theme_manager.py list

# 2. 按场景或风格关键词检索
python3 scripts/theme_manager.py search "打卡"

# 3. 看某个主题的全部变体、token 和组件配方
python3 scripts/theme_manager.py show paper-ink-handdrawn-ui

# 4. 导出 CSS 变量到项目里，别手写颜色
python3 scripts/theme_manager.py tokens margin-editorial-ui --variant light --format css > app.css
python3 scripts/theme_manager.py tokens screenbench-tech-ui --format json   # 给 JS/TS 用

# 5. 校验注册表完整性（改过 CSV 后跑一次）
python3 scripts/theme_manager.py check
```

想直接看视觉效果，双击对应主题的 `starter.html` 即可（它用相对路径引用同目录的 `theme.css`，不需要起服务器）。

新增主题 / 新增 token：

```bash
python3 scripts/theme_manager.py add-theme --id my-theme --name "我的主题" --category editorial-content
python3 scripts/theme_manager.py add-token --theme-id my-theme --variant light --role canvas --token bg --value "#FAFAF8"
```

---

## 四、内含主题

| theme_id | 名称 | 分类 | 默认变体 | 适合 |
|---|---|---|---|---|
| `paper-ink-handdrawn-ui` | 纸墨手绘风 | handcraft-tool | `sky` | 打卡、学习训练、记账、目标进度、小程序 |
| `screenbench-tech-ui` | 极客玻璃风 | geek-marketing | `light` | 开发者工具官网、AI 产品落地页、买断制定价页 |
| `margin-editorial-ui` | 映间编辑式玻璃风 | editorial-content | `light` | 内容平台首页与阅读流、个人工作台、媒体浏览页 |
| `neo-brutalist-deck-ui` | 新粗野主义演示风 | brutalist-presentation | `paper` | 路演 / 提案 / 发布会网页 PPT、品牌宣言页 |

每套主题的硬性约束写在各自 `SPEC.md` 开头（例如「五件事同时成立才像，缺一件就退回普通卡片」），落地时照抄最省事。

---

## 五、目录结构

```
theme-ui-spec/
├── SKILL.md                       # Skill 入口：主题选择 + 布局/交互规范工作流
├── data/
│   ├── themes.csv                 # 主题注册表（适用/避开/密度/动效/默认变体）
│   ├── tokens.csv                 # 设计 token：按 theme_id + variant + role
│   └── recipes.csv                # 组件、页面、材料、图案配方索引
├── scripts/theme_manager.py       # 查询 / 导出 / 新增 / 校验 CLI
├── references/frontend-standards.md  # 渐进式披露、选择优先输入、可访问性细则
└── themes/
    ├── paper-ink-handdrawn-ui/     # SPEC.md + theme.css + starter.html
    ├── screenbench-tech-ui/
    ├── margin-editorial-ui/
    └── neo-brutalist-deck/
```

---

## 六、说明

- 主题样式全部走 CSS 变量，换肤只改变量值，不重写组件样式。
- token 以 `tokens.csv` 为唯一真源，`theme.css` 里的变量都是导出结果；手改 CSS 后请回头同步 CSV，否则 `check` 会报不一致。
- 问题或建议欢迎开 Issue：<https://github.com/laidaidai/theme-ui-spec/issues>
