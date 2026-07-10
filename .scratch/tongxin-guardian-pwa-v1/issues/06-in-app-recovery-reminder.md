Status: ready-for-agent

# 实现 App 内恢复提醒

## Parent

`.scratch/tongxin-guardian-pwa-v1/PRD.md`

## What to build

Add the in-app reminder behavior that prompts users to take a 30 秒离屏恢复 when an active eye-use session exceeds its reminder interval. The reminder should be gentle, non-medical, and action-oriented.

The reminder should also be triggered when the user returns to the app after enough time has elapsed.

## Acceptance criteria

- [ ] Active eye-use sessions trigger a recovery prompt after the active reminder interval.
- [ ] Returning to the app after the interval has elapsed immediately shows the recovery prompt.
- [ ] Reminder copy uses gentle wording and avoids blame or medical claims.
- [ ] Reminder prompt offers a clear path to start 30 秒离屏恢复.
- [ ] Reminder prompt can be dismissed or postponed without negative feedback.
- [ ] A reminder-shown event or local record is created for later conversion analysis.
- [ ] Tests or verification cover interval reminder and return-to-app reminder.

## Blocked by

- `05-low-distraction-focus-page.md`

