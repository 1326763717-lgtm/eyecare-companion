Status: ready-for-agent

# 实现恢复页与场景化恢复推荐

## Parent

`.scratch/tongxin-guardian-pwa-v1/PRD.md`

## What to build

Build the 恢复 tab as an active recovery entry point. The page should show a recommended recovery method first, then secondary methods below it. The default recommendation should prioritize 30 秒离屏远眺, with lightweight contextual ordering for night or low-stimulation situations.

This page is not meant to become a training game; it should provide a clear, low-friction way to rest.

## Acceptance criteria

- [ ] 恢复 tab displays a recommended recovery method at the top.
- [ ] 30 秒离屏远眺 is the default primary recommendation for most scenes.
- [ ] 呼吸放松 is available and can be recommended for night or low-stimulation contexts.
- [ ] 眼动训练 is available as an optional method.
- [ ] Starting the primary recovery from this tab reuses the recovery flow and records behavior consistently.
- [ ] Copy avoids medical claims and avoids encouraging unnecessary app usage.
- [ ] Tests or verification cover recommendation ordering and starting a recovery from the tab.

## Blocked by

- `07-off-screen-recovery-flow.md`

