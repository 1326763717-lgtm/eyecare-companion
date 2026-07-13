import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  completeOffScreenRecovery,
  completeGuidedRecovery,
  exitGuidedRecovery,
  loadLocalRecords,
  startEyeUseSession
} from "../src/localData.js";
import {
  RECOVERY_METHOD_CATALOG,
  RECOVERY_METHOD_TYPES,
  recommendRecoveryMethods,
  startRecoveryMethod
} from "../src/recoveryMethods.js";

function memoryStorage() {
  const values = new Map();
  return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)), removeItem: (key) => values.delete(key) };
}

assert.deepEqual(RECOVERY_METHOD_CATALOG.map(({ type }) => type), ["off-screen-30", "breathing-relaxation", "eye-movement-guidance"]);
assert.equal(recommendRecoveryMethods({ sceneType: "reading", hour: 14 })[0].type, RECOVERY_METHOD_TYPES.OFF_SCREEN);
assert.equal(recommendRecoveryMethods({ sceneType: "phone", hour: 23 })[0].type, RECOVERY_METHOD_TYPES.BREATHING);
assert.notEqual(recommendRecoveryMethods({ hour: 12 })[0].type, RECOVERY_METHOD_TYPES.EYE_MOVEMENT);
assert.deepEqual(recommendRecoveryMethods({ sceneType: "reading", hour: 14 }), recommendRecoveryMethods({ sceneType: "reading", hour: 14 }), "ordering is deterministic");

const offScreen = startRecoveryMethod(RECOVERY_METHOD_TYPES.OFF_SCREEN, { origin: "active", returnTo: "recovery" }, "2026-07-11T10:00:00.000Z");
assert.equal(offScreen.launchTarget, "off-screen-recovery", "primary method dispatches to the issue 7 target");
assert.equal(offScreen.state.type, "off-screen-30");
const activeOffScreenStorage = memoryStorage();
const activeOffScreenCompleted = completeOffScreenRecovery(offScreen.state, activeOffScreenStorage, "2026-07-11T10:00:30.000Z").recoverySession;
assert.equal(activeOffScreenCompleted.rewardGranted, false);
assert.equal(activeOffScreenCompleted.rewardLevel, "small", "active issue7 flow receives only a small reward marker");

const repeatLaunch = startRecoveryMethod(RECOVERY_METHOD_TYPES.OFF_SCREEN, { origin: "active" }, "2026-07-11T10:01:00.000Z");
const repeated = completeOffScreenRecovery(repeatLaunch.state, activeOffScreenStorage, "2026-07-11T10:01:30.000Z").recoverySession;
assert.equal(repeated.rewardLevel, "none", "short-interval repeated active recovery is not rewarded");

for (const type of [RECOVERY_METHOD_TYPES.BREATHING, RECOVERY_METHOD_TYPES.EYE_MOVEMENT]) {
  const completedStorage = memoryStorage();
  const launch = startRecoveryMethod(type, { origin: "active" }, "2026-07-11T10:00:00.000Z");
  assert.equal(launch.launchTarget, "guided-recovery");
  const completedAt = type === RECOVERY_METHOD_TYPES.BREATHING ? "2026-07-11T10:01:00.000Z" : "2026-07-11T10:00:45.000Z";
  const completed = completeGuidedRecovery(launch.state, completedStorage, completedAt).recoverySession;
  assert.equal(completed.completed, true);
  assert.equal(completed.eyeUseSessionId, null, "active recovery does not create a false eye-use session");
  assert.equal(completed.rewardGranted, false, "active recovery does not grant a full reminder reward");
  assert.equal(completed.rewardLevel, "small");
  assert.deepEqual(Object.keys(completed).sort(), ["completed", "createdAt", "durationSeconds", "endTime", "exitReason", "eyeUseSessionId", "flowId", "id", "rewardGranted", "rewardLevel", "startTime", "type"].sort());

  const exitedStorage = memoryStorage();
  const exitedLaunch = startRecoveryMethod(type, { origin: "active" }, "2026-07-11T11:00:00.000Z");
  const exited = exitGuidedRecovery(exitedLaunch.state, exitedStorage, "2026-07-11T11:00:08.000Z").recoverySession;
  assert.equal(exited.completed, false);
  assert.equal(exited.exitReason, "user_exit");
  assert.equal(exited.rewardLevel, "none");
  assert.equal(loadLocalRecords(exitedStorage).eyeUseSessions.length, 0);
}

const linkedStorage = memoryStorage();
const linkedEyeUse = startEyeUseSession(
  { sceneType: "phone", activeReminderIntervalMinutes: 40 }, linkedStorage, "2026-07-11T12:00:00.000Z"
).eyeUseSessions[0];
const linkedGuidance = startRecoveryMethod(
  RECOVERY_METHOD_TYPES.BREATHING,
  { origin: "reminder", eyeUseSessionId: linkedEyeUse.id, returnTo: "focus" },
  "2026-07-11T12:40:00.000Z"
);
completeGuidedRecovery(linkedGuidance.state, linkedStorage, "2026-07-11T12:41:00.000Z");
const linkedRecords = loadLocalRecords(linkedStorage);
assert.equal(linkedRecords.eyeUseSessions[0].completedRecoveryCount, 1);
assert.equal(linkedRecords.eyeUseSessions[0].recoveryCadenceStartedAt, "2026-07-11T12:41:00.000Z");
assert.equal(linkedRecords.recoverySessions[0].rewardLevel, "full");

const app = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
const catalog = readFileSync(new URL("../src/recoveryMethods.js", import.meta.url), "utf8");
const recoveryTabSource = app.slice(app.indexOf("function renderRecoveryTab"), app.indexOf("function refreshFocusTiming"));
assert.match(app, /function renderRecoveryTab/);
assert.match(recoveryTabSource, /recovery-recommended-main/);
assert.match(recoveryTabSource, /recommendedTitle/);
assert.doesNotMatch(recoveryTabSource, /当前推荐|recommended\.description|recommended\.recommendationLabel/);
assert.match(app, /launchRecoveryMethod/);
assert.doesNotMatch(recoveryTabSource, /reminder_shown|recordRecoveryReminderShown/);
assert.doesNotMatch(catalog, /document|querySelector|innerHTML/, "catalog and launcher are reusable without Recovery tab DOM");
assert.doesNotMatch(app, /治疗焦虑|改善视力|治疗近视|降低医学风险|快速闪烁|训练关卡|每日任务/);
const styles = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");
assert.match(app, /data-exit-guided/);
assert.match(styles, /prefers-reduced-motion/);

console.log("Smoke issue9 passed: shared catalog, stable recommendations, unified dispatch, active records, and reusable guided flows.");
