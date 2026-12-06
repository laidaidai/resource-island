import React, { useEffect, useMemo, useState } from 'react';
import { marked } from 'marked';
import { Button, Drawer, Input, NoData, Switch, Tag, Upload } from 'animal-island-ui';
import { CloudUploadIcon, FileTextIcon, KeyIcon, LinkIcon } from 'naive-icons';
import { fixMdAssetUrls } from '../lib';
import { DEFAULT_GH, publishMarkdown, readGh, safeFilename, saveGh } from '../github';
import type { GhConfig } from '../github';

/** 只在浏览器里待着的草稿：静态站没有后端，写不回仓库 */
const DRAFT_KEY = 'xiaoyu:md-drafts';
interface Draft {
    id: string;
    title: string;
    body: string;
    savedAt: string;
}

const readDrafts = (): Draft[] => {
    try {
        const raw = localStorage.getItem(DRAFT_KEY);
        return raw ? (JSON.parse(raw) as Draft[]) : [];
    } catch {
        return [];
    }
};

const splitFrontmatter = (text: string) => {
    const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
    if (!match) return { title: '', body: text };
    const title = (match[1].match(/^title:\s*(.+)$/m)?.[1] || '').replace(/^['"]|['"]$/g, '');
    return { title, body: text.slice(match[0].length) };
};

export interface PublisherSeed {
    filename: string;
    raw: string;
}

export const Publisher: React.FC<{ seed?: PublisherSeed }> = ({ seed }) => {
    const [drafts, setDrafts] = useState<Draft[]>([]);
    const [pending, setPending] = useState<{ title: string; body: string; raw: string } | null>(() =>
        seed ? { ...splitFrontmatter(seed.raw), raw: seed.raw } : null
    );
    const [gh, setGh] = useState<GhConfig>(DEFAULT_GH);
    const [token, setToken] = useState('');
    const [remember, setRemember] = useState(false);
    const [filename, setFilename] = useState(seed?.filename || '');
    const [publishOpen, setPublishOpen] = useState(false);
    const [busy, setBusy] = useState(false);
    const [result, setResult] = useState<{ ok: boolean; text: string; url?: string } | null>(null);

    useEffect(() => setDrafts(readDrafts()), []);

    useEffect(() => {
        const saved = readGh();
        setGh(saved.config);
        setToken(saved.token);
        setRemember(Boolean(saved.token));
    }, []);

    const publish = async () => {
        if (!pending) return;
        setBusy(true);
        setResult(null);
        try {
            const out = await publishMarkdown({
                config: gh,
                filename: filename.trim() || safeFilename(pending.title),
                markdown: pending.raw,
                token: token.trim(),
            });
            saveGh(gh, remember ? token.trim() : '');
            setResult({
                ok: true,
                text: `已提交到 ${out.path}，等 Actions 跑完（约 2 分钟）就上线`,
                url: out.commit ? `https://github.com/${gh.owner}/${gh.repo}/commit/${out.commit}` : undefined,
            });
        } catch (err) {
            setResult({ ok: false, text: err instanceof Error ? err.message : '提交失败' });
        } finally {
            setBusy(false);
        }
    };

    const saveDrafts = (next: Draft[]) => {
        setDrafts(next);
        try {
            localStorage.setItem(DRAFT_KEY, JSON.stringify(next));
        } catch {
            /* 存不下就算了，草稿只活在当前页面 */
        }
    };

    const html = useMemo(
        () => (pending ? fixMdAssetUrls(marked.parse(pending.body, { async: false }) as string) : ''),
        [pending]
    );

    return (
        <>
            {/* 本地导入：静态站能读文件，但写不回仓库 */}
            <section className="draft-box">
                <div className="draft-left">
                    <Upload
                        drag
                        accept=".md,.markdown,.txt,text/markdown,text/plain"
                        maxCount={1}
                        showUploadList={false}
                        beforeUpload={(file) => {
                            const reader = new FileReader();
                            reader.onload = () => {
                                const text = String(reader.result || '');
                                const { title, body } = splitFrontmatter(text);
                                setPending({ title, body, raw: text });
                                setFilename(safeFilename(title || 'post'));
                            };
                            reader.readAsText(file);
                            return false; // 不发请求，只在本地解析
                        }}
                    >
                        <div className="draft-drop">
                            <CloudUploadIcon size={22} />
                            <b>把 .md 拖进来</b>
                            <span>先在本机预览，发布再走下一步</span>
                        </div>
                    </Upload>
                </div>

                <div className="draft-side">
                    <Tag size="small" color="app-teal" variant="soft">
                        本地草稿
                    </Tag>
                    <p>发布＝拿你的 Token 直接 commit 进仓库，Actions 自动重建。</p>
                    {drafts.length === 0 && <p className="draft-empty">也可以只存草稿，留在本机不发出去。</p>}
                    {drafts.length > 0 && (
                        <ul className="draft-list">
                            {drafts.map((d) => (
                                <li key={d.id}>
                                    <FileTextIcon size={14} />
                                    <span>{d.title || '未命名草稿'}</span>
                                    <em>{d.savedAt.slice(5, 16).replace('T', ' ')}</em>
                                    <button
                                        className="draft-del"
                                        onClick={() => saveDrafts(drafts.filter((x) => x.id !== d.id))}
                                        aria-label="删除草稿"
                                    >
                                        ×
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </section>

            {pending && (
                <section className="draft-preview">
                    <div className="draft-preview-head">
                        <div>
                            <Tag size="small" variant="outlined" color="brown">
                                预览
                            </Tag>
                            <h2>{pending.title || '未命名草稿'}</h2>
                        </div>
                        <div className="draft-preview-actions">
                            <Button
                                size="small"
                                onClick={() =>
                                    saveDrafts([
                                        {
                                            id: String(Date.now()),
                                            title: pending.title,
                                            body: pending.body,
                                            savedAt: new Date().toISOString(),
                                        },
                                        ...drafts,
                                    ])
                                }
                            >
                                存成草稿
                            </Button>
                            <Button
                                size="small"
                                icon={<LinkIcon size={15} />}
                                onClick={() => {
                                    setResult(null);
                                    setPublishOpen(true);
                                }}
                            >
                                发布到 GitHub
                            </Button>
                            <Button size="small" type="text" onClick={() => setPending(null)}>
                                关掉
                            </Button>
                        </div>
                    </div>
                    <div className="md-body" dangerouslySetInnerHTML={{ __html: html }} />
                </section>
            )}

            <Drawer
                open={publishOpen}
                title="发布到 GitHub"
                width={620}
                onClose={() => setPublishOpen(false)}
                footer={
                    <div className="gh-foot">
                        <Button onClick={publish} disabled={busy || !token.trim() || !pending}>
                            {busy ? '提交中…' : '提交这篇'}
                        </Button>
                        <span className="gh-foot-hint">提交后由 Actions 自动重建，约 2 分钟</span>
                    </div>
                }
            >
                <div className="gh-form">
                    <p className="gh-lead">
                        静态站没有后端，这一下是拿你的 Token 直接 commit 进仓库：
                        <code>
                            {gh.owner}/{gh.repo}
                        </code>{' '}
                        的 <code>{gh.branch}</code> 分支。
                    </p>

                    <label className="gh-field">
                        <span>仓库</span>
                        <Input
                            value={`${gh.owner}/${gh.repo}`}
                            onChange={(e) => {
                                const [owner, repo] = e.target.value.split('/');
                                setGh({ ...gh, owner: owner || '', repo: repo || '' });
                            }}
                        />
                    </label>

                    <div className="gh-row">
                        <label className="gh-field">
                            <span>分支</span>
                            <Input value={gh.branch} onChange={(e) => setGh({ ...gh, branch: e.target.value })} />
                        </label>
                        <label className="gh-field">
                            <span>目录</span>
                            <Input value={gh.dir} onChange={(e) => setGh({ ...gh, dir: e.target.value })} />
                        </label>
                    </div>

                    <label className="gh-field">
                        <span>文件名</span>
                        <Input
                            value={filename}
                            onChange={(e) => setFilename(e.target.value)}
                            placeholder="2026-12-06-xxx.md"
                        />
                    </label>

                    <label className="gh-field">
                        <span>
                            Token <em>细粒度，只给这个仓库 Contents 读写</em>
                        </span>
                        <Input
                            type="password"
                            value={token}
                            prefix={<KeyIcon size={15} />}
                            onChange={(e) => setToken(e.target.value)}
                            placeholder="github_pat_..."
                        />
                    </label>

                    <div className="gh-remember">
                        <Switch size="small" checked={remember} onChange={setRemember} />
                        <span>记住 Token（只存本机 localStorage）</span>
                    </div>

                    {result && (
                        <div className={`gh-result${result.ok ? ' is-ok' : ' is-bad'}`}>
                            {result.text}
                            {result.url && (
                                <a href={result.url} target="_blank" rel="noreferrer">
                                    看这条 commit ↗
                                </a>
                            )}
                        </div>
                    )}
                </div>
            </Drawer>
        </>
    );
};

export default Publisher;
