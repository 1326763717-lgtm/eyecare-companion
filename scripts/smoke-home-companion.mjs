import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { deriveHomeCompanionState } from "../src/homeCompanion.js";
import {
  clearLocalRecords,
  completeOffScreenRecovery,
  createInitialLocalRecords,
  createOffScreenRecoveryState,
  exportLocalRecords,
  importLocalRecords,
  loadLocalRecords,
  saveLocalRecords,
  startEyeUseSession
} from "../src/localData.js";

const startedAt = "2026-07-13T00:00:00.000Z";
const atMinute = (minute) => new Date(Date.parse(startedAt) + minute * 60_000).toISOString();

function activeSession(extra = {}) {
  return {
    id: "eye-use-active",
    startTime: startedAt,
    endTime: null,
    pausedAt: null,
    accumulatedPausedMilliseconds: 0,
    pauseIntervals: [],
    activeReminderIntervalMinutes: 10,
    recoveryCadenceStartedAt: startedAt,
    completedRecoveryCount: 0,
    createdAt: startedAt,
    ...extra
  };
}

function reminder(reminderNumber, minute, id = `reminder-${reminderNumber}`) {
  return {
    id,
    type: "reminder_shown",
    eyeUseSessionId: "eye-use-active",
    cadenceStartedAt: startedAt,
    reminderNumber,
    createdAt: atMinute(minute)
  };
}

function recovery({ id = "recovery", minute, completed, eyeUseSessionId = "eye-use-active" }) {
  return {
    id,
    eyeUseSessionId,
    type: "off-screen-30",
    startTime: atMinute(minute - 0.5),
    endTime: atMinute(minute),
    durationSeconds: 30,
    completed,
    rewardGranted: completed,
    createdAt: atMinute(minute)
  };
}

function records({ session = activeSession(), reminderEvents = [], recoverySessions = [] } = {}) {
  return {
    ...createInitialLocalRecords(startedAt),
    eyeUseSessions: session ? [session] : [],
    reminderEvents,
    recoverySessions
  };
}

function memoryStorage() {
  const values = new Map();
  return {
    getItem(key) { return values.get(key) ?? null; },
    setItem(key, value) { values.set(key, String(value)); },
    removeItem(key) { values.delete(key); }
  };
}

const idle = deriveHomeCompanionState(records({ session: null }), atMinute(0));

assert.equal(idle.status, "idle", "no active eye-use timing should keep the home companion calm");
assert.equal(idle.mascotImageKey, "calm");
assert.equal(idle.primaryAction.key, "start-eye-use");
assert.equal(idle.primaryAction.startsCountdown, false);

const beforeReminder = deriveHomeCompanionState(records(), atMinute(9));
assert.equal(beforeReminder.status, "active-calm", "an active session before its interval should stay calm");
assert.equal(beforeReminder.primaryAction.key, "view-eye-use-timing");

const zeroMissed = deriveHomeCompanionState(
  records({ reminderEvents: [reminder(1, 10)] }),
  atMinute(10)
);
assert.equal(zeroMissed.consecutiveMissedRecoveryOpportunities, 0);
assert.equal(zeroMissed.mascotImageKey, "calm");
assert.equal(zeroMissed.primaryAction.key, "choose-recovery");
assert.equal(zeroMissed.primaryAction.startsCountdown, false, "home CTA must stop at recovery method selection");

const thresholdCases = [
  { missed: 1, nowMinute: 20, expectedStatus: "gentle-reminder", expectedMascot: "calm" },
  { missed: 2, nowMinute: 30, expectedStatus: "clear-reminder", expectedMascot: "calm" },
  { missed: 3, nowMinute: 40, expectedStatus: "tired", expectedMascot: "tired" },
  { missed: 4, nowMinute: 50, expectedStatus: "tired", expectedMascot: "tired" }
];

for (const { missed, nowMinute, expectedStatus, expectedMascot } of thresholdCases) {
  const state = deriveHomeCompanionState(
    records({
      reminderEvents: Array.from({ length: missed }, (_, index) => reminder(index + 1, (index + 1) * 10))
    }),
    atMinute(nowMinute)
  );
  assert.equal(state.consecutiveMissedRecoveryOpportunities, missed);
  assert.equal(state.status, expectedStatus);
  assert.equal(state.mascotImageKey, expectedMascot);
  assert.doesNotMatch(state.headline, /连续错过|\d+次/, "home copy must not expose a punitive missed count");
}

const completion = recovery({ minute: 25, completed: true });
const completedRecords = records({
  session: activeSession({ recoveryCadenceStartedAt: atMinute(25), completedRecoveryCount: 1 }),
  reminderEvents: [reminder(1, 10), reminder(2, 20)],
  recoverySessions: [completion]
});
const justCompleted = deriveHomeCompanionState(completedRecords, atMinute(26));
assert.equal(justCompleted.status, "recovery-complete", "effective recovery may briefly show positive feedback");
assert.equal(justCompleted.mascotImageKey, "fresh");
assert.equal(justCompleted.consecutiveMissedRecoveryOpportunities, 0, "effective recovery resets misses");
assert.equal(justCompleted.primaryAction.key, "view-eye-use-timing");

const expiredCompletion = deriveHomeCompanionState(completedRecords, atMinute(28));
assert.equal(expiredCompletion.status, "active-calm", "completion feedback must not permanently replace behavior state");
assert.equal(expiredCompletion.mascotImageKey, "calm");

const incomplete = deriveHomeCompanionState(
  records({ reminderEvents: [reminder(1, 10)], recoverySessions: [recovery({ minute: 15, completed: false })] }),
  atMinute(20)
);
assert.equal(incomplete.consecutiveMissedRecoveryOpportunities, 1, "incomplete recovery must not reset misses");

const invalidCompleted = recovery({ minute: 15, completed: true });
invalidCompleted.durationSeconds = 5;
const invalidCompletionState = deriveHomeCompanionState(
  records({ reminderEvents: [reminder(1, 10)], recoverySessions: [invalidCompleted] }),
  atMinute(20)
);
assert.equal(invalidCompletionState.consecutiveMissedRecoveryOpportunities, 1, "an invalid short completed record must not reset misses");

const futureCompleted = recovery({ minute: 25, completed: true });
const futureCompletionState = deriveHomeCompanionState(
  records({ reminderEvents: [reminder(1, 10)], recoverySessions: [futureCompleted] }),
  atMinute(20)
);
assert.equal(futureCompletionState.consecutiveMissedRecoveryOpportunities, 1, "a future completed record must not reset current behavior");

const activeCompletion = deriveHomeCompanionState(completedRecords, atMinute(26));
assert.equal(activeCompletion.consecutiveMissedRecoveryOpportunities, 0, "active completed recovery is still effective recovery");

const paused = deriveHomeCompanionState(
  records({
    session: activeSession({ pausedAt: atMinute(19) }),
    reminderEvents: [reminder(1, 10)]
  }),
  atMinute(50)
);
assert.equal(paused.consecutiveMissedRecoveryOpportunities, 0, "paused time must not create another missed cycle");

const deduped = deriveHomeCompanionState(
  records({ reminderEvents: [reminder(1, 10), reminder(1, 11, "reminder-duplicate")] }),
  atMinute(20)
);
assert.equal(deduped.consecutiveMissedRecoveryOpportunities, 1, "the same reminder cycle counts at most once");
assert.deepEqual(
  deriveHomeCompanionState(JSON.parse(JSON.stringify(records({ reminderEvents: [reminder(1, 10)] }))), atMinute(20)),
  deriveHomeCompanionState(records({ reminderEvents: [reminder(1, 10)] }), atMinute(20)),
  "refreshing from the same local records should produce the same state"
);

const customInterval = deriveHomeCompanionState(
  records({
    session: activeSession({ activeReminderIntervalMinutes: 25 }),
    reminderEvents: [reminder(1, 25)]
  }),
  atMinute(50)
);
assert.equal(customInterval.consecutiveMissedRecoveryOpportunities, 1, "the active session custom interval drives cycles");

const missesAfterPositiveWindow = deriveHomeCompanionState(
  records({
    session: activeSession({ recoveryCadenceStartedAt: atMinute(25), completedRecoveryCount: 1 }),
    reminderEvents: [
      reminder(1, 35, "after-1"),
      reminder(2, 45, "after-2"),
      reminder(3, 55, "after-3")
    ],
    recoverySessions: [completion]
  }),
  atMinute(65)
);
assert.equal(missesAfterPositiveWindow.status, "tired", "later behavior must replace temporary completion feedback");
assert.equal(missesAfterPositiveWindow.consecutiveMissedRecoveryOpportunities, 3);

const storage = memoryStorage();
saveLocalRecords(records({ reminderEvents: [reminder(1, 10)] }), storage);
const beforeBackup = deriveHomeCompanionState(loadLocalRecords(storage), atMinute(20));
const backup = exportLocalRecords(loadLocalRecords(storage));
clearLocalRecords(storage);
assert.equal(deriveHomeCompanionState(loadLocalRecords(storage), atMinute(20)).status, "idle");
importLocalRecords(backup, storage);
assert.deepEqual(
  deriveHomeCompanionState(loadLocalRecords(storage), atMinute(20)),
  beforeBackup,
  "export, clear, and import should restore the derived companion state"
);

const growthStorage = memoryStorage();
const growthSession = startEyeUseSession(
  { activeReminderIntervalMinutes: 10 },
  growthStorage,
  startedAt
).eyeUseSessions[0];
let lastReward;
for (const startMinute of [1, 2, 3, 4]) {
  const flow = createOffScreenRecoveryState(
    { eyeUseSessionId: growthSession.id, origin: "reminder" },
    atMinute(startMinute)
  );
  lastReward = completeOffScreenRecovery(flow, growthStorage, atMinute(startMinute + 0.5)).recoverySession;
}
assert.equal(loadLocalRecords(growthStorage).mascotState.energy, 84, "full mascot rewards should stop at the daily cap");
assert.equal(lastReward.rewardLevel, "none", "completion after the daily cap remains recorded without more growth reward");

const activeGrowthStorage = memoryStorage();
for (const startMinute of [1, 2]) {
  const flow = createOffScreenRecoveryState({ origin: "active" }, atMinute(startMinute));
  completeOffScreenRecovery(flow, activeGrowthStorage, atMinute(startMinute + 0.5));
}
const activeGrowthRecords = loadLocalRecords(activeGrowthStorage);
assert.equal(activeGrowthRecords.mascotState.energy, 62, "active recovery gives only one small reward in a short repeat window");
assert.deepEqual(
  activeGrowthRecords.recoverySessions.map((item) => item.rewardLevel),
  ["small", "none"],
  "short repeated active recovery must not encourage grinding"
);

const appSource = await readFile(new URL("../src/app.js", import.meta.url), "utf8");
assert.match(appSource, /deriveHomeCompanionState/, "home renderer should consume the behavior selector");
const homeConfigSource = appSource.slice(appSource.indexOf("home: {"), appSource.indexOf("plans: {"));
assert.doesNotMatch(homeConfigSource, /mood:|mascot:/, "home must not retain fixed mascot or mood configuration");
assert.match(appSource, /renderEyeUseTimingPanel\(homeCompanionState\)/);
assert.match(appSource, /data-open-recovery-selection/);
const homeCtaHandler = appSource.slice(
  appSource.indexOf('document.querySelector("[data-open-recovery-selection]")'),
  appSource.indexOf('document.querySelectorAll(\'input[name="eye-use-scene"]\')')
);
assert.match(homeCtaHandler, /window\.location\.hash = "recovery-method-selection"/);
assert.doesNotMatch(homeCtaHandler, /startOffScreenRecovery|createOffScreenRecoveryState|launchRecoveryMethod/, "home CTA must not start a countdown");
for (const [startMarker, endMarker, pageName] of [
  ["function renderFocusPage", "function renderRecoveryMethodSelectionPage", "focus page"],
  ["function renderRecoveryMethodSelectionPage", "function renderOffScreenRecoveryPage", "recovery method selection page"],
  ["function renderOffScreenRecoveryPage", "function refreshOffScreenRecovery", "off-screen countdown page"]
]) {
  const source = appSource.slice(appSource.indexOf(startMarker), appSource.indexOf(endMarker));
  assert.doesNotMatch(source, /renderMascotImage|mascot-image/, `${pageName} must not render a mascot`);
}

console.log("Smoke issue11 passed: home companion state follows durable local behavior records.");
