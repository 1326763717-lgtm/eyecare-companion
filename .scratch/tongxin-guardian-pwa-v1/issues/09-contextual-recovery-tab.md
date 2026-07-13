Status: ready-for-agent

# 实现恢复页与场景化恢复推荐

## Parent

`.scratch/tongxin-guardian-pwa-v1/PRD.md`

## What to build

Build the bottom-navigation 恢复 tab as an active recovery entry point. The page should show a recommended recovery method first, then secondary methods below it. The default recommendation should prioritize 30 秒离屏恢复, with lightweight contextual ordering for night or low-stimulation situations. Implement the secondary 呼吸放松 and 眼动训练 guidance needed by both active recovery and reminder-triggered method selection.

This page is not meant to become a training game; it should provide a clear, low-friction way to rest.

The 恢复 tab is a persistent browsing and active-recovery entry point. It is not the low-distraction 恢复方式选择页 shown by issue 06 when a 用眼计时 reminder is due. Issue 09 owns the shared method catalog and lightweight recommendation rules; issue 06 reuses them in a more minimal, immersive presentation.

## Acceptance criteria

- [ ] 恢复 tab displays a recommended recovery method at the top.
- [ ] 30 秒离屏恢复 is the default primary recommendation for most scenes.
- [ ] 呼吸放松 is available and can be recommended for night or low-stimulation contexts.
- [ ] 眼动训练 is available as an optional method.
- [ ] 呼吸放松 and 眼动训练 have reusable guided flows that can also be launched after selection in issue 06.
- [ ] The method catalog and recommendation ordering can be reused by issue 06 without reusing the full 恢复 tab layout.
- [ ] Starting the primary recovery from this tab reuses the recovery flow and records behavior consistently.
- [ ] Opening the 恢复 tab is user-initiated; reminder handling and the low-distraction 恢复方式选择页 remain outside this issue.
- [ ] Copy avoids medical claims and avoids encouraging unnecessary app usage.
- [ ] Tests or verification cover recommendation ordering and starting a recovery from the tab.

## Blocked by

- `07-off-screen-recovery-flow.md`
