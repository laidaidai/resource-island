#!/usr/bin/env python3
"""agents-md 结构检查。用法：python3 evals/check.py（仅标准库，改动 skill 后先跑）。"""
import json, re, sys
from pathlib import Path

root = Path(__file__).resolve().parent.parent
fails = []
def check(name, ok):
    print(('PASS  ' if ok else 'FAIL  ') + name)
    if not ok: fails.append(name)

skill = (root / 'SKILL.md').read_text(encoding='utf-8')
fm = re.match(r'^---\n(.*?)\n---', skill, re.S)
fm = fm.group(1) if fm else ''
name = re.search(r'^name:\s*(\S+)', fm, re.M)
check('frontmatter name == 目录名', bool(name) and name.group(1) == root.name)
check('SKILL.md 路由指向全部 references',
      all(f'references/{r}.md' in skill for r in ('discovery', 'interview', 'writing', 'ux-delivery', 'coding-guidelines', 'gotchas')))
check('SKILL.md 无旧正文残留', '渲染生成全新项目' not in skill and '条目治理（写坑时强制执行）' not in skill)

zh = (root / 'assets/AGENTS.template.zh-CN.md').read_text(encoding='utf-8')
en = (root / 'assets/AGENTS.template.en.md').read_text(encoding='utf-8')
check('中文基线精简四节且 ≤42 行（防废话膨胀）',
      all(k in zh for k in ('## 项目入口', '## 工作原则', '## 安全边界', '## 验证与维护')) and len(zh.splitlines()) <= 42)
check('中文基线融合上下文成本、核心编码准则与两条用户硬规则',
      all(k in zh for k in ('先定位再读取', '最小改动', '先定验收再交付', '删多余、重设计', '三方体验')))
check('中文基线含只读边界与 progress.txt 动态分离', all(k in zh for k in (
    '只读与动态分离（防膨胀）', '一律禁止自动修改或追加', 'progress.txt', '按需读取末尾最近记录', '只在回复末尾提醒用户')))
check('英文基线精简四节且 ≤42 行（防废话膨胀）',
      all(k in en for k in ('## Project Entry Points', '## Working Principles', '## Safety Boundaries', '## Verification and Maintenance')) and len(en.splitlines()) <= 42)
check('英文基线含只读边界与 progress.txt 动态分离', all(k in en for k in (
    'Read-only boundary & dynamic log separation', 'never auto-edit or auto-append', 'progress.txt', 'recent tail on demand', 'wait for user approval')))
check('英文基线含核心编码准则与两条用户硬规则', all(k in en for k in (
    'Locate before reading', 'Minimum change', 'Verify against criteria',
    'Cut the noise, redesign if needed', 'Three-way experience')))

cg = (root / 'references/coding-guidelines.md').read_text(encoding='utf-8')
check('coding-guidelines 双语块齐全且注明新建不重复插入',
      '## 中文块' in cg and '## English block' in cg and '不要' in cg and '重复' in cg)
check('coding-guidelines 不覆盖安全/验证声明', '安全边界' in cg and '验证' in cg)

ux = (root / 'references/ux-delivery.md').read_text(encoding='utf-8')
check('ux-delivery 含正文条款、按类型去重通用库与落地提示',
      '正文条款' in ux and '通用高频 Gotchas' in ux and '落地提示' in ux)
check('ux-delivery 极致精简（≤30 行）且无重复 Gotchas 复读',
      len(ux.splitlines()) <= 30 and '条目数量与有效期治理' not in ux and '【现象】：前端验收无限循环' not in ux)
check('ux-delivery 含渐进式披露布局完整规范', all(k in ux for k in (
    '渐进式披露布局', 'Progressive Disclosure', '禁用「隐藏式布局」',
    '上下文智能匹配', '临时弹出', '常驻面板', '可发现性与无障碍')))
check('ux-delivery 含选择优先输入兜底', all(k in ux for k in (
    '选择优先，输入兜底', '省市区级联', '快捷项', '步进器', 'one-time-code', '安全例外')))
check('ux-delivery 含分割尽量不靠线规范', all(k in ux for k in (
    '分割尽量不靠线', '留白分割', '面块分割', '虚线', '斑马纹', '控件状态')))
check('ux-delivery 冗余判定建立在代码层面', all(k in ux for k in ('代码层面', '代码注释', '不只在截图里')))

gc = (root / 'references/gotchas.md').read_text(encoding='utf-8')
check('gotchas.md 支持按类型去重导入（无匹配不生成空章节）',
      '界面与交付' in gc and '不生成 `## 通用高频 Gotchas` 章节' in gc and '非 UI' in gc)
check('gotchas.md 采用动静分离（progress.txt）且禁止自动改 AGENTS.md', all(k in gc for k in (
    '动静分离', 'progress.txt', '禁止 AI 自动追加或修改', '不在 `AGENTS.md` 里新建', '按需读取', '经用户明确确认后再改')))
check('gotchas.md 有隔离约束', '隔离' in gc)

check('SKILL.md 含反废话硬要求（Zero-fluff）', 'Zero-fluff' in skill)
ev = json.loads((root / 'evals/evals.json').read_text(encoding='utf-8'))
check('evals skill_name == 目录名', ev.get('skill_name') == root.name)
check('evals ≥4 条且含精简只读边界与 progress.txt 分流用例', len(ev.get('evals', [])) >= 4
      and all(e.get('prompt') and e.get('assertions') for e in ev['evals'])
      and any('progress.txt' in e.get('expected_output', '') and '只读边界' in e.get('expected_output', '') for e in ev['evals']))

print(f"\n{len(fails)} failed" if fails else "\nall checks passed")
sys.exit(1 if fails else 0)
