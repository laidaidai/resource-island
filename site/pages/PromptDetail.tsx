import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from 'animal-island-ui';
import { PROMPTS } from '../catalog';
import { asset, promptTitle, useCopy } from '../lib';
import { renderPost } from '../posts';

/** 同源的演示页按内容真实高度撑开 iframe，避免在框里出现第二条滚动条 */
const AutoFrame: React.FC<{ src: string; title: string }> = ({ src, title }) => {
    const ref = useRef<HTMLIFrameElement>(null);
    const ticks = useRef(0);

    const fit = useCallback(() => {
        const el = ref.current;
        const doc = el?.contentDocument;
        if (!el || !doc) return;
        const h = Math.max(
            doc.documentElement?.scrollHeight || 0,
            doc.body?.scrollHeight || 0,
            doc.body?.offsetHeight || 0
        );
        if (h > 0) el.style.height = `${Math.ceil(h)}px`;
    }, []);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        fit();
        el.addEventListener('load', fit);
        window.addEventListener('resize', fit);
        // 演示里可能有动画、图片陆续加载，跟 8 秒高度，之后停手
        const timer = window.setInterval(() => {
            fit();
            if (++ticks.current > 20) window.clearInterval(timer);
        }, 400);
        return () => {
            window.clearInterval(timer);
            el.removeEventListener('load', fit);
            window.removeEventListener('resize', fit);
        };
    }, [fit]);

    return <iframe ref={ref} src={src} title={title} loading="lazy" />;
};

/** 正文首行是 `# 标题`，页头已经显示过，渲染时去掉，避免重复 */
const withoutTitle = (body: string) => body.replace(/^\s*#\s+.*(?:\r?\n)+/, '');

const PromptDetail: React.FC<{ id: string; navigate: (p: string) => void }> = ({ id, navigate }) => {
    const item = PROMPTS.find((p) => p.id === id);
    const [zoom, setZoom] = useState<string | null>(null);
    const { copied, copy } = useCopy();

    if (!item) {
        return (
            <main className="wrap page">
                <div className="empty">
                    <b>找不到这条提示词</b>
                    <Button size="small" onClick={() => navigate('/prompts')}>
                        回到列表
                    </Button>
                </div>
            </main>
        );
    }

    const hasEffect = item.images.length > 0 || item.demos.length > 0;

    return (
        <main className="wrap page">
            <span className="crumb" onClick={() => navigate('/prompts')}>
                ← 提示词
            </span>

            <section className="detail-hero" style={{ marginBottom: 20 }}>
                <h1 className="detail-title" style={{ fontSize: 26 }}>
                    {promptTitle(item)}
                </h1>
                <div className="detail-meta">
                    <span className="tag">{item.group}</span>
                    <span className="tag soft">{(item.bytes / 1024).toFixed(1)} KB</span>
                    <span className="tag soft">{item.body.split('\n').length} 行</span>
                </div>
            </section>

            {hasEffect && (
                <section className="effect-section">
                    <div className="effect-head">
                        <h2 className="section-title" style={{ fontSize: 19 }}>
                            产出
                        </h2>
                    </div>

                    {item.images.length > 0 && (
                        <div className={`prompt-shots${item.images.length === 1 ? ' is-single' : ''}`}>
                            {item.images.map((src) => (
                                <figure className="prompt-shot" key={src} onClick={() => setZoom(src)}>
                                    <img src={asset(src)} alt="" loading="lazy" />
                                </figure>
                            ))}
                        </div>
                    )}

                    {item.demos.map((demo) => (
                        <div className="demo-frame" key={demo}>
                            <div className="frame-bar">
                                <span className="dots">
                                    <i />
                                    <i />
                                    <i />
                                </span>
                                <span>{demo.split('/').pop()}</span>
                                <a
                                    className="mini-btn ghost"
                                    style={{ marginLeft: 'auto' }}
                                    href={asset(demo)}
                                    target="_blank"
                                    rel="noreferrer"
                                >
                                    新窗口 ↗
                                </a>
                            </div>
                            <AutoFrame src={asset(demo)} title={item.title} />
                        </div>
                    ))}
                </section>
            )}

            {item.body && (
                <section className="md-text-wrap">
                    <div className="md-text-head">
                        <span className="eyebrow eyebrow-teal">原文</span>
                        <Button size="small" onClick={() => copy(item.body, 'all')}>
                            {copied === 'all' ? '已复制 ✓' : '复制全文'}
                        </Button>
                    </div>
                    <article
                        className="md-body prompt-body"
                        dangerouslySetInnerHTML={{ __html: renderPost(withoutTitle(item.body)) }}
                    />
                </section>
            )}

            {zoom && (
                <div className="lightbox" onClick={() => setZoom(null)}>
                    <img src={asset(zoom)} alt="" />
                </div>
            )}
        </main>
    );
};

export default PromptDetail;
