Status: ready-for-agent

# 实现 30 秒离屏恢复主流程

## Parent

`.scratch/tongxin-guardian-pwa-v1/PRD.md`

## What to build

Implement the primary recovery path: 30 秒离屏远眺. From a reminder, users should start a short recovery countdown, be encouraged to look away from the screen, then confirm completion before the session is recorded.

After confirmation, show a light completion feedback page and let the user continue the active eye-use session.

## Acceptance criteria

- [ ] Users can start 30 秒离屏恢复 from the reminder prompt.
- [ ] Recovery page shows a clear 30-second countdown.
- [ ] Recovery page copy encourages looking away from the screen.
- [ ] Recovery page avoids interactions that encourage staring at the screen.
- [ ] After countdown ends, users must click 「我完成了」 or equivalent before completion is recorded.
- [ ] Completed recovery creates a completed recovery session record.
- [ ] Completion feedback shows behavior completion, today recovery count, recovery rhythm change, and light mascot feedback.
- [ ] Users can continue the active eye-use session from the feedback page.
- [ ] Tests or verification cover start, countdown completion, confirmation, record creation, and feedback.

## Blocked by

- `06-in-app-recovery-reminder.md`

