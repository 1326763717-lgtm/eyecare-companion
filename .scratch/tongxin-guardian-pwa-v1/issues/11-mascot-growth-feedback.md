Status: ready-for-agent

# 实现精灵成长的轻量反馈

## Parent

`.scratch/tongxin-guardian-pwa-v1/PRD.md`

## What to build

Implement 精灵成长 as a secondary reward system tied to real recovery behavior. The mascot should provide light encouragement after completion and appear in the 我的 area, but it must not appear on the low-distraction focus page or encourage users to grind repeated training.

Rewards should favor timely completed recovery and avoid full rewards for incomplete or repeated short-interval behavior.

## Acceptance criteria

- [ ] Completed recovery updates mascot state or energy.
- [ ] Incomplete recovery does not grant full mascot reward.
- [ ] Mascot feedback appears on completion feedback or 我的, not on the low-distraction focus page.
- [ ] Mascot growth is framed as encouragement, not a game requiring continued screen time.
- [ ] Repeated short-interval recovery does not create unlimited reward.
- [ ] Mascot state persists locally after refresh.
- [ ] Tests or verification cover reward, no-full-reward, persistence, and focus-page absence.

## Blocked by

- `07-off-screen-recovery-flow.md`
- `08-incomplete-recovery-exit.md`

