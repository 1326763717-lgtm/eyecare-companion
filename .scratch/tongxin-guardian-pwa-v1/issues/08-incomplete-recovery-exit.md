Status: ready-for-agent

# 处理中途退出与未完成恢复记录

## Parent

`.scratch/tongxin-guardian-pwa-v1/PRD.md`

## What to build

Add the emergency exit and incomplete-recovery behavior for the 30 秒离屏恢复 flow. Users must always be able to leave without feeling punished, but incomplete recoveries should not receive full reward.

The incomplete record should support later conversion analysis.

## Acceptance criteria

- [ ] Recovery countdown includes an emergency exit.
- [ ] Exiting early shows gentle, non-critical copy.
- [ ] Early exit creates an incomplete recovery session record.
- [ ] Incomplete recovery records include actual duration and an exit reason.
- [ ] Incomplete recoveries do not grant full reward.
- [ ] The active eye-use session can continue or return to the focus page after exit.
- [ ] Tests or verification cover early exit, incomplete record creation, and no full reward.

## Blocked by

- `07-off-screen-recovery-flow.md`

