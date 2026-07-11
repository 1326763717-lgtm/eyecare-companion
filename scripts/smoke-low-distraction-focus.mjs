import assert from "node:assert/strict";
import {
  endEyeUseSession,
  getEyeUseSessionTiming,
  loadLocalRecords,
  pauseEyeUseSession,
  resumeEyeUseSession,
  startEyeUseSession
} from "../src/localData.js";

function createMemoryStorage() {
  const items = new Map();

  return {
    getItem(key) {
      return items.has(key) ? items.get(key) : null;
    },
    setItem(key, value) {
      items.set(key, String(value));
    },
    removeItem(key) {
      items.delete(key);
    }
  };
}

const storage = createMemoryStorage();
const startedAt = "2026-07-11T02:00:00.000Z";
const session = startEyeUseSession(
  { sceneType: "reading", activeReminderIntervalMinutes: 40 },
  storage,
  startedAt
).eyeUseSessions[0];

let timing = getEyeUseSessionTiming(session, "2026-07-11T02:17:42.000Z");
assert.equal(timing.elapsedSeconds, 1062, "returning should recompute elapsed time from the stored start time");
assert.equal(timing.secondsUntilRecovery, 1338, "next recovery should use the session reminder interval");

pauseEyeUseSession(session.id, storage, "2026-07-11T02:20:00.000Z");
let records = loadLocalRecords(storage);
timing = getEyeUseSessionTiming(records.eyeUseSessions[0], "2026-07-11T02:35:00.000Z");
assert.equal(timing.elapsedSeconds, 1200, "elapsed time should stop while the session is paused");
assert.equal(timing.isPaused, true, "paused state should be observable");

resumeEyeUseSession(session.id, storage, "2026-07-11T02:35:00.000Z");
records = loadLocalRecords(storage);
timing = getEyeUseSessionTiming(records.eyeUseSessions[0], "2026-07-11T02:40:00.000Z");
assert.equal(timing.elapsedSeconds, 1500, "resuming should exclude the paused duration from elapsed time");

endEyeUseSession(session.id, storage, "2026-07-11T02:45:00.000Z");
records = loadLocalRecords(storage);
assert.equal(records.eyeUseSessions[0].endTime, "2026-07-11T02:45:00.000Z", "ending should close the active session");
assert.equal(records.eyeUseSessions[0].durationMinutes, 30, "ending should persist active eye-use minutes only");

console.log("Smoke low-distraction focus passed: return, pause, resume, and end use stored timestamps.");
