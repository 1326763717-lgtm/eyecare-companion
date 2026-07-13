import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  completeOffScreenRecovery,
  completeGuidedRecovery,
  createGuidedRecoveryState,
  createInitialLocalRecords,
  createOffScreenRecoveryState,
  getEyeUseSessionTiming,
  getRecoveryReminderState,
  loadLocalRecords,
  pauseEyeUseSession,
  postponeRecoveryReminder,
  recordRecoveryReminderShown,
  resumeEyeUseSession,
  saveLocalRecords,
  startEyeUseSession
} from "../src/localData.js";
import { calculateDailyEyeUseMetrics } from "../src/eyeUseMetrics.js";
import { RECOVERY_METHOD_TYPES, startRecoveryMethod } from "../src/recoveryMethods.js";

function createMemoryStorage() {
  const items = new Map();
  return {
    getItem(key) { return items.has(key) ? items.get(key) : null; },
    setItem(key, value) { items.set(key, String(value)); },
    removeItem(key) { items.delete(key); }
  };
}

const storage = createMemoryStorage();
const startedAt = "2026-07-11T02:00:00.000Z";
const session = startEyeUseSession(
  { sceneType: "reading", activeReminderIntervalMinutes: 40 },
  storage,
  startedAt
).eyeUseSessions[0];

assert.equal(getRecoveryReminderState(session, [], "2026-07-11T02:39:59.000Z").shouldShow, false);
const initialDue = getRecoveryReminderState(session, [], "2026-07-11T02:40:00.000Z");
assert.equal(initialDue.shouldShow, true, "initial cadence should show reminder number one at 40 minutes");
assert.equal(initialDue.reminderNumber, 1);
assert.equal(initialDue.cadenceStartedAt, startedAt);

recordRecoveryReminderShown(session.id, initialDue.cadenceStartedAt, initialDue.reminderNumber, storage, "2026-07-11T02:40:00.000Z");
recordRecoveryReminderShown(session.id, initialDue.cadenceStartedAt, initialDue.reminderNumber, storage, "2026-07-11T02:40:01.000Z");
postponeRecoveryReminder(session.id, initialDue.cadenceStartedAt, initialDue.reminderNumber, "2026-07-11T02:45:00.000Z", storage, "2026-07-11T02:40:10.000Z");

let reminderRecords = loadLocalRecords(storage);
assert.equal(getRecoveryReminderState(session, reminderRecords.reminderEvents, "2026-07-11T02:44:59.000Z").shouldShow, false, "a postponement should keep its cadence quiet");
assert.equal(getRecoveryReminderState(session, reminderRecords.reminderEvents, "2026-07-11T02:45:00.000Z").shouldShow, true, "a postponement should expire within its cadence");
assert.equal(reminderRecords.reminderEvents.filter((event) => event.type === "reminder_shown").length, 1, "same cadence and reminder number are idempotent");

const offScreenState = createOffScreenRecoveryState({ eyeUseSessionId: session.id }, "2026-07-11T02:40:00.000Z");
const completed = completeOffScreenRecovery(offScreenState, storage, "2026-07-11T02:40:30.000Z");
assert.equal(completed.recoverySession?.completed, true, "a completed recovery should reset the active cadence");
const sessionAfterRecovery = loadLocalRecords(storage).eyeUseSessions.find((item) => item.id === session.id);
assert.equal(sessionAfterRecovery.recoveryCadenceStartedAt, "2026-07-11T02:40:30.000Z");

const resetDue = getRecoveryReminderState(sessionAfterRecovery, loadLocalRecords(storage).reminderEvents, "2026-07-11T03:20:30.000Z");
assert.equal(resetDue.shouldShow, true, "a reset cadence should produce its own reminder number one");
assert.equal(resetDue.reminderNumber, 1);
assert.notEqual(resetDue.cadenceStartedAt, initialDue.cadenceStartedAt);
recordRecoveryReminderShown(session.id, resetDue.cadenceStartedAt, resetDue.reminderNumber, storage, "2026-07-11T03:20:30.000Z");
recordRecoveryReminderShown(session.id, resetDue.cadenceStartedAt, resetDue.reminderNumber, storage, "2026-07-11T03:20:31.000Z");
postponeRecoveryReminder(session.id, resetDue.cadenceStartedAt, resetDue.reminderNumber, "2026-07-11T03:25:30.000Z", storage, "2026-07-11T03:20:40.000Z");

reminderRecords = loadLocalRecords(storage);
const shownEvents = reminderRecords.reminderEvents.filter((event) => event.type === "reminder_shown");
const postponedEvents = reminderRecords.reminderEvents.filter((event) => event.type === "reminder_postponed");
assert.equal(shownEvents.length, 2, "different cadences keep two reminder number one events");
assert.ok(shownEvents.every((event) => event.eyeUseSessionId === session.id));
assert.equal(new Set(shownEvents.map((event) => event.cadenceStartedAt)).size, 2, "cadence identity is persisted on new reminder events");
assert.equal(postponedEvents.length, 2, "postponements from separate cadences never overwrite each other");
assert.equal(getRecoveryReminderState(sessionAfterRecovery, reminderRecords.reminderEvents, "2026-07-11T03:25:29.000Z").shouldShow, false);
assert.equal(getRecoveryReminderState(sessionAfterRecovery, reminderRecords.reminderEvents, "2026-07-11T03:25:30.000Z").shouldShow, true);
recordRecoveryReminderShown(session.id, resetDue.cadenceStartedAt, resetDue.reminderNumber, storage, "2026-07-11T03:25:31.000Z");
assert.equal(loadLocalRecords(storage).reminderEvents.filter((event) => event.type === "reminder_shown").length, 2, "reload-safe deduplication keeps one event per cadence identity");

const legacyStorage = createMemoryStorage();
const legacySession = {
  ...sessionAfterRecovery,
  recoveryCadenceStartedAt: "2026-07-11T02:40:30.000Z"
};
saveLocalRecords({
  ...createInitialLocalRecords("2026-07-11T03:20:30.000Z"),
  eyeUseSessions: [legacySession],
  reminderEvents: [{
    id: "legacy-shown",
    type: "reminder_shown",
    eyeUseSessionId: legacySession.id,
    reminderNumber: 1,
    createdAt: "2026-07-11T02:40:00.000Z"
  }]
}, legacyStorage);
const legacyRecords = loadLocalRecords(legacyStorage);
const legacyDue = getRecoveryReminderState(legacyRecords.eyeUseSessions[0], legacyRecords.reminderEvents, "2026-07-11T03:20:30.000Z");
assert.equal(legacyDue.shouldShow, true, "a legacy event before the current cadence cannot suppress a new reminder");
recordRecoveryReminderShown(legacySession.id, legacyDue.cadenceStartedAt, legacyDue.reminderNumber, legacyStorage, "2026-07-11T03:20:30.000Z");
assert.equal(loadLocalRecords(legacyStorage).reminderEvents.filter((event) => event.type === "reminder_shown").length, 2, "legacy events without cadenceStartedAt remain loadable and preserve history");

const pausedStorage = createMemoryStorage();
const pausedSession = startEyeUseSession(
  { sceneType: "reading", activeReminderIntervalMinutes: 40 },
  pausedStorage,
  startedAt
).eyeUseSessions[0];
pauseEyeUseSession(pausedSession.id, pausedStorage, "2026-07-11T02:20:00.000Z");
let pausedRecords = loadLocalRecords(pausedStorage);
assert.equal(getRecoveryReminderState(pausedRecords.eyeUseSessions[0], [], "2026-07-11T02:40:00.000Z").shouldShow, false, "paused sessions never create reminders");
resumeEyeUseSession(pausedSession.id, pausedStorage, "2026-07-11T02:40:00.000Z");
pausedRecords = loadLocalRecords(pausedStorage);
let resumedSession = pausedRecords.eyeUseSessions[0];
assert.equal(resumedSession.recoveryCadenceStartedAt, "2026-07-11T02:20:00.000Z", "resuming shifts the cadence by the completed pause duration");
assert.equal(getRecoveryReminderState(resumedSession, [], "2026-07-11T02:40:00.000Z").shouldShow, false, "resuming does not immediately make a 20-minute session due");
assert.equal(getRecoveryReminderState(resumedSession, [], "2026-07-11T02:59:59.000Z").shouldShow, false);
assert.equal(getRecoveryReminderState(resumedSession, [], "2026-07-11T03:00:00.000Z").shouldShow, true);
assert.equal(getEyeUseSessionTiming(resumedSession, "2026-07-11T03:00:00.000Z").elapsedSeconds, 40 * 60, "effective eye-use time excludes the 20-minute pause");

pauseEyeUseSession(pausedSession.id, pausedStorage, "2026-07-11T03:10:00.000Z");
resumeEyeUseSession(pausedSession.id, pausedStorage, "2026-07-11T03:20:00.000Z");
resumedSession = loadLocalRecords(pausedStorage).eyeUseSessions[0];
assert.equal(resumedSession.recoveryCadenceStartedAt, "2026-07-11T02:30:00.000Z", "multiple pauses each shift cadence exactly once");
assert.equal(getRecoveryReminderState(resumedSession, [], "2026-07-11T03:09:59.000Z").shouldShow, false);
assert.equal(getRecoveryReminderState(resumedSession, [], "2026-07-11T03:10:00.000Z").shouldShow, true);
const metricsAfterPauses = calculateDailyEyeUseMetrics({
  ...createInitialLocalRecords("2026-07-11T03:10:00.000Z"),
  eyeUseSessions: [resumedSession]
}, new Date("2026-07-11T03:10:00.000Z"));
assert.equal(metricsAfterPauses.totalEyeUseMinutes, 40, "pause tracking is not double-deducted by issue10 metrics");

const recoveryAfterPauses = createOffScreenRecoveryState({ eyeUseSessionId: pausedSession.id }, "2026-07-11T03:10:00.000Z");
completeOffScreenRecovery(recoveryAfterPauses, pausedStorage, "2026-07-11T03:10:30.000Z");
pauseEyeUseSession(pausedSession.id, pausedStorage, "2026-07-11T03:20:30.000Z");
resumeEyeUseSession(pausedSession.id, pausedStorage, "2026-07-11T03:30:30.000Z");
resumedSession = loadLocalRecords(pausedStorage).eyeUseSessions[0];
assert.equal(getRecoveryReminderState(resumedSession, [], "2026-07-11T04:00:29.000Z").shouldShow, false, "a new cadence after recovery still freezes during later pauses");
assert.equal(getRecoveryReminderState(resumedSession, [], "2026-07-11T04:00:30.000Z").shouldShow, true);

const guidedStorage = createMemoryStorage();
const guidedSession = startEyeUseSession(
  { sceneType: "reading", activeReminderIntervalMinutes: 40 },
  guidedStorage,
  "2026-07-11T05:00:00.000Z"
).eyeUseSessions[0];
for (const [type, completedAt] of [
  [RECOVERY_METHOD_TYPES.BREATHING, "2026-07-11T05:01:00.000Z"],
  [RECOVERY_METHOD_TYPES.EYE_MOVEMENT, "2026-07-11T05:02:45.000Z"]
]) {
  const startedAt = type === RECOVERY_METHOD_TYPES.BREATHING
    ? "2026-07-11T05:00:00.000Z"
    : "2026-07-11T05:02:00.000Z";
  const guidedState = createGuidedRecoveryState({ type, eyeUseSessionId: guidedSession.id }, startedAt);
  const guidedCompletion = completeGuidedRecovery(guidedState, guidedStorage, completedAt);
  assert.equal(guidedCompletion.recoverySession?.completed, true, `${type} should complete after its configured duration`);
  assert.equal(
    loadLocalRecords(guidedStorage).eyeUseSessions[0].recoveryCadenceStartedAt,
    completedAt,
    `${type} completion should create a fresh cadence identity`
  );
}

for (const [type, target] of [
  [RECOVERY_METHOD_TYPES.OFF_SCREEN, "off-screen-recovery"],
  [RECOVERY_METHOD_TYPES.BREATHING, "guided-recovery"],
  [RECOVERY_METHOD_TYPES.EYE_MOVEMENT, "guided-recovery"]
]) {
  const launch = startRecoveryMethod(type, { origin: "reminder", returnTo: "focus", eyeUseSessionId: session.id }, "2026-07-11T02:45:00.000Z");
  assert.equal(launch.launchTarget, target, `${type} should dispatch through the shared issue7/9 launcher`);
}

const appSource = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
assert.match(appSource, /recovery-method-selection/);
assert.match(appSource, /function renderRecoveryMethodSelectionPage/);
assert.match(appSource, /RECOVERY_METHOD_TYPES\.OFF_SCREEN[\s\S]*const secondary = methods\.filter/, "selection should place the off-screen method ahead of both secondary choices");
assert.match(appSource, /origin: "reminder", returnTo: "focus"/);
assert.match(appSource, /window\.location\.hash = "recovery-method-selection"/);
assert.match(appSource, /document\.visibilityState === "visible"[\s\S]*routeOverdueRecoveryReminder/);
assert.match(appSource, /postponeRecoveryReminder\([\s\S]*window\.location\.hash = "focus"/);
assert.match(appSource, /"recovery-method-selection"[\s\S]*nav\.hidden = isImmersivePage/);
assert.doesNotMatch(appSource, /data-reminder-method[^\n]*data-start-recovery/);

console.log("Smoke recovery reminder passed: cadence identities, legacy events, paused cadence, and recovery dispatch are consistent.");
