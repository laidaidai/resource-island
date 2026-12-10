#!/usr/bin/env node
/**
 * 把 resources/library/skills/ 下的每个技能文件夹打包成同名 zip，
 * 站点上「下载」按钮拿到的就是这些包。
 *
 * 用法：node scripts/zip-skills.mjs
 * 只依赖系统自带的 zip 命令（macOS / Linux 都有）
 */
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

export function zipSkills(dir = path.join(ROOT, 'resources', 'library', 'skills')) {
    if (!fs.existsSync(dir)) return [];
    const ids = fs
        .readdirSync(dir, { withFileTypes: true })
        .filter((e) => e.isDirectory() && !e.name.startsWith('.'))
        .map((e) => e.name);

    for (const id of ids) {
        const out = path.join(dir, `${id}.zip`);
        if (fs.existsSync(out)) fs.rmSync(out);
        // 打包时保留顶层文件夹，解压出来就是一整个可放进 skills 目录的技能
        execFileSync('zip', ['-qr', out, id, '-x', '*.DS_Store'], { cwd: dir });
    }
    return ids;
}

const invokedDirectly = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invokedDirectly) {
    const ids = zipSkills();
    console.log(`\n打包技能 ${ids.length} 个：${ids.join('、')}\n`);
}
