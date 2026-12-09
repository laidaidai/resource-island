---
name: theme-ui-spec
description: Manage UI themes, CSS design tokens, and frontend style/interaction specifications. Use when selecting or registering visual themes (from data/themes.csv, tokens.csv, recipes.csv), exporting CSS variables, or designing/implementing/reviewing frontend interfaces that require Progressive Disclosure layout and selection-first minimal free-text input.
agent_created: true
---

# Theme & UI Spec

Manage the local theme registry and enforce frontend layout, interaction, and visual standards across Web, H5, Desktop, and Mini Programs.

## Data & Resources

- `data/themes.csv` — Registered themes, applicable/avoided scenarios, density, motion, and default variants.
- `data/tokens.csv` — Design tokens (`--bg`, `--primary`, `--ink`, `--radius`, `--shadow`, etc.) grouped by `theme_id` and `variant`.
- `data/recipes.csv` — Component, page, material, and pattern recipes per theme (external `spec`/`assets` files are omitted; treat CSV rows as the authoritative index).
- `scripts/theme_manager.py` — Deterministic CLI to query themes, export CSS/JSON tokens, add themes/tokens, and validate CSV integrity.
- `references/frontend-standards.md` — Detailed implementation matrix for Progressive Disclosure, Selection-First inputs, accessibility, and token hygiene.

## Workflow 1: Theme Selection & Management

Run `scripts/theme_manager.py` from the skill directory or via its absolute path:

1. **Discover or select a theme** for a UI task:
   - `python3 scripts/theme_manager.py list` — Inspect active themes (`best_for` / `avoid_for`).
   - `python3 scripts/theme_manager.py search "<keyword>"` — Match by product type, style keyword, or component recipe.
   - `python3 scripts/theme_manager.py show <theme_id>` — View variants, full tokens, and recipes before coding.
2. **Export tokens** into project stylesheets instead of hardcoding colors:
   - `python3 scripts/theme_manager.py tokens <theme_id> --variant <variant> --format css`
   - Use `--format json` when feeding theme configs into JS/TS design-token pipelines.
3. **Register or extend a theme**:
   - Add a theme: `python3 scripts/theme_manager.py add-theme --id <kebab-id> --name "<中文名>" --category <cat>`
   - Add a token: `python3 scripts/theme_manager.py add-token --theme-id <id> --variant <v> --role <role> --token bg --value "#FFFFFF"` (auto-normalized to `--bg`)
4. **Validate registry integrity** after any CSV edit:
   - `python3 scripts/theme_manager.py check` — Verifies unique IDs, valid foreign keys across all three CSVs, and confirms any populated file path actually exists.

## Workflow 2: Frontend Layout & Interaction Specification

Before designing or writing frontend UI code, load `references/frontend-standards.md` and enforce these rules:

### 1. Progressive Disclosure Layout (渐进式披露布局)
- **Frequency tiering**: Keep high-frequency core actions permanently visible; fold medium-frequency actions into "More (`…`)" menus or collapsible regions; route low-frequency actions to context menus, drawers, or keyboard shortcuts. Ensure every feature is reachable within **two steps**.
- **Context & device adaptation**:
  - General pages: click-driven triggers.
  - Canvas / editor / workspace: show a **contextual floating toolbar on selection** with smart context matching, plus desktop right-click menu and double-click blank space shortcuts.
  - Desktop vs Mobile: use hover tooltips as desktop enhancement only; on mobile/touch devices, replace hover with long-press, swipe actions, or explicit tap buttons.
  - Complex tools: provide an explicit **"Simple / Full Mode" (简洁 / 完整模式)** toggle.
- **Panel lifecycle**: Strictly separate **transient popovers** (close on blur / `Esc`) from **persistent panels** (stay pinned/expanded across interactions).
- **Discoverability & Accessibility**: Hide complexity, never hide reachability. Every collapsed or hidden entry must carry a weak affordance (`…`, caret, indicator dot, shortcut hint) and full keyboard + screen-reader support (`Tab`, `Arrow`, `Enter`/`Space`, `Esc`, `aria-expanded`, `aria-haspopup`, `aria-label`).

### 2. Selection-First Input (选择优先，最小化自由输入)
Convert any enumerable, inferable, or derivable field from free-text typing into selection or prefilled confirmation:
- **Address**: Province/city/district cascading picker + map pin + geolocation prefill + saved address reuse (leave free text for street/door number only).
- **Date & Time**: Calendar / wheel / range picker + quick presets (`今天`, `近 7 天`, etc.); prefer native `type="date"` / `type="time"` on mobile.
- **Enums**: Radio / chips (inline for ≤5 options, dropdown or bottom sheet for 6–15, searchable with pinned frequent choices beyond that).
- **Quantity**: Stepper (`−` / `+`) or slider with direct value display.
- **Amount / Currency**: Numeric keypad (`inputmode="decimal"`) + quick-amount chips, fixed currency prefix.
- **Phone / Verification Code**: `type="tel"` + `autocomplete="one-time-code"` autofill + one-tap paste.
- **Search**: Lead with search history, hot keywords, and autocomplete suggestions.
- **Smart Defaults**: Prefill inferable defaults upfront so users confirm or tweak rather than type from scratch.
- **Mandatory Exceptions & Fallbacks**:
  - *Security exception*: Keep explicit typed confirmation for destructive or high-risk actions (deletion, payment) per security requirements.
  - *Input fallback*: Every custom picker/selector must support full keyboard navigation and equivalent direct input/paste fallback.

### 3. Style & Visual Restraint
- Source all colors, radii, shadows, and typography from the selected theme's exported CSS variables (`tokens.csv`).
- Separate sections with whitespace gradients and surface contrast/cards instead of `<hr>`, dashed lines, or decorative borders (except control boundaries and table grids).
- Maintain `≥ 44×44px` touch targets, `≥ 8px` adjacent spacing, `≥ 4.5:1` text contrast, and `prefers-reduced-motion` support. Keep developer notes in code comments, never rendered on screen.
