Status: ready-for-agent

# 实现首页陪伴状态与精灵成长轻量反馈

## Parent

`.scratch/tongxin-guardian-pwa-v1/PRD.md`

## What to build

Implement 首页陪伴状态 as a local-first behavior-driven state for the home page. The home page mascot image and companion copy should no longer be fixed configuration. They should be selected from local eye-use timing, recovery reminder-cycle records, completed recovery records, and incomplete recovery records.

首页陪伴状态 is a gentle companion signal. It is used to show current recovery need and guide the next actionable step. It is not a medical detector, not a diagnosis, and not a game task.

This issue also owns the lightweight mascot-growth feedback that appears after completed recovery and in 我的. Mascot behavior must remain secondary: it should encourage timely off-screen recovery without pushing users to grind repeated training.

## Home companion rules

- Use the current active `EyeUseSession.activeReminderIntervalMinutes`, whether the interval came from a protection plan or user customization.
- A missed recovery opportunity is counted only when:
  - the current eye-use session reaches a reminder interval;
  - the corresponding recovery reminder has already appeared;
  - the user does not complete an effective recovery before the next reminder cycle arrives.
- Use consecutive missed recovery opportunities, not a simple daily total of all incomplete or missed events.
- Completing one effective recovery clears the consecutive missed recovery opportunity count.
- Incomplete recovery, early exit, or abandoned recovery does not clear the consecutive missed recovery opportunity count.
- Paused eye-use timing does not produce new missed recovery opportunities.
- The same reminder cycle can only be counted once, even if the page re-renders, refreshes, or the user re-enters the page.
- After page refresh, the home companion state must be restored or recomputed from local records.

## Home state mapping

- No active eye-use timing: show calm mascot and neutral start prompt.
- 0 consecutive missed recovery opportunities: show healthy/calm mascot and normal companion copy.
- 1 consecutive missed recovery opportunity: do not change mascot image; show light text reminder.
- 2 consecutive missed recovery opportunities: do not change mascot image; strengthen text reminder slightly.
- 3 or more consecutive missed recovery opportunities: switch to tired mascot and show gentle copy such as "眼睛有点累了，适合做一次短短的离屏恢复".
- After completed effective recovery: briefly show recovered/completed mascot and positive feedback.

The home page must not show missed-opportunity numbers, blame the user, create anxiety, or use medicalized wording. The home page state should point to the next actionable step but must not automatically start a recovery countdown.

## Issue boundaries

- Issue 10 still owns 用眼负荷, 恢复节奏, and data-page indicators. It may provide behavior status data, but it does not own mascot image selection or home companion copy mapping.
- Issue 4 keeps the responsibility that 首页 changes its primary action according to current state. It does not need to be reworked for mascot mapping.
- Issue 5 remains responsible for keeping the low-distraction focus page free of mascot imagery.
- Issue 6 is responsible for producing reliable reminder-cycle or reminder-shown records. It does not decide the home mascot or home copy.
- Issue 7 and issue 8 produce completed or incomplete recovery records. They do not decide the home mascot or home copy.
- This issue owns home companion state calculation/composition, mascot state mapping, home copy mapping, completion-feedback mascot behavior, and local persistence for the companion state.

## Acceptance criteria

- [ ] 首页 mascot image and companion copy come from local behavior state, not fixed configuration.
- [ ] 首页 companion state uses the active eye-use session's `activeReminderIntervalMinutes`.
- [ ] One missed recovery opportunity changes only the home copy; mascot image remains calm/healthy.
- [ ] Two consecutive missed recovery opportunities strengthen only the home copy; mascot image remains calm/healthy.
- [ ] Three or more consecutive missed recovery opportunities switch the home mascot to a tired state.
- [ ] Completed effective recovery clears consecutive missed recovery opportunities.
- [ ] Incomplete recovery or early exit does not clear consecutive missed recovery opportunities.
- [ ] Paused eye-use timing does not accumulate missed recovery opportunities.
- [ ] The same reminder cycle cannot be counted more than once.
- [ ] Refreshing or re-entering the app restores or recomputes the same home companion state from local records.
- [ ] 首页 does not display missed-count numbers or blame-oriented copy.
- [ ] 首页 companion state points to the next actionable step without automatically starting a recovery countdown.
- [ ] Low-distraction focus page does not show mascot imagery.
- [ ] Recovery method selection page does not show mascot imagery.
- [ ] 30-second countdown page does not show mascot imagery.
- [ ] Completed recovery can briefly show recovered/completed mascot and positive feedback on the completion feedback surface.
- [ ] Mascot growth remains framed as encouragement, not a game requiring continued screen time.
- [ ] Repeated short-interval recovery does not create unlimited mascot reward.
- [ ] Mascot and home companion state persist locally after refresh.
- [ ] No copy claims vision improvement, medical recovery, near-sightedness risk reduction, or precise fatigue detection.
- [ ] Tests or verification cover threshold boundaries 0, 1, 2, 3 and the state after completed recovery.
- [ ] Tests or verification cover incomplete recovery not clearing state, pause not accumulating, same-cycle dedupe, refresh consistency, and mascot absence from focus/selection/countdown pages.

## Blocked by

- `06-in-app-recovery-reminder.md`
- `07-off-screen-recovery-flow.md`
- `08-incomplete-recovery-exit.md`
- `10-eye-use-load-recovery-rhythm-data.md`

