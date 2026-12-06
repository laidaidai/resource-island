import type { PromptItem } from './libraryData';

/**
 * 提示词正文都放在 site/content/prompts/*.md，带 frontmatter。
 * 新增一个 md 就是新增一条提示词，后台改的也是这些文件。
 */
const files = import.meta.glob('./content/prompts/*.md', {
    eager: true,
    query: '?raw',
    import: 'default',
}) as Record<string, string>;

interface Frontmatter {
    [key: string]: string;
}

const parse = (text: string): { data: Frontmatter; body: string } => {
    const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
    if (!match) return { data: {}, body: text };
    const data: Frontmatter = {};
    const lines = match[1].split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
        const m = lines[i].match(/^([\w-]+):\s*(.*)$/);
        if (!m) continue;
        let value = m[2].trim();
        // 数组可能写在同一行，也可能另起一行铺开（手写 md 常这样）
        const nextStartsArray = (lines[i + 1] || '').trim().startsWith('[');
        if ((value.startsWith('[') || (!value && nextStartsArray)) && !value.includes(']')) {
            if (!value) {
                i += 1;
                value = lines[i].trim();
            }
            while (!value.includes(']') && i + 1 < lines.length) {
                i += 1;
                value += ` ${lines[i].trim()}`;
            }
        }
        data[m[1].trim()] = value.replace(/^['"]|['"]$/g, '');
    }
    return { data, body: text.slice(match[0].length) };
};

const parseList = (raw?: string): string[] => {
    if (!raw) return [];
    try {
        const value = JSON.parse(raw) as unknown;
        if (Array.isArray(value)) return value.map(String);
    } catch {
        /* 不是 JSON 就当逗号分隔 */
    }
    return raw
        .replace(/^\[|\]$/g, '')
        .split(',')
        .map((s) => s.trim().replace(/^['"]|['"]$/g, ''))
        .filter(Boolean);
};

export interface PromptDoc extends PromptItem {
    order: number;
    body: string;
    date: string;
}

export const PROMPT_DOCS: PromptDoc[] = Object.entries(files)
    .map(([file, raw]) => {
        const id = file.split('/').pop()!.replace(/\.md$/, '');
        const { data, body } = parse(raw);
        return {
            id,
            title: data.title || id,
            group: data.group || '根目录',
            path: `content/prompts/${id}.md`,
            bytes: new TextEncoder().encode(raw).length,
            excerpt: data.excerpt || '',
            images: parseList(data.images),
            demos: parseList(data.demos),
            order: Number(data.order || 0),
            date: data.date || '2026-12-05',
            body,
        } as PromptDoc;
    })
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.title.localeCompare(b.title));
