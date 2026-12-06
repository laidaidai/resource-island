import { useEffect, useRef, useState } from 'react';
import type { MotionItem, PromptItem } from './libraryData';
import { PROMPT_TITLES } from './siteConfig';

/** 资源 URL 拼接：兼容部署在子路径下的情况 */
export const asset = (p: string) => `${import.meta.env.BASE_URL}${p.replace(/^\//, '')}`;

export const nf = (n: number) => new Intl.NumberFormat('zh-CN').format(n);

/** 提示词显示名：优先用人工覆盖的标题 */
export const promptTitle = (p: Pick<PromptItem, 'id' | 'title'>) => PROMPT_TITLES[p.id] || p.title;

/** 复制到剪贴板；非安全上下文或旧浏览器回退到 textarea */
export async function copyText(text: string): Promise<boolean> {
    try {
        if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(text);
            return true;
        }
    } catch {
        // 落到下面的兜底
    }
    try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '-1000px';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(ta);
        return ok;
    } catch {
        return false;
    }
}

/** 复制状态：key 用来区分同一页里的多个按钮 */
export function useCopy(reset = 1800) {
    const [copied, setCopied] = useState<string | null>(null);
    const timer = useRef<number | undefined>(undefined);

    const copy = async (text: string, key = 'default') => {
        const ok = await copyText(text);
        if (!ok) return false;
        setCopied(key);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setCopied(null), reset);
        return true;
    };

    useEffect(() => () => window.clearTimeout(timer.current), []);
    return { copied, copy };
}

const textCache = new Map<string, string>();

/** 按需读取 md 原文（提示词全文），同一路径只请求一次 */
export function useText(path?: string) {
    const [text, setText] = useState(() => (path ? (textCache.get(path) ?? '') : ''));
    const [state, setState] = useState<'idle' | 'loading' | 'ok' | 'error'>(() =>
        path && textCache.has(path) ? 'ok' : 'idle'
    );

    useEffect(() => {
        if (!path) return;
        const hit = textCache.get(path);
        if (hit) {
            setText(hit);
            setState('ok');
            return;
        }
        let alive = true;
        setState('loading');
        fetch(asset(path))
            .then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))))
            .then((t) => {
                if (!alive) return;
                textCache.set(path, t);
                setText(t);
                setState('ok');
            })
            .catch(() => alive && setState('error'));
        return () => {
            alive = false;
        };
    }, [path]);

    return { text, state };
}

/** 拼一段可以直接丢给 AI 的动效复刻指令 */
export function motionAiPrompt(m: MotionItem) {
    const clean = (s: string) => s.trim();
    return [
        '请把下面这个动效 1:1 复刻到我的项目里，视觉和节奏都不要改。',
        '',
        `动效：${m.name}${m.en ? `（${m.en}）` : ''}`,
        `说明：${m.desc}`,
        '',
        '【HTML】',
        '```html',
        clean(m.html),
        '```',
        '',
        '【CSS】',
        '```css',
        clean(m.css),
        '```',
        '',
        '【JS】',
        '```js',
        clean(m.js),
        '```',
        '',
        '要求：不引入额外依赖；保留 CSS 变量，方便我换成自己的主题色；尊重 prefers-reduced-motion。',
    ].join('\n');
}

/** md 里的相对资源（library/xxx）转成站点可访问地址 */
export function fixMdAssetUrls(html: string) {
    const base = import.meta.env.BASE_URL;
    return html
        .replace(
            /(src|href)="(?!https?:|\/|data:|blob:|#|mailto:)([^"]+)"/g,
            (_m, attr, url) => `${attr}="${base}${url}"`
        )
        .replace(/(src|href)="\/library\//g, `$1="${base}library/`);
}

/** 去掉 frontmatter，顺手把首个重复的 h1 去掉 */
export function stripFrontmatter(text: string, title?: string) {
    let body = text.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '');
    if (title) {
        body = body.replace(/^\s*#\s+(.+?)\s*\n/, (m, h1: string) => (h1.trim() === title.trim() ? '' : m));
    }
    return body;
}
