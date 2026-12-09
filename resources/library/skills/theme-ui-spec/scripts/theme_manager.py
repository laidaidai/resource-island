#!/usr/bin/env python3
"""Theme registry & token manager for theme-ui-spec."""

from __future__ import annotations

import argparse
import csv
import json
import re
import sys
from pathlib import Path

SKILL_ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = SKILL_ROOT / "data"
THEMES_CSV = DATA_DIR / "themes.csv"
TOKENS_CSV = DATA_DIR / "tokens.csv"
RECIPES_CSV = DATA_DIR / "recipes.csv"

THEMES_FIELDS = [
    "id",
    "display_name",
    "display_name_en",
    "category",
    "keywords_zh",
    "keywords_en",
    "best_for",
    "avoid_for",
    "density",
    "motion",
    "surface",
    "accent",
    "fonts",
    "status",
    "spec",
    "assets",
    "starters",
    "updated",
    "default_variant",
]

TOKENS_FIELDS = ["theme_id", "variant", "role", "token", "value", "mode", "note"]
RECIPES_FIELDS = ["theme_id", "kind", "name", "anchor", "summary", "priority"]


def read_csv(path: Path) -> list[dict[str, str]]:
    if not path.exists():
        return []
    with path.open("r", encoding="utf-8-sig", newline="") as fh:
        return list(csv.DictReader(fh))


def write_csv(path: Path, fieldnames: list[str], rows: list[dict[str, str]]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8", newline="") as fh:
        writer = csv.DictWriter(fh, fieldnames=fieldnames)
        writer.writeheader()
        for row in rows:
            writer.writerow({k: row.get(k, "") for k in fieldnames})


def cmd_list(args: argparse.Namespace) -> int:
    themes = read_csv(THEMES_CSV)
    if args.status != "all":
        themes = [t for t in themes if t.get("status", "") == args.status]
    if not themes:
        print("未找到符合条件的主题。")
        return 0
    for t in themes:
        print(
            f"- {t['id']} | {t['display_name']} ({t['display_name_en']}) "
            f"| category={t['category']} | default={t.get('default_variant', '')} "
            f"| status={t.get('status', '')}"
        )
        print(f"  适用：{t['best_for']}")
        print(f"  避开：{t['avoid_for']}")
    return 0


def cmd_search(args: argparse.Namespace) -> int:
    q = args.query.strip().lower()
    themes = read_csv(THEMES_CSV)
    recipes = read_csv(RECIPES_CSV)
    matched_ids: list[str] = []
    for t in themes:
        haystack = " ".join(
            [
                t.get("id", ""),
                t.get("display_name", ""),
                t.get("display_name_en", ""),
                t.get("category", ""),
                t.get("keywords_zh", ""),
                t.get("keywords_en", ""),
                t.get("best_for", ""),
                t.get("surface", ""),
                t.get("accent", ""),
            ]
        ).lower()
        if q in haystack:
            matched_ids.append(t["id"])

    recipe_hits: dict[str, list[dict[str, str]]] = {}
    for r in recipes:
        haystack = f"{r.get('name', '')} {r.get('kind', '')} {r.get('summary', '')}".lower()
        if q in haystack:
            recipe_hits.setdefault(r["theme_id"], []).append(r)
            if r["theme_id"] not in matched_ids:
                matched_ids.append(r["theme_id"])

    if not matched_ids:
        print(f"未匹配到包含 '{args.query}' 的主题或配方。")
        return 1

    theme_map = {t["id"]: t for t in themes}
    for tid in matched_ids:
        t = theme_map.get(tid)
        if not t:
            continue
        print(f"[{t['id']}] {t['display_name']} ({t['display_name_en']}) - {t['category']}")
        print(f"  适用：{t['best_for']}")
        print(f"  主色/基底：{t['accent']} | {t['surface']} | 默认变体：{t.get('default_variant', '')}")
        for r in recipe_hits.get(tid, []):
            print(f"  * 命中配方 ({r['kind']}): {r['name']} — {r['summary']}")
    return 0


def cmd_show(args: argparse.Namespace) -> int:
    themes = {t["id"]: t for t in read_csv(THEMES_CSV)}
    t = themes.get(args.theme_id)
    if not t:
        print(f"未找到主题: {args.theme_id}", file=sys.stderr)
        return 1

    tokens = [tk for tk in read_csv(TOKENS_CSV) if tk["theme_id"] == args.theme_id]
    recipes = [r for r in read_csv(RECIPES_CSV) if r["theme_id"] == args.theme_id]

    print(f"# {t['display_name']} ({t['id']})")
    print(f"- 英文名：{t['display_name_en']}")
    print(f"- 分类：{t['category']} | 状态：{t['status']} | 更新：{t['updated']}")
    print(f"- 密度：{t['density']} | 动效：{t['motion']} | 默认变体：{t.get('default_variant', '')}")
    print(f"- 基底：{t['surface']}")
    print(f"- 强调色：{t['accent']}")
    print(f"- 字体：{t['fonts']}")
    print(f"- 适用场景：{t['best_for']}")
    print(f"- 避免场景：{t['avoid_for']}")
    print(f"- 规范文档：{t.get('spec') or '(暂缺，仅以 CSV 数据为准)'}")
    print(f"- 资产目录：{t.get('assets') or '(暂缺)'}")

    variants = sorted({tk["variant"] for tk in tokens if tk["variant"] != "any"})
    print(f"\n## 变体与 Token ({len(tokens)} 条，变体：{', '.join(variants) or 'default'})")
    for tk in tokens:
        note = f"  /* {tk['note']} */" if tk.get("note") else ""
        print(f"  [{tk['variant']}/{tk['mode']}] {tk['token']} ({tk['role']}) = {tk['value']}{note}")

    print(f"\n## 配方索引 ({len(recipes)} 条)")
    for r in sorted(recipes, key=lambda x: x.get("priority", "9")):
        anchor = f" -> {r['anchor']}" if r.get("anchor") else ""
        print(f"  P{r.get('priority', '')} [{r['kind']}] {r['name']}{anchor}: {r['summary']}")
    return 0


def filter_tokens(theme_id: str, variant: str | None) -> tuple[dict[str, str], list[dict[str, str]]]:
    themes = {t["id"]: t for t in read_csv(THEMES_CSV)}
    theme = themes.get(theme_id)
    if not theme:
        raise ValueError(f"未找到主题: {theme_id}")
    target_variant = variant or theme.get("default_variant") or ""
    rows = [
        tk
        for tk in read_csv(TOKENS_CSV)
        if tk["theme_id"] == theme_id and tk["variant"] in (target_variant, "any", "light")
    ]
    # Prefer exact variant match over fallback 'light'/'any' when token name collides
    by_token: dict[str, dict[str, str]] = {}
    for tk in rows:
        name = tk["token"]
        if name not in by_token or tk["variant"] == target_variant:
            by_token[name] = tk
    return theme, list(by_token.values())


def is_raw_css_value(val: str) -> bool:
    if not val:
        return False
    # Descriptive text containing CJK characters is annotated as comment rather than raw CSS
    return not bool(re.search(r"[\u4e00-\u9fff]", val))


def cmd_tokens(args: argparse.Namespace) -> int:
    try:
        theme, tokens = filter_tokens(args.theme_id, args.variant)
    except ValueError as exc:
        print(str(exc), file=sys.stderr)
        return 1

    variant_used = args.variant or theme.get("default_variant") or "default"
    if args.format == "json":
        print(json.dumps({"theme_id": args.theme_id, "variant": variant_used, "tokens": tokens}, ensure_ascii=False, indent=2))
        return 0

    if args.format == "table":
        for tk in tokens:
            print(f"{tk['token']}\t{tk['value']}\t{tk['role']}\t{tk['variant']}\t{tk['mode']}\t{tk.get('note', '')}")
        return 0

    selector = f':root[data-theme="{args.theme_id}"][data-variant="{variant_used}"]'
    print(f"/* {theme['display_name']} ({args.theme_id}) - variant: {variant_used} */")
    print(f"{selector} {{")
    for tk in tokens:
        token_name = tk["token"]
        value = tk["value"]
        note = tk.get("note", "")
        comment = f" /* {note} */" if note else ""
        if is_raw_css_value(value):
            print(f"  {token_name}: {value};{comment}")
        else:
            print(f"  /* {token_name}: {value} ({tk['role']}){(' - ' + note) if note else ''} */")
    print("}")
    return 0


def cmd_add_theme(args: argparse.Namespace) -> int:
    if not re.match(r"^[a-z0-9]+(?:-[a-z0-9]+)*$", args.id):
        print(f"主题 ID '{args.id}' 必须为小写 kebab-case。", file=sys.stderr)
        return 1

    themes = read_csv(THEMES_CSV)
    if any(t["id"] == args.id for t in themes):
        print(f"主题 ID '{args.id}' 已存在。", file=sys.stderr)
        return 1

    from datetime import date

    new_row = {
        "id": args.id,
        "display_name": args.name,
        "display_name_en": args.name_en or args.id,
        "category": args.category,
        "keywords_zh": args.keywords_zh or "",
        "keywords_en": args.keywords_en or "",
        "best_for": args.best_for or "",
        "avoid_for": args.avoid_for or "",
        "density": args.density,
        "motion": args.motion,
        "surface": args.surface or "",
        "accent": args.accent or "",
        "fonts": args.fonts or "",
        "status": args.status,
        "spec": args.spec or "",
        "assets": args.assets or "",
        "starters": args.starters or "",
        "updated": date.today().isoformat(),
        "default_variant": args.default_variant,
    }
    themes.append(new_row)
    write_csv(THEMES_CSV, THEMES_FIELDS, themes)
    print(f"已添加主题: {args.id} ({args.name})")
    return 0


def cmd_add_token(args: argparse.Namespace) -> int:
    themes = {t["id"] for t in read_csv(THEMES_CSV)}
    if args.theme_id not in themes:
        print(f"theme_id '{args.theme_id}' 不存在于 themes.csv。", file=sys.stderr)
        return 1
    token_name = args.token.strip()
    if not token_name:
        print("token 名不能为空。", file=sys.stderr)
        return 1
    if not token_name.startswith("--"):
        token_name = f"--{token_name.lstrip('-')}"

    tokens = read_csv(TOKENS_CSV)
    tokens.append(
        {
            "theme_id": args.theme_id,
            "variant": args.variant,
            "role": args.role,
            "token": token_name,
            "value": args.value,
            "mode": args.mode,
            "note": args.note or "",
        }
    )
    write_csv(TOKENS_CSV, TOKENS_FIELDS, tokens)
    print(f"已添加 token: {args.theme_id}/{args.variant} {token_name}={args.value}")
    return 0


def cmd_check(_: argparse.Namespace) -> int:
    errors: list[str] = []
    themes = read_csv(THEMES_CSV)
    tokens = read_csv(TOKENS_CSV)
    recipes = read_csv(RECIPES_CSV)

    if not themes:
        errors.append("themes.csv 为空或不存在。")

    theme_ids: set[str] = set()
    for idx, t in enumerate(themes, start=2):
        tid = t.get("id", "").strip()
        if not tid:
            errors.append(f"themes.csv 第 {idx} 行缺少 id。")
            continue
        if tid in theme_ids:
            errors.append(f"themes.csv 存在重复 id: {tid}")
        theme_ids.add(tid)
        for col in ("spec", "assets"):
            rel = (t.get(col) or "").strip()
            if rel and not (SKILL_ROOT / rel).exists():
                errors.append(f"themes.csv ({tid}) {col} 路径不存在: {rel}")

    for idx, tk in enumerate(tokens, start=2):
        tid = tk.get("theme_id", "").strip()
        if tid not in theme_ids:
            errors.append(f"tokens.csv 第 {idx} 行引用了未知 theme_id: {tid}")
        if not tk.get("token", "").startswith("--"):
            errors.append(f"tokens.csv 第 {idx} 行 token 格式异常: {tk.get('token')}")

    for idx, r in enumerate(recipes, start=2):
        tid = r.get("theme_id", "").strip()
        if tid not in theme_ids:
            errors.append(f"recipes.csv 第 {idx} 行引用了未知 theme_id: {tid}")
        anchor = (r.get("anchor") or "").strip()
        if anchor and ("/" in anchor or anchor.endswith((".md", ".html", ".css", ".js"))):
            if not (SKILL_ROOT / anchor).exists():
                errors.append(f"recipes.csv 第 {idx} 行 anchor 路径不存在: {anchor}")

    if errors:
        print("校验失败：")
        for err in errors:
            print(f"  - {err}")
        return 1

    print(
        f"校验通过：themes={len(themes)}, tokens={len(tokens)}, recipes={len(recipes)}，"
        "所有外键与路径引用均有效。"
    )
    return 0


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Theme & UI token manager")
    sub = parser.add_subparsers(dest="command", required=True)

    p_list = sub.add_parser("list", help="列出已注册主题")
    p_list.add_argument("--status", default="active", choices=["active", "draft", "deprecated", "all"])
    p_list.set_defaults(func=cmd_list)

    p_search = sub.add_parser("search", help="按关键词检索主题与配方")
    p_search.add_argument("query", help="检索词（场景/风格/组件关键词）")
    p_search.set_defaults(func=cmd_search)

    p_show = sub.add_parser("show", help="查看主题完整详情、token 与配方")
    p_show.add_argument("theme_id")
    p_show.set_defaults(func=cmd_show)

    p_tokens = sub.add_parser("tokens", help="导出指定主题与变体的 CSS/JSON Token")
    p_tokens.add_argument("theme_id")
    p_tokens.add_argument("--variant", default=None)
    p_tokens.add_argument("--format", default="css", choices=["css", "json", "table"])
    p_tokens.set_defaults(func=cmd_tokens)

    p_add = sub.add_parser("add-theme", help="新增主题到 themes.csv")
    p_add.add_argument("--id", required=True)
    p_add.add_argument("--name", required=True)
    p_add.add_argument("--name-en", default="")
    p_add.add_argument("--category", required=True)
    p_add.add_argument("--keywords-zh", default="")
    p_add.add_argument("--keywords-en", default="")
    p_add.add_argument("--best-for", default="")
    p_add.add_argument("--avoid-for", default="")
    p_add.add_argument("--density", default="中")
    p_add.add_argument("--motion", default="轻")
    p_add.add_argument("--surface", default="")
    p_add.add_argument("--accent", default="")
    p_add.add_argument("--fonts", default="")
    p_add.add_argument("--status", default="active")
    p_add.add_argument("--spec", default="")
    p_add.add_argument("--assets", default="")
    p_add.add_argument("--starters", default="")
    p_add.add_argument("--default-variant", default="light")
    p_add.set_defaults(func=cmd_add_theme)

    p_add_tk = sub.add_parser("add-token", help="新增 token 到 tokens.csv")
    p_add_tk.add_argument("--theme-id", required=True)
    p_add_tk.add_argument("--variant", default="light")
    p_add_tk.add_argument("--role", required=True)
    p_add_tk.add_argument("--token", required=True)
    p_add_tk.add_argument("--value", required=True)
    p_add_tk.add_argument("--mode", default="all", choices=["light", "dark", "all"])
    p_add_tk.add_argument("--note", default="")
    p_add_tk.set_defaults(func=cmd_add_token)

    p_check = sub.add_parser("check", help="校验三个 CSV 的完整性与路径引用")
    p_check.set_defaults(func=cmd_check)

    return parser


def main() -> int:
    parser = build_parser()
    args = parser.parse_args()
    return args.func(args)


if __name__ == "__main__":
    raise SystemExit(main())
