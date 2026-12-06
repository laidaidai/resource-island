import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { marked } from 'marked';
import { Button, Input, Tag } from 'animal-island-ui';
import { CloudUploadIcon, RefreshIcon } from 'naive-icons';
import { readMarkdown, publishMarkdown, uploadFile } from '../github';
import type { GhConfig } from '../github';
import { asset, fixMdAssetUrls } from '../lib';
import { ABOUT } from '../about';

type Data = { name: string; tagline: string; location: string; avatar: string; links: string; body: string };

const empty: Data = {
    name: ABOUT.name,
    tagline: ABOUT.tagline,
    location: ABOUT.location,
    avatar: ABOUT.avatar,
    links: ABOUT.links.map((l) => `${l.label}|${l.href}`).join('\n'),
    body: ABOUT.body.trim(),
};

const FILE = 'site/content/about.md';

const unquote = (v: string) => v.trim().replace(/^['"]|['"]$/g, '');

const parseFm = (raw: string) => {
    const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
    const data: Record<string, string> = {};
    if (match) {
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
    }
    return { data, body: match ? raw.slice(match[0].length) : raw };
};

const asList = (raw?: string): string[] => {
    if (!raw) return [];
    try {
        const value = JSON.parse(raw) as unknown;
        if (Array.isArray(value)) return value.map(String);
    } catch {
        /* 手写 */
    }
    return raw
        .replace(/^\[|\]$/g, '')
        .split(',')
        .map((x) => x.trim().replace(/^['"]|['"]$/g, ''))
        .filter(Boolean);
};

const compose = (d: Data) => {
    const links = d.links
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter((s) => s.includes('|'));
    const head = [
        `name: ${JSON.stringify(d.name.trim() || '小鱼')}`,
        `tagline: ${JSON.stringify(d.tagline.trim())}`,
        `location: ${JSON.stringify(d.location.trim())}`,
        `avatar: ${JSON.stringify(d.avatar.trim())}`,
        `links: ${JSON.stringify(links)}`,
    ];
    return `---\n${head.join('\n')}\n---\n\n${d.body.trimStart()}\n`;
};

/** 个人页编辑：改的是 site/content/about.md，保存后等 Actions 重建 */
const AboutEditor: React.FC<{ config: GhConfig; token: string }> = ({ config, token }) => {
    const cfg: GhConfig = useMemo(() => ({ ...config, dir: 'site/content' }), [config]);
    const [data, setData] = useState<Data>(empty);
    const [preview, setPreview] = useState(false);
    const [busy, setBusy] = useState('');
    const [pendingAvatar, setPendingAvatar] = useState<{ file: File; url: string } | null>(null);
    const pendingAvatarRef = useRef<{ file: File; url: string } | null>(null);

    const setPending = (next: { file: File; url: string } | null) => {
        if (pendingAvatarRef.current && pendingAvatarRef.current !== next) {
            URL.revokeObjectURL(pendingAvatarRef.current.url);
        }
        pendingAvatarRef.current = next;
        setPendingAvatar(next);
    };

    useEffect(
        () => () => {
            if (pendingAvatarRef.current) URL.revokeObjectURL(pendingAvatarRef.current.url);
        },
        []
    );
    const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
    const fileRef = useRef<HTMLInputElement>(null);

    const load = useCallback(async () => {
        if (pendingAvatarRef.current) {
            URL.revokeObjectURL(pendingAvatarRef.current.url);
            pendingAvatarRef.current = null;
            setPendingAvatar(null);
        }
        if (!token.trim()) {
            setMsg({ ok: false, text: '先填 Token' });
            return;
        }
        setBusy('load');
        setMsg(null);
        try {
            const raw = await readMarkdown(cfg, FILE, token.trim());
            const { data: fm, body } = parseFm(raw);
            setData({
                name: unquote(fm.name || '小鱼'),
                tagline: unquote(fm.tagline || ''),
                location: unquote(fm.location || ''),
                avatar: unquote(fm.avatar || ''),
                links: asList(fm.links)
                    .map((s) => s.replace(/^\||\|$/g, ''))
                    .join('\n'),
                body: body.trimStart(),
            });
            setMsg({ ok: true, text: '读到了仓库里的最新版本' });
        } catch (err) {
            setMsg({ ok: false, text: err instanceof Error ? err.message : '读取失败' });
        } finally {
            setBusy('');
        }
    }, [cfg, token]);

    useEffect(() => {
        if (token.trim()) void load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const upload = (file: File) => {
        setPending({ file, url: URL.createObjectURL(file) });
        setData((d) => ({ ...d, avatar: 'library/about/__pending-avatar' }));
        setMsg({ ok: true, text: '头像先换上看看，点保存才会上传' });
    };

    const save = async () => {
        if (!token.trim()) {
            setMsg({ ok: false, text: '先填 Token' });
            return;
        }
        setBusy('save');
        setMsg(null);
        let next = data;
        try {
            const draft = pendingAvatarRef.current;
            if (draft) {
                setBusy('img');
                const stamp = Date.now().toString(36);
                const name = `${stamp}-${draft.file.name.replace(/[^\w.-]/g, '_')}`;
                await uploadFile(`resources/library/about/${name}`, draft.file, cfg, token.trim());
                next = { ...data, avatar: `library/about/${name}` };
                setPending(null);
                setData(next);
                setBusy('save');
            }
            await publishMarkdown({
                config: cfg,
                filename: 'about.md',
                markdown: compose(next),
                token: token.trim(),
                message: 'content: 更新个人页',
            });
            setMsg({ ok: true, text: '已提交，约 2 分钟后上线' });
        } catch (err) {
            setMsg({ ok: false, text: err instanceof Error ? err.message : '保存失败' });
        } finally {
            setBusy('');
        }
    };

    const html = fixMdAssetUrls(marked.parse(data.body, { async: false }) as string);

    return (
        <section className="admin-panel">
            <div className="ed-toolbar">
                <Tag size="small" variant="soft" color="app-teal">
                    {FILE}
                </Tag>
                <div className="ed-tools">
                    <Button size="small" type="text" icon={<RefreshIcon size={14} />} onClick={() => void load()}>
                        读仓库最新
                    </Button>
                    <Button size="small" icon={<CloudUploadIcon size={14} />} onClick={() => fileRef.current?.click()}>
                        {busy === 'img' ? '上传中…' : '上传头像'}
                    </Button>
                    <input
                        ref={fileRef}
                        type="file"
                        accept="image/*"
                        hidden
                        onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) upload(f);
                            e.target.value = '';
                        }}
                    />
                    <Button size="small" type="text" onClick={() => setPreview(!preview)}>
                        {preview ? '写' : '预览'}
                    </Button>
                    <Button size="small" onClick={() => void save()} disabled={busy === 'save'}>
                        {busy === 'save' ? '提交中…' : '保存到仓库'}
                    </Button>
                </div>
            </div>

            {msg && <p className={`admin-msg ${msg.ok ? 'is-ok' : 'is-bad'}`}>{msg.text}</p>}

            <div className="ed-fields">
                <label className="ed-field">
                    <span>名字</span>
                    <Input value={data.name} onChange={(e) => setData({ ...data, name: e.target.value })} />
                </label>
                <label className="ed-field">
                    <span>所在地</span>
                    <Input
                        value={data.location}
                        placeholder="江西 · 赣州"
                        onChange={(e) => setData({ ...data, location: e.target.value })}
                    />
                </label>
                <label className="ed-field is-wide">
                    <span>一句话介绍</span>
                    <Input
                        value={data.tagline}
                        placeholder="一个人，一座岛。"
                        onChange={(e) => setData({ ...data, tagline: e.target.value })}
                    />
                </label>
                <label className="ed-field is-wide">
                    <span>链接（一行一条，写成 名称|地址）</span>
                    <textarea
                        className="ce-textarea"
                        rows={3}
                        value={data.links}
                        placeholder={'GitHub|https://github.com/laidaidai\n邮箱|mailto:hi@example.com'}
                        onChange={(e) => setData({ ...data, links: e.target.value })}
                    />
                </label>
            </div>

            {data.avatar && (
                <div className="ed-shots">
                    <span className="ed-shots-head">头像（详情页左上显示）</span>
                    <div className="ed-shots-grid">
                        <figure className="ed-shot is-round">
                            <img src={pendingAvatar?.url || asset(data.avatar)} alt="" />
                            <button
                                type="button"
                                onClick={() => {
                                    setPending(null);
                                    setData({ ...data, avatar: '' });
                                }}
                                aria-label="移除"
                            >
                                ×
                            </button>
                        </figure>
                    </div>
                </div>
            )}

            {preview ? (
                <div className="md-body ed-preview" dangerouslySetInnerHTML={{ __html: html }} />
            ) : (
                <textarea
                    className="ed-body"
                    value={data.body}
                    onChange={(e) => setData({ ...data, body: e.target.value })}
                    placeholder="正文用 Markdown 写：## 我是谁 …"
                    spellCheck={false}
                />
            )}
        </section>
    );
};

export default AboutEditor;
