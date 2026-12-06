import { POSTS } from './posts';
import { PROMPT_DOCS } from './promptsContent';

/** 时间线不单独维护：文章和提示词写进来，这里自动长出来 */
export interface TimelineEntry {
    date: string;
    title: string;
    desc: string;
    kind: '资源' | '站点' | '文章' | '后台';
    tags: string[];
    cover?: string;
    to?: string;
}

const fromPosts: TimelineEntry[] = POSTS.map((p) => ({
    date: p.date,
    title: p.title,
    desc: p.summary,
    kind: '文章',
    tags: p.tags,
    cover: p.cover || undefined,
    to: `/posts/${p.slug}`,
}));

const fromPrompts: TimelineEntry[] = PROMPT_DOCS.map((p) => ({
    date: p.date,
    title: p.title,
    desc: p.excerpt,
    kind: '资源',
    tags: [p.group],
    to: `/prompts/${encodeURIComponent(p.id)}`,
}));

export const TIMELINE = [...fromPosts, ...fromPrompts].sort((a, b) => b.date.localeCompare(a.date));

export const TIMELINE_KINDS = ['全部', '资源', '文章'] as const;
