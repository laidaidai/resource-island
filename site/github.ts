/**
 * 浏览器直传 git（方案二）：用 GitHub Contents API 把 md 提交进仓库。
 * 站点是纯静态的，没有任何后端，所以「上传」实际上是「以你自己的身份 commit」。
 */

export interface GhConfig {
    owner: string;
    repo: string;
    branch: string;
    dir: string;
}

export interface PublishInput {
    config: GhConfig;
    filename: string;
    markdown: string;
    token: string;
    message?: string;
}

export interface PublishResult {
    path: string;
    commit: string;
    htmlUrl?: string;
}

const API = 'https://api.github.com';

const toBase64 = (text: string) => {
    const bytes = new TextEncoder().encode(text);
    let bin = '';
    bytes.forEach((b) => {
        bin += String.fromCharCode(b);
    });
    return btoa(bin);
};

const jsonHeaders = (token: string) => ({
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/json',
});

/** 文件名兜底：中文标题会变成拼音是不现实的，这里只去掉路径分隔符和空白 */
export const safeFilename = (name: string) => {
    const cleaned = name
        .trim()
        .replace(/[\\/:*?"<>|#]/g, '')
        .replace(/\s+/g, '-');
    return (cleaned || 'draft') + '.md';
};

export async function publishMarkdown({
    config,
    filename,
    markdown,
    token,
    message,
}: PublishInput): Promise<PublishResult> {
    const dir = config.dir.replace(/^\/+|\/+$/g, '');
    const path = dir ? `${dir}/${filename}` : filename;
    const url = `${API}/repos/${config.owner}/${config.repo}/contents/${encodeURIComponent(path).replace(/%2F/g, '/')}`;

    // 已存在就要带 sha 才能覆盖
    let sha: string | undefined;
    const head = await fetch(`${url}?ref=${encodeURIComponent(config.branch)}`, { headers: jsonHeaders(token) });
    if (head.ok) {
        const info = (await head.json()) as { sha?: string };
        sha = info.sha;
    } else if (head.status !== 404) {
        throw new Error(head.status === 401 ? 'Token 无效或没有权限（401）' : `读不到仓库（${head.status}）`);
    }

    const res = await fetch(url, {
        method: 'PUT',
        headers: jsonHeaders(token),
        body: JSON.stringify({
            message: message || `post: ${filename}`,
            content: toBase64(markdown),
            branch: config.branch,
            ...(sha ? { sha } : {}),
        }),
    });

    if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { message?: string };
        throw new Error(body.message || `提交失败（${res.status}）`);
    }

    const data = (await res.json()) as { commit?: { sha?: string }; content?: { html_url?: string } };
    return { path, commit: data.commit?.sha || '', htmlUrl: data.content?.html_url };
}

/* ---------------- 后台：列表 / 读取 / 删除 ---------------- */

export const GH_KEY = 'xiaoyu:gh-config';

export const DEFAULT_GH: GhConfig = {
    owner: 'laidaidai',
    repo: 'resource-island',
    branch: 'main',
    dir: 'site/content/posts',
};

export const readGh = (): { config: GhConfig; token: string } => {
    try {
        const raw = localStorage.getItem(GH_KEY);
        if (raw) {
            const saved = JSON.parse(raw) as { config?: GhConfig; token?: string };
            const cfg = { ...DEFAULT_GH, ...(saved.config || {}) };
            // 资源站已从 animal-UI 拆出，旧浏览器里存过的仓库名要跟着迁过来
            if (cfg.repo === 'animal-UI') cfg.repo = 'resource-island';
            return { config: cfg, token: saved.token || '' };
        }
    } catch {
        /* 配置坏了就当没有 */
    }
    return { config: DEFAULT_GH, token: '' };
};

export const saveGh = (config: GhConfig, token: string) => {
    try {
        if (token) localStorage.setItem(GH_KEY, JSON.stringify({ config, token }));
        else localStorage.removeItem(GH_KEY);
    } catch {
        /* 存不下就算了 */
    }
};

export interface RepoFile {
    name: string;
    path: string;
    sha: string;
    size: number;
}

const contentUrl = (config: GhConfig, path: string) =>
    `${API}/repos/${config.owner}/${config.repo}/contents/${encodeURIComponent(path).replace(/%2F/g, '/')}`;

/** 列出目录里的 md（新→旧） */
export async function listMarkdown(config: GhConfig, token: string): Promise<RepoFile[]> {
    const dir = config.dir.replace(/^\/+|\/+$/g, '');
    const url = `${contentUrl(config, dir)}?ref=${encodeURIComponent(config.branch)}`;
    const res = await fetch(url, { headers: jsonHeaders(token) });
    if (res.status === 401) throw new Error('Token 无效或没有权限（401）');
    if (res.status === 404) throw new Error(`分支或目录不存在：${config.branch}/${dir}`);
    if (!res.ok) throw new Error(`读不到目录（${res.status}）`);
    const data = (await res.json()) as Array<{ name: string; path: string; sha: string; size: number; type: string }>;
    return data
        .filter((f) => f.type === 'file' && /\.md$/i.test(f.name))
        .map((f) => ({ name: f.name, path: f.path, sha: f.sha, size: f.size }))
        .sort((a, b) => b.name.localeCompare(a.name));
}

const fromBase64 = (b64: string) => {
    const bin = atob(b64.replace(/\s/g, ''));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
};

/** 读一篇原文，编辑器里改完再覆盖 */
export async function readMarkdown(config: GhConfig, path: string, token: string): Promise<string> {
    const res = await fetch(`${contentUrl(config, path)}?ref=${encodeURIComponent(config.branch)}`, {
        headers: jsonHeaders(token),
    });
    if (res.status === 401) throw new Error('Token 无效或没有权限（401）');
    if (!res.ok) throw new Error(`读不到文件（${res.status}）`);
    const data = (await res.json()) as { content?: string };
    return fromBase64(data.content || '');
}

/** 删一篇（GitHub 要求带上当前 sha，正好防误删到别人刚改过的版本） */
export async function deleteMarkdown(
    config: GhConfig,
    path: string,
    token: string,
    message?: string
): Promise<{ commit: string }> {
    const head = await fetch(`${contentUrl(config, path)}?ref=${encodeURIComponent(config.branch)}`, {
        headers: jsonHeaders(token),
    });
    if (head.status === 401) throw new Error('Token 无效或没有权限（401）');
    if (!head.ok) throw new Error(`读不到文件（${head.status}）`);
    const info = (await head.json()) as { sha: string };

    const res = await fetch(contentUrl(config, path), {
        method: 'DELETE',
        headers: jsonHeaders(token),
        body: JSON.stringify({
            message: message || `post: 删除 ${path.split('/').pop()}`,
            sha: info.sha,
            branch: config.branch,
        }),
    });
    if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { message?: string };
        throw new Error(body.message || `删除失败（${res.status}）`);
    }
    const data = (await res.json()) as { commit?: { sha?: string } };
    return { commit: data.commit?.sha || '' };
}

/* ---------------- 通用 JSON 文件读写（后台管内容用） ---------------- */

const toBase64Bytes = (data: unknown) => {
    const text = JSON.stringify(data, null, 2) + '\n';
    const bytes = new TextEncoder().encode(text);
    let bin = '';
    bytes.forEach((b) => {
        bin += String.fromCharCode(b);
    });
    return btoa(bin);
};

export async function readJson<T>(path: string, config: GhConfig, token: string): Promise<T> {
    const res = await fetch(`${contentUrl(config, path)}?ref=${encodeURIComponent(config.branch)}`, {
        headers: jsonHeaders(token),
    });
    if (res.status === 401) throw new Error('Token 无效或没有权限（401）');
    if (res.status === 404) throw new Error(`文件不存在：${path}`);
    if (!res.ok) throw new Error(`读不到 ${path}（${res.status}）`);
    const data = (await res.json()) as { content?: string };
    return JSON.parse(fromBase64(data.content || '')) as T;
}

export async function writeJson(
    path: string,
    value: unknown,
    config: GhConfig,
    token: string,
    message?: string
): Promise<{ commit: string }> {
    let sha: string | undefined;
    const head = await fetch(`${contentUrl(config, path)}?ref=${encodeURIComponent(config.branch)}`, {
        headers: jsonHeaders(token),
    });
    if (head.ok) {
        sha = ((await head.json()) as { sha?: string }).sha;
    } else if (head.status !== 404) {
        throw new Error(head.status === 401 ? 'Token 无效或没有权限（401）' : `读不到 ${path}（${head.status}）`);
    }

    const res = await fetch(contentUrl(config, path), {
        method: 'PUT',
        headers: jsonHeaders(token),
        body: JSON.stringify({
            message: message || `content: 更新 ${path.split('/').pop()}`,
            content: toBase64Bytes(value),
            branch: config.branch,
            ...(sha ? { sha } : {}),
        }),
    });
    if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { message?: string };
        throw new Error(body.message || `保存失败（${res.status}）`);
    }
    const data = (await res.json()) as { commit?: { sha?: string } };
    return { commit: data.commit?.sha || '' };
}

/** 传图片/HTML 这类二进制文件：FU 一下就是一次 commit */
export async function uploadFile(path: string, file: File, config: GhConfig, token: string): Promise<string> {
    const buf = new Uint8Array(await file.arrayBuffer());
    let bin = '';
    buf.forEach((b) => {
        bin += String.fromCharCode(b);
    });
    const content = btoa(bin);

    let sha: string | undefined;
    const head = await fetch(`${contentUrl(config, path)}?ref=${encodeURIComponent(config.branch)}`, {
        headers: jsonHeaders(token),
    });
    if (head.ok) sha = ((await head.json()) as { sha?: string }).sha;

    const res = await fetch(contentUrl(config, path), {
        method: 'PUT',
        headers: jsonHeaders(token),
        body: JSON.stringify({
            message: `asset: 上传 ${path.split('/').pop()}`,
            content,
            branch: config.branch,
            ...(sha ? { sha } : {}),
        }),
    });
    if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { message?: string };
        throw new Error(body.message || `上传失败（${res.status}）`);
    }
    return path;
}
