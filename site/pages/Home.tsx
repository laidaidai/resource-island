import React, { useState } from 'react';
import { Button, Card, Tag as UiTag, Badge, Switch, Rate, Progress, Collapse, Carousel } from 'animal-island-ui';
import { SparklesIcon, ArrowRightIcon, CopyIcon, StarIcon, FishIcon } from 'naive-icons';
import { DESIGNS, MOTIONS, PROMPTS, STATS } from '../catalog';
import { asset } from '../lib';
import { SectionHead } from '../ui';
import { DesignCard, MotionCard, PromptRow } from './parts';
import { POSTS } from '../posts';

const Home: React.FC<{ navigate: (p: string) => void }> = ({ navigate }) => {
    const [demo, setDemo] = useState(true);
    const [level, setLevel] = useState(4);

    const slides = DESIGNS.filter((d) => d.cover).slice(0, 3);

    return (
        <main className="home">
            {/* ---------------- Hero ---------------- */}
            <section className="wrap home-hero">
                <div className="home-copy">
                    <span className="eyebrow">
                        <FishIcon size={15} /> 设计岛 · 自留地
                    </span>
                    <h1 className="home-title">
                        把喜欢的设计，
                        <br />
                        养在<em>同一座岛</em>上。
                    </h1>

                    <div className="home-actions">
                        <Button size="large" icon={<SparklesIcon size={18} />} onClick={() => navigate('/designs')}>
                            逛逛设计系统
                        </Button>
                        <Button size="large" icon={<ArrowRightIcon size={16} />} onClick={() => navigate('/posts')}>
                            读点文章
                        </Button>
                    </div>

                    <div className="home-stats">
                        <div className="home-stat">
                            <b>{STATS.designs}</b>
                            <span>套设计系统</span>
                        </div>
                        <div className="home-stat">
                            <b>{STATS.screens}</b>
                            <span>张可预览屏幕</span>
                        </div>
                        <div className="home-stat">
                            <b>{STATS.motions}</b>
                            <span>个微动效</span>
                        </div>
                        <div className="home-stat">
                            <b>{STATS.prompts + POSTS.length}</b>
                            <span>条提示词与文章</span>
                        </div>
                    </div>
                </div>

                {/* 岛的视觉：三张卡浮着 */}
                <div className="home-art" aria-hidden>
                    <span className="art-blob a" />
                    <span className="art-blob b" />
                    <div className="art-card art-motion">
                        <iframe src={asset(MOTIONS[0].preview)} title="" scrolling="no" tabIndex={-1} />
                        <span className="art-tag">动效 · {MOTIONS[0].num}</span>
                    </div>
                    <div className="art-card art-cover">
                        {DESIGNS[0].cover && <img src={asset(DESIGNS[0].cover)} alt="" />}
                        <span className="art-tag">{DESIGNS[0].name}</span>
                    </div>
                    <div className="art-card art-note">
                        <span className="art-note-kind">提示词</span>
                        <b>{PROMPTS[0].title.replace(/ · .*$/, '')}</b>
                        <span className="art-note-meta">
                            {PROMPTS[0].group} · {(PROMPTS[0].bytes / 1024).toFixed(1)} KB
                        </span>
                        <span className="art-note-copy">
                            <CopyIcon size={13} /> 一键复制
                        </span>
                    </div>
                </div>
            </section>

            {/* ---------------- 组件展览 ---------------- */}
            <section className="wrap section">
                <SectionHead title="组件" />

                <div className="spec-grid">
                    <Card color="app-yellow" className="spec">
                        <div className="spec-head">
                            <b>按钮</b>
                            <span>Button</span>
                        </div>
                        <div className="spec-row">
                            <Button type="primary">主要</Button>
                            <Button>次要</Button>
                            <Button type="dashed">虚线</Button>
                            <Button type="text">文字</Button>
                        </div>
                        <div className="spec-row">
                            <Button type="primary" loading>
                                加载中
                            </Button>
                            <Button danger>删除</Button>
                            <Button disabled>禁用</Button>
                        </div>
                    </Card>

                    <Card color="app-teal" className="spec">
                        <div className="spec-head">
                            <b>标签与角标</b>
                            <span>Tag / Badge</span>
                        </div>
                        <div className="spec-row">
                            <UiTag color="app-teal">材质</UiTag>
                            <UiTag color="app-pink" variant="outlined">
                                极简
                            </UiTag>
                            <UiTag color="app-blue" variant="dashed">
                                潮流
                            </UiTag>
                            <UiTag color="brown" variant="soft">
                                新
                            </UiTag>
                        </div>
                        <div className="spec-row">
                            <Badge count={8} color="app-red" />
                            <span className="spec-hint">待办 8 条</span>
                            <Badge dot color="app-green" />
                            <span className="spec-hint">在线</span>
                        </div>
                    </Card>

                    <Card color="app-pink" className="spec">
                        <div className="spec-head">
                            <b>开关 · 评分</b>
                            <span>Switch / Rate</span>
                        </div>
                        <div className="spec-row spec-row-mid">
                            <Switch checked={demo} onChange={setDemo} checkedChildren="开" unCheckedChildren="关" />
                            <span className="spec-hint">{demo ? '动效开着' : '静止'}</span>
                        </div>
                        <div className="spec-row">
                            <Rate value={level} onChange={setLevel} />
                        </div>
                    </Card>

                    <Card color="purple" className="spec">
                        <div className="spec-head">
                            <b>进度</b>
                            <span>Progress</span>
                        </div>
                        <Progress percent={68} tone="mint" wave />
                        <Progress percent={42} tone="yellow" size="small" />
                        <Progress percent={90} tone="green" size="small" />
                    </Card>

                    <Card color="app-blue" className="spec">
                        <div className="spec-head">
                            <b>手风琴</b>
                            <span>Collapse</span>
                        </div>
                        <Collapse
                            question="第一段"
                            answer="点标题展开，再点收起。这里可以放任意内容。"
                            defaultExpanded
                        />
                        <Collapse question="第二段" answer="多段可以同时展开，互不影响。" />
                    </Card>

                    <Card color="lime-green" className="spec">
                        <div className="spec-head">
                            <b>轮播</b>
                            <span>Carousel</span>
                        </div>
                        <Carousel autoplay interval={3600} showArrows={false} loop>
                            {slides.map((d) => (
                                <div className="spec-slide" key={d.id}>
                                    <img src={asset(d.cover!)} alt={d.name} />
                                    <span>{d.name}</span>
                                </div>
                            ))}
                        </Carousel>
                    </Card>
                </div>
            </section>

            {/* ---------------- 设计系统 ---------------- */}
            <section className="wrap section">
                <SectionHead title="设计系统" more={`全部 ${STATS.designs} 套`} onMore={() => navigate('/designs')} />
                <div className="grid grid-4">
                    {DESIGNS.slice(0, 4).map((d) => (
                        <DesignCard
                            key={d.id}
                            item={d}
                            onOpen={() => navigate(`/designs/${encodeURIComponent(d.id)}`)}
                        />
                    ))}
                </div>
            </section>

            {/* ---------------- 微动效 ---------------- */}
            <section className="wrap section">
                <SectionHead title="微动效" more={`全部 ${STATS.motions} 个`} onMore={() => navigate('/motions')} />
                <div className="grid grid-3">
                    {MOTIONS.slice(0, 3).map((m) => (
                        <MotionCard key={m.id} item={m} onOpen={() => navigate('/motions')} />
                    ))}
                </div>
            </section>

            {/* ---------------- 提示词 ---------------- */}
            <section className="wrap section">
                <SectionHead title="提示词" more={`全部 ${STATS.prompts} 条`} onMore={() => navigate('/prompts')} />
                <div className="row-list">
                    {PROMPTS.slice(0, 4).map((p, i) => (
                        <PromptRow
                            key={p.id}
                            index={i}
                            item={p}
                            onOpen={() => navigate(`/prompts/${encodeURIComponent(p.id)}`)}
                        />
                    ))}
                </div>
            </section>

            {/* ---------------- 文章 ---------------- */}
            <section className="wrap section">
                <SectionHead title="最近写的" sub="" more="全部文章" onMore={() => navigate('/posts')} />
                <div className="home-posts">
                    {POSTS.slice(0, 3).map((p) => (
                        <article className="home-post" key={p.slug} onClick={() => navigate(`/posts/${p.slug}`)}>
                            <span className="home-post-date">{p.date}</span>
                            <h3>{p.title}</h3>
                            <p>{p.summary}</p>
                            <span className="home-post-more">
                                <StarIcon size={13} /> {p.minutes} 分钟
                            </span>
                        </article>
                    ))}
                </div>
            </section>
        </main>
    );
};

export default Home;
