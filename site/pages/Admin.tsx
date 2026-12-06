import React, { useEffect, useState } from 'react';
import { Button, Input, Tag } from 'animal-island-ui';
import { KeyIcon } from 'naive-icons';
import ContentEditor from './ContentEditor';
import AboutEditor from './AboutEditor';
import { DEFAULT_GH, readGh, saveGh } from '../github';
import type { GhConfig } from '../github';

type TabKey = 'posts' | 'prompts' | 'about' | 'settings';

const TABS: Array<{ key: TabKey; label: string }> = [
    { key: 'posts', label: '文章' },
    { key: 'prompts', label: '提示词' },
    { key: 'about', label: '个人页' },
    { key: 'settings', label: '设置' },
];

/**
 * 内容管理：文章、提示词可增删改查；时间线由文章和提示词自动生成，不在这里维护。
 * 入口不进导航，只有 #/admin 直达；权限边界是 GitHub Token。
 */
const Admin: React.FC<{ navigate: (p: string) => void }> = ({ navigate }) => {
    const [tab, setTab] = useState<TabKey>('posts');
    const [gh, setGh] = useState<GhConfig>(DEFAULT_GH);
    const [token, setToken] = useState('');
    const [saved, setSaved] = useState(false);

    useEffect(() => {
        const s = readGh();
        setGh(s.config);
        setToken(s.token);
    }, []);

    return (
        <main className="wrap page admin-page-wrap">
            <div className="page-head admin-head">
                <h1 className="page-title">内容管理</h1>
                <div className="admin-head-actions">
                    <Button size="small" onClick={() => navigate('/')}>
                        看前台
                    </Button>
                </div>
            </div>

            <div className="admin-tabs">
                {TABS.map((t) => (
                    <button
                        key={t.key}
                        className={`admin-tab ${tab === t.key ? 'is-on' : ''}`}
                        onClick={() => setTab(t.key)}
                    >
                        {t.label}
                    </button>
                ))}
            </div>

            <section className="admin-panel">
                <div className="admin-panel-head">
                    <Tag size="small" variant="soft" color="app-teal">
                        仓库
                    </Tag>
                    <code className="admin-repo">
                        {gh.owner}/{gh.repo} · {gh.branch}
                    </code>
                    <code className="admin-repo">
                        {tab === 'prompts'
                            ? 'site/content/prompts'
                            : tab === 'about'
                              ? 'site/content/about.md'
                              : 'site/content/posts'}
                    </code>
                </div>
                <div className="admin-token-row">
                    <Input
                        type="password"
                        size="small"
                        prefix={<KeyIcon size={15} />}
                        value={token}
                        onChange={(e) => {
                            setToken(e.target.value);
                            setSaved(false);
                        }}
                        placeholder="GitHub Token（Contents: Read and write）"
                        aria-label="GitHub Token"
                    />
                    <Button
                        size="small"
                        onClick={() => {
                            saveGh(gh, token.trim());
                            setSaved(true);
                        }}
                    >
                        记住 Token
                    </Button>
                    {saved && <span className="admin-msg is-ok">已记住</span>}
                </div>
            </section>

            {tab === 'posts' && <ContentEditor kind="post" config={gh} token={token} />}
            {tab === 'prompts' && <ContentEditor kind="prompt" config={gh} token={token} />}
            {tab === 'about' && <AboutEditor config={gh} token={token} />}

            {tab === 'settings' && (
                <section className="admin-panel">
                    <p className="admin-hint">
                        写仓库：{gh.owner}/{gh.repo} · {gh.branch}。Token 只存在这台浏览器的 localStorage 里。
                    </p>
                    <p className="admin-hint">
                        文章在 site/content/posts/*.md，提示词在 site/content/prompts/*.md，图片传到
                        resources/library/posts/。
                    </p>
                    <p className="admin-hint">
                        时间线由文章和提示词自动生成，不需要单独维护；保存后等 Actions 重建（约 2 分钟）。
                    </p>
                </section>
            )}
        </main>
    );
};

export default Admin;
