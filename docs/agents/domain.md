# Domain Docs

Engineering skills should consume this project's domain documentation before making product, architecture, or implementation decisions.

## Layout

This project uses a single-context layout:

```text
/
├── CONTEXT.md
├── docs/adr/
└── docs/agents/
```

If `CONTEXT.md` or `docs/adr/` do not exist yet, continue quietly. Producer skills such as grilling or architecture-design flows may create them when project vocabulary or architectural decisions need to be recorded.

## What To Read

Before feature implementation or issue decomposition, read:

- Root `CONTEXT.md`, if present
- Relevant ADRs under `docs/adr/`, if present
- The active PRD or issue file for the current feature
- `AGENTS.md` for project-level instructions

## Use The Project Vocabulary

Use the project's established domain language in issue titles, implementation notes, test names, and UI copy.

Current core vocabulary includes:

- `护眼计划` / protection plan
- `用眼计时` / eye-use timing
- `用眼负荷` / eye-use load
- `恢复节奏` / recovery rhythm
- `30 秒离屏恢复` / 30-second off-screen recovery
- `低干扰专注页` / low-distraction focus page
- `本机记录` / local-first records

Avoid drifting back to older or narrower terms such as "study-only timer" unless the specific feature is truly limited to learning.

## Flag ADR Conflicts

If a proposed change contradicts an existing ADR, call it out explicitly rather than silently overriding it.

Example:

> Contradicts ADR-0002 (PWA-first delivery) because this issue proposes native-app-only behavior.
