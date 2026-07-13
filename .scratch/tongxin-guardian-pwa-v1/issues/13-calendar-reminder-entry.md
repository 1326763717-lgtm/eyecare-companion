Status: ready-for-human

# 实现系统日历提醒导出/添加入口

## Parent

`.scratch/tongxin-guardian-pwa-v1/PRD.md`

## What to build

Add a stable first-version path for plan-start reminders through the user's system calendar. The app should help users add a calendar event/reminder for the beginning of a protection plan, prompting them to open 瞳心守护 and start 用眼计时.

This slice should not generate every 40-minute rest reminder into the calendar. Calendar is only the plan-start entry point; in-app timing handles recovery cadence.

## Acceptance criteria

- [x] A protection plan can produce an add-to-calendar or calendar-export entry.
- [x] Calendar reminder copy prompts the user to open 瞳心守护 and start 用眼计时.
- [x] Calendar output is based on plan start time and schedule.
- [x] The feature does not generate every intra-session recovery reminder into the calendar.
- [x] UI explains that App 内计时 handles recovery cadence after the user starts timing.
- [x] Tests or verification cover generated calendar content for at least one plan.

## Comments

- 2026-07-13: Implemented saved-plan `.ics` calendar export with floating local time, weekly weekday recurrence, cross-midnight handling, stable plan-linked UID, UTF-8 line folding, safe local download, disabled-plan confirmation, and plan-page guidance. Verification: `node scripts/smoke-calendar-export.mjs`, `npm test`, and 375px browser download/cancellation acceptance.

## Blocked by

- `03-protection-plan-crud.md`
