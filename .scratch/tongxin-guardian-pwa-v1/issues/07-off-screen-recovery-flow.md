Status: ready-for-agent

# 实现 30 秒离屏恢复主流程

## Parent

`.scratch/tongxin-guardian-pwa-v1/PRD.md`

## What to build

Implement the reusable primary recovery path: 30 秒离屏恢复. The flow begins only after the user explicitly selects 30 秒离屏恢复 from a 恢复方式选择页 or the bottom-navigation 恢复 page. Users then start a short recovery countdown, are encouraged to look away from the screen, and confirm completion before the session is recorded.

After confirmation, show a light completion feedback page and let the user continue the active eye-use session.

This issue does not own reminder timing, the low-distraction 恢复方式选择页, recovery-method recommendation ordering, or the bottom-navigation 恢复 page.

## Acceptance criteria

- [ ] The reusable 30 秒离屏恢复 flow can be started after an explicit method selection from either the reminder flow or the 恢复 tab.
- [ ] Entering this flow never happens automatically when a reminder is shown.
- [ ] Recovery page shows a clear 30-second countdown.
- [ ] Recovery page copy encourages looking away from the screen.
- [ ] Recovery page avoids interactions that encourage staring at the screen.
- [ ] After countdown ends, users must click 「我完成了」 or equivalent before completion is recorded.
- [ ] Completed recovery creates a completed recovery session record.
- [ ] Completion feedback shows behavior completion, today recovery count, recovery rhythm change, and light mascot feedback.
- [ ] Users can continue the active eye-use session from the feedback page.
- [ ] Tests or verification cover start, countdown completion, confirmation, record creation, and feedback.

## Blocked by

- `05-low-distraction-focus-page.md`
