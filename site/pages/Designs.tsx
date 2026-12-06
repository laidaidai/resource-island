import React, { useMemo, useState } from 'react';
import { Button, Input, NoData, Tag } from 'animal-island-ui';
import { SearchIcon } from 'naive-icons';
import { asset } from '../lib';
import { DESIGNS, DESIGN_CATEGORIES, SHOTS } from '../catalog';
import { DesignCard, ShotCard } from './parts';
import UiStage, { toStageItem } from './UiStage';

const Designs: React.FC<{ navigate: (p: string) => void }> = ({ navigate }) => {
    const [cat, setCat] = useState('全部');
    const [q, setQ] = useState('');
    const [active, setActive] = useState(0);
    const [zoom, setZoom] = useState<string | null>(null);

    const stageItems = useMemo(() => DESIGNS.map(toStageItem), []);
    const current = stageItems[active] ?? stageItems[0];

    const list = useMemo(() => {
        const key = q.trim().toLowerCase();
        return DESIGNS.filter((d) => {
            if (cat !== '全部' && d.category !== cat) return false;
            if (!key) return true;
            return `${d.name}${d.en}${d.scene}${d.summary}${d.category}`.toLowerCase().includes(key);
        });
    }, [cat, q]);

    return (
        <main className="wrap page">
            <div className="page-head">
                <h1 className="page-title">设计系统</h1>
            </div>

            <section className="stage-section">
                <UiStage
                    items={stageItems}
                    index={active}
                    onIndexChange={setActive}
                    onOpen={(it) => navigate(`/designs/${encodeURIComponent(it.id)}`)}
                />

                {current && (
                    <div className="stage-detail">
                        <div
                            className="stage-detail-main is-link"
                            onClick={() => navigate(`/designs/${encodeURIComponent(current.id)}`)}
                        >
                            <div className="stage-detail-meta">
                                <Tag size="small" color="brown" variant="outlined">
                                    {current.category}
                                </Tag>
                                <Tag size="small" variant="soft">
                                    {current.screens} 屏
                                </Tag>
                            </div>
                            <h3 className="stage-detail-title">
                                {current.name}
                                <small>{current.en}</small>
                            </h3>
                        </div>
                    </div>
                )}
            </section>

            {/* ---------- 列表 ---------- */}
            <section className="designs-list">
                <div className="list-head">
                    <h2 className="section-title">全部 {DESIGNS.length} 套</h2>
                    <div className="filter-search">
                        <Input
                            size="small"
                            allowClear
                            prefix={<SearchIcon size={15} />}
                            value={q}
                            onChange={(e) => setQ(e.target.value)}
                            onClear={() => setQ('')}
                            placeholder="搜风格、场景"
                            aria-label="搜索设计系统"
                        />
                    </div>
                </div>

                <div className="filter-tags">
                    <Tag
                        size="small"
                        color="brown"
                        variant={cat === '全部' ? 'solid' : 'outlined'}
                        onClick={() => setCat('全部')}
                    >
                        全部
                    </Tag>
                    {DESIGN_CATEGORIES.map((c) => (
                        <Tag
                            key={c}
                            size="small"
                            color="brown"
                            variant={cat === c ? 'solid' : 'outlined'}
                            onClick={() => setCat(c)}
                        >
                            {c}
                        </Tag>
                    ))}
                </div>

                {list.length === 0 ? (
                    <NoData
                        variant="search"
                        title="没有匹配的风格"
                        description="换个词，或者点「全部」看看"
                        extra={
                            <Button
                                size="small"
                                onClick={() => {
                                    setQ('');
                                    setCat('全部');
                                }}
                            >
                                重置筛选
                            </Button>
                        }
                    />
                ) : (
                    <div className="grid grid-4">
                        {list.map((d) => (
                            <DesignCard
                                key={d.id}
                                item={d}
                                onOpen={() => navigate(`/designs/${encodeURIComponent(d.id)}`)}
                            />
                        ))}
                    </div>
                )}
            </section>

            {/* ---------- 作品图集（原来独立的「作品」页并进来了） ---------- */}
            <section className="designs-shots" id="shots">
                <div className="list-head">
                    <h2 className="section-title">作品图集 {SHOTS.length} 张</h2>
                </div>
                <div className="masonry">
                    {SHOTS.map((shot) => (
                        <ShotCard key={shot.id} item={shot} onOpen={() => setZoom(asset(shot.src))} />
                    ))}
                </div>
            </section>

            <div className="src-line">
                <span>来源</span>
                <a href="https://screenbench.dev/#top" target="_blank" rel="noreferrer">
                    screenbench.dev ↗
                </a>
            </div>

            {zoom && (
                <div className="lightbox" onClick={() => setZoom(null)}>
                    <img src={zoom} alt="" />
                </div>
            )}
        </main>
    );
};

export default Designs;
