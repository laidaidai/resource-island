import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Button, Input, NoData, Tag } from 'animal-island-ui';
import { SearchIcon, ClockIcon } from 'naive-icons';
import { TIMELINE, TIMELINE_KINDS } from '../timeline';
import type { TimelineEntry } from '../timeline';
import { asset } from '../lib';

/** 一段记录（卡片视图用） */
const EntryCard: React.FC<{ item: TimelineEntry; onOpen?: () => void }> = ({ item, onOpen }) => (
    <div className={`tl-card${onOpen ? ' is-link' : ''}`} onClick={onOpen}>
        <div className="tl-card-head">
            <span className="tl-date">{item.date}</span>
            <Tag size="small" variant="soft" color="app-teal">
                {item.kind}
            </Tag>
        </div>
        <h3 className="tl-title">{item.title}</h3>
        <p className="tl-desc">{item.desc}</p>
        <div className="tl-card-tags">
            {item.tags.map((t) => (
                <span key={t}>#{t}</span>
            ))}
        </div>
    </div>
);

const shortDate = (d: string) => (d ? d.replace(/-/g, '.') : '——');

/** 三层正弦叠出来的缓波 */
const waveAt = (x: number, riverY: number, amp: number, wl: number) =>
    riverY +
    amp * 0.5 * Math.sin((x / wl) * Math.PI * 2) +
    amp * 0.3 * Math.sin((x / (wl * 0.6)) * Math.PI * 2 + 1) +
    amp * 0.2 * Math.sin((x / (wl * 1.5)) * Math.PI * 2 + 2.5);

const riverPath = (totalW: number, riverY: number, amp: number, wl: number) => {
    const step = Math.max(4, Math.round(totalW / 500));
    const pts: string[] = [];
    for (let x = 0; x <= totalW; x += step) {
        pts.push(`${pts.length ? 'L' : 'M'} ${x.toFixed(1)} ${waveAt(x, riverY, amp, wl).toFixed(1)}`);
    }
    return pts.join(' ');
};

const Timeline: React.FC<{ navigate: (p: string) => void }> = ({ navigate }) => {
    const [kind, setKind] = useState<string>('全部');
    const [q, setQ] = useState('');
    const [view, setView] = useState<'river' | 'grid'>('river');
    const [vw, setVw] = useState<number>(() => (typeof window === 'undefined' ? 1280 : window.innerWidth));
    const scrollRef = useRef<HTMLDivElement>(null);
    const drag = useRef({ down: false, x: 0, left: 0, moved: false });

    useEffect(() => {
        const onResize = () => setVw(window.innerWidth);
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, []);

    const list = useMemo(() => {
        const key = q.trim().toLowerCase();
        return TIMELINE.filter((e) => {
            if (kind !== '全部' && e.kind !== kind) return false;
            if (!key) return true;
            return `${e.title}${e.desc}${e.tags.join('')}${e.kind}`.toLowerCase().includes(key);
        });
    }, [kind, q]);

    // 卡片视图：按年归档
    const groups = useMemo(() => {
        const map = new Map<string, TimelineEntry[]>();
        list.forEach((e) => {
            const year = (e.date || '').slice(0, 4) || '更早';
            if (!map.has(year)) map.set(year, []);
            map.get(year)!.push(e);
        });
        return [...map.entries()];
    }, [list]);

    // 河流几何
    const narrow = vw < 760;
    const CARD_W = narrow ? 168 : 236;
    const CARD_H = narrow ? 196 : 226;
    const GAP = narrow ? 44 : 80;
    const AMP = narrow ? 44 : 74;
    const WL = narrow ? 420 : 660;
    // 两头留出半屏，让最新一条能落在视口正中
    const PAD = Math.max(narrow ? 96 : 220, Math.round((vw - CARD_W) / 2));
    const TOP = 28;
    const riverY = TOP + AMP + 58 + CARD_H;
    const canvasH = riverY + AMP + 58 + CARD_H + 46;
    const totalW = Math.max(PAD * 2 + list.length * (CARD_W + GAP) - GAP, 1);

    const pathD = useMemo(() => riverPath(totalW, riverY, AMP, WL), [totalW, riverY, AMP, WL]);

    // 默认把最新一条摆在视口中间
    useEffect(() => {
        const el = scrollRef.current;
        if (!el || view !== 'river') return;
        const target = PAD - (el.clientWidth - CARD_W) / 2;
        el.scrollLeft = Math.max(0, target);
    }, [list, view, PAD, CARD_W]);

    // 鼠标拖拽横向平移
    const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
        if (e.pointerType === 'touch' || e.button !== 0) return;
        const el = scrollRef.current;
        if (!el) return;
        drag.current = { down: true, x: e.clientX, left: el.scrollLeft, moved: false };
    };
    const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
        const el = scrollRef.current;
        if (!el || !drag.current.down) return;
        const dx = e.clientX - drag.current.x;
        if (Math.abs(dx) > 6) drag.current.moved = true;
        el.scrollLeft = drag.current.left - dx;
    };
    const onUp = () => {
        drag.current.down = false;
        window.setTimeout(() => {
            drag.current.moved = false;
        }, 60);
    };

    const open = (item: TimelineEntry) => {
        if (drag.current.moved) return;
        if (item.to) navigate(item.to);
    };

    return (
        <main className="wrap page timeline-page">
            <div className="page-head tl-head">
                <div>
                    <h1 className="page-title">时间线</h1>
                    <p className="tl-sub">时光河流 · 共 {list.length} 条记录</p>
                </div>
                <div className="tl-tools">
                    <div className="filter-search">
                        <Input
                            size="small"
                            allowClear
                            prefix={<SearchIcon size={15} />}
                            value={q}
                            onChange={(e) => setQ(e.target.value)}
                            onClear={() => setQ('')}
                            placeholder="搜记录"
                            aria-label="搜索时间线"
                        />
                    </div>
                    <div className="tl-view">
                        <Button
                            size="small"
                            type={view === 'river' ? 'primary' : 'text'}
                            onClick={() => setView('river')}
                        >
                            河流
                        </Button>
                        <Button
                            size="small"
                            type={view === 'grid' ? 'primary' : 'text'}
                            onClick={() => setView('grid')}
                        >
                            卡片
                        </Button>
                    </div>
                </div>
            </div>

            <div className="filter-tags">
                {TIMELINE_KINDS.map((k) => (
                    <Tag
                        key={k}
                        size="small"
                        color="brown"
                        variant={kind === k ? 'solid' : 'outlined'}
                        onClick={() => setKind(k)}
                    >
                        {k}
                    </Tag>
                ))}
            </div>

            {list.length === 0 ? (
                <NoData
                    variant="search"
                    title="没有匹配的记录"
                    description="换个词，或者点「全部」看看"
                    extra={
                        <Button
                            size="small"
                            onClick={() => {
                                setQ('');
                                setKind('全部');
                            }}
                        >
                            重置
                        </Button>
                    }
                />
            ) : view === 'grid' ? (
                <div className="tl-archive">
                    {groups.map(([year, items]) => (
                        <section className="tl-year-group" key={year}>
                            <div className="tl-year">
                                <b>{year}</b>
                                <span>{items.length} 条</span>
                            </div>
                            <div className="grid grid-3 tl-grid">
                                {items.map((item) => (
                                    <EntryCard
                                        key={`${item.date}-${item.title}`}
                                        item={item}
                                        onOpen={item.to ? () => navigate(item.to!) : undefined}
                                    />
                                ))}
                            </div>
                        </section>
                    ))}
                </div>
            ) : (
                <div className="river-shell">
                    <div
                        className="river-scroll"
                        ref={scrollRef}
                        onPointerDown={onDown}
                        onPointerMove={onMove}
                        onPointerUp={onUp}
                        onPointerLeave={onUp}
                    >
                        <div className="river-canvas" style={{ width: totalW, height: canvasH }}>
                            <svg className="river-line" width={totalW} height={canvasH} aria-hidden>
                                <defs>
                                    <linearGradient id="rv-grad" x1="0" y1="0" x2="1" y2="0">
                                        <stop offset="0%" stopColor="#19c8b9" stopOpacity="0" />
                                        <stop offset="8%" stopColor="#19c8b9" stopOpacity="0.55" />
                                        <stop offset="50%" stopColor="#7fb98a" stopOpacity="0.6" />
                                        <stop offset="92%" stopColor="#19c8b9" stopOpacity="0.55" />
                                        <stop offset="100%" stopColor="#19c8b9" stopOpacity="0" />
                                    </linearGradient>
                                    <filter id="rv-glow" x="-5%" y="-25%" width="110%" height="150%">
                                        <feGaussianBlur in="SourceGraphic" stdDeviation="7" />
                                    </filter>
                                </defs>
                                <path
                                    d={pathD}
                                    fill="none"
                                    stroke="url(#rv-grad)"
                                    strokeWidth="18"
                                    opacity="0.22"
                                    filter="url(#rv-glow)"
                                />
                                <path
                                    d={pathD}
                                    fill="none"
                                    stroke="url(#rv-grad)"
                                    strokeWidth="2.5"
                                    strokeLinecap="round"
                                />
                            </svg>

                            {list.map((item, i) => {
                                const x = PAD + i * (CARD_W + GAP);
                                const cx = x + CARD_W / 2;
                                const wy = waveAt(cx, riverY, AMP, WL);
                                const above = i % 2 === 0;
                                const cardY = above ? wy - 58 - CARD_H : wy + 58;
                                const dateY = above ? wy + 18 : wy - 32;
                                const lineTop = above ? cardY + CARD_H : wy;
                                const lineH = above ? wy - (cardY + CARD_H) : cardY - wy;
                                return (
                                    <React.Fragment key={`${item.date}-${item.title}`}>
                                        <span
                                            className={`rv-stem${above ? ' is-up' : ' is-down'}`}
                                            style={{ left: cx, top: lineTop, height: Math.max(lineH, 0) }}
                                            aria-hidden
                                        />
                                        <span className="rv-node" style={{ left: cx, top: wy }} aria-hidden />
                                        <span className="rv-date" style={{ left: cx, top: dateY }}>
                                            {shortDate(item.date)}
                                        </span>
                                        <article
                                            className={`rv-card${item.cover ? ' has-cover' : ''}`}
                                            style={{ left: x, top: cardY, width: CARD_W, height: CARD_H }}
                                            onClick={() => open(item)}
                                        >
                                            {item.cover ? (
                                                <span className="rv-cover">
                                                    <img src={asset(item.cover)} alt="" loading="lazy" />
                                                </span>
                                            ) : (
                                                <span className={`rv-cover is-empty k-${item.kind}`}>
                                                    <i>{item.kind}</i>
                                                </span>
                                            )}
                                            <div className="rv-body">
                                                <h3>{item.title}</h3>
                                                <p>{item.desc}</p>
                                                <div className="rv-foot">
                                                    <span className="rv-kind">{item.kind}</span>
                                                    {item.to && <span className="rv-go">→</span>}
                                                </div>
                                            </div>
                                        </article>
                                    </React.Fragment>
                                );
                            })}
                        </div>
                    </div>
                    <p className="river-hint">左右拖动浏览时光河流 · 点卡片进入</p>
                </div>
            )}

            {view === 'grid' && (
                <div className="tl-foot">
                    <ClockIcon size={15} />
                    <span>
                        共 {list.length} 条记录 · 归档到 {groups.length} 个年份
                    </span>
                </div>
            )}
        </main>
    );
};

export default Timeline;
