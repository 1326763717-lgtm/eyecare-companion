import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  buildSevenDayTrend,
  calculateDailyEyeUseMetrics,
  getEyeUseLoadStatus,
  getHomeIndicatorStatuses,
  getRecoveryRhythmStatus,
  matchReminderCompletions
} from "../src/eyeUseMetrics.js";
import {
  clearLocalRecords,
  createInitialLocalRecords,
  exportLocalRecords,
  importLocalRecords,
  loadLocalRecords,
  saveLocalRecords
} from "../src/localData.js";
import { renderMetricCard } from "../src/app.js";

function at(day, hour = 0, minute = 0) {
  return new Date(2026, 6, day, hour, minute, 0, 0);
}

function iso(day, hour = 0, minute = 0) {
  return at(day, hour, minute).toISOString();
}

function session(id, startDay, startHour, startMinute, endDay, endHour, endMinute, extra = {}) {
  return {
    id,
    startTime: iso(startDay, startHour, startMinute),
    endTime: endDay == null ? null : iso(endDay, endHour, endMinute),
    activeReminderIntervalMinutes: 40,
    accumulatedPausedMilliseconds: 0,
    pausedAt: null,
    ...extra
  };
}

function recovery(id, eyeUseSessionId, day, hour, minute, completed = true) {
  return {
    id,
    eyeUseSessionId,
    type: "off-screen-30",
    startTime: iso(day, hour, minute),
    endTime: new Date(at(day, hour, minute).getTime() + 30_000).toISOString(),
    completed,
    createdAt: new Date(at(day, hour, minute).getTime() + 30_000).toISOString()
  };
}

function reminder(id, eyeUseSessionId, reminderNumber, day, hour, minute) {
  return { id, type: "reminder_shown", eyeUseSessionId, reminderNumber, createdAt: iso(day, hour, minute) };
}

function records(input = {}) {
  return {
    ...createInitialLocalRecords(iso(13)),
    eyeUseSessions: input.eyeUseSessions || [],
    recoverySessions: input.recoverySessions || [],
    reminderEvents: input.reminderEvents || []
  };
}

function memoryStorage() {
  const values = new Map();
  return {
    getItem(key) { return values.get(key) ?? null; },
    setItem(key, value) { values.set(key, String(value)); },
    removeItem(key) { values.delete(key); }
  };
}

const now = at(13, 12);
const empty = calculateDailyEyeUseMetrics(records(), now);
assert.equal(empty.hasData, false, "no records should produce a true no-data model");
assert.equal(empty.eyeUseLoadStatus, "暂无记录");
assert.equal(empty.recoveryRhythmStatus, "暂无记录");
assert.equal(typeof empty.eyeUseLoad, "number", "no-data display markers must not pollute the numeric model");

const ended = calculateDailyEyeUseMetrics(records({
  eyeUseSessions: [session("ended", 13, 8, 0, 13, 9, 0)]
}), now);
assert.equal(ended.totalEyeUseMinutes, 60, "ended sessions should use start and end timestamps");
assert.equal(ended.longestContinuousEyeUseMinutes, 60);

const ongoing = calculateDailyEyeUseMetrics(records({
  eyeUseSessions: [session("ongoing", 13, 11, 0, null, 0, 0)]
}), now);
assert.equal(ongoing.totalEyeUseMinutes, 60, "ongoing sessions should calculate through explicit now");
assert.ok(ongoing.components.overdue > 0, "an active overdue session should add overdue load");

const paused = calculateDailyEyeUseMetrics(records({
  eyeUseSessions: [session("paused", 13, 8, 0, 13, 10, 0, {
    accumulatedPausedMilliseconds: 30 * 60_000,
    pauseIntervals: [{ startTime: iso(13, 8, 30), endTime: iso(13, 9, 0) }]
  })]
}), now);
assert.equal(paused.totalEyeUseMinutes, 90, "pause intervals must not count as effective eye use");
assert.equal(paused.longestContinuousEyeUseMinutes, 60, "a pause should split continuous eye use");

const upgradedLegacyPause = calculateDailyEyeUseMetrics(records({
  eyeUseSessions: [session("upgraded-pause", 13, 8, 0, 13, 10, 0, {
    accumulatedPausedMilliseconds: 40 * 60_000,
    pauseIntervals: [{ startTime: iso(13, 9, 0), endTime: iso(13, 9, 10) }]
  })]
}), now);
assert.equal(
  upgradedLegacyPause.totalEyeUseMinutes,
  80,
  "new pause intervals must not hide legacy accumulated pause time after import or refresh"
);

const recoverySplit = calculateDailyEyeUseMetrics(records({
  eyeUseSessions: [session("recovery-split", 13, 8, 0, 13, 10, 0)],
  recoverySessions: [recovery("split-point", "recovery-split", 13, 9, 0, true)]
}), now);
assert.equal(recoverySplit.totalEyeUseMinutes, 120);
assert.equal(recoverySplit.longestContinuousEyeUseMinutes, 60, "completed recovery should reset continuous eye use");

const currentlyPaused = calculateDailyEyeUseMetrics(records({
  eyeUseSessions: [session("currently-paused", 13, 10, 0, null, 0, 0, { pausedAt: iso(13, 10, 40) })]
}), now);
assert.equal(currentlyPaused.totalEyeUseMinutes, 40, "a currently paused session should stop at pausedAt");
assert.equal(currentlyPaused.components.overdue, 0, "paused sessions must not accrue overdue load");

const crossMidnightRecords = records({
  eyeUseSessions: [session("midnight", 12, 21, 30, 13, 0, 30)]
});
const beforeMidnight = calculateDailyEyeUseMetrics(crossMidnightRecords, now, at(12));
const afterMidnight = calculateDailyEyeUseMetrics(crossMidnightRecords, now, at(13));
assert.equal(beforeMidnight.totalEyeUseMinutes, 150, "cross-midnight sessions should be split on local dates");
assert.equal(afterMidnight.totalEyeUseMinutes, 30);
assert.equal(beforeMidnight.nightEyeUseMinutes, 120, "night time should begin at local 22:00");
assert.equal(afterMidnight.nightEyeUseMinutes, 30, "night time should continue through local 06:00");

const cappedLoad = calculateDailyEyeUseMetrics(records({
  eyeUseSessions: [session("long", 13, 0, 0, null, 0, 0, { activeReminderIntervalMinutes: 25 })]
}), now);
assert.equal(cappedLoad.eyeUseLoad, 100, "eye-use load must be capped at 100");
assert.ok(Object.values(cappedLoad.components).every((value) => Number.isFinite(value) && value >= 0));

assert.equal(getEyeUseLoadStatus(29), "较轻");
assert.equal(getEyeUseLoadStatus(30), "适中");
assert.equal(getEyeUseLoadStatus(59), "适中");
assert.equal(getEyeUseLoadStatus(60), "偏高");
assert.equal(getEyeUseLoadStatus(79), "偏高");
assert.equal(getEyeUseLoadStatus(80), "适合尽快休息");
assert.equal(getEyeUseLoadStatus(100, true, { home: true }), "适合休息");

const linkedRecords = records({
  eyeUseSessions: [session("linked", 13, 8, 0, 13, 10, 0)],
  reminderEvents: [
    reminder("shown-1", "linked", 1, 13, 8, 40),
    reminder("shown-duplicate", "linked", 1, 13, 8, 41),
    reminder("shown-2", "linked", 2, 13, 9, 20)
  ],
  recoverySessions: [
    recovery("completed-1", "linked", 13, 8, 45, true),
    recovery("incomplete", "linked", 13, 9, 25, false),
    recovery("completed-2", "linked", 13, 9, 30, true),
    recovery("active", null, 13, 10, 0, true)
  ]
});
const matching = matchReminderCompletions(linkedRecords.reminderEvents, linkedRecords.recoverySessions);
assert.equal(matching.reminders.length, 2, "the same reminder cycle should count once");
assert.equal(matching.matches.length, 2, "each completed recovery should match at most one prior reminder");
assert.ok(matching.matches.every(({ recovery: item }) => item.completed), "incomplete recovery must not match");
assert.ok(matching.matches.every(({ recovery: item }) => item.eyeUseSessionId), "active recovery without a session must not impersonate reminder completion");
assert.equal(
  matchReminderCompletions(
    [reminder("later-reminder", "linked", 3, 13, 10, 30)],
    [recovery("earlier-completion", "linked", 13, 10, 20, true)]
  ).matches.length,
  0,
  "a completion before its reminder must not be matched"
);
const resetCadenceMatching = matchReminderCompletions(
  [
    reminder("cadence-first", "linked", 1, 13, 8, 40),
    reminder("cadence-reset", "linked", 1, 13, 9, 20)
  ],
  [
    recovery("cadence-completed-first", "linked", 13, 8, 45, true),
    recovery("cadence-completed-second", "linked", 13, 9, 25, true)
  ]
);
assert.equal(resetCadenceMatching.reminders.length, 2, "the same reminder number after a completed recovery starts a new cadence");
assert.equal(resetCadenceMatching.matches.length, 2);
const linkedMetrics = calculateDailyEyeUseMetrics(linkedRecords, now);
assert.equal(linkedMetrics.reminderShownCount, 2);
assert.equal(linkedMetrics.completedAfterReminder, 2);
assert.equal(linkedMetrics.recoveryCount, 4);
assert.equal(linkedMetrics.completedRecoveryCount, 3);
assert.equal(linkedMetrics.incompleteRecoveryCount, 1);
assert.ok(linkedMetrics.recoveryRhythm >= 0 && linkedMetrics.recoveryRhythm <= 100);

assert.equal(getRecoveryRhythmStatus(39), "可以慢慢建立");
assert.equal(getRecoveryRhythmStatus(40), "还可以更稳定");
assert.equal(getRecoveryRhythmStatus(69), "还可以更稳定");
assert.equal(getRecoveryRhythmStatus(70), "节奏不错");
assert.equal(getRecoveryRhythmStatus(89), "节奏不错");
assert.equal(getRecoveryRhythmStatus(90), "保持得很好");
assert.equal(getRecoveryRhythmStatus(90, true, { home: true }), "节奏不错", "home should use status-level copy only");
assert.equal(getRecoveryRhythmStatus(0, false), "暂无记录");

const sevenDaySessions = Array.from({ length: 7 }, (_, index) =>
  session(`day-${index}`, 7 + index, 8, 0, 7 + index, 8, 40 + (index % 2) * 10)
);
const trend = buildSevenDayTrend(records({ eyeUseSessions: sevenDaySessions }), now);
assert.equal(trend.length, 7, "trend should always contain seven local dates");
assert.equal(trend[6].isToday, true);
assert.equal(trend[6].label, "今天");
assert.ok(trend.every((day) => day.hasData), "seven recorded days should all have values");
const missingTrend = buildSevenDayTrend(records({ eyeUseSessions: [sevenDaySessions[6]] }), now);
assert.equal(missingTrend.filter((day) => !day.hasData).length, 6, "missing dates must remain no-data rather than zero scores");

const firstPass = calculateDailyEyeUseMetrics(linkedRecords, now);
const secondPass = calculateDailyEyeUseMetrics(JSON.parse(JSON.stringify(linkedRecords)), now);
assert.deepEqual(secondPass, firstPass, "refresh/reload should derive the same result from raw records");

const storage = memoryStorage();
saveLocalRecords(linkedRecords, storage);
const beforeExport = calculateDailyEyeUseMetrics(loadLocalRecords(storage), now);
const backup = exportLocalRecords(loadLocalRecords(storage));
clearLocalRecords(storage);
assert.equal(calculateDailyEyeUseMetrics(loadLocalRecords(storage), now).hasData, false, "clear should restore no-data state");
importLocalRecords(backup, storage);
assert.deepEqual(
  calculateDailyEyeUseMetrics(loadLocalRecords(storage), now),
  beforeExport,
  "export, clear, and import should restore metric results"
);

const home = getHomeIndicatorStatuses(linkedRecords, now);
assert.deepEqual(Object.keys(home), ["hasData", "eyeUseLoad", "recoveryRhythm", "completedRecoveryCount"]);
assert.equal(/\d/.test(`${home.eyeUseLoad}${home.recoveryRhythm}`), false, "home interface should expose statuses, not scores");
assert.equal(home.completedRecoveryCount, 3, "home should expose today's completed recoveries separately from attempts");

const homeStatusCard = renderMetricCard({
  label: "恢复节奏",
  value: "可以慢慢建立",
  icon: "coffee",
  tone: "blue",
  displayMode: "status"
});
assert.match(homeStatusCard, /class="metric-value metric-value--status"/);
assert.match(homeStatusCard, />\s*可以慢慢建立\s*</, "home status should render as one readable text value");
assert.doesNotMatch(homeStatusCard, /<i>/, "home status should not be split into the fixed numeric character grid");
const numericMetricCard = renderMetricCard({ label: "默认间隔", value: "40", icon: "clock", tone: "green" });
assert.match(numericMetricCard, /<i>4<\/i><i>0<\/i>/, "existing numeric cards should keep their compact number layout");
const completedRecoveryCard = renderMetricCard({
  label: "恢复节奏",
  value: "3",
  inlineUnit: "次",
  icon: "coffee",
  tone: "blue",
  displayMode: "count"
});
assert.match(completedRecoveryCard, /class="metric-value metric-value--inline-unit metric-value--count"/);
assert.match(completedRecoveryCard, /<i>3<\/i><b class="metric-unit">次<\/b>/);

const appSource = await readFile(new URL("../src/app.js", import.meta.url), "utf8");
const metricSource = await readFile(new URL("../src/eyeUseMetrics.js", import.meta.url), "utf8");
assert.match(appSource, /data-open-metric-help/, "data page should include question-mark help entry points");
assert.match(appSource, /<dialog[\s\S]*metrics-explanation-dialog/, "indicator explanation should use an accessible dialog");
assert.match(appSource, /根据用眼计时和恢复记录估算/);
assert.match(appSource, /不代表医学检测结果/);
assert.doesNotMatch(`${appSource}\n${metricSource}`, /近视风险升高|视力下降|精准检测眼疲劳|眼轴风险|医学标准|改善视力/);

console.log("Smoke issue10 passed: pure local-date metrics, reminder matching, summaries, trends, home statuses, and explanation UI work.");
