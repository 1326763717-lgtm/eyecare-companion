Status: ready-for-agent

# 实现低干扰专注页与回到页面补算时间

## Parent

`.scratch/tongxin-guardian-pwa-v1/PRD.md`

## What to build

After a user starts 用眼计时, show the 低干扰专注页. The page should use a soft theme-color gradient, avoid mascot imagery, avoid stimulating animation, and show only essential timing information.

The app should not depend on background execution. It should store timestamps and recompute elapsed time when the user returns to the page, so leaving or locking the phone does not break the timer.

## Acceptance criteria

- [ ] Starting 用眼计时 navigates to a low-distraction focus page.
- [ ] The focus page uses a calm gradient and minimal content.
- [ ] The focus page does not show the mascot, charts, task lists, or high-stimulation animation.
- [ ] The focus page shows elapsed time and approximate time until next recovery.
- [ ] Users can pause or end the active eye-use session.
- [ ] Leaving and returning to the page recomputes elapsed time from stored timestamps.
- [ ] No wake-lock behavior is required or requested.
- [ ] Tests or verification cover elapsed-time recomputation after return.

## Blocked by

- `04-start-eye-use-timing.md`

