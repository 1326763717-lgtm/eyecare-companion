import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  advanceOffScreenRecoveryState,
  completeOffScreenRecovery,
  createOffScreenRecoveryState,
  getEyeUseSessionTiming,
  getOffScreenRecoveryTiming,
  loadLocalRecords,
  startEyeUseSession
} from "../src/localData.js";

function createMemoryStorage() {
  const items = new Map();
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => items.set(key, String(value)),
    removeItem: (key) => items.delete(key)
  };
}

assert.equal(loadLocalRecords(createMemoryStorage()).recoverySessions.length, 0, "no recovery starts without an explicit selection");

const storage = createMemoryStorage();
const eyeUseSession = startEyeUseSession(
  { sceneType: "reading", activeReminderIntervalMinutes: 40 },
  storage,
  "2026-07-11T02:00:00.000Z"
).eyeUseSessions[0];
const recovery = createOffScreenRecoveryState(
  { eyeUseSessionId: eyeUseSession.id, returnTo: "focus" },
  "2026-07-11T02:40:00.000Z"
);

assert.equal(recovery.status, "countdown", "explicit start creates an in-progress recovery state");
assert.equal(getOffScreenRecoveryTiming(recovery, recovery.startTime).remainingSeconds, 30, "countdown starts at 30 seconds");
assert.deepEqual(
  getOffScreenRecoveryTiming(recovery, "2026-07-11T02:40:12.900Z"),
  { elapsedSeconds: 12, remainingSeconds: 18, canConfirm: false },
  "remaining time is derived from timestamps"
);
assert.equal(
  getOffScreenRecoveryTiming(recovery, "2026-07-11T02:40:30.000Z").remainingSeconds,
  0,
  "returning after leaving the page catches up from the original start time"
);
assert.equal(
  advanceOffScreenRecoveryState(recovery, "2026-07-11T02:40:30.000Z").status,
  "awaiting-confirmation",
  "countdown expiry enters an explicit awaiting-confirmation state"
);
assert.equal(loadLocalRecords(storage).recoverySessions.length, 0, "expiry alone does not create a completed record");

let result = completeOffScreenRecovery(recovery, storage, "2026-07-11T02:40:29.999Z");
assert.equal(result.recoverySession, null, "completion cannot be confirmed before 30 seconds");
assert.equal(loadLocalRecords(storage).recoverySessions.length, 0, "countdown ending does not automatically create a record");

result = completeOffScreenRecovery(recovery, storage, "2026-07-11T02:40:30.000Z");
assert.equal(result.recoverySession.completed, true, "confirmation creates a completed RecoverySession");
assert.ok(result.recoverySession.id);
assert.equal(result.recoverySession.eyeUseSessionId, eyeUseSession.id);
assert.equal(result.recoverySession.type, "off-screen-30");
assert.equal(result.recoverySession.startTime, recovery.startTime);
assert.equal(result.recoverySession.endTime, "2026-07-11T02:40:30.000Z");
assert.equal(result.recoverySession.durationSeconds, 30);
assert.equal(result.recoverySession.exitReason, null);
assert.equal(result.recoverySession.rewardGranted, true);
assert.equal(result.recoverySession.createdAt, "2026-07-11T02:40:30.000Z");

completeOffScreenRecovery(recovery, storage, "2026-07-11T02:40:31.000Z");
let records = loadLocalRecords(storage);
assert.equal(records.recoverySessions.length, 1, "repeat confirmation is idempotent");
assert.equal(records.eyeUseSessions[0].completedRecoveryCount, 1, "active eye-use session recovery count increments once");
assert.equal(records.eyeUseSessions[0].endTime, null, "active eye-use timing remains active");
assert.equal(
  getEyeUseSessionTiming(records.eyeUseSessions[0], "2026-07-11T02:40:31.000Z").secondsUntilRecovery,
  2399,
  "completed recovery becomes the next reminder cadence origin"
);

const standaloneStorage = createMemoryStorage();
const standaloneRecovery = createOffScreenRecoveryState({ returnTo: "recovery" }, "2026-07-11T03:00:00.000Z");
completeOffScreenRecovery(standaloneRecovery, standaloneStorage, "2026-07-11T03:00:30.000Z");
records = loadLocalRecords(standaloneStorage);
assert.equal(records.eyeUseSessions.length, 0, "standalone recovery never creates a false eye-use session");
assert.equal(records.recoverySessions[0].eyeUseSessionId, null);

const appSource = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
const countdownMarkup = appSource.slice(
  appSource.indexOf("function renderOffScreenRecoveryPage"),
  appSource.indexOf("function refreshOffScreenRecovery")
);
assert.doesNotMatch(countdownMarkup, /renderMascotImage|metric|chart|animation/i, "countdown has no mascot, chart, or stimulating animation");
assert.match(countdownMarkup, /data-exit-recovery/, "countdown exposes an emergency exit interface");

console.log("Smoke issue7 passed: explicit, timestamp-based, confirm-to-complete recovery flow is reusable and idempotent.");
