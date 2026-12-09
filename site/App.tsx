import React, { useState, useEffect, useCallback, Suspense, lazy } from 'react';
import 'animal-island-ui/style';
import './fonts.css';
import './site.css';
import { SITE, NAV } from './siteConfig';
import Home from './pages/Home';
import Backdrop from './pages/Backdrop';

const Designs = lazy(() => import('./pages/Designs'));
const DesignDetail = lazy(() => import('./pages/DesignDetail'));
const Motions = lazy(() => import('./pages/Motions'));
const Prompts = lazy(() => import('./pages/Prompts'));
const PromptDetail = lazy(() => import('./pages/PromptDetail'));
const Posts = lazy(() => import('./pages/Posts'));
const PostDetail = lazy(() => import('./pages/PostDetail'));
const Skills = lazy(() => import('./pages/Skills'));
const Admin = lazy(() => import('./pages/Admin'));
const About = lazy(() => import('./pages/About'));
const Timeline = lazy(() => import('./pages/Timeline'));

// ============================================
// 极简 hash 路由：GitHub Pages 是纯静态托管，
// 用 hash 可以避免刷新子页面 404
// ============================================
const useHash = () => {
    const [hash, setHash] = useState(() => window.location.hash.slice(1) || '/');

    useEffect(() => {
        const onHashChange = () => setHash(window.location.hash.slice(1) || '/');
        window.addEventListener('hashchange', onHashChange);
        return () => window.removeEventListener('hashchange', onHashChange);
    }, []);

    const navigate = useCallback((path: string) => {
        window.location.hash = path;
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }, []);

    return { hash, navigate };
};

const Loading: React.FC = () => (
    <div style={{ padding: '80px 0', textAlign: 'center', color: '#c4b89e', fontSize: 13 }}>载入中…</div>
);

const PAGE_TITLES: Record<string, string> = {
    designs: '设计系统',
    motions: '微动效',
    prompts: '提示词',
    posts: '知识库',
    shots: '作品',
    skills: '技能库',
    admin: '后台',
    timeline: '时间线',
    about: '关于',
};

const App: React.FC = () => {
    const { hash, navigate } = useHash();
    const [menu, setMenu] = useState(false);
    const segments = hash.replace(/^\/+/, '').split('/').filter(Boolean);
    const [root, param] = segments;

    const activeKey = root === '' ? '' : root;

    // 换页回到顶部，否则从长页面点进详情会像「没反应」
    useEffect(() => {
        window.scrollTo(0, 0);
    }, [hash]);

    useEffect(() => {
        const name = PAGE_TITLES[root];
        document.title = name ? `${name} · ${SITE.name}` : `${SITE.name} · 知识库 · 设计系统 · 微动效`;
    }, [root]);

    let content: React.ReactNode;
    if (!root) content = <Home navigate={navigate} />;
    else if (root === 'designs')
        content = param ? (
            <DesignDetail id={decodeURIComponent(param)} navigate={navigate} />
        ) : (
            <Designs navigate={navigate} />
        );
    else if (root === 'motions') content = <Motions />;
    else if (root === 'prompts')
        content = param ? (
            <PromptDetail id={decodeURIComponent(param)} navigate={navigate} />
        ) : (
            <Prompts navigate={navigate} />
        );
    else if (root === 'posts')
        content = param ? (
            <PostDetail slug={decodeURIComponent(param)} navigate={navigate} />
        ) : (
            <Posts navigate={navigate} />
        );
    else if (root === 'shots') content = <Designs navigate={navigate} />;
    else if (root === 'skills') content = <Skills navigate={navigate} />;
    else if (root === 'admin') content = <Admin navigate={navigate} />;
    else if (root === 'about') content = <About navigate={navigate} />;
    else if (root === 'timeline') content = <Timeline navigate={navigate} />;
    else content = <Home navigate={navigate} />;

    return (
        <>
            <Backdrop kind={root || 'home'} />
            <div className="site-shell">
                <nav className="site-nav">
                    <div className="nav-inner">
                        <a className="brand" href="#/" onClick={() => navigate('/')}>
                            <span className="brand-mark">{SITE.mark}</span>
                            {SITE.name}
                        </a>
                        <div className="nav-links">
                            {NAV.map((item) => (
                                <a
                                    key={item.key}
                                    className={`nav-link${activeKey === item.key ? ' is-active' : ''}`}
                                    href={`#/${item.key}`}
                                    onClick={(e) => {
                                        e.preventDefault();
                                        navigate(`/${item.key}`);
                                    }}
                                >
                                    {item.label}
                                </a>
                            ))}
                        </div>
                        <a className="nav-ghost" href={SITE.librarySite} target="_blank" rel="noreferrer">
                            组件库 ↗
                        </a>
                        <button
                            type="button"
                            className={`nav-burger${menu ? ' is-open' : ''}`}
                            aria-label={menu ? '收起菜单' : '打开菜单'}
                            aria-expanded={menu}
                            onClick={() => setMenu(!menu)}
                        >
                            <span />
                            <span />
                        </button>
                    </div>
                </nav>

                {menu && (
                    <div className="nav-drawer">
                        <button
                            type="button"
                            className="nav-mask"
                            aria-label="收起菜单"
                            onClick={() => setMenu(false)}
                        />
                        <div className="nav-panel" role="dialog" aria-modal="true" aria-label="导航">
                            <div className="nav-panel-head">
                                <span>{SITE.name}</span>
                                <button type="button" aria-label="收起菜单" onClick={() => setMenu(false)}>
                                    ×
                                </button>
                            </div>
                            {NAV.map((item) => (
                                <a
                                    key={item.key}
                                    className={`nav-drawer-link${activeKey === item.key ? ' is-active' : ''}`}
                                    href={`#/${item.key}`}
                                    onClick={(e) => {
                                        e.preventDefault();
                                        setMenu(false);
                                        navigate(`/${item.key}`);
                                    }}
                                >
                                    {item.label}
                                </a>
                            ))}
                            <a
                                className="nav-drawer-link is-ext"
                                href={SITE.librarySite}
                                target="_blank"
                                rel="noreferrer"
                            >
                                组件库 ↗
                            </a>
                        </div>
                    </div>
                )}

                <Suspense fallback={<Loading />}>{content}</Suspense>

                <footer className="site-foot">
                    <div className="foot-inner">
                        <span>
                            © {new Date().getFullYear()} {SITE.author} · {SITE.name}
                        </span>
                        {SITE.repo && (
                            <a className="foot-link" href={SITE.repo} target="_blank" rel="noreferrer">
                                项目地址 ↗
                            </a>
                        )}
                    </div>
                </footer>
            </div>
        </>
    );
};

export default App;
