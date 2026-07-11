import assert from "node:assert/strict";
import {
  createProtectionPlanDraft,
  getActiveProtectionPlanContext,
  loadLocalRecords,
  saveProtectionPlan,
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
const activeAt = new Date(2026, 6, 11, 20, 30);
const activeAtIso = activeAt.toISOString();

saveProtectionPlan(
  {
    ...createProtectionPlanDraft("reading", activeAtIso),
    name: "晚间阅读",
    weekdays: [activeAt.getDay()],
    startTime: "20:00",
    endTime: "22:00",
    reminderIntervalMinutes: 60,
    enabled: true
  },
  storage,
  activeAtIso
);

const activeContext = getActiveProtectionPlanContext(loadLocalRecords(storage).protectionPlans, activeAt);
startEyeUseSession(
  {
    planId: activeContext.primaryPlanId,
    sceneType: activeContext.sceneType,
    activeReminderIntervalMinutes: activeContext.activeReminderIntervalMinutes
  },
  storage,
  activeAtIso
);

let records = loadLocalRecords(storage);
assert.equal(records.eyeUseSessions.length, 1, "active-plan start should create one local eye-use session");
assert.equal(records.eyeUseSessions[0].planId, records.protectionPlans[0].id, "session should reference the active plan");
assert.equal(records.eyeUseSessions[0].sceneType, "reading", "session should infer the active plan scene");
assert.equal(records.eyeUseSessions[0].activeReminderIntervalMinutes, 60, "session should carry the plan interval");
assert.equal(records.eyeUseSessions[0].endTime, null, "a newly started eye-use session should be active");

const manualStorage = createMemoryStorage();
startEyeUseSession({ sceneType: "phone" }, manualStorage, activeAtIso);
records = loadLocalRecords(manualStorage);
assert.equal(records.eyeUseSessions[0].planId, null, "manual start should not reference a plan");
assert.equal(records.eyeUseSessions[0].sceneType, "phone", "manual start should keep an optional selected scene");
assert.equal(records.eyeUseSessions[0].activeReminderIntervalMinutes, 40, "manual start should use the default interval");

const unclassifiedStorage = createMemoryStorage();
startEyeUseSession({}, unclassifiedStorage, activeAtIso);
records = loadLocalRecords(unclassifiedStorage);
assert.equal(records.eyeUseSessions[0].sceneType, null, "manual start should work without choosing a scene");

console.log("Smoke eye-use timing passed: active-plan and manual starts create local sessions.");
