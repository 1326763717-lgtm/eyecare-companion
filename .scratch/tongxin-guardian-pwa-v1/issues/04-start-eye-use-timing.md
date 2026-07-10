Status: ready-for-agent

# 从护眼计划或手动入口开始用眼计时

## Parent

`.scratch/tongxin-guardian-pwa-v1/PRD.md`

## What to build

Implement the user path for starting 用眼计时 from 首页. If the current time matches an enabled protection plan, the app should infer the current scene from that plan. If no plan is active, the user should be able to start timing manually, optionally choosing a scene or starting without classification.

The home page should become a state-driven action page rather than a passive dashboard.

## Acceptance criteria

- [ ] 首页 shows whether an enabled protection plan is currently active.
- [ ] If a plan is active, 首页 can start 用眼计时 with the plan's scene and reminder interval.
- [ ] If no plan is active, users can start 用眼计时 manually.
- [ ] Manual start allows optional scene selection or direct start without choosing.
- [ ] Starting timing creates an active eye-use session in local records.
- [ ] 首页 primary action changes according to current state.
- [ ] Tests or verification cover active-plan start and manual start.

## Blocked by

- `03-protection-plan-crud.md`

