import React from 'react';

export const Tag: React.FC<{ children: React.ReactNode; soft?: boolean }> = ({ children, soft }) => (
    <span className={`tag${soft ? ' soft' : ''}`}>{children}</span>
);

export const Swatches: React.FC<{ colors: string[] }> = ({ colors }) => (
    <span className="swatches">
        {colors.map((c) => (
            <i key={c} className="swatch-dot" style={{ background: c }} title={c} />
        ))}
    </span>
);

export const SectionHead: React.FC<{
    title: string;
    sub?: string;
    more?: string;
    onMore?: () => void;
}> = ({ title, sub, more, onMore }) => (
    <div className="section-head">
        <div>
            <h2 className="section-title">{title}</h2>
            {sub && <p className="section-sub">{sub}</p>}
        </div>
        {more && (
            <span className="more-link" onClick={onMore}>
                {more} →
            </span>
        )}
    </div>
);

export const Empty: React.FC<{ title: string; children?: React.ReactNode }> = ({ title, children }) => (
    <div className="empty">
        <b>{title}</b>
        {children}
    </div>
);

/** 资源 URL 拼接：兼容部署在子路径下的情况 */
export const asset = (p: string) => `${import.meta.env.BASE_URL}${p.replace(/^\//, '')}`;

export const nf = (n: number) => new Intl.NumberFormat('zh-CN').format(n);
