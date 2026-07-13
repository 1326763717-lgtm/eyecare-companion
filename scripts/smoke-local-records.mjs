import assert from "node:assert/strict";
import {
  BACKUP_KIND,
  LOCAL_RECORDS_STORAGE_KEY,
  clearLocalRecords,
  createInitialLocalRecords,
  exportLocalRecords,
  importLocalRecords,
  loadLocalRecords,
  saveLocalRecords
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
const initialRecords = loadLocalRecords(storage);

assert.equal(initialRecords.protectionPlans.length, 0, "initial local state should start without plans");
assert.equal(initialRecords.eyeUseSessions.length, 0, "initial local state should start without eye-use sessions");
assert.equal(initialRecords.recoverySessions.length, 0, "initial local state should start without recovery sessions");
assert.equal(initialRecords.dailySummaries.length, 0, "initial local state should start without daily summaries");
assert.equal(initialRecords.mascotState.level, 1, "initial local state should include mascot state");
assert.equal(initialRecords.visionProfile.wearsGlasses, null, "initial local state should keep optional vision profile fields empty");
assert.ok(storage.getItem(LOCAL_RECORDS_STORAGE_KEY), "loading should create durable local records");

const recordsWithData = saveLocalRecords(
  {
    ...createInitialLocalRecords("2026-07-10T00:00:00.000Z"),
    protectionPlans: [
      {
        id: "plan-1",
        name: "阅读",
        sceneType: "reading",
        weekdays: [1, 2, 3],
        startTime: "19:00",
        endTime: "20:00",
        reminderIntervalMinutes: 40,
        enabled: true
      }
    ],
    eyeUseSessions: [
      {
        id: "eye-use-1",
        planId: "plan-1",
        sceneType: "reading",
        startTime: "2026-07-10T11:00:00.000Z",
        endTime: null,
        durationMinutes: null,
        activeReminderIntervalMinutes: 40,
        completedRecoveryCount: 0,
        createdAt: "2026-07-10T11:00:00.000Z"
      }
    ],
    recoverySessions: [
      {
        id: "recovery-1",
        eyeUseSessionId: "eye-use-1",
        type: "off-screen",
        startTime: "2026-07-10T11:40:00.000Z",
        endTime: "2026-07-10T11:40:30.000Z",
        durationSeconds: 30,
        completed: true,
        exitReason: null,
        rewardGranted: true,
        createdAt: "2026-07-10T11:40:30.000Z"
      }
    ],
    dailySummaries: [
      {
        date: "2026-07-10",
        totalEyeUseMinutes: 40,
        recoveryCount: 1,
        completedRecoveryCount: 1,
        incompleteRecoveryCount: 0,
        eyeUseLoad: 38,
        recoveryRhythm: 64,
        streakDays: 1
      }
    ],
    mascotState: {
      level: 2,
      energy: 72,
      currentForm: "seedling",
      badges: ["first-recovery"],
      streakDays: 1,
      updatedAt: "2026-07-10T11:40:30.000Z"
    },
    visionProfile: {
      leftMyopiaDegree: -1.5,
      rightMyopiaDegree: -1.25,
      leftAstigmatism: 0,
      rightAstigmatism: 0,
      wearsGlasses: true,
      lastCheckDate: "2026-07-01",
      updatedAt: "2026-07-10T11:00:00.000Z"
    }
  },
  storage
);

const reloadedRecords = loadLocalRecords(storage);
assert.equal(reloadedRecords.protectionPlans[0].name, "阅读", "records should persist after reloading storage");
assert.equal(reloadedRecords.eyeUseSessions.length, 1, "eye-use sessions should persist");
assert.equal(reloadedRecords.recoverySessions.length, 1, "recovery sessions should persist");
assert.equal(reloadedRecords.dailySummaries.length, 1, "daily summaries should persist");
assert.equal(reloadedRecords.mascotState.level, 2, "mascot state should persist");
assert.equal(reloadedRecords.visionProfile.wearsGlasses, true, "vision profile should persist");

const exportedPayload = exportLocalRecords(recordsWithData);
const parsedPayload = JSON.parse(exportedPayload);
assert.equal(parsedPayload.kind, BACKUP_KIND, "export should identify the local-record backup format");
assert.equal(parsedPayload.records.protectionPlans[0].id, "plan-1", "export should contain protection plans");
assert.equal(parsedPayload.records.recoverySessions[0].completed, true, "export should contain recovery sessions");
assert.match(exportedPayload, /\n  "records": \{/, "export should be readable JSON");

clearLocalRecords(storage);
const clearedRecords = loadLocalRecords(storage);
assert.equal(clearedRecords.protectionPlans.length, 0, "clear should remove protection plans");
assert.equal(clearedRecords.recoverySessions.length, 0, "clear should remove recovery sessions");
assert.equal(clearedRecords.mascotState.level, 1, "clear should restore initial mascot state");

const restoredRecords = importLocalRecords(exportedPayload, storage);
assert.equal(restoredRecords.protectionPlans[0].id, "plan-1", "import should restore protection plans");
assert.equal(restoredRecords.recoverySessions[0].id, "recovery-1", "import should restore recovery sessions");
assert.equal(restoredRecords.dailySummaries[0].date, "2026-07-10", "import should restore daily summaries");
assert.equal(restoredRecords.visionProfile.lastCheckDate, "2026-07-01", "import should restore vision profile");

assert.throws(() => importLocalRecords("{not-json", storage), SyntaxError, "invalid imports should fail clearly");

console.log("Smoke local records passed: persistence, export, import, and clear behavior work.");
