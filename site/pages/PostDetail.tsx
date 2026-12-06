import React from 'react';
import { POSTS, getPost, renderPost } from '../posts';

const PostDetail: React.FC<{ slug: string; navigate: (p: string) => void }> = ({ slug, navigate }) => {
    const post = getPost(slug);

    if (!post) {
        return (
            <main className="wrap page">
                <div className="empty">
                    <b>没有这篇</b>
                    <a onClick={() => navigate('/posts')} style={{ cursor: 'pointer', color: '#12a99c' }}>
                        回到文章列表
                    </a>
                </div>
            </main>
        );
    }

    const i = POSTS.findIndex((p) => p.slug === slug);
    const newer = i > 0 ? POSTS[i - 1] : null;
    const older = i >= 0 && i < POSTS.length - 1 ? POSTS[i + 1] : null;

    return (
        <main className="wrap page post-page">
            <span className="crumb" onClick={() => navigate('/posts')}>
                ← 文章
            </span>

            <header className="post-header">
                <h1 className="post-h1">{post.title}</h1>
                <div className="post-meta">
                    <span className="post-date-text">{post.date}</span>
                    <span className="post-min">{post.minutes} 分钟读完</span>
                    {post.tags.map((t) => (
                        <span className="post-tag" key={t}>
                            #{t}
                        </span>
                    ))}
                </div>
                {post.summary && <p className="post-lead">{post.summary}</p>}
            </header>

            <article className="md-body post-body" dangerouslySetInnerHTML={{ __html: renderPost(post.body) }} />

            <nav className="post-nav">
                {newer ? (
                    <button className="post-nav-item" onClick={() => navigate(`/posts/${newer.slug}`)}>
                        <span>← 更新的一篇</span>
                        <b>{newer.title}</b>
                    </button>
                ) : (
                    <span />
                )}
                {older && (
                    <button className="post-nav-item is-right" onClick={() => navigate(`/posts/${older.slug}`)}>
                        <span>更早的一篇 →</span>
                        <b>{older.title}</b>
                    </button>
                )}
            </nav>
        </main>
    );
};

export default PostDetail;
