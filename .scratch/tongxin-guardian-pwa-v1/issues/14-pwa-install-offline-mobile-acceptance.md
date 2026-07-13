Status: ready-for-human

# 完善 PWA 安装、离线缓存与移动端验收

## Parent

`.scratch/tongxin-guardian-pwa-v1/PRD.md`

## What to build

Finalize first-version PWA behavior for small-user testing. The app should have install/add-to-home-screen metadata, core-route caching, mobile viewport validation, and an acceptance checklist for a 3-5 person trial.

This slice should make the first version feel reliable enough to share as a PWA link.

## Acceptance criteria

- [x] PWA manifest exists with product name, icon metadata, theme color, and mobile display mode.
- [x] Core routes/pages can load after first visit in weak network or offline conditions.
- [x] App works on mobile viewport sizes and does not render as a desktop page.
- [x] Main flow passes: create/select plan -> start 用眼计时 -> get recovery prompt -> complete 30 秒离屏恢复 -> see feedback -> local records update.
- [x] Add-to-home-screen instructions or affordance exists where appropriate.
- [x] A trial checklist exists for 3-5 testers over 3 days.
- [x] Verification covers PWA install metadata, offline cache behavior, and mobile flow.

## Comments

- 2026-07-13: Implemented deploy-scope-safe manifest metadata, 192/512/maskable/iOS PNG icons, versioned Service Worker app-shell caching, non-blocking registration/update checks, Chromium install prompting, iOS Safari instructions, mobile safe-area/touch/reduced-motion hardening, and the 3-day trial checklist at `docs/01-需求与规划/2026-07-13-瞳心守护PWA-3天小范围试用清单-v1.0.md`.
- 2026-07-13 verification: full `npm test`; Service Worker event smoke test including one failed non-critical image; Chromium mobile acceptance at 320×568, 360×800, 375×812, 390×844, 412×915 and 844×390; controlled full recovery flow; offline forced reload of 首页/计划/恢复/数据/我的/专注页; offline completed RecoverySession, JSON export/import, ICS export, cached mascot/module fetches, cache upgrade to v4, no horizontal overflow or bottom-nav overlap, and reduced-motion/touch-target checks. A final human pass on physical iPhone Safari and Android Chrome over the deployed HTTPS URL remains the release handoff.

## Blocked by

- `01-pwa-shell-navigation.md`
- `02-local-records-import-export.md`
- `07-off-screen-recovery-flow.md`
- `10-eye-use-load-recovery-rhythm-data.md`
