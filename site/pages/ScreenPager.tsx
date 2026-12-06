import React, { useCallback, useEffect, useRef, useState } from 'react';

/**
 * 多屏预览：像原资源包的「全部屏幕」一样，一屏一屏横向摆开，
 * 只允许左右移动（滚轮纵向也会被转成横向），没有上下滚动。
 */
const PHONE_W = 410;
const PHONE_H = 864;
const BEZEL = 10;

const ScreenPager: React.FC<{ base: string; files: string[]; title: string }> = ({ base, files, title }) => {
    const trackRef = useRef<HTMLDivElement>(null);
    const [k, setK] = useState(0.72);
    const [active, setActive] = useState(0);

    // 按容器宽度与窗口高度算缩放，保证整屏完整、不用上下滚
    useEffect(() => {
        const calc = () => {
            const w = trackRef.current?.clientWidth ?? window.innerWidth;
            const byWidth = (w - 40) / (PHONE_W + BEZEL * 2 + 26);
            // 留出页头与信息区，让整台手机刚好在可视区里，不用上下滚
            const byHeight = (window.innerHeight - 480) / (PHONE_H + BEZEL * 2);
            setK(Math.max(0.5, Math.min(0.86, Math.min(byWidth, byHeight))));
        };
        calc();
        window.addEventListener('resize', calc);
        return () => window.removeEventListener('resize', calc);
    }, []);

    const goTo = useCallback((i: number) => {
        const el = trackRef.current;
        if (!el) return;
        const child = el.children[i] as HTMLElement | undefined;
        if (!child) return;
        el.scrollTo({ left: child.offsetLeft - (el.clientWidth - child.offsetWidth) / 2, behavior: 'smooth' });
    }, []);

    // 滚轮：纵向也走横向，杜绝上下窜
    useEffect(() => {
        const el = trackRef.current;
        if (!el) return;
        const onWheel = (e: WheelEvent) => {
            const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
            if (!d) return;
            e.preventDefault();
            el.scrollLeft += d;
        };
        el.addEventListener('wheel', onWheel, { passive: false });
        return () => el.removeEventListener('wheel', onWheel);
    }, []);

    // 鼠标按住左右拖
    useEffect(() => {
        const el = trackRef.current;
        if (!el) return;
        let down = false;
        let startX = 0;
        let startLeft = 0;
        let moved = 0;
        const onDown = (e: PointerEvent) => {
            if (e.pointerType !== 'mouse' || e.button !== 0) return;
            down = true;
            moved = 0;
            startX = e.clientX;
            startLeft = el.scrollLeft;
            el.classList.add('is-drag');
        };
        const onMove = (e: PointerEvent) => {
            if (!down) return;
            const dx = e.clientX - startX;
            moved += Math.abs(dx);
            el.scrollLeft = startLeft - dx;
            if (moved > 8) e.preventDefault();
        };
        const onUp = () => {
            down = false;
            el.classList.remove('is-drag');
        };
        el.addEventListener('pointerdown', onDown);
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        return () => {
            el.removeEventListener('pointerdown', onDown);
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onUp);
        };
    }, []);

    useEffect(() => {
        const el = trackRef.current;
        if (!el) return;
        const first = el.children[0] as HTMLElement | undefined;
        if (first) el.scrollTo({ left: first.offsetLeft - (el.clientWidth - first.offsetWidth) / 2 });
    }, [k]);

    useEffect(() => {
        const el = trackRef.current;
        if (!el) return;
        const onScroll = () => {
            const center = el.scrollLeft + el.clientWidth / 2;
            let best = 0;
            let bestD = Infinity;
            Array.from(el.children).forEach((c, i) => {
                const node = c as HTMLElement;
                const mid = node.offsetLeft + node.offsetWidth / 2;
                const d = Math.abs(mid - center);
                if (d < bestD) {
                    bestD = d;
                    best = i;
                }
            });
            setActive(best);
        };
        el.addEventListener('scroll', onScroll, { passive: true });
        return () => el.removeEventListener('scroll', onScroll);
    }, []);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.target && /input|textarea/i.test((e.target as HTMLElement).tagName)) return;
            if (e.key === 'ArrowRight') {
                e.preventDefault();
                goTo(Math.min(files.length - 1, active + 1));
            }
            if (e.key === 'ArrowLeft') {
                e.preventDefault();
                goTo(Math.max(0, active - 1));
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [active, files.length, goTo]);

    const boxW = (PHONE_W + BEZEL * 2) * k;
    const boxH = (PHONE_H + BEZEL * 2) * k;

    return (
        <section className="pager-shell">
            <div className="pager-bar">
                <span className="pager-count">
                    <b>{String(active + 1).padStart(2, '0')}</b>
                    <i>/ {String(files.length).padStart(2, '0')}</i>
                </span>
                <span className="pager-name">{files[active]?.replace(/\.html$/, '')}</span>
                <div className="pager-nav">
                    <button onClick={() => goTo(Math.max(0, active - 1))} disabled={active === 0} aria-label="上一屏">
                        ←
                    </button>
                    <button
                        onClick={() => goTo(Math.min(files.length - 1, active + 1))}
                        disabled={active === files.length - 1}
                        aria-label="下一屏"
                    >
                        →
                    </button>
                </div>
            </div>

            <div className="pager-track" ref={trackRef}>
                {files.map((f, i) => (
                    <div className="pager-item" key={f} style={{ width: boxW + 26, height: boxH }}>
                        <div className="phone" style={{ transform: `scale(${k})` }}>
                            <iframe
                                src={`${base}${encodeURIComponent(f)}?embed=1`}
                                title={`${title} ${f}`}
                                scrolling="no"
                                loading={i < 2 ? 'eager' : 'lazy'}
                            />
                        </div>
                    </div>
                ))}
            </div>

            <div className="pager-dots">
                {files.map((f, i) => (
                    <button
                        key={f}
                        className={i === active ? 'on' : ''}
                        onClick={() => goTo(i)}
                        aria-label={`第 ${i + 1} 屏`}
                    />
                ))}
            </div>
        </section>
    );
};

export default ScreenPager;
