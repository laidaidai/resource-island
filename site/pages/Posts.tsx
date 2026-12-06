import React from 'react';
import { NoData, Tag } from 'animal-island-ui';
import { POSTS } from '../posts';
import { asset } from '../lib';

const Posts: React.FC<{ navigate: (p: string) => void }> = ({ navigate }) => (
    <main className="wrap page">
        <div className="page-head">
            <h1 className="page-title">文章</h1>
        </div>

        {POSTS.length === 0 ? (
            <NoData title="还没有文章" description="过几天再来看看" />
        ) : (
            <div className="post-list">
                {POSTS.map((p) => (
                    <article
                        className={`post-row${p.cover ? ' has-cover' : ''}`}
                        key={p.slug}
                        onClick={() => navigate(`/posts/${p.slug}`)}
                    >
                        <div className="post-date">
                            <b>{p.date.slice(5) || '--'}</b>
                            <span>{p.date.slice(0, 4)}</span>
                        </div>
                        <div className="post-main">
                            <h2 className="post-title">{p.title}</h2>
                            <p className="post-summary">{p.summary}</p>
                            <div className="post-meta">
                                {p.tags.map((t) => (
                                    <Tag key={t} size="small" variant="soft">
                                        #{t}
                                    </Tag>
                                ))}
                                <span className="post-min">{p.minutes} 分钟读完</span>
                            </div>
                        </div>
                        {p.cover && (
                            <span className="post-thumb">
                                <img src={asset(p.cover)} alt="" loading="lazy" />
                            </span>
                        )}
                        <span className="post-go">→</span>
                    </article>
                ))}
            </div>
        )}
    </main>
);

export default Posts;
