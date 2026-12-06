import { marked } from 'marked';
import { fixMdAssetUrls } from './lib';

export interface Post {
    slug: string;
    title: string;
    date: string;
    summary: string;
    tags: string[];
    minutes: number;
    cover: string;
    body: string;
}

/** 文章都放在 site/content/posts/ 下的 .md，新增文件即新增文章，不需要改代码 */
const files = import.meta.glob('./content/posts/*.md', {
    eager: true,
    query: '?raw',
    import: 'default',
}) as Record<string, string>;

function parseFrontmatter(text: string) {
    const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
    const data: Record<string, string> = {};
    let body = text;
    if (match) {
        body = text.slice(match[0].length);
        for (const line of match[1].split(/\r?\n/)) {
            const m = line.match(/^([\w-]+):\s*(.*)$/);
            if (m) data[m[1].trim()] = m[2].trim().replace(/^['"]|['"]$/g, '');
        }
    }
    return { data, body };
}

function readingMinutes(body: string) {
    const cjk = (body.match(/[\u4e00-\u9fa5]/g) || []).length;
    const words = (body.replace(/[\u4e00-\u9fa5]/g, ' ').match(/[A-Za-z0-9]+/g) || []).length;
    return Math.max(1, Math.round(cjk / 350 + words / 200));
}

const parsed: Post[] = Object.entries(files)
    .map(([path, text]) => {
        const slug = path.split('/').pop()!.replace(/\.md$/, '');
        const { data, body } = parseFrontmatter(text);
        return {
            slug,
            title: data.title || slug,
            date: data.date || '',
            summary:
                data.summary ||
                body
                    .replace(/[#*>`]/g, '')
                    .trim()
                    .slice(0, 90),
            tags: (data.tags || '')
                .split(/[,，]/)
                .map((t) => t.trim())
                .filter(Boolean),
            minutes: readingMinutes(body),
            // 封面：front-matter 的 cover 优先，没有就用正文第一张图
            cover: data.cover || (body.match(/!\[[^\]]*\]\(([^)\s]+)[^)]*\)/)?.[1] ?? ''),
            body,
        };
    })
    .sort((a, b) => (a.date < b.date ? 1 : -1));

export const POSTS = parsed;

export const getPost = (slug: string) => POSTS.find((p) => p.slug === slug);

export const renderPost = (body: string) => fixMdAssetUrls(marked.parse(body, { async: false }) as string);
