import React, { useEffect, useRef, useState } from 'react';
import { Button } from 'animal-island-ui';
import { asset } from '../lib';
import type { DesignItem } from '../libraryData';

/**
 * 设计系统舞台：把真实小程序界面摆成 3D 扇形。
 * 卡片就是界面本身（没有白卡、没有描边），中间那张才挂载 iframe，其余用封面兜底。
 */

export interface StageItem {
    id: string;
    name: string;
    en: string;
    category: string;
    screens: number;
    cover: string | null;
    src: string | null;
}

export const toStageItem = (d: DesignItem): StageItem => ({
    id: d.id,
    name: d.name,
    en: d.en,
    category: d.category,
    screens: d.screens,
    cover: d.cover,
    src:
        d.screenFiles?.length && d.preview
            ? `${asset(d.preview.replace(/all\.html$/, ''))}${encodeURIComponent(d.screenFiles[0])}?embed=1`
            : null,
});

const UiStage: React.FC<{
    items: StageItem[];
    index: number;
    onIndexChange: (i: number) => void;
    onOpen: (item: StageItem) => void;
}> = ({ items, index, onIndexChange, onOpen }) => {
    const viewportRef = useRef<HTMLDivElement>(null);
    const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
    const scroll = useRef(index);
    const target = useRef(index);
    const idle = useRef(0);
    const drag = useRef({ down: false, x: 0, moved: 0, start: 0 });
    const hovering = useRef(false);
    const reported = useRef(index);
    const changeRef = useRef(onIndexChange);
    changeRef.current = onIndexChange;
    const [loaded, setLoaded] = useState<Record<string, boolean>>({});

    useEffect(() => {
        target.current = index;
    }, [index]);

    useEffect(() => {
        let raf = 0;
        const N = items.length;
        if (!N) return;
        const wrap = (v: number) => {
            const d = ((v % N) + N) % N;
            return d > N / 2 ? d - N : d;
        };

        const loop = () => {
            idle.current += 0.008;
            if (!drag.current.down && !hovering.current) target.current += 0.0014;
            scroll.current += (target.current - scroll.current) * 0.09;

            const mobile = (viewportRef.current?.clientWidth ?? 900) < 700;
            const spacing = mobile ? 152 : 236;

            cardRefs.current.forEach((el, i) => {
                if (!el) return;
                const diff = wrap(i - scroll.current);
                const absD = Math.abs(diff);
                const x = diff * spacing;
                const y = (mobile ? 10 : 18) + absD * 6;
                const z = -Math.pow(absD, 1.55) * 100 + 40;
                const ry = -diff * 11 + Math.sin(idle.current + i * 0.7) * 2.6;
                el.style.transform = `translate3d(${x}px, ${y}px, ${z}px) rotateY(${ry}deg)`;
                el.style.opacity = String(absD > 3.6 ? 0 : Math.max(0.4, 1 - absD * 0.15));
                el.style.zIndex = String(Math.round(100 - absD * 10));
                el.style.pointerEvents = absD > 3.4 ? 'none' : 'auto';
            });

            const next = ((Math.round(scroll.current) % N) + N) % N;
            if (next !== reported.current) {
                reported.current = next;
                changeRef.current(next);
            }
            raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);
        return () => cancelAnimationFrame(raf);
    }, [items.length]);

    useEffect(() => {
        const el = viewportRef.current;
        if (!el) return;
        const onDown = (e: PointerEvent) => {
            if (e.pointerType === 'mouse' && e.button !== 0) return;
            drag.current = { down: true, x: e.clientX, moved: 0, start: target.current };
            el.classList.add('is-drag');
        };
        const onMove = (e: PointerEvent) => {
            if (!drag.current.down) return;
            const dx = e.clientX - drag.current.x;
            drag.current.moved = Math.abs(dx);
            target.current = drag.current.start - dx / 250;
        };
        const onUp = () => {
            drag.current.down = false;
            el.classList.remove('is-drag');
            target.current = Math.round(target.current);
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

    const step = (d: number) => {
        target.current = Math.round(target.current) + d;
    };

    return (
        <div className="uistage-wrap">
            <div
                className="uistage"
                ref={viewportRef}
                tabIndex={0}
                role="group"
                aria-label="设计系统界面轮播"
                onPointerEnter={() => (hovering.current = true)}
                onPointerLeave={() => (hovering.current = false)}
                onWheel={(e) => {
                    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) target.current += e.deltaX * 0.0038;
                }}
                onKeyDown={(e) => {
                    if (e.key === 'ArrowRight') {
                        e.preventDefault();
                        step(1);
                    }
                    if (e.key === 'ArrowLeft') {
                        e.preventDefault();
                        step(-1);
                    }
                }}
            >
                <div className="uistage-floor" aria-hidden />
                <div className="uistage-world">
                    {items.map((it, i) => {
                        const diff = Math.abs(i - index);
                        const live = diff <= 2 && it.src;
                        return (
                            <div
                                key={it.id}
                                ref={(node) => {
                                    cardRefs.current[i] = node;
                                }}
                                className={`ui-card${diff === 0 ? ' is-center' : ''}`}
                                onClick={() => {
                                    if (drag.current.moved > 8) return;
                                    if (Math.abs(i - Math.round(target.current)) < 0.5) onOpen(it);
                                    else target.current = i;
                                }}
                            >
                                {it.cover && <img src={asset(it.cover)} alt={it.name} loading="lazy" />}
                                {live && (
                                    <iframe
                                        className={loaded[it.id] ? 'is-on' : ''}
                                        src={it.src!}
                                        title={it.name}
                                        scrolling="no"
                                        tabIndex={-1}
                                        onLoad={() => setLoaded((v) => ({ ...v, [it.id]: true }))}
                                    />
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>

            <div className="uistage-bar">
                <div className="stage-nav">
                    <Button size="small" onClick={() => step(-1)} aria-label="上一套">
                        ←
                    </Button>
                    <Button size="small" onClick={() => step(1)} aria-label="下一套">
                        →
                    </Button>
                </div>
                <span className="stage-counter">
                    <b>{String(index + 1).padStart(2, '0')}</b>
                    <i>/ {String(items.length).padStart(2, '0')}</i>
                </span>
            </div>
        </div>
    );
};

export default UiStage;
