import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { marked } from 'marked';
import { Button, Input, NoData, Tag } from 'animal-island-ui';
import { CloudUploadIcon, FileTextIcon, RefreshIcon } from 'naive-icons';
import { deleteMarkdown, listMarkdown, publishMarkdown, readMarkdown } from '../github';
import { asset, fixMdAssetUrls } from '../lib';
import type { GhConfig, RepoFile } from '../github';
import { uploadFile } from '../github';

type Kind = 'post' | 'prompt';

/** 还没保存到仓库的图片：先在浏览器里拿着，点保存时才上传 */
type Pending = { id: string; file: File; url: string; src: string };
const PENDING = '__pending-';

interface Field {
    key: string;
    label: string;
    type?: 'text' | 'textarea' | 'list' | 'number';
    placeholder?: string;
}

const POST_FIELDS: Field[] = [
    { key: 'title', label: '标题', placeholder: '这篇叫什么' },
    { key: 'date', label: '日期', placeholder: '2026-12-06' },
    { key: 'tags', label: '标签', type: 'list', placeholder: '博客, 设计' },
    { key: 'summary', label: '摘要', type: 'textarea', placeholder: '一两句话，列表和时间线都会用' },
];

const PROMPT_FIELDS: Field[] = [
    { key: 'title', label: '标题', placeholder: '这条提示词干什么' },
    { key: 'group', label: '分组', placeholder: '根目录 / 涂鸦风格 / 网页 PPT' },
    { key: 'order', label: '排序', type: 'number', placeholder: '小的在前' },
    { key: 'date', label: '日期', placeholder: '2026-12-06' },
    { key: 'excerpt', label: '摘要', type: 'textarea', placeholder: '一句话说清它产出什么' },
];

const today = () => new Date().toISOString().slice(0, 10);

const parseFm = (raw: string) => {
    const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
    const data: Record<string, string> = {};
    if (match) {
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
            data[m[1].trim()] = value;
        }
    }
    return { data, body: match ? raw.slice(match[0].length) : raw };
};

const unquote = (v?: string) => {
    if (!v) return '';
    if (v.startsWith('[')) {
        try {
            return (JSON.parse(v) as string[]).join(', ');
        } catch {
            return v.replace(/^\[|\]$/g, '');
        }
    }
    return v.replace(/^['"]|['"]$/g, '');
};

const quote = (v: string) => JSON.stringify(v.replace(/^['"]|['"]$/g, ''));

/** frontmatter 里的数组：可能是 JSON，也可能是手写的 ['a','b'] */
const asList = (raw?: string): string[] => {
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
        .map((x) => x.trim().replace(/^['"]|['"]$/g, ''))
        .filter(Boolean);
};

const asRawList = (list: string[]) => JSON.stringify(list);

const compose = (kind: Kind, data: Record<string, string>, body: string) => {
    const fields = kind === 'post' ? POST_FIELDS : PROMPT_FIELDS;
    const lines = fields.map((f) => {
        const value = data[f.key] ?? '';
        if (f.type === 'list') {
            const list = value
                .split(/[,，]/)
                .map((s) => s.trim())
                .filter(Boolean);
            return `${f.key}: ${JSON.stringify(list)}`;
        }
        if (f.type === 'number') return `${f.key}: ${Number(value) || 0}`;
        return `${f.key}: ${quote(value)}`;
    });
    // 保留后台不展示、但前台要用的字段（提示词的 images / demos）
    Object.entries(data).forEach(([k, v]) => {
        if (!fields.some((f) => f.key === k) && v) lines.push(`${k}: ${v}`);
    });
    return `---\n${lines.join('\n')}\n---\n\n${body.trimStart()}\n`;
};

const safeName = (title: string, fallback: string) => {
    const cleaned = title
        .trim()
        .replace(/[\\/:*?"<>|#\s]+/g, '-')
        .replace(/^-+|-+$/g, '');
    return (cleaned || fallback).slice(0, 60);
};

/**
 * 文章 / 提示词的编辑器：左边列表，右边表单 + 正文 + 预览。
 * 保存 = 直接把 md 提交进仓库；插图片 = 先把图传进 resources/library/posts/，再把 ![]() 插到光标处。
 */
const ContentEditor: React.FC<{ kind: Kind; config: GhConfig; token: string }> = ({ kind, config, token }) => {
    const dir = kind === 'post' ? 'site/content/posts' : 'site/content/prompts';
    const cfg: GhConfig = useMemo(() => ({ ...config, dir }), [config, dir]);
    const fields = kind === 'post' ? POST_FIELDS : PROMPT_FIELDS;

    const [files, setFiles] = useState<RepoFile[] | null>(null);
    const [current, setCurrent] = useState<string>(''); // 文件名，空 = 新建
    const [data, setData] = useState<Record<string, string>>({ date: today() });
    const [body, setBody] = useState('');
    const [preview, setPreview] = useState(false);
    const [busy, setBusy] = useState('');
    const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
    const [confirming, setConfirming] = useState('');
    const bodyRef = useRef<HTMLTextAreaElement>(null);
    const fileRef = useRef<HTMLInputElement>(null);
    const htmlRef = useRef<HTMLInputElement>(null);
    const [pending, setPending] = useState<Pending[]>([]);
    const pendingRef = useRef<Pending[]>([]);

    const setPendingList = (next: Pending[]) => {
        pendingRef.current = next;
        setPending(next);
    };

    const clearPending = () => {
        pendingRef.current.forEach((p) => URL.revokeObjectURL(p.url));
        setPendingList([]);
    };

    useEffect(
        () => () => {
            pendingRef.current.forEach((p) => URL.revokeObjectURL(p.url));
        },
        []
    );

    const resolveSrc = (src: string) => pending.find((p) => src.includes(p.src))?.url || asset(src);

    const load = useCallback(async () => {
        if (!token.trim()) {
            setMsg({ ok: false, text: '先填 Token' });
            return;
        }
        setBusy('list');
        setMsg(null);
        try {
            const list = await listMarkdown(cfg, token.trim());
            setFiles(list);
        } catch (err) {
            setMsg({ ok: false, text: err instanceof Error ? err.message : '读目录失败' });
        } finally {
            setBusy('');
        }
    }, [cfg, token]);

    useEffect(() => {
        if (token.trim()) void load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const open = async (file: RepoFile) => {
        clearPending();
        setBusy(file.path);
        setMsg(null);
        try {
            const raw = await readMarkdown(cfg, file.path, token.trim());
            const { data: fm, body: text } = parseFm(raw);
            const next: Record<string, string> = {};
            fields.forEach((f) => {
                next[f.key] = unquote(fm[f.key]);
            });
            Object.entries(fm).forEach(([k, v]) => {
                if (!(k in next)) next[k] = v;
            });
            setData(next);
            setBody(text);
            setCurrent(file.name);
            setPreview(false);
        } catch (err) {
            setMsg({ ok: false, text: err instanceof Error ? err.message : '读文件失败' });
        } finally {
            setBusy('');
        }
    };

    const blank = () => {
        clearPending();
        const next: Record<string, string> = { date: today() };
        if (kind === 'prompt') next.order = String((files?.length ?? 0) + 1);
        fields.forEach((f) => {
            if (!(f.key in next)) next[f.key] = '';
        });
        setData(next);
        setBody('');
        setCurrent('');
        setPreview(false);
        setMsg(null);
    };

    const save = async () => {
        const title = data.title?.trim();
        if (!title) {
            setMsg({ ok: false, text: '标题不能为空' });
            return;
        }
        if (!token.trim()) {
            setMsg({ ok: false, text: '先填 Token' });
            return;
        }
        setBusy('save');
        setMsg(null);
        let nextBody = body;
        let nextData = data;
        try {
            // 只有这次真正写进文章里的图才上传，别的一律不上传
            const used = pendingRef.current.filter(
                (p) =>
                    nextBody.includes(p.src) ||
                    (nextData.images || '').includes(p.src) ||
                    (nextData.demos || '').includes(p.src)
            );
            for (const p of used) {
                setBusy('img');
                const stamp = Date.now().toString(36);
                const web = p.src.replace(/__pending-[a-z0-9]+-/, `${stamp}-`);
                await uploadFile(`resources/${web}`, p.file, cfg, token.trim());
                nextBody = nextBody.split(p.src).join(web);
                if (nextData.images) nextData = { ...nextData, images: nextData.images.split(p.src).join(web) };
                if (nextData.demos) nextData = { ...nextData, demos: nextData.demos.split(p.src).join(web) };
            }
            if (used.length) {
                used.forEach((p) => URL.revokeObjectURL(p.url));
                setPendingList(pendingRef.current.filter((p) => !used.includes(p)));
                setBody(nextBody);
                setData(nextData);
            }
            setBusy('save');

            const name =
                current ||
                (kind === 'post'
                    ? `${nextData.date || today()}-${safeName(title, 'post')}.md`
                    : `${safeName(title, 'prompt')}.md`);
            await publishMarkdown({
                config: cfg,
                filename: name,
                markdown: compose(kind, nextData, nextBody),
                token: token.trim(),
                message: `content: ${current ? '更新' : '新增'} ${name}`,
            });
            setCurrent(name);
            setMsg({ ok: true, text: `已提交 ${name}，等 Actions 跑完（约 2 分钟）就上线` });
            await load();
        } catch (err) {
            setMsg({ ok: false, text: err instanceof Error ? err.message : '保存失败' });
        } finally {
            setBusy('');
        }
    };

    const remove = async (file: RepoFile) => {
        setBusy(file.path);
        try {
            await deleteMarkdown(cfg, file.path, token.trim());
            setMsg({ ok: true, text: `已删除 ${file.name}` });
            if (current === file.name) blank();
            setConfirming('');
            await load();
        } catch (err) {
            setMsg({ ok: false, text: err instanceof Error ? err.message : '删除失败' });
        } finally {
            setBusy('');
        }
    };

    const addTopImage = (file: File) => {
        const id = Math.random().toString(36).slice(2, 9);
        const safe = file.name.replace(/[^\w.-]/g, '_');
        const dirName = safeName(data.title || '未命名', 'prompt');
        const src = `library/prompts/${dirName}/${PENDING}${id}-${safe}`;
        setPendingList([...pendingRef.current, { id, file, url: URL.createObjectURL(file), src }]);
        setData({ ...data, images: asRawList([...asList(data.images), src]) });
        setMsg({ ok: true, text: '先记着，点「保存到仓库」才会上传' });
    };

    const dropTopImage = (src: string) => {
        const hit = pendingRef.current.find((p) => src.includes(p.src));
        if (hit) {
            URL.revokeObjectURL(hit.url);
            setPendingList(pendingRef.current.filter((p) => p !== hit));
        }
        setData({ ...data, images: asRawList(asList(data.images).filter((x) => x !== src)) });
    };

    const addDemo = (file: File) => {
        const id = Math.random().toString(36).slice(2, 9);
        const safe = file.name.replace(/[^\w.-]/g, '_');
        const dirName = safeName(data.title || '未命名', 'prompt');
        const src = `library/prompts/${dirName}/${PENDING}${id}-${safe}`;
        setPendingList([...pendingRef.current, { id, file, url: URL.createObjectURL(file), src }]);
        setData({ ...data, demos: asRawList([...asList(data.demos), src]) });
        setMsg({ ok: true, text: '演示先挂着，点「保存到仓库」才会上传' });
    };

    const dropDemo = (src: string) => {
        const hit = pendingRef.current.find((p) => src.includes(p.src));
        if (hit) {
            URL.revokeObjectURL(hit.url);
            setPendingList(pendingRef.current.filter((p) => p !== hit));
        }
        setData({ ...data, demos: asRawList(asList(data.demos).filter((x) => x !== src)) });
    };

    const insertImage = (file: File) => {
        const id = Math.random().toString(36).slice(2, 9);
        const safe = file.name.replace(/[^\w.-]/g, '_');
        const src = `library/posts/${PENDING}${id}-${safe}`;
        setPendingList([...pendingRef.current, { id, file, url: URL.createObjectURL(file), src }]);
        const snippet = `\n![${file.name.replace(/\.\w+$/, '')}](${src})\n`;
        const el = bodyRef.current;
        if (el) {
            const start = el.selectionStart ?? body.length;
            setBody(body.slice(0, start) + snippet + body.slice(start));
        } else {
            setBody(body + snippet);
        }
        setMsg({ ok: true, text: '图先插在这儿，点「保存到仓库」才会上传' });
    };

    const html = fixMdAssetUrls(
        marked.parse(
            pending.reduce((text, p) => text.split(p.src).join(p.url), body),
            { async: false }
        ) as string
    );

    return (
        <section className="ed">
            <aside className="ed-list">
                <div className="ed-list-head">
                    <b>{kind === 'post' ? '文章' : '提示词'}</b>
                    <div>
                        <Button size="small" type="text" icon={<RefreshIcon size={14} />} onClick={() => void load()}>
                            刷新
                        </Button>
                        <Button size="small" onClick={blank}>
                            新建
                        </Button>
                    </div>
                </div>
                {files === null ? (
                    <p className="admin-hint">填好 Token 会自动读取。</p>
                ) : files.length === 0 ? (
                    <NoData title="还没有文件" description="点「新建」写一条" />
                ) : (
                    <ul className="ed-files">
                        {files.map((f) => (
                            <li key={f.path} className={current === f.name ? 'is-on' : ''}>
                                <button className="ed-file" onClick={() => void open(f)}>
                                    <FileTextIcon size={14} />
                                    <span>{f.name.replace(/\.md$/, '')}</span>
                                </button>
                                {confirming === f.path ? (
                                    <span className="ed-del">
                                        <Button size="small" onClick={() => void remove(f)}>
                                            删
                                        </Button>
                                        <Button size="small" type="text" onClick={() => setConfirming('')}>
                                            算了
                                        </Button>
                                    </span>
                                ) : (
                                    <button
                                        className="ed-file-del"
                                        onClick={() => setConfirming(f.path)}
                                        aria-label="删除"
                                    >
                                        ×
                                    </button>
                                )}
                            </li>
                        ))}
                    </ul>
                )}
            </aside>

            <div className="ed-main">
                <div className="ed-toolbar">
                    <Tag size="small" variant="soft" color="app-teal">
                        {current ? current : '新建'}
                    </Tag>
                    <div className="ed-tools">
                        <Button size="small" type="text" onClick={() => setPreview(!preview)}>
                            {preview ? '写' : '预览'}
                        </Button>
                        <Button
                            size="small"
                            icon={<CloudUploadIcon size={14} />}
                            onClick={() => fileRef.current?.click()}
                            disabled={busy === 'img'}
                        >
                            {busy === 'img' ? '上传中…' : kind === 'prompt' ? '上传顶部图片' : '插入图片'}
                        </Button>
                        <input
                            ref={fileRef}
                            type="file"
                            accept="image/*"
                            hidden
                            onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) {
                                    if (kind === 'prompt') addTopImage(f);
                                    else insertImage(f);
                                }
                                e.target.value = '';
                            }}
                        />
                        {kind === 'prompt' && (
                            <>
                                <Button size="small" onClick={() => htmlRef.current?.click()}>
                                    演示 HTML
                                </Button>
                                <input
                                    ref={htmlRef}
                                    type="file"
                                    accept=".html,text/html"
                                    hidden
                                    onChange={(e) => {
                                        const f = e.target.files?.[0];
                                        if (f) addDemo(f);
                                        e.target.value = '';
                                    }}
                                />
                            </>
                        )}
                        <Button size="small" onClick={() => void save()} disabled={busy === 'save'}>
                            {busy === 'save' ? '提交中…' : '保存到仓库'}
                        </Button>
                    </div>
                </div>

                {msg && <p className={`admin-msg ${msg.ok ? 'is-ok' : 'is-bad'}`}>{msg.text}</p>}

                <div className="ed-fields">
                    {fields.map((f) => (
                        <label key={f.key} className={f.type === 'textarea' ? 'ed-field is-wide' : 'ed-field'}>
                            <span>{f.label}</span>
                            {f.type === 'textarea' ? (
                                <textarea
                                    className="ce-textarea"
                                    rows={2}
                                    value={data[f.key] ?? ''}
                                    placeholder={f.placeholder}
                                    onChange={(e) => setData({ ...data, [f.key]: e.target.value })}
                                />
                            ) : (
                                <Input
                                    value={data[f.key] ?? ''}
                                    placeholder={f.placeholder}
                                    onChange={(e) => setData({ ...data, [f.key]: e.target.value })}
                                />
                            )}
                        </label>
                    ))}
                </div>

                {kind === 'prompt' && asList(data.images).length > 0 && (
                    <div className="ed-shots">
                        <span className="ed-shots-head">
                            顶部图片 {asList(data.images).length} 张（详情页顶部按这个顺序显示）
                        </span>
                        <div className="ed-shots-grid">
                            {asList(data.images).map((src) => (
                                <figure className="ed-shot" key={src}>
                                    <img src={resolveSrc(src)} alt="" />
                                    <button type="button" onClick={() => dropTopImage(src)} aria-label="移除">
                                        ×
                                    </button>
                                </figure>
                            ))}
                        </div>
                    </div>
                )}

                {kind === 'prompt' && asList(data.demos).length > 0 && (
                    <div className="ed-demos">
                        <span className="ed-shots-head">
                            演示 {asList(data.demos).length} 个（详情页里当网页 PPT 直接跑）
                        </span>
                        <div className="ed-demo-list">
                            {asList(data.demos).map((src) => (
                                <div className="ed-demo" key={src}>
                                    <a href={resolveSrc(src)} target="_blank" rel="noreferrer">
                                        {src
                                            .split('/')
                                            .pop()
                                            ?.replace(/__pending-[a-z0-9]+-/, '')}
                                    </a>
                                    <button type="button" onClick={() => dropDemo(src)} aria-label="移除">
                                        ×
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {preview ? (
                    <div className="md-body ed-preview" dangerouslySetInnerHTML={{ __html: html }} />
                ) : (
                    <textarea
                        ref={bodyRef}
                        className="ed-body"
                        value={body}
                        onChange={(e) => setBody(e.target.value)}
                        placeholder={
                            '正文写在这里，支持 Markdown。\n\n![说明](library/posts/图片名.png) 放图，或者点上面的「插入图片」。'
                        }
                        spellCheck={false}
                    />
                )}
            </div>
        </section>
    );
};

export default ContentEditor;
