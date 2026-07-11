# 瞳心守护 PWA 第一版 PRD

## Problem Statement

长时间近距离用眼已经不只发生在学习场景中，也发生在阅读、刷手机、看视频等日常行为里。用户知道应该休息眼睛，但普通闹钟、番茄钟或系统提醒往往过于生硬，容易被忽略；而很多护眼产品又容易走向医学化、监控化或复杂化，增加用户压力。

目标用户需要一个低打扰、免安装、真实可用的护眼提醒工具：它不要求用户注册账号，不读取系统屏幕时间，不后台监控摄像头，而是在用户设置的护眼计划或主动开始用眼计时后，提醒用户完成一次 30 秒离屏恢复，并通过即时反馈和轻量成长机制帮助用户坚持。

## Solution

构建「瞳心守护」第一版 PWA 手机网页 App。用户可在 iPhone 和 Android 浏览器中访问，并添加到桌面，不走应用商店。

第一版采用「护眼计划 + 用眼计时 + 30 秒离屏恢复 + 本机记录」的方案：

- 用户设置护眼计划，例如学习、阅读、刷手机、看视频或自定义场景。
- 系统日历提醒用户在计划开始时打开 PWA。
- 用户进入 PWA 后点击开始护眼计时。
- PWA 进入低干扰专注页，使用主题色弥散渐变，不展示精灵，不吸引用户继续看屏幕。
- 达到默认 40 分钟提醒间隔后，App 内进入与低干扰专注页气质一致的恢复方式选择页，不跳转到底部导航「恢复」页，也不直接开始倒计时。
- 恢复方式选择页顶部推荐 30 秒离屏恢复，并提供呼吸放松、眼动训练等可选方式；用户选择后再进入对应的恢复倒计时或引导流程。
- 用户完成 30 秒后点击「我完成了」，进入完成反馈页。
- 本地记录本次恢复，更新今日恢复次数、用眼负荷、恢复节奏、精灵成长数据和首页陪伴状态。

第一版不承诺医学检测结果，不声称改善视力或降低近视风险。所有指标都定义为基于用眼计时和恢复记录的习惯提醒指标。

## User Stories

1. As a first-time user, I want to open the app without installing it from an app store, so that I can try the product with minimal friction.
2. As a first-time user, I want a short setup flow, so that I can start using the app without filling in a long health form.
3. As a user, I want to create a protection plan for learning, reading, phone use, video watching, or a custom scene, so that reminders match my real eye-use habits.
4. As a user, I want protection plan templates, so that I do not need to invent every plan from scratch.
5. As a user, I want to customize a plan name, so that it matches my personal routine.
6. As a user, I want to set weekdays for a protection plan, so that reminders only apply on relevant days.
7. As a user, I want to set a start time and end time for a protection plan, so that the app knows when I am likely to use my eyes continuously.
8. As a user, I want to set the reminder interval, so that the app can remind me at a frequency I can accept.
9. As a user, I want the default reminder interval to be 40 minutes, so that I get a sensible recommendation without thinking too much.
10. As a user, I want optional reminder intervals such as 25, 40, 60, and 90 minutes, so that I can adapt reminders to different scenes.
11. As a user, I want overlapping plans to avoid duplicate reminders, so that I am not bothered by repeated alerts.
12. As a user, I want the app to use the shortest active reminder interval when plans overlap, so that reminders stay protective without duplicating.
13. As a user, I want to add a plan start reminder to my system calendar, so that I can be pulled back into the app without relying on app store notifications.
14. As a user, I want calendar reminders to only remind me to start the protection session, so that my calendar is not filled with many repeated rest events.
15. As a user, I want to manually start an eye-use timer, so that I can use the app outside scheduled plans.
16. As a user, I want the app to automatically infer the current scene from an active plan, so that I do not have to choose a scene every time.
17. As a user, I want to optionally choose a scene when no plan is active, so that my records can still be meaningful.
18. As a user, I want to start timing without choosing a scene, so that the app remains low-friction.
19. As a user, I want a low-distraction focus page after starting eye-use timing, so that the app does not become another screen to stare at.
20. As a user, I want the focus page to show only essential timing information, so that I can put the phone aside.
21. As a user, I want the focus page to use a soft theme-color gradient instead of a mascot, so that it feels calm and non-distracting.
22. As a user, I want the page to allow my phone to naturally dim or lock, so that the app does not encourage more screen use.
23. As a user, I want the app to calculate elapsed time when I return to it, so that reminders still work even if I leave or lock the page.
24. As a user, I want an overdue reminder, including one detected when I return to the app, to open a low-distraction recovery method selection page instead of the Recovery tab or an immediate countdown, so that I can choose calmly without losing the immersive timing context.
25. As a user, I want the app to remind me gently when it is time to rest, so that I do not feel blamed or controlled.
26. As a user, I want 30-second off-screen recovery recommended first while breathing relaxation and eye movement training remain available, so that the primary action is clear without removing choice.
27. As a user, I want the recovery page to reduce interaction during the countdown, so that I actually leave the screen.
28. As a user, I want an emergency exit during recovery, so that I never feel trapped.
29. As a user, I want to confirm completion after the 30-second recovery, so that the app records only actions I acknowledge.
30. As a user, I want a light completion feedback page, so that I can immediately see that the short recovery had value.
31. As a user, I want completion feedback to show today’s recovery count, so that I can see concrete progress.
32. As a user, I want completion feedback to update recovery rhythm, so that I understand my habit is improving.
33. As a user, I want completion feedback to update my mascot growth lightly, so that I feel encouraged without turning the app into a game.
34. As a user, I want to continue the eye-use timer after feedback, so that returning to my activity feels smooth.
35. As a user, I want a gentle message when I exit recovery early, so that I do not feel criticized.
36. As a user, I want early exits to be recorded as incomplete, so that my records remain honest.
37. As a user, I want no full reward for incomplete recovery, so that rewards stay tied to real behavior.
38. As a user, I want a recovery tab with available recovery methods, so that I can actively rest even without a reminder.
39. As a user, I want recovery methods to be sorted by context, so that the most suitable action appears first.
40. As a user, I want off-screen distance viewing to be prioritized for most near-screen scenes, so that the app supports its core purpose.
41. As a user, I want breathing relaxation to be available, so that I have a low-stimulation option at night.
42. As a user, I want eye movement training to be available as an optional method, so that I can use it when I want guided screen-based training.
43. As a user, I want a home page that reflects my current eye-use state, so that I know whether I should start timing or recover.
44. As a user, I want the home page action to change by context, so that it helps me take the next useful step.
45. As a user, I want a data page with eye-use load and recovery rhythm, so that I can understand my behavior without medical anxiety.
46. As a user, I want the home page to show status text rather than detailed scores, so that it feels less stressful.
47. As a user, I want the data page to show numeric scores, so that I can inspect details when I choose to.
48. As a user, I want an explanation popup for eye-use load and recovery rhythm, so that I understand what the indicators mean.
49. As a user, I want the app to clearly say these indicators are estimates for habit reminders, so that I do not confuse them with medical results.
50. As a user, I want optional vision profile records, so that I can keep personal eye-health notes if I care about them.
51. As a user, I want vision profile records to be optional, so that I can use the app without sharing sensitive health data.
52. As a user, I want vision profile data to stay on my device, so that I feel safer about privacy.
53. As a user, I want no parent or doctor sharing in the first version, so that the app remains private and simple.
54. As a user, I want my data to be saved locally, so that I can use the app without creating an account.
55. As a user, I want to export my data backup, so that I can preserve my records.
56. As a user, I want to import a data backup, so that I can restore records if needed.
57. As a user, I want to clear local data, so that I remain in control of my records.
58. As a user, I want core features to work after the first load even with poor network, so that the app feels reliable.
59. As a user, I want the app to avoid system-level monitoring, so that I do not feel surveilled.
60. As a user, I want the app to avoid medical claims, so that I can trust it as a habit tool rather than a diagnosis tool.
61. As a tester, I want to complete the full flow independently, so that the team can validate first-use clarity.
62. As a tester, I want reminders to feel acceptable rather than annoying, so that the team can validate product tone.
63. As a product owner, I want event records for reminder shown, recovery started, and recovery completed, so that I can calculate reminder-to-recovery conversion.
64. As a product owner, I want incomplete recovery records, so that I can understand where users drop off.
65. As a product owner, I want first-version metrics to be local-first, so that user privacy remains simple.
66. As a user, I want the home page mascot and message to reflect my real local eye-use and recovery behavior, so that the home page feels like timely companionship rather than a fixed illustration.
67. As a user, I want the home page to gently increase reminder copy after repeated missed recovery opportunities, so that I understand the need to rest without feeling blamed.
68. As a user, I want the mascot image to change only after sustained missed recovery opportunities, so that the product remains calm and does not overreact.
69. As a user, I want completed effective recovery to reset the home page missed-opportunity state, so that positive recovery behavior is reflected immediately.
70. As a user, I want incomplete or exited recovery not to reset the home page state, so that the app remains honest about recovery behavior.
71. As a user, I want the home page not to show missed-count numbers, so that reminders do not feel like punishment.
72. As a user, I want home page companion state to recover after refresh from local records, so that the app stays consistent without cloud sync.
73. As a user, I want the home page to point me to the next useful action without automatically starting recovery, so that I stay in control.
74. As a product owner, I want home companion state owned separately from data metrics, so that data-page indicators do not become responsible for mascot images or copy.

## Implementation Decisions

- Build the first version as a PWA mobile web app rather than a React Native or native app.
- Support iPhone and Android access through the browser, with an add-to-home-screen path where available.
- Make core features usable after first load by using PWA caching and local-first storage.
- Use local storage or an equivalent browser-side persistent store for first-version records; do not require login or cloud sync.
- Provide data export, import, and clear-local-data actions under the personal/privacy area.
- Use the bottom navigation structure: Home, Plans, Recovery, Data, My.
- Use "eye-use" and "protection plan" terminology instead of limiting the product to "study" terminology.
- Support default protection plan templates: Learning, Reading, Phone Use, Video Watching, plus Custom.
- Allow multiple protection plans.
- Allow overlapping protection plans, but only trigger one active reminder flow at a time.
- In overlapping plan windows, use the shortest active reminder interval for the first version.
- Use 40 minutes as the default reminder interval, with selectable alternatives of 25, 40, 60, and 90 minutes.
- Use system calendar reminders as the stable first-version way to pull users back at the start of a protection plan.
- Calendar reminders should prompt users to open the PWA and start protection, not create every intra-session rest reminder.
- Use in-app timing for rest cadence after the user starts an eye-use session.
- Use a low-distraction focus page after the user starts timing.
- The focus page should use soft theme-color gradient visuals, minimal text, no mascot, and no stimulating animation.
- Do not request or use wake-lock behavior in the first version; allow the device to naturally dim or lock.
- On app visibility return, recompute elapsed time from stored timestamps and show a recovery prompt if the interval has been exceeded.
- Route an interval or return-to-app reminder to a dedicated low-distraction recovery method selection page; do not switch the bottom navigation to Recovery and do not start a countdown automatically.
- Keep the recovery method selection page visually consistent with the low-distraction focus page: soft theme-color gradient, minimal copy, few actions, no mascot, no charts, no game-like feedback, and no stimulating animation.
- Recommend 30-second off-screen distance viewing at the top of the selection page, with breathing relaxation and eye movement training available as secondary choices. Start the corresponding countdown or guided flow only after an explicit user selection.
- Use 30-second off-screen distance viewing as the primary recovery action.
- Keep breathing relaxation and eye movement training as optional secondary recovery methods.
- Sort recovery methods through lightweight contextual rules based on active scene and time of day.
- Do not expose a default recovery method setting in the first version; use lightweight smart recommendation.
- Require a light user confirmation after the 30-second countdown before recording a completed recovery.
- Record early exits as incomplete recovery sessions.
- Do not grant full reward for incomplete recovery.
- Provide gentle encouragement on early exit without criticism.
- Keep mascot growth, but make it a secondary feedback system rather than the main navigation focus.
- Place mascot growth under completion feedback and the My area rather than as a bottom navigation tab.
- Use the home page as a state-driven action page rather than a pure status dashboard.
- Add a first-version 首页陪伴状态: a local-first companion state that selects gentle home page copy and mascot imagery from real eye-use timing, reminder-cycle records, and recovery completion records.
- 首页陪伴状态 is not a medical detector and not a game task. It exists to show current recovery need and guide the next action.
- 首页陪伴状态 must use the active eye-use session's `activeReminderIntervalMinutes`, whether that interval came from a protection plan or user customization.
- A missed recovery opportunity is counted only when the current eye-use session reaches a reminder interval, the corresponding recovery reminder has been shown, and no effective completed recovery occurs before the next reminder cycle.
- 首页陪伴状态 uses consecutive missed recovery opportunities, not a simple daily total of incomplete or missed events.
- A completed effective recovery clears the consecutive missed recovery count.
- Incomplete recovery or early exit does not clear the consecutive missed recovery count.
- Paused eye-use timing does not create new missed recovery opportunities.
- The same reminder cycle can only be counted once, even if the page re-renders or the user re-enters the page.
- After refresh, 首页陪伴状态 must be restored or recomputed from local records.
- Home state mapping: no active eye-use session shows calm mascot and neutral start copy; 0 consecutive missed opportunities shows healthy/calm mascot and normal companion copy; 1 missed opportunity changes copy only; 2 missed opportunities strengthens copy only; 3 or more missed opportunities switches to tired mascot and gentle copy such as "眼睛有点累了，适合做一次短短的离屏恢复"; completed recovery may briefly show completed/recovered mascot and positive feedback.
- The home page must not show missed-opportunity numbers, blame the user, create anxiety, or use medical claims.
- The home page companion state must point to the next actionable step, but it must not automatically start a recovery countdown.
- Mascot imagery must not appear on the low-distraction focus page, recovery method selection page, or 30-second countdown page.
- Issue boundary: the data page indicator work may provide behavior status data, but it does not own mascot image selection or home companion copy mapping.
- Issue boundary: the home companion state, mascot state mapping, home copy mapping, completion-feedback mascot behavior, and local persistence belong to the mascot/home companion issue.
- Use two core behavior indicators: Eye-Use Load and Recovery Rhythm.
- Show only status text on the home page for these indicators.
- Show numeric values and statuses on the data page.
- Include a first-version explanation popup for these indicators.
- Do not build a full indicator explanation page unless user feedback shows it is needed.
- Use behavior-based scoring only. Indicators must be described as estimates from timing and recovery records.
- Avoid terms such as "near-sightedness risk score", "vision improvement", or "medical recovery".
- Include optional vision profile records under My, not as required onboarding.
- Vision profile records should be used for personal notes only and should not drive medical risk scoring in the first version.
- Do not implement parent, doctor, or school sharing in the first version.
- Do not implement login, account sync, cloud database, system screen-time reading, camera distance detection, background monitoring, or true medical AI in the first version.
- Use rule-based copy for guidance rather than connecting to a large language model in the first version.
- First trial scope is 3-5 friends/classmates over 3 days.
- First-version success criteria are: all testers complete one full flow independently; at least half complete 3 recoveries within 3 days; at least half describe reminders as acceptable or not annoying.

Suggested local data shape:

```text
ProtectionPlan
- id
- name
- sceneType
- weekdays
- startTime
- endTime
- reminderIntervalMinutes
- enabled

EyeUseSession
- id
- planId
- sceneType
- startTime
- endTime
- durationMinutes
- activeReminderIntervalMinutes
- completedRecoveryCount
- createdAt

RecoverySession
- id
- eyeUseSessionId
- type
- startTime
- endTime
- durationSeconds
- completed
- exitReason
- rewardGranted
- createdAt

ReminderCycle
- id
- eyeUseSessionId
- cycleIndex
- intervalMinutes
- dueAt
- shownAt
- status
- countedAsMissed
- resolvedByRecoverySessionId
- createdAt

HomeCompanionState
- eyeUseSessionId
- consecutiveMissedRecoveryOpportunities
- lastCountedReminderCycleId
- lastEffectiveRecoveryAt
- temporaryCompletedFeedbackUntil
- mascotMood
- homeCopyKey
- updatedAt

DailySummary
- date
- totalEyeUseMinutes
- recoveryCount
- completedRecoveryCount
- incompleteRecoveryCount
- eyeUseLoad
- recoveryRhythm
- streakDays

MascotState
- level
- energy
- currentForm
- badges
- streakDays
- updatedAt

VisionProfile
- leftMyopiaDegree
- rightMyopiaDegree
- leftAstigmatism
- rightAstigmatism
- wearsGlasses
- lastCheckDate
- updatedAt
```

## Testing Decisions

- Test the feature at user-flow seams rather than internal implementation details.
- The highest-priority seam is the full user journey: create or select a plan, start eye-use timing, receive or trigger an in-app recovery reminder, enter the low-distraction recovery method selection page, choose a method, complete 30-second off-screen recovery, confirm completion, see feedback, and observe updated local records.
- Test plan management behavior externally: create, edit, enable, disable, and overlap protection plans; verify duplicate reminders are not produced.
- Test timing behavior by simulating elapsed time through controlled timestamps rather than waiting real 40-minute intervals.
- Test page visibility behavior by simulating return-to-app recalculation and verifying that overdue reminders enter the low-distraction recovery method selection page without switching to the Recovery tab or starting a countdown automatically.
- Test recovery completion behavior through observable records: completed sessions receive reward and update summaries; incomplete sessions are recorded without full reward.
- Test local persistence behavior by reloading the app and verifying plans, sessions, summaries, mascot state, and vision profile remain available.
- Test export/import behavior by exporting local records, clearing data, importing backup, and verifying restored user-visible state.
- Test indicator behavior through user-visible outputs: home status, data page score/status, and explanation popup text.
- Test home companion state through user-visible behavior: mascot image and home copy derive from local eye-use timing, reminder-cycle records, and recovery records rather than fixed configuration.
- Test home companion threshold boundaries for 0, 1, 2, and 3 consecutive missed recovery opportunities.
- Test that completed effective recovery clears consecutive missed recovery opportunities.
- Test that incomplete recovery does not clear consecutive missed recovery opportunities.
- Test that paused eye-use timing does not accumulate missed recovery opportunities.
- Test that the same reminder cycle cannot be counted more than once.
- Test that refresh restores or recomputes the same home companion state from local records.
- Test that the home page does not display blame-oriented missed-count numbers.
- Test that mascot imagery is absent from the low-distraction focus page, recovery method selection page, and 30-second countdown page.
- Test privacy boundaries by verifying no login, cloud sync, camera permission, or system screen-time permission is required for the first-version core flow.
- Test PWA behavior through installation/add-to-home-screen metadata, offline cache availability for core routes, and reload resilience.
- Test accessibility basics for core flows: touch target size, readable text, reduced distraction on focus page, and emergency exit availability.
- There is currently no existing codebase or prior test suite in the local project. The first implementation should establish high-level flow tests and component-level behavior tests as the initial testing prior art.

## Out of Scope

- Native iOS or Android app packaging.
- App Store, TestFlight, Google Play, or APK distribution.
- System-level screen-time reading.
- Background camera, sensor, or distance detection.
- Web push notifications as a first-version commitment.
- Login, account registration, cloud sync, or server-side database.
- Parent, doctor, school, or organization dashboards.
- Medical diagnosis, medical risk prediction, or claims of improving vision.
- True large-language-model generated recommendations.
- Complex course-table import, school system sync, or screenshot recognition.
- Forced system-level lockout that prevents the user from using the phone.
- Public launch beyond a small 3-5 person trial.

## Further Notes

- The first version should be framed as a local-first, privacy-friendly habit reminder tool.
- Product language should avoid anxiety and command tone. Prefer gentle phrasing such as "该让眼睛离开屏幕 30 秒了" and "这次短恢复完成了".
- The first-version mascot is a reward and continuity device, not the main product identity.
- 首页陪伴状态 should make the home page feel responsive to real behavior, but it must remain gentle, local-first, non-medical, and non-punitive.
- The product should not optimize for app usage time; it should optimize for timely off-screen recovery completion.
- The most important product metric is reminder-to-recovery conversion, supported by reminder shown, recovery started, recovery completed, and recovery incomplete events.
- This PRD is saved as the formal planning document and mirrored into the local markdown issue tracker under `.scratch/tongxin-guardian-pwa-v1/PRD.md`.
