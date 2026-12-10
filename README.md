# 小鱼的设计岛 · 资源站

设计系统、微动效、提示词、文章和技能库的展示站，线上地址：

<https://laidaidai.github.io/resource-island/>

组件库本体在同账号的 [`animal-UI`](https://github.com/laidaidai/animal-UI) 仓库，展示站在 <https://laidaidai.github.io/animal-UI/>；本站通过 npm 包 `animal-island-ui` 使用，不再把组件源码放在本站里。

## 目录

```
site/                页面、内容与数据层
  pages/             每个路由一个页面
  content/           posts/ 文章 md、prompts/ 提示词 md、about.md
  widgets/           关于页用到的天气卡片与内容日历
  assets/            logo、字体、场景插画
  App.tsx            hash 路由、导航、页面装配
  site.css           全站样式
  libraryData.ts     设计系统索引（由 scripts/sync-library.mjs 生成）
resources/           构建后挂到 /library/* 的静态资源
  library/           设计系统封面、预览页、动效、提示词配图
scripts/
  check-mobile.mjs   手机适配检查（CDP 驱动无头 Edge）
  sync-library.mjs   从本地资源目录同步设计系统与封面
  zip-skills.mjs     把技能文件夹打成 <技能名>.zip，给技能库的下载按钮用
```

## 本地开发

```bash
npm install
npm run dev          # 默认 http://127.0.0.1:5173/resource-island/
npm run build        # 产物在 dist-site/
```

预览构建产物时必须带 `/resource-island/` 前缀：

```bash
ln -sfn "$PWD/dist-site" /tmp/preview/resource-island
python3 -m http.server 4173 -d /tmp/preview
# 打开 http://127.0.0.1:4173/resource-island/
```

## 内容怎么加

- 文章：`site/content/posts/*.md`，front-matter 写 `title / date / summary / tags`，列表和时间线会自动出现。
- 提示词：`site/content/prompts/*.md`，配图放 `resources/library/prompts/`。
- 设计系统：本地资源目录跑 `npm run sync`，会重写 `resources/library/` 与 `site/libraryData.ts`。
- 技能：`resources/library/skills/<技能名>/`（里面要有 `SKILL.md`），跑 `npm run zip:skills` 生成同名 `.zip`；`npm run sync` 也会顺手打包。站点上「下载 .zip」拿的就是这个包，解压后整个文件夹放进 Agent 的 skills 目录即可。

## 部署

推到 `main` 后 GitHub Actions 自动构建并发布到 GitHub Pages，工作流见 `.github/workflows/deploy-pages.yml`。

## 检查

```bash
npm run format:check
npm run check:mobile   # 需要本机有 Microsoft Edge，并用 BASE 指向本地预览
```
