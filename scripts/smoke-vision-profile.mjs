import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  clearLocalRecords,
  createInitialLocalRecords,
  exportLocalRecords,
  importLocalRecords,
  loadLocalRecords,
  saveLocalRecords,
  saveVisionProfile,
  visionProfileToFormValues
} from "../src/localData.js";
import { calculateDailyEyeUseMetrics } from "../src/eyeUseMetrics.js";
import { deriveHomeCompanionState } from "../src/homeCompanion.js";
import {
  renderVisionProfilePanel,
  shouldPreserveActiveVisionProfileForm,
  shouldRefreshForVisibilityChange
} from "../src/app.js";

const indexMarkup = readFileSync(new URL("../index.html", import.meta.url), "utf8");
assert.match(
  indexMarkup,
  /src\/app\.js\?v=issue12-vision-profile-input-fix-2/,
  "the vision-profile input fix must use a fresh asset URL so browsers do not keep the one-digit implementation"
);
assert.match(
  indexMarkup,
  /src\/styles\.css\?v=issue12-vision-profile-numeric-display-fix-2/,
  "the vision-profile summary font fix must use a fresh asset URL so mobile browsers do not keep clipping 521 to 5"
);

function createMemoryStorage() {
  const items = new Map();
  return {
    getItem(key) { return items.has(key) ? items.get(key) : null; },
    setItem(key, value) { items.set(key, String(value)); },
    removeItem(key) { items.delete(key); }
  };
}

const NOW = "2026-07-13T08:00:00.000Z";
const TODAY = "2026-07-13";
const storage = createMemoryStorage();
const initial = loadLocalRecords(storage);

assert.deepEqual(initial.visionProfile, {
  leftMyopiaDegree: null,
  rightMyopiaDegree: null,
  leftAstigmatism: null,
  rightAstigmatism: null,
  wearsGlasses: null,
  lastCheckDate: null,
  updatedAt: null
}, "initial vision profile should be entirely optional and empty");

const oneField = saveVisionProfile({ leftMyopiaDegree: "300" }, storage, NOW, TODAY);
assert.equal(oneField.visionProfile.leftMyopiaDegree, -3, "300-degree myopia input should use the existing diopter storage unit");
assert.equal(oneField.visionProfile.rightMyopiaDegree, null, "unfilled right-eye myopia should remain null");
assert.equal(oneField.visionProfile.updatedAt, NOW, "successful save should update updatedAt");

const multiDigitRegression = saveVisionProfile({ leftMyopiaDegree: "521" }, storage, "2026-07-13T08:30:00.000Z", TODAY);
assert.equal(multiDigitRegression.visionProfile.leftMyopiaDegree, -5.21, "the full 521-degree value must be saved, not only its first digit");
assert.equal(visionProfileToFormValues(multiDigitRegression.visionProfile).leftMyopiaDegree, "521", "the full 521-degree value must round-trip back to the form");

const bothEyes = saveVisionProfile({
  leftMyopiaDegree: "0",
  rightMyopiaDegree: "425",
  leftAstigmatism: "0",
  rightAstigmatism: "100",
  wearsGlasses: "false",
  lastCheckDate: "2026-07-01"
}, storage, "2026-07-13T09:00:00.000Z", TODAY);
assert.equal(bothEyes.visionProfile.leftMyopiaDegree, 0, "zero myopia should remain distinct from null");
assert.equal(bothEyes.visionProfile.rightMyopiaDegree, -4.25, "left and right myopia should save independently");
assert.equal(bothEyes.visionProfile.leftAstigmatism, 0, "zero astigmatism should remain distinct from null");
assert.equal(bothEyes.visionProfile.rightAstigmatism, 1, "astigmatism should use the existing diopter storage unit");
assert.equal(bothEyes.visionProfile.wearsGlasses, false, "false glasses selection should persist");
assert.equal(bothEyes.visionProfile.lastCheckDate, "2026-07-01", "last check date should persist");

assert.equal(loadLocalRecords(storage).visionProfile.rightMyopiaDegree, -4.25, "saved profile should survive reload");
assert.deepEqual(visionProfileToFormValues(loadLocalRecords(storage).visionProfile), {
  leftMyopiaDegree: "0",
  rightMyopiaDegree: "425",
  leftAstigmatism: "0",
  rightAstigmatism: "100",
  wearsGlasses: "false",
  lastCheckDate: "2026-07-01"
}, "stored diopters should be presented as familiar degree values in the form");

const glassesStates = [true, false, null];
for (const wearsGlasses of glassesStates) {
  const saved = saveVisionProfile({ wearsGlasses }, storage, NOW, TODAY);
  assert.equal(saved.visionProfile.wearsGlasses, wearsGlasses, `wearsGlasses should preserve ${wearsGlasses}`);
}

const validBeforeInvalidEdit = saveVisionProfile({ rightMyopiaDegree: "500" }, storage, NOW, TODAY).visionProfile;
for (const [input, expectedMessage] of [
  [{ lastCheckDate: "2026-07-14" }, /不能晚于今天/],
  [{ leftMyopiaDegree: "2001" }, /0–2000/],
  [{ rightAstigmatism: "1001" }, /0–1000/],
  [{ leftMyopiaDegree: "abc" }, /请输入整数/]
]) {
  assert.throws(() => saveVisionProfile(input, storage, NOW, TODAY), expectedMessage);
  assert.deepEqual(loadLocalRecords(storage).visionProfile, validBeforeInvalidEdit, "invalid edit should not overwrite the last valid profile");
}

const edited = saveVisionProfile({ leftAstigmatism: "75", wearsGlasses: "true" }, storage, "2026-07-13T10:00:00.000Z", TODAY);
assert.equal(edited.visionProfile.leftAstigmatism, 0.75, "saved profile should be editable");
assert.equal(edited.visionProfile.wearsGlasses, true, "true glasses selection should persist");

const exported = exportLocalRecords(edited);
assert.deepEqual(JSON.parse(exported).records.visionProfile, edited.visionProfile, "export should include VisionProfile with numeric and null semantics intact");

clearLocalRecords(storage);
assert.equal(loadLocalRecords(storage).visionProfile.leftAstigmatism, null, "clear should restore an empty vision profile");
assert.equal(loadLocalRecords(storage).visionProfile.wearsGlasses, null, "clear should restore an unselected glasses value");
assert.equal(importLocalRecords(exported, storage).visionProfile.leftAstigmatism, 0.75, "import should restore VisionProfile");

const legacyBackupWithoutVisionProfile = JSON.parse(exportLocalRecords(createInitialLocalRecords(NOW)));
delete legacyBackupWithoutVisionProfile.records.visionProfile;
assert.deepEqual(
  importLocalRecords(JSON.stringify(legacyBackupWithoutVisionProfile), storage).visionProfile,
  createInitialLocalRecords(NOW).visionProfile,
  "backup without VisionProfile should use the safe empty default"
);

const legacyPlaceholderBackup = JSON.parse(exportLocalRecords(createInitialLocalRecords(NOW)));
legacyPlaceholderBackup.records.visionProfile = {
  leftMyopiaDegree: null,
  rightMyopiaDegree: null,
  leftAstigmatism: null,
  rightAstigmatism: null,
  wearsGlasses: false,
  lastCheckDate: null,
  updatedAt: null
};
assert.equal(
  importLocalRecords(JSON.stringify(legacyPlaceholderBackup), storage).visionProfile.wearsGlasses,
  null,
  "legacy false placeholder should migrate to an unselected glasses value"
);

const behaviorRecords = {
  ...createInitialLocalRecords(NOW),
  eyeUseSessions: [{
    id: "eye-use-1", planId: null, sceneType: "reading", startTime: "2026-07-13T07:00:00.000Z",
    endTime: null, durationMinutes: null, pausedAt: null, accumulatedPausedMilliseconds: 0,
    pauseIntervals: [], activeReminderIntervalMinutes: 40, completedRecoveryCount: 0,
    recoveryCadenceStartedAt: "2026-07-13T07:00:00.000Z", createdAt: "2026-07-13T07:00:00.000Z"
  }]
};
const withProfile = { ...behaviorRecords, visionProfile: edited.visionProfile };
assert.deepEqual(
  calculateDailyEyeUseMetrics(withProfile, new Date(NOW)),
  calculateDailyEyeUseMetrics(behaviorRecords, new Date(NOW)),
  "vision profile should not change eye-use load or recovery rhythm"
);
assert.deepEqual(
  deriveHomeCompanionState(withProfile, new Date(NOW)),
  deriveHomeCompanionState(behaviorRecords, new Date(NOW)),
  "vision profile should not change the home mascot or companion state"
);

const emptyProfileMarkup = renderVisionProfilePanel({ profile: createInitialLocalRecords(NOW).visionProfile });
const formMarkup = renderVisionProfilePanel({ profile: createInitialLocalRecords(NOW).visionProfile, editorOpen: true });
const visibleVisionProfileMarkup = `${emptyProfileMarkup}\n${formMarkup}`;
assert.equal(
  shouldRefreshForVisibilityChange({ visibilityState: "visible", isVisionProfileEditing: true, activePageId: "mine" }),
  false,
  "returning from a mobile keyboard or date picker must not replace an active vision-profile form"
);
assert.equal(
  shouldRefreshForVisibilityChange({ visibilityState: "visible", isVisionProfileEditing: true, activePageId: "data" }),
  true,
  "a stale vision-profile editor flag must not suppress visibility refreshes on other pages"
);
assert.equal(
  shouldPreserveActiveVisionProfileForm({ activePageId: "mine", isVisionProfileEditing: true, hasActiveForm: true }),
  true,
  "an unrelated app render must not replace a vision-profile form while the user is typing"
);
assert.equal(
  shouldPreserveActiveVisionProfileForm({ activePageId: "mine", isVisionProfileEditing: true, hasActiveForm: false }),
  false,
  "opening the editor must still render the form for the first time"
);
assert.match(visibleVisionProfileMarkup, /视力档案/);
assert.match(visibleVisionProfileMarkup, /选填/);
assert.match(visibleVisionProfileMarkup, /默认保存在当前设备中/);
assert.match(visibleVisionProfileMarkup, /不参与医学风险评分/);
assert.match(visibleVisionProfileMarkup, /如需了解视力状况，请以专业验光或医疗机构意见为准/);
assert.match(formMarkup, /inputmode="numeric"/);
assert.match(formMarkup, /data-vision-profile-action="back"[^>]*aria-label="返回我的"/);
assert.doesNotMatch(visibleVisionProfileMarkup, /近视风险(?!评分)|视力改善|配镜方案|正常度数|异常度数/);

console.log("Smoke issue12 passed: optional local VisionProfile saves, validates, backs up, restores, and stays outside behavior logic.");
