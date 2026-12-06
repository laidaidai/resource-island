import React, { useMemo, useState } from 'react';
import type { TimelineEntry } from '../timeline';

/** 周几表头 */
const WEEK = ['日', '一', '二', '三', '四', '五', '六'];
const MONTHS = Array.from({ length: 12 }, (_, i) => `${i + 1}月`);
const OPACITY = [0, 0.42, 0.62, 0.82, 1];

const pad = (n: number) => String(n).padStart(2, '0');

type Props = {
    items: TimelineEntry[];
    onOpen?: (to: string) => void;
    /** 紧凑态（首页用）：只留月历，不带热力和当月清单 */
    compact?: boolean;
};

/**
 * 内容日历：格子里的点就是「那天有多少条内容」，随文章/提示词自动变。
 * 三视图 day → month → year，点日期筛下面的列表。
 */
const ContentCalendar: React.FC<Props> = ({ items, onOpen, compact = false }) => {
    const now = useMemo(() => new Date(), []);
    const [y, setY] = useState(now.getFullYear());
    const [m, setM] = useState(now.getMonth());
    const [view, setView] = useState<'day' | 'month' | 'year'>('day');
    const [sel, setSel] = useState<string | null>(null);

    /** "2026-12-05" → { map, years } */
    const { map, heat, years } = useMemo(() => {
        const bucket = new Map<string, TimelineEntry[]>();
        const heatMap = new Map<string, number>();
        const yearSet = new Set<number>();
        items.forEach((it) => {
            const [yy, mm, dd] = it.date.split('-').map(Number);
            if (!yy || !mm || !dd) return;
            const key = `${yy}-${pad(mm)}-${pad(dd)}`;
            bucket.set(key, [...(bucket.get(key) || []), it]);
            yearSet.add(yy);
            const week = Math.min(Math.floor((dd - 1) / 7), 3);
            const hk = `${yy}-${mm}-${week}`;
            heatMap.set(hk, (heatMap.get(hk) || 0) + 1);
        });
        return {
            map: bucket,
            heat: heatMap,
            years: [...yearSet].sort((a, b) => b - a),
        };
    }, [items]);

    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const firstWeekday = new Date(y, m, 1).getDay();
    const isCurrent = y === now.getFullYear() && m === now.getMonth();

    const monthItems = useMemo(() => {
        const prefix = `${y}-${pad(m + 1)}`;
        return items.filter((i) => i.date.startsWith(prefix)).sort((a, b) => b.date.localeCompare(a.date));
    }, [items, y, m]);

    const todayKey = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    /** 紧凑态默认摊开最近一天：今天有内容就是今天，没有就退到本月最近一条 */
    const latestKey = [...map.keys()]
        .filter((k) => k.startsWith(`${y}-${pad(m + 1)}`))
        .sort()
        .pop();
    const fallbackKey = isCurrent && map.has(todayKey) ? todayKey : latestKey;
    const activeKey = sel || (compact ? fallbackKey : null);
    const shown = activeKey ? map.get(activeKey) || [] : monthItems;

    const step = (delta: number) => {
        setSel(null);
        if (view === 'day') {
            let nm = m + delta;
            let ny = y;
            if (nm > 11) {
                nm = 0;
                ny += 1;
            } else if (nm < 0) {
                nm = 11;
                ny -= 1;
            }
            setM(nm);
            setY(ny);
        } else if (view === 'month') {
            setY(y + delta);
        }
    };

    const title = view === 'day' ? `${y}年${MONTHS[m]}` : view === 'month' ? `${y}年` : '选择年份';

    const yearCount = (yy: number) => items.filter((i) => i.date.startsWith(`${yy}-`)).length;

    return (
        <section className={`wgt wgt-cal${compact ? ' is-compact' : ''}`}>
            <header className="wgt-head">
                <span>内容日历</span>
            </header>

            <div className="cal-nav">
                <button
                    className="cal-arrow"
                    type="button"
                    onClick={() => step(-1)}
                    style={{ visibility: view === 'year' ? 'hidden' : 'visible' }}
                    aria-label={view === 'day' ? '上个月' : '上一年'}
                >
                    ‹
                </button>
                {compact ? (
                    <span className="cal-title is-static">{title}</span>
                ) : (
                    <button
                        className="cal-title"
                        type="button"
                        onClick={() => setView(view === 'day' ? 'month' : 'year')}
                    >
                        {title}
                    </button>
                )}
                <div className="cal-arrows">
                    <button
                        className="cal-arrow"
                        type="button"
                        onClick={() => {
                            setY(now.getFullYear());
                            setM(now.getMonth());
                            setView('day');
                            setSel(null);
                        }}
                        style={{ visibility: view === 'day' && isCurrent ? 'hidden' : 'visible' }}
                        aria-label="回到本月"
                    >
                        ↺
                    </button>
                    <button
                        className="cal-arrow"
                        type="button"
                        onClick={() => step(1)}
                        style={{ visibility: view === 'year' ? 'hidden' : 'visible' }}
                        aria-label={view === 'day' ? '下个月' : '下一年'}
                    >
                        ›
                    </button>
                </div>
            </div>

            {view === 'day' && (
                <>
                    <div className="cal-week">
                        {WEEK.map((w) => (
                            <span key={w}>{w}</span>
                        ))}
                    </div>
                    <div className="cal-grid">
                        {Array.from({ length: firstWeekday }, (_, i) => (
                            <span key={`e${i}`} className="cal-cell is-empty" />
                        ))}
                        {Array.from({ length: daysInMonth }, (_, i) => {
                            const d = i + 1;
                            const key = `${y}-${pad(m + 1)}-${pad(d)}`;
                            const list = map.get(key);
                            const count = list?.length || 0;
                            const isToday = isCurrent && d === now.getDate();
                            return (
                                <button
                                    key={key}
                                    type="button"
                                    className={[
                                        'cal-cell',
                                        count ? 'has-item' : '',
                                        isToday ? 'is-today' : '',
                                        sel === key ? 'is-sel' : '',
                                    ]
                                        .filter(Boolean)
                                        .join(' ')}
                                    onClick={() => count && setSel(sel === key ? null : key)}
                                    title={count ? `${count} 条` : undefined}
                                >
                                    {d}
                                    {count > 0 && <i className="cal-dot" aria-hidden />}
                                </button>
                            );
                        })}
                    </div>

                    <div className="cal-heat" aria-label={`${y} 年内容热力`}>
                        {Array.from({ length: 4 }, (_, week) => (
                            <div className="cal-heat-row" key={week}>
                                {Array.from({ length: 12 }, (_, month) => {
                                    const count = heat.get(`${y}-${month + 1}-${week}`) || 0;
                                    const lv = Math.min(count, 4);
                                    return (
                                        <span
                                            key={month}
                                            className={`cal-heat-cell${count ? ' has' : ''}`}
                                            style={count ? { opacity: OPACITY[lv] } : undefined}
                                            title={`${month + 1}月第${week + 1}周 · ${count} 条`}
                                            onClick={() => {
                                                setM(month);
                                                setView('day');
                                                setSel(null);
                                            }}
                                        />
                                    );
                                })}
                            </div>
                        ))}
                        <div className="cal-heat-axis">
                            {MONTHS.map((mm) => (
                                <span key={mm}>{Number(mm.replace('月', ''))}</span>
                            ))}
                        </div>
                    </div>
                </>
            )}

            {view === 'month' && (
                <div className="cal-tiles">
                    {MONTHS.map((name, i) => {
                        const has = items.some((it) => it.date.startsWith(`${y}-${pad(i + 1)}`));
                        return (
                            <button
                                key={name}
                                type="button"
                                className={`cal-tile${i === m ? ' is-on' : ''}`}
                                onClick={() => {
                                    setM(i);
                                    setView('day');
                                    setSel(null);
                                }}
                            >
                                {name}
                                {has && <i className="cal-dot" aria-hidden />}
                            </button>
                        );
                    })}
                </div>
            )}

            {view === 'year' && (
                <div className="cal-tiles">
                    {years.map((yy) => (
                        <button
                            key={yy}
                            type="button"
                            className={`cal-tile${yy === y ? ' is-on' : ''}`}
                            onClick={() => {
                                setY(yy);
                                setView('month');
                            }}
                        >
                            {yy}
                            <em>{yearCount(yy)}</em>
                        </button>
                    ))}
                </div>
            )}

            {view === 'day' && (!compact || activeKey) && (
                <div className={`cal-list${compact ? ' is-compact' : ''}`}>
                    <div className="cal-list-head">
                        <span>
                            {activeKey ? activeKey.slice(5).replace('-', ' / ') : `${m + 1}月`}
                            {activeKey === todayKey ? ' · 今天' : ''}
                        </span>
                        <span>{shown.length} 条</span>
                    </div>
                    {shown.length === 0 ? (
                        <p className="cal-empty">{activeKey ? '这天还没有内容' : '这个月还没有内容'}</p>
                    ) : (
                        shown.map((it) => (
                            <button
                                key={`${it.date}-${it.title}`}
                                type="button"
                                className="cal-item"
                                onClick={() => it.to && onOpen?.(it.to)}
                            >
                                <i className={`cal-kind is-${it.kind === '文章' ? 'post' : 'res'}`} aria-hidden />
                                <span className="cal-item-title">{it.title}</span>
                                <span className="cal-item-date">{it.date.slice(5).replace('-', '-')}</span>
                            </button>
                        ))
                    )}
                </div>
            )}
        </section>
    );
};

export default ContentCalendar;
