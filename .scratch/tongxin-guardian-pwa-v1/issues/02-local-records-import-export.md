Status: ready-for-agent

# 实现本机记录、数据持久化与基础导入导出

## Parent

`.scratch/tongxin-guardian-pwa-v1/PRD.md`

## What to build

Add the local-first data foundation for the PWA. The app should persist first-version records on the user's device without login or cloud sync, and expose basic data control actions under 我的.

This slice should establish durable local data for protection plans, eye-use sessions, recovery sessions, daily summaries, mascot state, and optional vision profile records. It should also provide export, import, and clear-local-data behavior so users remain in control of their records.

## Acceptance criteria

- [ ] App data persists after page refresh.
- [ ] A local data model supports protection plans, eye-use sessions, recovery sessions, daily summaries, mascot state, and vision profile records.
- [ ] 我的 includes data actions for export, import, and clear local data.
- [ ] Export produces a readable backup file or payload containing current local records.
- [ ] Import restores exported local records.
- [ ] Clear local data removes saved records and returns the app to an initial local state.
- [ ] Tests or verification cover persistence, export, import, and clear behavior.

## Blocked by

- `01-pwa-shell-navigation.md`

