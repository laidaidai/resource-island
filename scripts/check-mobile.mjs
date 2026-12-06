#!/usr/bin/env node
/**
 * 手机适配检查（自建，替代规范里未随附的 check.mjs）
 *
 *   npm run build
 *   npx http-server dist-site -p 4173        # 或任意静态服务器
 *   BASE=http://127.0.0.1:4173/resource-island/ node scripts/check-mobile.mjs
 *
 * 通过条件：375 / 390 / 768 三个宽度下
 *   - 无横向溢出
 *   - 无可点目标 < 44×44（允许 DEMO_ALLOW 里的组件演示内部）
 *   - 无正文/标签字号 < 12px（同上）
 *   - 无输入框字号 < 16px（iOS 聚焦不缩放）
 * 1440 只记录不判定（桌面保持原样）。有任何一项不过 → 退出码 1。
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';

const BASE = process.env.BASE || 'http://127.0.0.1:4173/';
const PORT = 9411;
const EDGE = process.env.EDGE || '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge';
const PAGES = ['', 'designs', 'designs/aurora', 'timeline', 'motions', 'prompts', 'posts', 'skills', 'about', 'admin'];
const MOBILE = [375, 390, 768];
const DESKTOP = 1440;

// 首页那块「组件演示」是有意按组件库真实尺寸展示的，不计入判定
const DEMO_ALLOW = ['.spec-grid', 'animal-card'];

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const bin = fs.existsSync(EDGE) ? EDGE : 'google-chrome';
const child = spawn(
    bin,
    [
        '--headless=new',
        `--remote-debugging-port=${PORT}`,
        '--user-data-dir=/tmp/mobile-check-profile',
        '--no-first-run',
        'about:blank',
    ],
    { stdio: 'ignore' }
);

let page;
for (let i = 0; i < 40 && !page; i++) {
    await wait(250);
    try {
        const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
        page = list.find((t) => t.type === 'page');
    } catch {
        /* 还没起来 */
    }
}
if (!page) throw new Error('浏览器没起来，检查 EDGE 路径');

const ws = new WebSocket(page.webSocketDebuggerUrl);
let seq = 0;
const pending = new Map();
ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) {
        pending.get(m.id)(m.result);
        pending.delete(m.id);
    }
};
await new Promise((r) => (ws.onopen = r));
const send = (method, params = {}) =>
    new Promise((r) => {
        const i = ++seq;
        pending.set(i, r);
        ws.send(JSON.stringify({ id: i, method, params }));
    });
const ev = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    return r?.result?.value;
};

const PROBE = `(() => {
  const W = innerWidth;
  const allow = ${JSON.stringify(DEMO_ALLOW)};
  const vis = (el) => {
    const s = getComputedStyle(el), r = el.getBoundingClientRect();
    if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity < 0.05) return false;
    return !(r.width === 0 && r.height === 0);
  };
  const name = (el) => {
    let s = el.tagName.toLowerCase();
    if (typeof el.className === 'string' && el.className.trim()) s += '.' + el.className.trim().split(/\\s+/)[0];
    return s;
  };
  const allowed = (el) => allow.some((sel) => el.closest(sel));
  const inScroller = (el) => {
    for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) {
      const s = getComputedStyle(n);
      if ((s.overflowX === 'auto' || s.overflowX === 'scroll') && n.scrollWidth > n.clientWidth + 2) return true;
    }
    return false;
  };
  const scope = 'main *, header *, footer *, nav *';

  const overflow = [...document.querySelectorAll(scope)].filter((el) => vis(el) && !inScroller(el) && el.getBoundingClientRect().right > W + 1.5);

  const taps = [...document.querySelectorAll('a[href], button, input:not([type=hidden]), select, textarea, [role=button], .cal-cell')]
    .filter((el) => vis(el) && !el.closest('.md-body') && !allowed(el))
    .filter((el) => { const r = el.getBoundingClientRect(); return r.width < 44 || r.height < 44; })
    .map((el) => { const r = el.getBoundingClientRect(); return name(el) + ' ' + Math.round(r.width) + '×' + Math.round(r.height); });

  const small = [...document.querySelectorAll(scope)]
    .filter((el) => vis(el) && !allowed(el))
    .filter((el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1))
    .filter((el) => parseFloat(getComputedStyle(el).fontSize) < 12)
    .map((el) => name(el) + ' ' + parseFloat(getComputedStyle(el).fontSize).toFixed(1) + 'px');

  const inputs = [...document.querySelectorAll('input:not([type=hidden]), textarea, select')]
    .filter(vis)
    .filter((el) => parseFloat(getComputedStyle(el).fontSize) < 16)
    .map((el) => name(el) + ' ' + parseFloat(getComputedStyle(el).fontSize).toFixed(1) + 'px');

  return {
    docW: document.documentElement.scrollWidth,
    viewW: W,
    overflow: [...new Set(overflow.map(name))].slice(0, 6),
    taps: [...new Set(taps)].slice(0, 8),
    small: [...new Set(small)].slice(0, 8),
    inputs: [...new Set(inputs)].slice(0, 8),
  };
})()`;

async function open(page, width) {
    await send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false });
    await send('Page.navigate', { url: `${BASE}?v=${Date.now()}#/${page}` });
    await wait(1800);
    await ev('window.scrollTo(0, document.body.scrollHeight); window.scrollTo(0, 0); true');
    await wait(500);
}

// 点开态：mobile-check.json 里声明的交互，点完再测
const states = fs.existsSync('mobile-check.json')
    ? JSON.parse(fs.readFileSync('mobile-check.json', 'utf8')).states
    : [];
const stateFor = (page) => states.filter((s) => (s.path || '') === page);

const rows = [];
let failed = 0;
for (const width of MOBILE) {
    for (const page of PAGES) {
        await open(page, width);
        const variants = [
            { name: '默认', steps: [] },
            ...stateFor(page).map((s) => ({ name: s.name, steps: s.steps || [] })),
        ];
        for (const v of variants) {
            if (v.steps.length) {
                await open(page, width);
                for (const step of v.steps) {
                    await ev(
                        `(() => { const el = document.querySelector(${JSON.stringify(step.click)}); if (el) el.click(); return !!el; })()`
                    );
                    await wait(450);
                }
            }
            const r = await ev(PROBE);
            const bad = r.docW > r.viewW || r.taps.length || r.small.length || r.inputs.length;
            if (bad) failed++;
            rows.push({ width, page: page || '/', state: v.name, r, ok: !bad });
        }
    }
}

// 桌面只记录
const desktop = [];
for (const page of ['', 'about', 'designs']) {
    await open(page, DESKTOP);
    desktop.push({ page: page || '/', r: await ev(PROBE) });
}

for (const row of rows) {
    const tag = row.ok ? 'PASS' : 'FAIL';
    console.log(`${tag} ${row.width} ${row.page}${row.state === '默认' ? '' : ' · ' + row.state}`);
    if (!row.ok) {
        if (row.r.docW > row.r.viewW) console.log(`     溢出 docW=${row.r.docW}`);
        for (const t of row.r.taps) console.log(`     触摸 ${t}`);
        for (const s of row.r.small) console.log(`     字号 ${s}`);
        for (const i of row.r.inputs) console.log(`     输入 ${i}`);
    }
}
console.log(`\n桌面 1440（不判定）：${desktop.map((d) => d.page + ' docW=' + d.r.docW).join(' · ')}`);
console.log(failed ? `\n${failed} 项未通过` : '\n全部通过');

ws.close();
child.kill();
process.exit(failed ? 1 : 0);
