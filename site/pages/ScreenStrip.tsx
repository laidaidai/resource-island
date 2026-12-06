import React, { useEffect, useRef } from 'react';
import { asset } from '../lib';

/**
 * 全部屏幕：一条只能左右滚的横排，默认一屏放四张。
 * 每张是一条 390×844 的 iframe，按容器宽度等比缩放，纵向永不出现滚动条。
 * 屏幕本身可点、可滑，能直接在站内操作原型。
 */
const ScreenStrip: React.FC<{ base: string; files: string[]; title: string }> = ({ base, files, title }) => {
    const stripRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const strip = stripRef.current;
        const first = strip?.querySelector<HTMLElement>('.strip-item');
        if (!strip || !first) return;
        const setScale = () => {
            const w = first.getBoundingClientRect().width;
            if (w > 0) strip.style.setProperty('--s', String(w / 390));
        };
        setScale();
        const ro = new ResizeObserver(setScale);
        ro.observe(first);
        return () => ro.disconnect();
    }, [files.length]);

    const page = (dir: number) => {
        const el = stripRef.current;
        if (!el) return;
        el.scrollBy({ left: dir * el.clientWidth * 0.92, behavior: 'smooth' });
    };

    return (
        <div className="strip-wrap">
            <div className="strip-head">
                <span>全部 {files.length} 屏</span>
                <div className="strip-nav">
                    <button type="button" onClick={() => page(-1)} aria-label="上一组">
                        ←
                    </button>
                    <button type="button" onClick={() => page(1)} aria-label="下一组">
                        →
                    </button>
                </div>
            </div>
            <div className="strip" ref={stripRef} role="group" aria-label={`${title} 全部屏幕`}>
                {files.map((file, i) => (
                    <figure className="strip-item" key={file}>
                        <div className="strip-frame">
                            <iframe
                                src={`${asset(base)}${encodeURIComponent(file)}?embed=1`}
                                title={`${title} 第 ${i + 1} 屏`}
                                loading="lazy"
                            />
                        </div>
                        <figcaption>
                            {String(i + 1).padStart(2, '0')} <span>{file.replace(/\.html$/, '')}</span>
                        </figcaption>
                    </figure>
                ))}
            </div>
        </div>
    );
};

export default ScreenStrip;
