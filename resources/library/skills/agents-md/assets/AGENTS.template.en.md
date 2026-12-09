# AGENTS.md

This file defines repository hard rules; if `CLAUDE.md` exists, treat it only as a compatibility entrypoint.

## Project Entry Points

Replace brackets with verified facts, **remove this instruction line and any empty entries**, and never invent commands or paths.

- **Purpose:** [What the project does and its core scope.]
- **Stack & layout:** [Core stack, entrypoints, and key module boundaries.]
- **Hard constraints:** [Compatibility, data, or product guarantees that must not break.]
- **Authoritative docs:** [Topic → path (when to read).]
- **Durable records:** [Existing record path; default to root `progress.txt` if none.]

| Task | Command (working dir & prerequisites; omit unconfigured rows) |
| --- | --- |
| Develop / Build | [Provide each separately.] |
| Test | [Focused or module test command.] |
| Check | [Lint / typecheck / full gate command.] |

## Working Principles

- **Locate before reading:** Narrow scope via search or layout first, read only task-relevant slices, never scan unrelated dirs or the full repo; keep only key lines or summaries from logs/output and reuse reads.
- **Clarify assumptions first:** State tradeoffs and ask when uncertain instead of silently guessing; make routine, reversible small edits directly.
- **Minimum change:** Touch only necessary code; no unrequested abstractions, config, drive-by refactoring, or deleting pre-existing dead code; reuse existing architecture and proven solutions.
- **Cut the noise, redesign if needed:** Remove redundant slogans, explanatory text, and secondary labels; if the interface or content is incomprehensible without them, the layout itself is the problem—redesign it directly.
- **Three-way experience:** Every change must improve user experience, developer experience, and AI Agent experience together; none may regress and existing functionality must keep working.
- **Verify before writing:** Check unfamiliar APIs against code, types, or docs—do not guess; preserve agreed contracts and update authoritative docs when changes are approved.
- **Verify against criteria:** For multi-step work, outline a brief plan and verify each step; never swallow errors, fabricate success, or weaken assertions.

## Safety Boundaries

- Preserve unrelated work and concurrent edits; never overwrite, revert, or silently run `git reset`, `git clean`, or `git stash` for convenience.
- Do not commit, push, publish, deploy, run destructive writes, or delete user data without explicit authorization; confirm backup and recovery before high-risk writes.
- Keep secrets and sensitive data out of source, logs, test fixtures, and exports.

## Verification and Maintenance

- **Verify by impact:** For doc-only edits, check links, paths, and consistency; for code edits, run applicable tests/checks and verify real behavior (including rendering for UI). Never claim unperformed checks passed; rerun after fixes.
- **Read-only boundary & dynamic log separation (anti-bloat):** Treat this file as a static rule charter—**never auto-edit or auto-append** during routine coding, fixes, or session close; edit it only when the user explicitly requests a rule change. Append session progress, next steps, and recurring project-specific pitfalls (brief symptom / trigger / workaround / date; skip one-off errors) to the Durable records path (default root `progress.txt`; reuse existing records). Do not read the full `progress.txt` on routine tasks—read only the recent tail on demand when resuming or checking past pitfalls. If facts drift or a pitfall should become a permanent rule, only note it at the end of your reply and wait for user approval before editing this file.
