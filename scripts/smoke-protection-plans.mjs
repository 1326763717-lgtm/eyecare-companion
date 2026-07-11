import assert from "node:assert/strict";
import {
  createProtectionPlanDraft,
  deleteProtectionPlan,
  getActiveProtectionPlanContext,
  loadLocalRecords,
  PROTECTION_PLAN_TEMPLATES,
  saveProtectionPlan,
  toggleProtectionPlan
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

assert.deepEqual(
  PROTECTION_PLAN_TEMPLATES.map((template) => template.label),
  ["学习", "阅读", "刷手机", "看视频", "自定义"],
  "plan templates should cover the first-version scenes"
);

const draft = createProtectionPlanDraft("reading", "2026-07-10T00:00:00.000Z");
assert.equal(draft.sceneType, "reading", "template draft should carry the selected scene");
assert.equal(draft.reminderIntervalMinutes, 40, "new plans should default to a 40-minute interval");

saveProtectionPlan(
  {
    ...draft,
    name: "晚间阅读",
    weekdays: [5],
    startTime: "20:00",
    endTime: "22:00",
    reminderIntervalMinutes: 60,
    enabled: true
  },
  storage,
  "2026-07-10T10:00:00.000Z"
);

let records = loadLocalRecords(storage);
assert.equal(records.protectionPlans.length, 1, "creating should save one local protection plan");
assert.equal(records.protectionPlans[0].name, "晚间阅读", "created plan should keep the custom name");

saveProtectionPlan(
  {
    ...records.protectionPlans[0],
    name: "周五阅读",
    reminderIntervalMinutes: 25
  },
  storage,
  "2026-07-10T10:05:00.000Z"
);

records = loadLocalRecords(storage);
assert.equal(records.protectionPlans[0].name, "周五阅读", "editing should update the existing plan");
assert.equal(records.protectionPlans[0].reminderIntervalMinutes, 25, "editing should update reminder interval");

saveProtectionPlan(
  {
    ...records.protectionPlans[0],
    reminderIntervalMinutes: 37
  },
  storage,
  "2026-07-10T10:06:00.000Z"
);

records = loadLocalRecords(storage);
assert.equal(records.protectionPlans[0].reminderIntervalMinutes, 37, "custom reminder intervals should persist");

toggleProtectionPlan(records.protectionPlans[0].id, storage);
records = loadLocalRecords(storage);
assert.equal(records.protectionPlans[0].enabled, false, "toggle should disable an enabled plan");

toggleProtectionPlan(records.protectionPlans[0].id, storage);
records = loadLocalRecords(storage);
assert.equal(records.protectionPlans[0].enabled, true, "toggle should re-enable a disabled plan");

const basePlan = records.protectionPlans[0];
saveProtectionPlan(
  {
    name: "周五视频",
    sceneType: "video",
    weekdays: [5],
    startTime: "21:00",
    endTime: "23:00",
    reminderIntervalMinutes: 90,
    enabled: true
  },
  storage,
  "2026-07-10T10:10:00.000Z"
);

records = loadLocalRecords(storage);
const context = getActiveProtectionPlanContext(records.protectionPlans, new Date(2026, 6, 10, 21, 30));

assert.equal(context.activePlans.length, 2, "overlapping enabled plans should share one active context");
assert.deepEqual(
  context.planIds.sort(),
  records.protectionPlans.map((plan) => plan.id).sort(),
  "overlap context should reference both active plans"
);
assert.equal(context.activeReminderIntervalMinutes, 37, "overlap context should use the shortest active interval");

deleteProtectionPlan(basePlan.id, storage);
records = loadLocalRecords(storage);
assert.equal(records.protectionPlans.length, 1, "delete should remove the selected plan");
assert.equal(records.protectionPlans[0].sceneType, "video", "delete should leave unrelated plans intact");

const persistedRecords = loadLocalRecords(storage);
assert.equal(persistedRecords.protectionPlans.length, 1, "plans should persist after reloading local records");

console.log("Smoke protection plans passed: create, edit, enable/disable, delete, and overlap behavior work.");
