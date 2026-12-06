import React, { useCallback, useEffect, useRef, useState } from 'react';

/** uapis 天气接口（按访客 IP 定位，不锁城市） */
const API = 'https://uapis.cn/api/v1/misc/weather';
const CACHE_KEY = 'xy-weather';
/** 缓存只当兜底：页面放着不动时每 5 分钟自己去取一次 */
const TTL = 5 * 60 * 1000;
const REFRESH_MS = 5 * 60 * 1000;

type Forecast = {
    pop?: number;
    sunrise?: string;
    sunset?: string;
};

type Weather = {
    city?: string;
    district?: string;
    weather?: string;
    weather_icon?: string | number;
    temperature?: number;
    temp_max?: number;
    temp_min?: number;
    wind_direction?: string;
    wind_power?: string;
    humidity?: number;
    pressure?: number;
    visibility?: number;
    feels_like?: number;
    cloud?: number;
    uv?: number;
    precipitation?: number;
    aqi?: number;
    aqi_category?: string;
    aqi_level?: number;
    report_time?: string;
    forecast?: Forecast[];
};

/* ----------------------------- 图标 ----------------------------- */

const glyphs: Record<string, React.ReactNode> = {
    sunny: (
        <>
            <circle cx="12" cy="12" r="4.2" />
            <path d="M12 2.4v2.2M12 19.4v2.2M2.4 12h2.2M19.4 12h2.2M5.2 5.2l1.6 1.6M17.2 17.2l1.6 1.6M18.8 5.2l-1.6 1.6M6.8 17.2l-1.6 1.6" />
        </>
    ),
    partly: (
        <>
            <circle cx="8.6" cy="8.2" r="3.1" />
            <path d="M8.6 2.9v1.5M8.6 12v1.5M3.3 8.2h1.5M12.4 8.2h1.5M4.9 4.5l1.1 1.1M11.2 10.8l1.1 1.1M12.3 4.5l-1.1 1.1M6 10.8l-1.1 1.1" />
            <path d="M9.4 20.2h8.2a3.6 3.6 0 0 0 .5-7.2 5 5 0 0 0-9.2-.6 3.4 3.4 0 0 0 .5 7.8Z" />
        </>
    ),
    cloudy: <path d="M7.4 18.4h9.2a3.9 3.9 0 0 0 .5-7.8 5.4 5.4 0 0 0-9.9-.6 3.7 3.7 0 0 0 .2 8.4Z" />,
    rainy: (
        <>
            <path d="M7.4 15.4h9.2a3.9 3.9 0 0 0 .5-7.8 5.4 5.4 0 0 0-9.9-.6 3.7 3.7 0 0 0 .2 8.4Z" />
            <path d="M9 18.4 8.2 21M12.6 18.4l-.8 2.6M16.2 18.4l-.8 2.6" />
        </>
    ),
    snow: (
        <>
            <path d="M7.4 15.4h9.2a3.9 3.9 0 0 0 .5-7.8 5.4 5.4 0 0 0-9.9-.6 3.7 3.7 0 0 0 .2 8.4Z" />
            <path d="M9 19h.01M12.2 20.4h.01M15.4 19h.01" />
        </>
    ),
    thunder: (
        <>
            <path d="M7.4 15.4h9.2a3.9 3.9 0 0 0 .5-7.8 5.4 5.4 0 0 0-9.9-.6 3.7 3.7 0 0 0 .2 8.4Z" />
            <path d="m12.8 16.8-2.2 3.6h3l-1.6 2.6" />
        </>
    ),
};

const iconKey = (code?: string | number) => {
    const c = String(code ?? '');
    if (['202', '206', '210', '302', '304'].includes(c)) return 'thunder';
    if (['205', '208', '209', '203', '300', '305', '306', '307', '308', '309', '310', '311', '312', '313'].includes(c))
        return 'rainy';
    if (['201', '103'].includes(c)) return 'partly';
    if (['207', '400', '401', '402', '403', '404', '406', '407', '499'].includes(c)) return 'snow';
    if (['100', '150'].includes(c)) return 'sunny';
    return 'cloudy';
};

/* ----------------------------- 缓存 ----------------------------- */

const readCache = (): { d: Weather; t: number } | null => {
    try {
        const raw = localStorage.getItem(CACHE_KEY);
        if (!raw) return null;
        const box = JSON.parse(raw) as { t: number; d: Weather };
        if (Date.now() - box.t > TTL) return null;
        return { d: box.d, t: box.t };
    } catch {
        return null;
    }
};

const writeCache = (d: Weather) => {
    try {
        localStorage.setItem(CACHE_KEY, JSON.stringify({ t: Date.now(), d }));
    } catch {
        /* 隐私模式下写不了，忽略 */
    }
};

/* ----------------------------- 组件 ----------------------------- */

const num = (v: number | undefined, unit = '') => (v === undefined || v === null ? '--' : `${Math.round(v)}${unit}`);

const WeatherCard: React.FC = () => {
    const [data, setData] = useState<Weather | null>(null);
    const [status, setStatus] = useState<'loading' | 'ok' | 'err'>('loading');
    const [msg, setMsg] = useState('');
    const [more, setMore] = useState(false);
    const [at, setAt] = useState(0);
    const [pulling, setPulling] = useState(false);
    const hasData = useRef(false);

    const load = useCallback(async (force = false) => {
        setMsg('');
        if (!force) {
            const cached = readCache();
            if (cached) {
                setData(cached.d);
                setAt(cached.t);
                hasData.current = true;
                setStatus('ok');
                return;
            }
        }
        if (!hasData.current) setStatus('loading');
        setPulling(true);
        const ctl = new AbortController();
        const timer = window.setTimeout(() => ctl.abort(), 8000);
        try {
            const res = await fetch(`${API}?extended=true&forecast=true`, { signal: ctl.signal });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const json = (await res.json()) as Weather;
            setData(json);
            setAt(Date.now());
            hasData.current = true;
            setStatus('ok');
            writeCache(json);
        } catch (e) {
            const err = e as Error;
            setMsg(err.name === 'AbortError' ? '请求超时' : err.message || '取不到天气');
            // 手里有旧数就别整卡变错误页，保留上一次的数据
            setStatus(hasData.current ? 'ok' : 'err');
        } finally {
            setPulling(false);
            window.clearTimeout(timer);
        }
    }, []);

    useEffect(() => {
        void load();
        // 页面开着不动也要自己更新
        const timer = window.setInterval(() => {
            if (document.visibilityState === 'visible') void load(true);
        }, REFRESH_MS);
        // 从别的标签切回来，缓存过期就重取
        const onShow = () => {
            if (document.visibilityState !== 'visible') return;
            if (!readCache()) void load(true);
        };
        document.addEventListener('visibilitychange', onShow);
        return () => {
            window.clearInterval(timer);
            document.removeEventListener('visibilitychange', onShow);
        };
    }, [load]);

    const today = data?.forecast?.[0];
    const aqiTag =
        data?.aqi_level === 1 ? 'is-good' : data?.aqi_level === 2 ? 'is-mid' : data?.aqi_level ? 'is-bad' : '';

    return (
        <section className="wgt wgt-weather">
            <header className="wgt-head">
                <span>天气</span>
                <button
                    type="button"
                    className={`wgt-head-note wgt-refresh${pulling ? ' is-pulling' : ''}`}
                    onClick={() => void load(true)}
                    title="点一下重新取"
                    disabled={pulling}
                >
                    {pulling ? '更新中…' : at ? `更新 ${new Date(at).toTimeString().slice(0, 5)}` : ''}
                </button>
            </header>

            {status === 'ok' && !!msg && <p className="wgt-stale">{msg}，先看上次的数</p>}

            {status === 'loading' && (
                <div className="wgt-state">
                    <span className="wgt-spin" aria-hidden />
                    <span>正在看天…</span>
                </div>
            )}

            {status === 'err' && (
                <div className="wgt-state">
                    <span>{msg}</span>
                    <button className="wgt-btn" type="button" onClick={() => void load(true)}>
                        再试一次
                    </button>
                </div>
            )}

            {status === 'ok' && data && (
                <div className="wx">
                    <div className="wx-top">
                        <div className="wx-loc">
                            <svg
                                width="14"
                                height="14"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                            >
                                <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 1 1 16 0Z" />
                                <circle cx="12" cy="10" r="2.6" />
                            </svg>
                            <b>{data.city || '--'}</b>
                            {data.district && <span>{data.district}</span>}
                        </div>
                        <svg
                            className="wx-icon"
                            width="46"
                            height="46"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden
                        >
                            {glyphs[iconKey(data.weather_icon)]}
                        </svg>
                    </div>

                    <div className="wx-main">
                        <span className="wx-temp">{num(data.temperature)}</span>
                        <span className="wx-deg">°</span>
                        <span className="wx-desc">{data.weather || '--'}</span>
                    </div>

                    <div className="wx-range">
                        <span className="is-max">高温 {num(data.temp_max)}°</span>
                        <span className="wx-slash">/</span>
                        <span className="is-min">低温 {num(data.temp_min)}°</span>
                    </div>

                    <dl className="wx-grid">
                        <div>
                            <dt>风力</dt>
                            <dd>
                                {data.wind_direction || '--'} {data.wind_power || ''}
                            </dd>
                        </div>
                        <div>
                            <dt>湿度</dt>
                            <dd>{num(data.humidity, '%')}</dd>
                        </div>
                        <div>
                            <dt>空气</dt>
                            <dd>
                                {data.aqi ?? '--'}
                                {data.aqi_category && <i className={`wx-aqi ${aqiTag}`}>{data.aqi_category}</i>}
                            </dd>
                        </div>
                        <div>
                            <dt>日出 / 日落</dt>
                            <dd>
                                {today?.sunrise || '--:--'} / {today?.sunset || '--:--'}
                            </dd>
                        </div>
                    </dl>

                    {more && (
                        <dl className="wx-grid wx-more">
                            <div>
                                <dt>体感</dt>
                                <dd>{num(data.feels_like, '°')}</dd>
                            </div>
                            <div>
                                <dt>气压</dt>
                                <dd>{num(data.pressure, ' hPa')}</dd>
                            </div>
                            <div>
                                <dt>能见度</dt>
                                <dd>{num(data.visibility, ' km')}</dd>
                            </div>
                            <div>
                                <dt>云量</dt>
                                <dd>{num(data.cloud, '%')}</dd>
                            </div>
                            <div>
                                <dt>紫外线</dt>
                                <dd>{data.uv ?? '--'}</dd>
                            </div>
                            <div>
                                <dt>降水概率</dt>
                                <dd>{num(today?.pop, '%')}</dd>
                            </div>
                        </dl>
                    )}

                    <button className="wx-toggle" type="button" onClick={() => setMore((v) => !v)}>
                        {more ? '收起' : '••• 更多'}
                    </button>
                </div>
            )}
        </section>
    );
};

export default WeatherCard;
