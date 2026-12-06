import React, { useMemo, useState } from 'react';
import { NoData, Tag } from 'animal-island-ui';
import { PROMPTS, PROMPT_GROUPS } from '../catalog';
import type { PromptItem } from '../libraryData';
import { PROMPT_GROUP_NOTES, PROMPT_NOTES } from '../siteConfig';
import { asset, promptTitle, useCopy } from '../lib';

const EffectCard: React.FC<{
    item: PromptItem;
    onOpen: () => void;
    onCopy: () => void;
    copied: boolean;
}> = ({ item, onOpen, onCopy, copied }) => {
    const note = PROMPT_NOTES[item.id];
    const cover = item.images[0];

    return (
        <article className="prompt-card">
            <div className={`prompt-media${cover ? ' has-img' : ''}`} onClick={onOpen}>
                {cover ? (
                    <img src={asset(cover)} alt="" loading="lazy" />
                ) : (
                    <div className="prompt-demo-thumb">
                        <iframe src={asset(item.demos[0])} title={item.title} loading="lazy" tabIndex={-1} />
                    </div>
                )}
                <span className="prompt-kind">{note?.kind || item.group}</span>
                {item.images.length > 1 && <span className="prompt-count">{item.images.length} 张</span>}
                {item.demos.length > 0 && <span className="prompt-count">可交互</span>}
            </div>
            <div className="prompt-body">
                <h3 className="prompt-title" onClick={onOpen}>
                    {promptTitle(item)}
                </h3>
                <p className="prompt-desc">{note?.blurb || PROMPT_GROUP_NOTES[item.group] || item.excerpt}</p>
                <div className="prompt-foot">
                    <span className="prompt-meta">
                        {item.group} · {(item.bytes / 1024).toFixed(1)} KB
                    </span>
                    <div className="prompt-actions">
                        <button className="mini-btn" onClick={onCopy}>
                            {copied ? '已复制 ✓' : '复制'}
                        </button>
                        <button className="mini-btn ghost" onClick={onOpen}>
                            看效果
                        </button>
                    </div>
                </div>
            </div>
        </article>
    );
};

const Prompts: React.FC<{ navigate: (p: string) => void }> = ({ navigate }) => {
    const [group, setGroup] = useState('全部');
    const { copied, copy } = useCopy();

    const list = useMemo(() => PROMPTS.filter((p) => group === '全部' || p.group === group), [group]);
    const withEffect = list.filter((p) => p.images.length > 0 || p.demos.length > 0);
    const rest = list.filter((p) => p.images.length === 0 && p.demos.length === 0);

    const copyFull = async (p: PromptItem & { body?: string }) => {
        if (p.body) await copy(p.body, p.id);
    };

    return (
        <main className="wrap page">
            <div className="page-head">
                <h1 className="page-title">提示词</h1>
            </div>

            <div className="filter-tags">
                <Tag
                    size="small"
                    color="brown"
                    variant={group === '全部' ? 'solid' : 'outlined'}
                    onClick={() => setGroup('全部')}
                >
                    全部 {PROMPTS.length}
                </Tag>
                {PROMPT_GROUPS.map((g) => (
                    <Tag
                        key={g}
                        size="small"
                        color="brown"
                        variant={group === g ? 'solid' : 'outlined'}
                        onClick={() => setGroup(g)}
                    >
                        {g} {PROMPTS.filter((p) => p.group === g).length}
                    </Tag>
                ))}
            </div>

            {withEffect.length > 0 && (
                <>
                    <div className="list-head" style={{ marginTop: 18 }}>
                        <h2 className="section-title" style={{ fontSize: 19 }}>
                            看得到产出
                        </h2>
                    </div>
                    <div className="grid grid-2 prompt-grid">
                        {withEffect.map((p) => (
                            <EffectCard
                                key={p.id}
                                item={p}
                                copied={copied === p.id}
                                onCopy={() => copyFull(p)}
                                onOpen={() => navigate(`/prompts/${encodeURIComponent(p.id)}`)}
                            />
                        ))}
                    </div>
                </>
            )}

            {rest.length > 0 && (
                <>
                    <div className="list-head" style={{ marginTop: 30 }}>
                        <h2 className="section-title" style={{ fontSize: 19 }}>
                            模板与规范
                        </h2>
                    </div>
                    <div className="prompt-rows">
                        {rest.map((p) => {
                            const note = PROMPT_NOTES[p.id];
                            return (
                                <div className="prompt-row" key={p.id}>
                                    <span className="prompt-row-kind">{note?.kind || p.group}</span>
                                    <div className="prompt-row-main">
                                        <div
                                            className="prompt-row-title"
                                            onClick={() => navigate(`/prompts/${encodeURIComponent(p.id)}`)}
                                        >
                                            {promptTitle(p)}
                                        </div>
                                        <div className="prompt-row-sub">{note?.blurb || p.excerpt}</div>
                                    </div>
                                    <span className="prompt-row-size">{(p.bytes / 1024).toFixed(1)} KB</span>
                                    <div className="prompt-actions">
                                        <button className="mini-btn" onClick={() => copyFull(p)}>
                                            {copied === p.id ? '已复制 ✓' : '复制'}
                                        </button>
                                        <button
                                            className="mini-btn ghost"
                                            onClick={() => navigate(`/prompts/${encodeURIComponent(p.id)}`)}
                                        >
                                            打开
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </>
            )}

            {list.length === 0 && <NoData variant="search" title="这一组还没有内容" description="换一组看看" />}
        </main>
    );
};

export default Prompts;
