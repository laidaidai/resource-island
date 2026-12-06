import React from 'react';
import type { DesignItem, MotionItem, PromptItem, ShotItem } from '../libraryData';
import { Tag, Swatches, asset } from '../ui';

export const DesignCard: React.FC<{ item: DesignItem; onOpen: () => void }> = ({ item, onOpen }) => (
    <article className="card" onClick={onOpen}>
        <div className="card-media">
            {item.cover ? (
                <img src={asset(item.cover)} alt={`${item.name} 封面`} loading="lazy" />
            ) : (
                <div
                    style={{
                        width: '100%',
                        height: '100%',
                        display: 'grid',
                        placeItems: 'center',
                        color: '#c4b89e',
                        fontSize: 13,
                    }}
                >
                    暂无封面
                </div>
            )}
        </div>
        <div className="card-body">
            <div className="card-title">
                {item.name}
                <small>{item.en}</small>
            </div>
            <div className="card-desc">{item.summary}</div>
            <div className="card-foot">
                <Tag>{item.category}</Tag>
                <Tag soft>{item.screens} 屏</Tag>
                <Swatches colors={item.swatch} />
            </div>
        </div>
    </article>
);

export const MotionCard: React.FC<{ item: MotionItem; onOpen: () => void }> = ({ item, onOpen }) => (
    <article className="card" onClick={onOpen}>
        <iframe className="motion-frame" src={asset(item.preview)} title={item.name} loading="lazy" />
        <div className="card-body">
            <div className="card-title">
                {item.name}
                <small>{item.en}</small>
            </div>
            <div className="card-desc">{item.desc}</div>
            <div className="card-foot">
                <Tag>{item.category}</Tag>
                <span className="card-num">{item.num}</span>
            </div>
        </div>
    </article>
);

export const PromptRow: React.FC<{ item: PromptItem; index: number; onOpen: () => void }> = ({
    item,
    index,
    onOpen,
}) => (
    <div className="row-item" onClick={onOpen}>
        <span className="idx">{String(index + 1).padStart(2, '0')}</span>
        <div className="main">
            <div className="t">{item.title}</div>
            <div className="d">{item.excerpt || '—'}</div>
        </div>
        <span className="go">→</span>
    </div>
);

export const ShotCard: React.FC<{ item: ShotItem; onOpen: () => void }> = ({ item, onOpen }) => (
    <figure className="shot" onClick={onOpen} style={{ margin: 0 }}>
        <img src={asset(item.src)} alt={item.name} loading="lazy" />
        <figcaption className="shot-cap">
            <span>{item.name}</span>
            <small>{item.en}</small>
        </figcaption>
    </figure>
);
