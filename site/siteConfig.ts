/**
 * 站点基础信息 —— 想改名字/简介/链接，只改这里
 */
export const SITE = {
    name: '小鱼的知识库',
    mark: '知',
    tagline: '知识库 · 设计系统 · 微动效 · 提示词',
    description: '我的个人网站：整理的知识库、收集的设计资源与提示词，翻一翻就能用。',
    author: '小鱼',
    repo: '',
    librarySite: 'https://laidaidai.github.io/animal-UI/',
    upstream: 'https://guokaigdg.github.io/animal-island-ui/',
    upstreamRepo: 'https://github.com/guokaigdg/animal-island-ui',
};

export const NAV = [
    { key: '', label: '首页' },
    { key: 'posts', label: '知识库' },
    { key: 'designs', label: '设计系统' },
    { key: 'motions', label: '微动效' },
    { key: 'prompts', label: '提示词' },
    { key: 'skills', label: '技能库' },
    { key: 'timeline', label: '时间线' },
    { key: 'about', label: '关于' },
];

/**
 * 提示词的效果说明 —— 资源里的 md 只写「怎么用」，
 * 这里补一句「它到底能做出什么」，配上实际产出的图 / 网页。
 */
export const PROMPT_NOTES: Record<string, { kind: string; blurb: string }> = {
    '涂鸦风格-涂鸦风格提示词': {
        kind: '图片产出',
        blurb: '一条母提示词 + 8 张实拍样例：白底、粗马克笔、人物速写，换主体不换手感。',
    },
    '网页-PPT-可编辑网页-PPT': {
        kind: '网页产出',
        blurb: '把大纲交给它，产出能翻页的网页 PPT；下面这张新粗野主义就是跑出来的样子。',
    },
    舞台卡片轮播: {
        kind: '交互拆解',
        blurb: 'ScreenBench 首屏的 3D 扇形轮播与单卡角度调节，连缓动参数一起拆开。',
    },
    REA网页逆向拆解提示词: {
        kind: '拆解模板',
        blurb: '十个维度把任意网页拆成结构、样式、动效、数据，方便照着复刻。',
    },
    仪表盘风格: {
        kind: '视觉规格',
        blurb: '暗色玻璃 + 指标先行的后台规格，连光斑 rgba 都写死了。',
    },
    响应式布局: { kind: '工程规范', blurb: '移动端适配的检查清单，配了可直接跑的检查脚本。' },
    图表: { kind: '选型指南', blurb: '什么数据配什么图，连同配色和交互一起给了。' },
    项目测试提示词: { kind: '工程流程', blurb: '把 AI 当 QA：真实跑一遍，产出可复现的缺陷清单。' },
    硬盘规矩: {
        kind: '工程流程',
        blurb: '先量后删：查清硬盘被谁占了、交一张单子等你点头，再把「别堆垃圾」的规矩写进规则文件。',
    },
    统一体检: {
        kind: '视觉规格',
        blurb: '上线前按真实渲染量全站圆角、颜色、字号、间距与控件高度，默认只量不改，定了基准再收成共用档位。',
    },
};

export const PROMPT_GROUP_NOTES: Record<string, string> = {
    根目录: '常用的拆解、规格与流程模板，贴进去就能用。',
    涂鸦风格: '一套画风母提示词，附带 8 张真实产出的样例。',
    '网页 PPT': '把内容做成可翻页网页的完整工作流，附一个成品演示。',
};

/** 少数提示词的 md 标题太短（比如「HTML编辑」），这里换成更说明问题的名字 */
export const PROMPT_TITLES: Record<string, string> = {
    '网页-PPT-可编辑网页-PPT': '可编辑网页 PPT · 工作流',
    网页前端逆向拆解提示词: '网页逆向拆解 · 10 维度提示词',
};

/** 技能库的人工补充说明：md 里是给 Agent 看的，这里写给来逛的人 */
export const SKILL_NOTES: Record<string, { name?: string; blurb: string }> = {
    'animal-island-ui-style': {
        name: '动物岛 UI 风格',
        blurb: '奶油底、青绿主色、50px 胶囊按钮、3D 按压感，43 个 React 组件。',
    },
    'agents-md': {
        name: 'AGENTS.md 生成器',
        blurb: '按项目实情生成或补全 AGENTS.md：自带中英基线、事实发现、歧义先问，保留原文不擅自删改。',
    },
    'theme-ui-spec': {
        name: '主题与 UI 规范',
        blurb: '管理主题注册表与设计 Token，导出 CSS 变量，约束渐进式披露布局与交互标准。',
    },
};
