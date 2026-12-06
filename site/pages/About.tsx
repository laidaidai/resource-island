import React from 'react';
import { marked } from 'marked';
import { Tag } from 'animal-island-ui';
import { ABOUT } from '../about';
import { DESIGNS, MOTIONS, PROMPTS } from '../catalog';
import { POSTS } from '../posts';
import { TIMELINE } from '../timeline';
import ContentCalendar from '../widgets/ContentCalendar';
import WeatherCard from '../widgets/WeatherCard';
import { asset, fixMdAssetUrls } from '../lib';

const html = fixMdAssetUrls(marked.parse(ABOUT.body.trim(), { async: false }) as string);

const stats = [
    { n: DESIGNS.length, label: '套设计系统' },
    { n: PROMPTS.length + POSTS.length, label: '条内容' },
    { n: MOTIONS.length, label: '个微动效' },
];

const About: React.FC<{ navigate: (p: string) => void }> = ({ navigate }) => {
    return (
        <main className="wrap page me-page">
            <div className="me">
                <aside className="me-side">
                    <div className="me-card">
                        {ABOUT.avatar ? (
                            <img className="me-avatar" src={asset(ABOUT.avatar)} alt={ABOUT.name} />
                        ) : (
                            <span className="me-avatar is-fallback">{ABOUT.name.slice(0, 1)}</span>
                        )}
                        <h1 className="me-name">{ABOUT.name}</h1>
                        {ABOUT.tagline && <p className="me-tagline">{ABOUT.tagline}</p>}
                        {ABOUT.location && (
                            <p className="me-loc">
                                <svg
                                    width="13"
                                    height="13"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                >
                                    <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 1 1 16 0Z" />
                                    <circle cx="12" cy="10" r="2.6" />
                                </svg>
                                {ABOUT.location}
                            </p>
                        )}

                        {ABOUT.links.length > 0 && (
                            <div className="me-links">
                                {ABOUT.links.map((l) => (
                                    <a key={l.href} href={l.href} target="_blank" rel="noreferrer">
                                        {l.label} ↗
                                    </a>
                                ))}
                            </div>
                        )}

                        <div className="me-stats">
                            {stats.map((s) => (
                                <div key={s.label}>
                                    <b>{s.n}</b>
                                    <span>{s.label}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <ContentCalendar items={TIMELINE} onOpen={navigate} compact />
                    <WeatherCard />
                </aside>

                <article className="me-main">
                    <div className="me-main-head">
                        <span className="eyebrow eyebrow-teal">关于这座岛</span>
                        <Tag size="small" variant="soft">
                            写在 2026 年
                        </Tag>
                    </div>
                    <div className="me-body md-body" dangerouslySetInnerHTML={{ __html: html }} />
                </article>
            </div>
        </main>
    );
};

export default About;
