import React, { useEffect, useState } from 'react';
import { marked } from 'marked';
import { Modal, Tag } from 'animal-island-ui';
import { SKILLS } from '../catalog';
import { asset } from '../lib';
import { SKILL_NOTES } from '../siteConfig';

const Skills: React.FC<{ navigate: (p: string) => void }> = ({ navigate }) => {
    const [open, setOpen] = useState<string | null>(null);
    const [html, setHtml] = useState('');

    useEffect(() => {
        if (!open) return;
        const item = SKILLS.find((s) => s.id === open);
        if (!item) return;
        fetch(asset(item.md))
            .then((r) => (r.ok ? r.text() : Promise.reject()))
            .then((t) => setHtml(marked.parse(t, { async: false }) as string))
            .catch(() => setHtml('<p>读取失败</p>'));
    }, [open]);

    const current = SKILLS.find((s) => s.id === open);

    return (
        <main className="wrap page">
            <div className="page-head">
                <h1 className="page-title">技能库</h1>
                <p className="page-desc">每个技能都能整包下载，解压后放进 Agent 的 skills 目录就能用。</p>
            </div>

            {SKILLS.length === 0 ? (
                <div className="empty">
                    <b>这里还是空的</b>
                </div>
            ) : (
                <div className="skill-grid">
                    {SKILLS.map((s) => (
                        <article className="skill-card" key={s.id}>
                            <div className="skill-head">
                                <div>
                                    <div className="skill-name">{SKILL_NOTES[s.id]?.name || s.name}</div>
                                    <div className="skill-id">{s.id}</div>
                                </div>
                                <Tag
                                    size="small"
                                    variant="soft"
                                    color={s.from === 'upstream' ? 'app-teal' : 'app-pink'}
                                >
                                    {s.from === 'upstream' ? '上游自带' : '我的'}
                                </Tag>
                            </div>
                            <p className="skill-desc">{SKILL_NOTES[s.id]?.blurb || s.desc || '—'}</p>
                            <div className="skill-foot">
                                <button className="mini-btn" onClick={() => setOpen(s.id)}>
                                    看说明
                                </button>
                                <a
                                    className="mini-btn"
                                    href={asset(`library/skills/${s.id}.zip`)}
                                    download={`${s.id}.zip`}
                                >
                                    下载 .zip
                                </a>
                                {s.demo ? (
                                    <a className="mini-btn solid" href={asset(s.demo)} target="_blank" rel="noreferrer">
                                        看效果 ↗
                                    </a>
                                ) : s.id === 'animal-island-ui-style' ? (
                                    <button className="mini-btn solid" onClick={() => navigate('/')}>
                                        本站即效果
                                    </button>
                                ) : null}
                            </div>
                        </article>
                    ))}
                </div>
            )}

            <Modal
                open={Boolean(current)}
                title={current?.name}
                width={860}
                typewriter={false}
                onClose={() => setOpen(null)}
                footer={
                    current ? (
                        <a
                            className="mini-btn solid"
                            href={asset(`library/skills/${current.id}.zip`)}
                            download={`${current.id}.zip`}
                        >
                            下载整包 .zip
                        </a>
                    ) : null
                }
            >
                <div className="md-body modal-md" dangerouslySetInnerHTML={{ __html: html }} />
            </Modal>
        </main>
    );
};

export default Skills;
