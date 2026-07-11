import assert from "node:assert/strict";
import {
  getRecoveryReminderState,
  loadLocalRecords,
  recordRecoveryReminderShown,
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
const session = startEyeUseSession(
  { sceneType: "reading", activeReminderIntervalMinutes: 40 },
  storage,
  "2026-07-11T02:00:00.000Z"
).eyeUseSessions[0];

assert.equal(
  getRecoveryReminderState(session, [], "2026-07-11T02:39:59.000Z").shouldShow,
  false,
  "an active session should not prompt before its reminder interval"
);

const dueState = getRecoveryReminderState(session, [], "2026-07-11T02:40:00.000Z");
assert.equal(dueState.shouldShow, true, "an active session should prompt when its reminder interval is reached");

assert.equal(
  getRecoveryReminderState(session, [], "2026-07-11T02:45:00.000Z").shouldShow,
  true,
  "returning to the app after the interval should immediately expose an overdue reminder"
);

recordRecoveryReminderShown(session.id, dueState.reminderNumber, storage, "2026-07-11T02:40:00.000Z");
recordRecoveryReminderShown(session.id, dueState.reminderNumber, storage, "2026-07-11T02:40:01.000Z");

const records = loadLocalRecords(storage);
assert.equal(records.reminderEvents.length, 1, "the same reminder should create only one local event");
assert.equal(records.reminderEvents[0].type, "reminder_shown");
assert.equal(records.reminderEvents[0].eyeUseSessionId, session.id);

console.log("Smoke recovery reminder passed: due reminders create one local reminder_shown event.");
