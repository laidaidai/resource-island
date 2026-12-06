---
title: 往岛上搬东西：三个入口
date: 2026-12-05
summary: 新增一套设计系统、一篇新文章、一个 Skill，分别该放在哪、跑什么命令。写给三个月后的自己。
tags: 使用说明, 流程
cover: library/posts/entries.webp
---

这座站的内容不是手写进代码的，全部来自三个入口。写清楚，免得以后忘。

## 一、设计系统 / 微动效 / 提示词 / 作品图

放回资源目录，跑同步脚本：

```bash
# 资源原件（唯一编辑入口）
~/Documents/资源

# 同步进仓库
cd ~/projects/animal-island-ui
node scripts/sync-library.mjs
```

脚本会做三件事：

1. 扫目录、复制静态文件到 `resources/library/`；
2. 重新生成 `site/libraryData.ts`（列表、封面、屏幕文件、动效代码都在里面）；
3. 把上游技能和 `资源/skills` 一起收进技能库。

设计系统的目录结构要保持原样：

```text
小程序系统 UI/免费设计系统/aurora/
├── meta.json        # name / en / category / scene / summary / swatch
├── guide.md         # 风格说明，详情页会渲染
└── 预览/            # 单屏 html + 全部屏幕.html
```

微动效多一个 `motion.json`，里面的 `html` / `css` / `js` 就是「复制给 AI」拿到的内容。

## 二、文章

只放一个文件：

```text
site/content/posts/2026-12-10-something.md
```

frontmatter 四个字段：`title`、`date`、`summary`、`tags`。日期用 `YYYY-MM-DD`，列表按它倒序。

图片放 `resources/library/posts/`，正文里写：

```md
![示意](library/posts/xxx.png)
```

渲染时会自动补上站点的 base 路径，部署到子路径也不会裂。

## 三、Skill

两个来源：

- 上游自带的：`upstream/skill/`（现在的 `animal-island-ui-style` 就在这）；
- 自己的：`资源/skills/<名字>/`，里面放 `SKILL.md`，可选 `index.html` 当效果页。

跑一次 `npm run sync`，技能库就会多一张卡。没有效果页的会显示「本站即效果」——因为这个站本身就是那套视觉跑出来的。

## 发布

```bash
git add -A
git commit -m "描述"
git push
```

推上去之后 `Deploy to GitHub Pages` 会自动跑：装依赖 → 构建到 `dist-site` → 发布。一两分钟后线上就是新的。

本地想看效果：

```bash
npm run build:demo
rm -rf /tmp/preview/animal-UI && cp -R dist-site /tmp/preview/animal-UI
cd /tmp/preview && python3 -m http.server 4173
```

打开 `http://localhost:4173/animal-UI/`。直接双击 html 会白屏，因为 base 是绝对路径。

## 一条经验

`resources/library/` 和 `site/libraryData.ts` 都是生成物，别手改 —— 下一次 sync 会覆盖。要改内容，改原件；要改展示，改 `site/` 里的代码。
