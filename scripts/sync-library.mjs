#!/usr/bin/env node
/**
 * 把「资源」目录同步进站点的 resources/library/，并生成 site/libraryData.ts
 *
 * 用法：
 *   node scripts/sync-library.mjs                     # 用默认路径
 *   LIBRARY_SRC=/别的/路径 node scripts/sync-library.mjs
 *
 * 只同步静态内容，跳过：后台模板、CLI工具包、文档、.DS_Store
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { zipSkills } from './zip-skills.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SRC = process.env.LIBRARY_SRC || '/Users/laiyuci/Documents/资源';
const UI = path.join(SRC, '小程序系统 UI');
const OUT = path.join(ROOT, 'resources', 'library');
const DATA_FILE = path.join(ROOT, 'site', 'libraryData.ts');

const log = (msg) => console.log(`  ${msg}`);

function rmrf(p) {
    if (fs.existsSync(p)) fs.rmSync(p, { recursive: true, force: true });
}

/** 递归复制，跳过隐藏文件与 .DS_Store，可选重命名目录/文件 */
function copyDir(from, to, rename = {}) {
    fs.mkdirSync(to, { recursive: true });
    for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
        if (entry.name === '.DS_Store' || entry.name.startsWith('._')) continue;
        const srcPath = path.join(from, entry.name);
        const name = rename[entry.name] ?? entry.name;
        const dstPath = path.join(to, name);
        if (entry.isDirectory()) copyDir(srcPath, dstPath, rename);
        else fs.copyFileSync(srcPath, dstPath);
    }
}

function walk(dir, base = dir, acc = []) {
    if (!fs.existsSync(dir)) return acc;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.name === '.DS_Store' || entry.name.startsWith('._')) continue;
        const p = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(p, base, acc);
        else acc.push({ abs: p, rel: path.relative(base, p).split(path.sep).join('/') });
    }
    return acc;
}

function readJson(p, fallback = null) {
    try {
        return JSON.parse(fs.readFileSync(p, 'utf8'));
    } catch {
        return fallback;
    }
}

// ============================================================
// 1. 设计系统
// ============================================================
function syncDesigns() {
    const src = path.join(UI, '免费设计系统');
    const dst = path.join(OUT, 'designs');
    rmrf(dst);
    fs.mkdirSync(dst, { recursive: true });

    const designs = [];
    for (const entry of fs.readdirSync(src, { withFileTypes: true }).sort()) {
        if (!entry.isDirectory() || entry.name.startsWith('_') || entry.name === '.DS_Store') continue;
        const id = entry.name;
        const from = path.join(src, id);
        const to = path.join(dst, id);
        copyDir(from, to, { 预览: 'preview', '全部屏幕.html': 'all.html' });

        const meta = readJson(path.join(from, 'meta.json'), {});
        const previewDir = path.join(to, 'preview');
        const screens = fs.existsSync(previewDir)
            ? fs.readdirSync(previewDir).filter((f) => f.endsWith('.html') && f !== 'all.html')
            : [];
        const coverFile = path.join(UI, '封面预览', `${id}.webp`);
        const cover = fs.existsSync(coverFile) ? `library/covers/${id}.webp` : null;

        designs.push({
            id,
            name: meta.name || id,
            en: meta.en || '',
            category: meta.category || '未分类',
            scene: meta.scene || '',
            summary: meta.summary || '',
            swatch: meta.swatch || [],
            order: meta.order ?? 999,
            screens: screens.length,
            screenFiles: screens.slice().sort(),
            cover,
            preview: `library/designs/${id}/preview/all.html`,
            guide: `library/designs/${id}/guide.md`,
            guideMd: fs.existsSync(path.join(from, 'guide.md'))
                ? fs.readFileSync(path.join(from, 'guide.md'), 'utf8')
                : '',
        });
    }
    designs.sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
    log(`设计系统 ${designs.length} 套`);

    // 封面图
    const coverDir = path.join(UI, '封面预览');
    if (fs.existsSync(coverDir)) {
        const to = path.join(OUT, 'covers');
        rmrf(to);
        fs.mkdirSync(to, { recursive: true });
        let n = 0;
        for (const f of fs.readdirSync(coverDir)) {
            if (!f.endsWith('.webp') || f === '.DS_Store') continue;
            fs.copyFileSync(path.join(coverDir, f), path.join(to, f));
            n++;
        }
        log(`封面图 ${n} 张`);
    }
    return designs;
}

// ============================================================
// 2. 微动效
// ============================================================
function syncMotions() {
    const src = path.join(UI, '微动效');
    const dst = path.join(OUT, 'motions');
    rmrf(dst);
    fs.mkdirSync(dst, { recursive: true });

    const motions = [];
    for (const entry of fs.readdirSync(src, { withFileTypes: true }).sort()) {
        if (!entry.isDirectory()) continue;
        const id = entry.name;
        copyDir(path.join(src, id), path.join(dst, id));
        const meta = readJson(path.join(src, id, 'motion.json'), {});
        motions.push({
            id,
            num: meta.num || id.slice(0, 2),
            name: meta.name || id,
            en: meta.en || '',
            category: meta.category || '未分类',
            desc: meta.desc || '',
            orig: Boolean(meta.orig),
            preview: `library/motions/${id}/preview.html`,
            // 代码片段直接来自 motion.json，站点里可以一键复制给 AI
            html: meta.html || '',
            css: meta.css || '',
            js: meta.js || '',
        });
    }
    log(`微动效 ${motions.length} 个`);
    return motions;
}

// ============================================================
// 3. 提示词
// ============================================================
function syncPrompts() {
    const src = path.join(SRC, '提示词');
    const dst = path.join(OUT, 'prompts');
    rmrf(dst);
    fs.mkdirSync(dst, { recursive: true });

    const prompts = [];
    const groups = [];

    const mdFiles = walk(src).filter((f) => f.rel.endsWith('.md'));
    for (const f of mdFiles) {
        const rel = f.rel;
        const text = fs.readFileSync(f.abs, 'utf8');
        // 标题：一级标题 / frontmatter name / 文件名
        const h1 = text.match(/^#\s+(.+)$/m);
        const fmName = text.match(/^---[\s\S]*?\bname:\s*(.+)$/m);
        const fileBase = path.basename(rel, '.md');
        // 有些提示词的一级标题是「角色与目标」这类通用分节名，此时用文件名更有辨识度
        const GENERIC = ['角色与目标', '概述', '说明', '背景', '简介', '写在前面'];
        const h1Text = h1 ? h1[1].replace(/[*`]/g, '').trim() : '';
        const title = h1Text && !GENERIC.includes(h1Text) ? h1Text : fileBase;
        // 摘要：第一段正文
        const body = text.replace(/^---[\s\S]*?---\s*/, '');
        // 摘要：跳过标题、引用、列表、表格、代码围栏、图片与过短行，取第一段像人话的正文
        const SKIP = /^[#>`|\-*!\[<]|^\s*$/;
        const para = body.split('\n').find((l) => {
            const t = l.trim();
            return t && !SKIP.test(t) && t.length >= 16;
        });
        const dir = path.dirname(rel);
        // 同目录下的静态素材：图片当效果图，html 当可交互演示
        const siblings = fs.existsSync(path.join(src, dir))
            ? walk(path.join(src, dir)).filter((x) => !x.rel.includes('/'))
            : [];
        const assetPath = (name) => `library/prompts/${dir === '.' ? '' : dir + '/'}${name}`;
        prompts.push({
            id: rel.replace(/\.md$/, '').replace(/[^\w\u4e00-\u9fa5-]+/g, '-'),
            title,
            group: dir === '.' ? '根目录' : dir,
            path: `library/prompts/${rel}`,
            bytes: fs.statSync(f.abs).size,
            excerpt: (para || '')
                .replace(/[*`>#]/g, '')
                .trim()
                .slice(0, 90),
            // 同目录下的图片，作为效果示例
            images: siblings.filter((x) => /\.(png|jpe?g|webp)$/i.test(x.rel)).map((x) => assetPath(x.rel)),
            // 同目录下的 html，作为可直接点开的效果演示
            demos: siblings.filter((x) => /\.html?$/i.test(x.rel)).map((x) => assetPath(x.rel)),
        });
        if (!groups.includes(dir === '.' ? '根目录' : dir)) groups.push(dir === '.' ? '根目录' : dir);
    }

    // 复制全部提示词相关文件（md / 图片 / html 演示）
    for (const f of walk(src)) {
        const target = path.join(dst, f.rel);
        fs.mkdirSync(path.dirname(target), { recursive: true });
        fs.copyFileSync(f.abs, target);
    }

    log(`提示词 ${prompts.length} 条，分 ${groups.length} 组`);
    return { prompts, groups };
}

// ============================================================
// 4. 作品图集（Pro 预览图）
// ============================================================
function syncShots() {
    const src = path.join(UI, 'Pro预览图');
    const dst = path.join(OUT, 'shots');
    rmrf(dst);
    fs.mkdirSync(dst, { recursive: true });
    const shots = [];
    if (fs.existsSync(src)) {
        for (const f of fs.readdirSync(src).sort()) {
            if (!/\.(png|jpe?g|webp)$/i.test(f)) continue;
            fs.copyFileSync(path.join(src, f), path.join(dst, f));
            const base = f.replace(/\.\w+$/, '');
            const m = base.match(/^(.+?)[（(](.+?)[）)]$/);
            shots.push({
                id: base,
                name: m ? m[1] : base,
                en: m ? m[2] : '',
                src: `library/shots/${encodeURIComponent(f)}`,
            });
        }
    }
    log(`作品图 ${shots.length} 张`);
    return shots;
}

// ============================================================
// 5. 技能库（可选：资源/skills/<name>/SKILL.md）
// ============================================================
function syncSkills() {
    const dst = path.join(OUT, 'skills');
    rmrf(dst);
    fs.mkdirSync(dst, { recursive: true });
    const skills = [];
    // 两处来源：仓库自带上游技能（upstream/skill）+ 资源目录里的个人技能（资源/skills）
    const sources = [
        { dir: path.join(ROOT, 'upstream', 'skill'), from: 'upstream' },
        { dir: path.join(SRC, 'skills'), from: 'mine' },
    ];
    for (const { dir, from } of sources) {
        if (!fs.existsSync(dir)) continue;
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
            if (!entry.isDirectory() || entry.name.startsWith('.')) continue;
            copyDir(path.join(dir, entry.name), path.join(dst, entry.name));
            const mdPath = path.join(dir, entry.name, 'SKILL.md');
            const text = fs.existsSync(mdPath) ? fs.readFileSync(mdPath, 'utf8') : '';
            const fm = text.match(/^---[\s\S]*?name:\s*(.+?)\s*$/m);
            const descBlock = text.match(/^---[\s\S]*?description:\s*([\s\S]*?)\n(?:[a-zA-Z-]+:|---)/m);
            const h1 = text.match(/^#\s+(.+)$/m);
            const desc = descBlock ? descBlock[1].replace(/[>|]/g, ' ').replace(/\s+/g, ' ').trim() : '';
            const demoFile = ['index.html', 'demo.html', 'preview.html'].find((f) =>
                fs.existsSync(path.join(dir, entry.name, f))
            );
            skills.push({
                id: entry.name,
                name: fm ? fm[1].trim() : h1 ? h1[1] : entry.name,
                desc: desc.slice(0, 200),
                md: `library/skills/${entry.name}/SKILL.md`,
                demo: demoFile ? `library/skills/${entry.name}/${demoFile}` : null,
                from,
            });
        }
    }
    // 顺手打一份 zip，站点上「下载」按钮直接用
    zipSkills(dst);
    log(`技能 ${skills.length} 个（已打包 zip）`);
    return skills;
}

// ============================================================
// 主流程
// ============================================================
console.log(`\n同步资源：${SRC}\n`);
rmrf(OUT);
fs.mkdirSync(OUT, { recursive: true });

const designs = syncDesigns();
const motions = syncMotions();
const { prompts, groups } = syncPrompts();
const shots = syncShots();
const skills = syncSkills();

const q = (s) => JSON.stringify(s ?? '');
const arr = (a) => `[${a.map(q).join(', ')}]`;

const ts = `// 本文件由 scripts/sync-library.mjs 自动生成，请勿手改
// 重新生成：node scripts/sync-library.mjs

export interface DesignItem {
    id: string;
    name: string;
    en: string;
    category: string;
    scene: string;
    summary: string;
    swatch: string[];
    order: number;
    screens: number;
    screenFiles: string[];
    cover: string | null;
    preview: string;
    guide: string;
    guideMd: string;
}

export interface MotionItem {
    id: string;
    num: string;
    name: string;
    en: string;
    category: string;
    desc: string;
    orig: boolean;
    preview: string;
    html: string;
    css: string;
    js: string;
}

export interface PromptItem {
    id: string;
    title: string;
    group: string;
    path: string;
    bytes: number;
    excerpt: string;
    images: string[];
    demos: string[];
}

export interface ShotItem {
    id: string;
    name: string;
    en: string;
    src: string;
}

export interface SkillItem {
    id: string;
    name: string;
    desc: string;
    md: string;
    demo: string | null;
    from: string;
}

export const DESIGNS: DesignItem[] = [
${designs.map((d) => `    { id: ${q(d.id)}, name: ${q(d.name)}, en: ${q(d.en)}, category: ${q(d.category)}, scene: ${q(d.scene)}, summary: ${q(d.summary)}, swatch: ${arr(d.swatch)}, order: ${d.order}, screens: ${d.screens}, screenFiles: ${arr(d.screenFiles)}, cover: ${d.cover ? q(d.cover) : 'null'}, preview: ${q(d.preview)}, guide: ${q(d.guide)}, guideMd: ${q(d.guideMd)} },`).join('\n')}
];

export const DESIGN_CATEGORIES: string[] = ${arr([...new Set(designs.map((d) => d.category))])};

export const MOTIONS: MotionItem[] = [
${motions.map((m) => `    { id: ${q(m.id)}, num: ${q(m.num)}, name: ${q(m.name)}, en: ${q(m.en)}, category: ${q(m.category)}, desc: ${q(m.desc)}, orig: ${m.orig}, preview: ${q(m.preview)}, html: ${q(m.html)}, css: ${q(m.css)}, js: ${q(m.js)} },`).join('\n')}
];

export const PROMPTS: PromptItem[] = [
${prompts.map((p) => `    { id: ${q(p.id)}, title: ${q(p.title)}, group: ${q(p.group)}, path: ${q(p.path)}, bytes: ${p.bytes}, excerpt: ${q(p.excerpt)}, images: ${arr(p.images)}, demos: ${arr(p.demos)} },`).join('\n')}
];

export const PROMPT_GROUPS: string[] = ${arr(groups)};

export const SHOTS: ShotItem[] = [
${shots.map((s) => `    { id: ${q(s.id)}, name: ${q(s.name)}, en: ${q(s.en)}, src: ${q(s.src)} },`).join('\n')}
];

export const SKILLS: SkillItem[] = [
${skills.map((s) => `    { id: ${q(s.id)}, name: ${q(s.name)}, desc: ${q(s.desc)}, md: ${q(s.md)}, demo: ${s.demo ? q(s.demo) : 'null'}, from: ${q(s.from)} },`).join('\n')}
];

export const STATS = {
    designs: ${designs.length},
    screens: ${designs.reduce((a, d) => a + d.screens, 0)},
    motions: ${motions.length},
    prompts: ${prompts.length},
    shots: ${shots.length},
    skills: ${skills.length},
};
`;

fs.writeFileSync(DATA_FILE, ts, 'utf8');
log(`数据已写入 site/libraryData.ts`);

const size = (p) => {
    let total = 0;
    for (const f of walk(p)) total += fs.statSync(f.abs).size;
    return total;
};
console.log(`\n完成，resources/library 共 ${(size(OUT) / 1024 / 1024).toFixed(1)} MB\n`);
