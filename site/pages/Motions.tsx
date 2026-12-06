import React, { useState } from 'react';
import { Drawer, Tabs, CodeBlock, Tag, Button } from 'animal-island-ui';
import { MOTIONS } from '../catalog';
import { asset, motionAiPrompt, useCopy } from '../lib';

const MotionCard: React.FC<{
    item: (typeof MOTIONS)[number];
    onCode: () => void;
    onAi: () => void;
    aiCopied: boolean;
}> = ({ item, onCode, onAi, aiCopied }) => (
    <article className="motion-item">
        <div className="motion-media">
            <iframe className="motion-frame" src={asset(item.preview)} title={item.name} loading="lazy" />
            <a className="motion-zoom" href={asset(item.preview)} target="_blank" rel="noreferrer">
                放大 ↗
            </a>
        </div>
        <div className="motion-body">
            <div className="motion-title">
                <span className="motion-no">{item.num}</span>
                <span className="motion-name">{item.name}</span>
                {item.orig && (
                    <Tag size="small" color="app-orange">
                        原创
                    </Tag>
                )}
            </div>
            <div className="motion-en">{item.en}</div>
            <p className="motion-desc">{item.desc}</p>
            <div className="motion-foot">
                <Tag size="small" variant="soft">
                    {item.category}
                </Tag>
                <div className="motion-actions">
                    <button className="mini-btn" onClick={onCode}>
                        代码
                    </button>
                    <button className={`mini-btn solid${aiCopied ? ' is-done' : ''}`} onClick={onAi}>
                        {aiCopied ? '已复制 ✓' : '复制给 AI'}
                    </button>
                </div>
            </div>
        </div>
    </article>
);

const CODE_TABS = [
    { key: 'html', label: 'HTML' },
    { key: 'css', label: 'CSS' },
    { key: 'js', label: 'JS' },
];

const Motions: React.FC = () => {
    const [openId, setOpenId] = useState<string | null>(null);
    const [tab, setTab] = useState('html');
    const { copied, copy } = useCopy();
    const current = MOTIONS.find((m) => m.id === openId);

    return (
        <main className="wrap page">
            <div className="page-head">
                <h1 className="page-title">微动效</h1>
            </div>

            <div className="motion-grid">
                {MOTIONS.map((m) => (
                    <MotionCard
                        key={m.id}
                        item={m}
                        onCode={() => {
                            setTab('html');
                            setOpenId(m.id);
                        }}
                        onAi={async () => {
                            await copy(motionAiPrompt(m), m.id);
                        }}
                        aiCopied={copied === m.id}
                    />
                ))}
            </div>

            <div className="src-line">
                <span>来源</span>
                <a href="https://screenbench.dev/#top" target="_blank" rel="noreferrer">
                    screenbench.dev ↗
                </a>
            </div>

            <Drawer
                open={Boolean(current)}
                title={current ? `${current.num} · ${current.name}` : ''}
                width={640}
                onClose={() => setOpenId(null)}
                footer={
                    current ? (
                        <div className="drawer-foot">
                            <Button type="default" onClick={() => copy(motionAiPrompt(current), 'ai')}>
                                {copied === 'ai' ? '已复制 ✓' : '复制整段给 AI'}
                            </Button>
                            <a
                                className="mini-btn ghost"
                                href={asset(current.preview)}
                                target="_blank"
                                rel="noreferrer"
                            >
                                开新窗口看
                            </a>
                        </div>
                    ) : null
                }
            >
                {current && (
                    <>
                        <p className="drawer-desc">{current.desc}</p>
                        <Tabs
                            items={CODE_TABS.map((t) => ({
                                key: t.key,
                                label: t.label,
                                children: (
                                    <CodeBlock
                                        code={
                                            t.key === 'html' ? current.html : t.key === 'css' ? current.css : current.js
                                        }
                                    />
                                ),
                            }))}
                            activeKey={tab}
                            onChange={setTab}
                        />
                    </>
                )}
            </Drawer>
        </main>
    );
};

export default Motions;
