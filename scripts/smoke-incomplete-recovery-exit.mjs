import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  completeOffScreenRecovery,
  createOffScreenRecoveryState,
  exitOffScreenRecovery,
  loadLocalRecords,
  RECOVERY_EXIT_REASON_USER_EXIT,
  startEyeUseSession
} from "../src/localData.js";

function createMemoryStorage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key)
  };
}

const storage = createMemoryStorage();
const eyeUseSession = startEyeUseSession(
  { sceneType: "reading", activeReminderIntervalMinutes: 40 },
  storage,
  "2026-07-11T04:00:00.000Z"
).eyeUseSessions[0];
const recovery = createOffScreenRecoveryState(
  { eyeUseSessionId: eyeUseSession.id, returnTo: "focus" },
  "2026-07-11T04:40:00.000Z"
);

let result = exitOffScreenRecovery(recovery, storage, "2026-07-11T04:40:12.900Z");
assert.ok(result.recoverySession.id);
assert.equal(result.recoverySession.eyeUseSessionId, eyeUseSession.id);
assert.equal(result.recoverySession.type, "off-screen-30");
assert.equal(result.recoverySession.startTime, recovery.startTime);
assert.equal(result.recoverySession.endTime, "2026-07-11T04:40:12.900Z");
assert.equal(result.recoverySession.durationSeconds, 12, "actual elapsed duration is timestamp-based");
assert.equal(result.recoverySession.completed, false);
assert.equal(result.recoverySession.exitReason, RECOVERY_EXIT_REASON_USER_EXIT);
assert.equal(result.recoverySession.rewardGranted, false);
assert.equal(result.recoverySession.createdAt, "2026-07-11T04:40:12.900Z");

exitOffScreenRecovery(recovery, storage, "2026-07-11T04:40:14.000Z");
let records = loadLocalRecords(storage);
assert.equal(records.recoverySessions.length, 1, "repeated exit creates only one incomplete record");
assert.equal(records.recoverySessions.filter((session) => !session.completed).length, 1, "incomplete count remains derivable");
assert.equal(records.eyeUseSessions[0].completedRecoveryCount, 0, "incomplete recovery does not increment completed count");
assert.equal(records.eyeUseSessions[0].endTime, null, "original eye-use timing remains active");

result = completeOffScreenRecovery(recovery, storage, "2026-07-11T04:40:30.000Z");
records = loadLocalRecords(storage);
assert.equal(result.recoverySession.completed, false, "an exited flow cannot later become completed");
assert.equal(records.recoverySessions.length, 1, "completed and incomplete records are mutually exclusive per flow");

const standaloneStorage = createMemoryStorage();
const standaloneRecovery = createOffScreenRecoveryState({ returnTo: "recovery" }, "2026-07-11T05:00:00.000Z");
exitOffScreenRecovery(standaloneRecovery, standaloneStorage, "2026-07-11T05:00:07.000Z");
records = loadLocalRecords(standaloneStorage);
assert.equal(records.eyeUseSessions.length, 0, "standalone exit never creates a false eye-use session");
assert.equal(records.recoverySessions[0].eyeUseSessionId, null);

const appSource = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
const countdownMarkup = appSource.slice(
  appSource.indexOf("function renderOffScreenRecoveryPage"),
  appSource.indexOf("function refreshOffScreenRecovery")
);
assert.match(countdownMarkup, /data-exit-recovery/, "countdown always exposes an emergency exit entry");
assert.match(countdownMarkup, /data-confirm-exit/, "exit uses a light confirmation to prevent accidental records");
assert.match(appSource, /返回低干扰专注页/, "active eye-use timing can return to the focus page");
assert.match(appSource, /没关系，稍后我再轻轻提醒你。/);
assert.doesNotMatch(appSource, /你没有完成任务|恢复失败|必须继续|近视风险|治疗近视/);

console.log("Smoke issue8 passed: emergency exit is confirmed, idempotent, timestamp-based, gentle, and reward-free.");
