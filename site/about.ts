import aboutRaw from './content/about.md?raw';

/**
 * 个人页内容放在 site/content/about.md，带 frontmatter。
 * 前台按构建期静态读取，后台（#/admin → 个人页）改的是同一个文件。
 */
export interface AboutLink {
    label: string;
    href: string;
}

export interface AboutData {
    name: string;
    tagline: string;
    location: string;
    avatar: string;
    links: AboutLink[];
    body: string;
}

const unquote = (v: string) => v.trim().replace(/^['"]|['"]$/g, '');

/** 只处理我们用的这几种写法：字符串、单行数组、换行铺开的数组 */
const parseFrontmatter = (text: string) => {
    const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
    const data: Record<string, string> = {};
    if (!match) return { data, body: text };

    const lines = match[1].split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
        const m = lines[i].match(/^([\w-]+):\s*(.*)$/);
        if (!m) continue;
        let value = m[2].trim();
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
        data[m[1].trim()] = value;
    }
    return { data, body: text.slice(match[0].length) };
};

const parseList = (raw?: string): string[] => {
    if (!raw) return [];
    try {
        const value = JSON.parse(raw) as unknown;
        if (Array.isArray(value)) return value.map(String);
    } catch {
        /* 手写数组走下面 */
    }
    return raw
        .replace(/^\[|\]$/g, '')
        .split(',')
        .map((s) => s.trim().replace(/^['"]|['"]$/g, ''))
        .filter(Boolean);
};

const { data, body } = parseFrontmatter(aboutRaw);

export const ABOUT: AboutData = {
    name: unquote(data.name || '小鱼'),
    tagline: unquote(data.tagline || ''),
    location: unquote(data.location || ''),
    avatar: unquote(data.avatar || ''),
    links: parseList(data.links)
        .map((item) => {
            const [label, href] = item.split('|');
            return { label: (label || '').trim(), href: (href || '').trim() };
        })
        .filter((l) => l.label && l.href),
    body,
};
