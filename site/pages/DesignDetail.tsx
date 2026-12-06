import React, { useState } from 'react';
import { marked } from 'marked';
import { Button, Collapse, NoData, Tag } from 'animal-island-ui';
import { DESIGNS } from '../catalog';
import { Swatches, asset } from '../ui';
import { useCopy } from '../lib';
import ScreenStrip from './ScreenStrip';

const renderMarkdown = (md: string): string => {
    if (!md) return '';
    return marked.parse(md, { async: false }) as string;
};

/** tokens.css 与 all.html 都从资源目录直接取原文，同一个文件只请求一次 */
const fileCache = new Map<string, Promise<string>>();
const readAsset = (path: string): Promise<string> => {
    const hit = fileCache.get(path);
    if (hit) return hit;
    const task = fetch(asset(path)).then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.text();
    });
    fileCache.set(path, task);
    return task;
};

/** 把这套设计拼成一段能直接粘给 AI 的指令 */
const buildAiPrompt = (
    item: {
        name: string;
        en: string;
        category: string;
        scene: string;
        summary: string;
        swatch: string[];
        screenFiles: string[];
    },
    tokens: string
) => `请按下面这套设计系统，做一组 390×844 的小程序界面（纯 HTML + CSS，单文件，不引外部 UI 库）。

【风格】${item.name} ${item.en} · ${item.category}${item.scene ? ` · ${item.scene}` : ''}
${item.summary}

【色板】${item.swatch.join('  ')}

【设计变量】直接沿用，不要另造一套：
${tokens.trim()}

【要做的屏幕】共 ${item.screenFiles.length} 屏：${item.screenFiles.map((f) => f.replace(/\.html$/, '')).join(' / ')}

【要求】
1. 每屏一个独立 html，最外层固定 \`width:390px;height:844px\`，内部滚动，不出现横向滚动条。
2. 颜色、圆角、字体、间距全部用上面的 CSS 变量，禁止写死色值。
3. 保留这套设计最标志性的元素和层次关系，不要简化成通用卡片列表。
4. 文案用中文，图标用内联 SVG 或字体符号，不要用外链图片。`;

const DesignDetail: React.FC<{ id: string; navigate: (p: string) => void }> = ({ id, navigate }) => {
    const item = DESIGNS.find((d) => d.id === id);
    const { copied, copy } = useCopy();
    const [busy, setBusy] = useState('');

    if (!item) {
        return (
            <main className="wrap page">
                <NoData
                    title="找不到这套设计系统"
                    description="它可能已经改名"
                    extra={
                        <Button size="small" onClick={() => navigate('/designs')}>
                            回到列表
                        </Button>
                    }
                />
            </main>
        );
    }

    const rawUrl = asset(item.preview);
    const tokensPath = item.preview.replace(/preview\/all\.html$/, 'tokens.css');

    const copyAsset = async (kind: 'tokens' | 'html' | 'ai' | 'swatch') => {
        if (kind === 'swatch') {
            const text =
                item.swatch.map((c, i) => `--color-${i + 1}: ${c};`).join('\n') + `\n\n${item.swatch.join('  ')}`;
            void copy(text, 'swatch');
            return;
        }
        setBusy(kind);
        try {
            if (kind === 'tokens') {
                const text = await readAsset(tokensPath);
                await copy(text, 'tokens');
            } else if (kind === 'html') {
                const text = await readAsset(item.preview);
                await copy(text, 'html');
            } else {
                const tokens = await readAsset(tokensPath);
                await copy(buildAiPrompt(item, tokens), 'ai');
            }
        } catch {
            /* 取不到就保持原样，不弹假成功 */
        } finally {
            setBusy('');
        }
    };

    return (
        <main className="wrap page">
            <div className="detail-hot">
                <span className="detail-hot-hint">复制 ⌄</span>
                <div className="detail-tools">
                    <button type="button" disabled={busy === 'tokens'} onClick={() => void copyAsset('tokens')}>
                        {copied === 'tokens' ? '已复制 ✓' : busy === 'tokens' ? '读取中…' : '复制 tokens.css'}
                    </button>
                    <button type="button" disabled={busy === 'html'} onClick={() => void copyAsset('html')}>
                        {copied === 'html' ? '已复制 ✓' : busy === 'html' ? '读取中…' : '复制全部屏幕 HTML'}
                    </button>
                    <button type="button" disabled={busy === 'ai'} onClick={() => void copyAsset('ai')}>
                        {copied === 'ai' ? '已复制 ✓' : busy === 'ai' ? '读取中…' : '复制 AI 提示词'}
                    </button>
                    <button type="button" onClick={() => void copyAsset('swatch')}>
                        {copied === 'swatch' ? '已复制 ✓' : '复制色板'}
                    </button>
                </div>
            </div>

            <span className="crumb" onClick={() => navigate('/designs')}>
                ← 设计系统
            </span>

            <section className="detail-hero">
                <h1 className="detail-title">
                    {item.name}
                    <small>{item.en}</small>
                </h1>
                <div className="detail-meta">
                    <Tag size="small" color="brown" variant="outlined">
                        {item.category}
                    </Tag>
                    <Tag size="small" variant="soft">
                        {item.screens} 屏
                    </Tag>
                    {item.scene && (
                        <Tag size="small" variant="soft">
                            {item.scene}
                        </Tag>
                    )}
                    <Swatches colors={item.swatch} />
                </div>
                <p style={{ margin: '0 0 18px', color: '#8a7b66', fontSize: 14, lineHeight: 1.75 }}>{item.summary}</p>
            </section>

            {/* 全部屏幕：一条横排，只能左右滚 */}
            <div className="view-all">
                {item.screenFiles?.length ? (
                    <ScreenStrip
                        base={item.preview.replace(/all\.html$/, '')}
                        files={item.screenFiles}
                        title={item.name}
                    />
                ) : (
                    <section className="frame-shell">
                        <iframe src={rawUrl} title={`${item.name} 全部屏幕`} />
                    </section>
                )}
            </div>

            {item.guideMd && (
                <div className="detail-guide">
                    <Collapse
                        question={<span className="vault-q">风格要点</span>}
                        answer={
                            <div
                                className="md-body"
                                dangerouslySetInnerHTML={{ __html: renderMarkdown(item.guideMd) }}
                            />
                        }
                    />
                </div>
            )}
        </main>
    );
};

export default DesignDetail;
