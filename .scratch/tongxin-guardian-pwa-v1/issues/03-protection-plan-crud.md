Status: ready-for-human

# 创建和管理护眼计划

## Parent

`.scratch/tongxin-guardian-pwa-v1/PRD.md`

## What to build

Implement the protection plan flow in the 计划 tab. Users should be able to create and manage local-first 护眼计划 for learning, reading, phone use, video watching, and custom scenes.

Plans should support a name, scene type, weekdays, start time, end time, reminder interval, and enabled state. Multiple plans may overlap, but the app must treat overlapping active plans as one reminder context and use the shortest active reminder interval.

## Acceptance criteria

- [x] Users can create a protection plan from default templates: 学习, 阅读, 刷手机, 看视频, and 自定义.
- [x] Users can edit plan name, scene type, weekdays, start/end time, reminder interval, and enabled state.
- [x] Users can disable or delete a plan.
- [x] Reminder interval defaults to 40 minutes and supports 25 / 40 / 60 / 90 minutes.
- [x] Overlapping active plans do not create duplicate reminder contexts.
- [x] When active plans overlap, the shortest active reminder interval is used.
- [x] Plan records persist locally after refresh.
- [x] Tests or verification cover create, edit, enable/disable, delete, and overlap behavior.

## Comments

- 2026-07-10: Implemented local-first protection plan CRUD in the 计划 tab, including template creation, editing, enable/disable, deletion, persistence, and overlap context using the shortest active reminder interval. Verification: `npm test`.

## Blocked by

- `01-pwa-shell-navigation.md`
- `02-local-records-import-export.md`
