import raw from './content/catalog.json';
import {
    DESIGNS as BASE_DESIGNS,
    DESIGN_CATEGORIES as BASE_CATEGORIES,
    MOTIONS as BASE_MOTIONS,
    SHOTS as BASE_SHOTS,
    SKILLS as BASE_SKILLS,
    STATS as BASE_STATS,
} from './libraryData';
import { PROMPT_DOCS } from './promptsContent';
import type { DesignItem, MotionItem, PromptItem, ShotItem } from './libraryData';

/**
 * 站点对外看到的目录 = 自动生成的 libraryData + 后台写下的覆盖层（site/content/catalog.json）。
 * 覆盖层的规则：
 *   - id 已存在 → 用这里的字段覆盖（只写改过的字段也行）
 *   - id 不存在 → 当作新增条目
 *   - hidden: true → 从站点里拿掉，但数据还留着
 */
type Patch<T> = Partial<T> & { id: string; hidden?: boolean };

interface CatalogFile {
    designs: Patch<DesignItem>[];
    motions: Patch<MotionItem>[];
    prompts: Patch<PromptItem>[];
    shots: Patch<ShotItem>[];
}

const catalog = raw as unknown as CatalogFile;

function merge<T extends { id: string; order?: number }>(base: T[], patches: Patch<T>[] = []): T[] {
    const byId = new Map<string, T>();
    base.forEach((item) => byId.set(item.id, { ...item }));
    patches.forEach((patch) => {
        const current = byId.get(patch.id);
        if (patch.hidden) {
            byId.delete(patch.id);
            return;
        }
        byId.set(patch.id, { ...(current ?? ({} as T)), ...patch } as T);
    });
    return [...byId.values()].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

export const DESIGNS = merge(BASE_DESIGNS, catalog.designs);
export const MOTIONS = merge(BASE_MOTIONS, catalog.motions);
export const PROMPTS = PROMPT_DOCS;
export const SHOTS = merge(BASE_SHOTS, catalog.shots);
export const SKILLS = BASE_SKILLS;
export type { SkillItem } from './libraryData';

export const DESIGN_CATEGORIES = [...new Set([...BASE_CATEGORIES, ...DESIGNS.map((d) => d.category)])];
export const PROMPT_GROUPS = [...new Set(PROMPTS.map((p) => p.group))];

export const STATS = {
    ...BASE_STATS,
    designs: DESIGNS.length,
    motions: MOTIONS.length,
    prompts: PROMPTS.length,
    shots: SHOTS.length,
    screens: DESIGNS.reduce((sum, d) => sum + (d.screens || 0), 0),
};

export type { DesignItem, MotionItem, PromptItem, ShotItem };
