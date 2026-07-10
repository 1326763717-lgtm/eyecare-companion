Status: ready-for-agent

# 完善 PWA 安装、离线缓存与移动端验收

## Parent

`.scratch/tongxin-guardian-pwa-v1/PRD.md`

## What to build

Finalize first-version PWA behavior for small-user testing. The app should have install/add-to-home-screen metadata, core-route caching, mobile viewport validation, and an acceptance checklist for a 3-5 person trial.

This slice should make the first version feel reliable enough to share as a PWA link.

## Acceptance criteria

- [ ] PWA manifest exists with product name, icon metadata, theme color, and mobile display mode.
- [ ] Core routes/pages can load after first visit in weak network or offline conditions.
- [ ] App works on mobile viewport sizes and does not render as a desktop page.
- [ ] Main flow passes: create/select plan -> start 用眼计时 -> get recovery prompt -> complete 30 秒离屏恢复 -> see feedback -> local records update.
- [ ] Add-to-home-screen instructions or affordance exists where appropriate.
- [ ] A trial checklist exists for 3-5 testers over 3 days.
- [ ] Verification covers PWA install metadata, offline cache behavior, and mobile flow.

## Blocked by

- `01-pwa-shell-navigation.md`
- `02-local-records-import-export.md`
- `07-off-screen-recovery-flow.md`
- `10-eye-use-load-recovery-rhythm-data.md`

