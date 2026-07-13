Status: ready-for-agent

# 实现 App 内恢复提醒

## Parent

`.scratch/tongxin-guardian-pwa-v1/PRD.md`

## What to build

Add the in-app reminder behavior that opens a dedicated low-distraction 恢复方式选择页 when an active 用眼计时 session exceeds its reminder interval. The page should preserve the immersive tone of the low-distraction focus page, recommend 30 秒离屏恢复 first, and let the user explicitly choose a recovery method before any countdown or guidance begins.

The reminder should also be triggered when the user returns to the app after enough time has elapsed. This transient selection page is part of the reminder flow: it must not switch the bottom navigation to the 恢复 tab and must not duplicate the full active-recovery page owned by issue 09.

## Acceptance criteria

- [ ] Active 用眼计时 sessions enter the low-distraction 恢复方式选择页 after the active reminder interval.
- [ ] Returning to the app after the interval has elapsed immediately enters the same 恢复方式选择页.
- [ ] The reminder flow does not switch the bottom navigation to the 恢复 tab and does not start any countdown automatically.
- [ ] The 恢复方式选择页 is visually consistent with the low-distraction focus page: soft theme-color gradient, minimal copy, few actions, no mascot, no charts, no game-like feedback, and no stimulating animation.
- [ ] 30 秒离屏恢复 is the top recommended method; 呼吸放松 and 眼动训练 are available as secondary choices.
- [ ] Selecting a recovery method starts its corresponding countdown or guided flow; selecting 30 秒离屏恢复 reuses the flow from issue 07.
- [ ] Reminder copy uses gentle wording and avoids blame or medical claims.
- [ ] The selection page can be exited or postponed without negative feedback and returns the user to the active 用眼计时 context.
- [ ] A reminder-shown event or local record is created for later conversion analysis.
- [ ] A reminder is uniquely identified within its recovery cadence; resetting cadence after completed recovery does not collide with an earlier reminder number.
- [ ] Paused time does not advance the recovery reminder cadence; reminders become due only after the configured amount of active eye-use time.
- [ ] Tests or verification cover interval reminder, return-to-app reminder, no automatic countdown, method selection, and correct flow dispatch.

## Blocked by

- `05-low-distraction-focus-page.md`
- `07-off-screen-recovery-flow.md`
- `09-contextual-recovery-tab.md`
