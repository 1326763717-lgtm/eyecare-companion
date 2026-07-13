import assert from "node:assert/strict";

import {
  CalendarExportError,
  createProtectionPlanCalendar,
  downloadCalendarFile,
  sanitizeCalendarFileName
} from "../src/calendarExport.js";

const mondayPlan = {
  id: "plan-monday-reading",
  name: "晨间阅读",
  sceneType: "reading",
  weekdays: [1],
  startTime: "08:00",
  endTime: "09:00",
  reminderIntervalMinutes: 40,
  enabled: true
};

const mondayCalendar = createProtectionPlanCalendar(mondayPlan, {
  fromDate: new Date(2026, 6, 13, 12, 0, 0),
  now: new Date("2026-07-13T04:00:00.000Z")
});

assert.match(mondayCalendar.content, /BEGIN:VCALENDAR\r\nVERSION:2\.0\r\n/);
assert.match(mondayCalendar.content, /PRODID:-\/\/Tongxin Guardian\/\/EyeCare Companion PWA\/\/ZH-CN\r\n/);
assert.match(mondayCalendar.content, /CALSCALE:GREGORIAN\r\n/);
assert.match(mondayCalendar.content, /BEGIN:VEVENT\r\n/);
assert.match(mondayCalendar.content, /UID:tongxin-plan-plan-monday-reading@eyecare-companion\.local\r\n/);
assert.match(mondayCalendar.content, /DTSTART:20260713T080000\r\n/);
assert.match(mondayCalendar.content, /DTEND:20260713T090000\r\n/);
assert.match(mondayCalendar.content, /RRULE:FREQ=WEEKLY;BYDAY=MO\r\n/);
assert.match(
  mondayCalendar.content,
  /BEGIN:VALARM\r\nACTION:DISPLAY\r\nTRIGGER:PT0M\r\nDESCRIPTION:打开瞳心守护并开始用眼计时\r\nEND:VALARM\r\n/
);
assert.equal((mondayCalendar.content.match(/BEGIN:VALARM/g) || []).length, 1);
assert.match(mondayCalendar.content, /END:VEVENT\r\nEND:VCALENDAR\r\n$/);

const multiDayCalendar = createProtectionPlanCalendar(
  { ...mondayPlan, id: "plan-multi", weekdays: [5, 1, 3, 7] },
  {
    fromDate: new Date(2026, 6, 14, 12, 0, 0),
    now: new Date("2026-07-14T04:00:00.000Z")
  }
);

assert.match(multiDayCalendar.content, /DTSTART:20260715T080000\r\n/);
assert.match(multiDayCalendar.content, /RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR,SU\r\n/);

const sundayZeroCalendar = createProtectionPlanCalendar(
  { ...mondayPlan, id: "plan-sunday-zero", weekdays: [0] },
  { fromDate: new Date(2026, 6, 13), now: new Date("2026-07-13T00:00:00.000Z") }
);
const sundaySevenCalendar = createProtectionPlanCalendar(
  { ...mondayPlan, id: "plan-sunday-seven", weekdays: [7] },
  { fromDate: new Date(2026, 6, 13), now: new Date("2026-07-13T00:00:00.000Z") }
);
assert.match(sundayZeroCalendar.content, /DTSTART:20260719T080000\r\n[\s\S]*BYDAY=SU\r\n/);
assert.match(sundaySevenCalendar.content, /DTSTART:20260719T080000\r\n[\s\S]*BYDAY=SU\r\n/);

const overnightSpecialPlan = {
  ...mondayPlan,
  id: "plan-special-固定",
  name: "中文很长的晚间阅读计划,含逗号;分号\\反斜线\n换行与更多中文字符用于验证折行",
  weekdays: [1, 3, 5],
  startTime: "23:30",
  endTime: "00:15",
  reminderIntervalMinutes: 40
};
const overnightSpecialCalendar = createProtectionPlanCalendar(overnightSpecialPlan, {
  fromDate: new Date(2026, 6, 13),
  now: new Date("2026-07-13T04:05:06.000Z")
});
const unfoldedSpecialContent = overnightSpecialCalendar.content.replace(/\r\n[ \t]/g, "");
const specialUid = unfoldedSpecialContent.match(/UID:([^\r\n]+)/)?.[1];

assert.match(unfoldedSpecialContent, /DTSTAMP:20260713T040506Z\r\n/);
assert.match(specialUid || "", /^tongxin-plan-plan-special-[a-f0-9]+@eyecare-companion\.local$/);
assert.match(unfoldedSpecialContent, /DTSTART:20260713T233000\r\n/);
assert.match(unfoldedSpecialContent, /DTEND:20260714T001500\r\n/);
assert.doesNotMatch(unfoldedSpecialContent, /DTSTART[^\r\n]*Z/);
assert.match(
  unfoldedSpecialContent,
  /SUMMARY:瞳心守护｜开始中文很长的晚间阅读计划\\,含逗号\\;分号\\\\反斜线\\n换行与更多中文字符用于验证折行用眼计时\r\n/
);
assert.match(
  unfoldedSpecialContent,
  /DESCRIPTION:打开瞳心守护，开始用眼计时。计时开始后的恢复节奏由App内提醒负责。\r\n/
);
assert.match(unfoldedSpecialContent, /RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR\r\n/);
assert.doesNotMatch(unfoldedSpecialContent, /MINUTELY|INTERVAL=40|每40分钟/);
assert.equal((unfoldedSpecialContent.match(/BEGIN:VEVENT/g) || []).length, 1);
assert.equal(
  createProtectionPlanCalendar(overnightSpecialPlan, {
    fromDate: new Date(2026, 6, 13),
    now: new Date("2027-01-01T00:00:00.000Z")
  }).content.match(/UID:([^\r\n]+)/)?.[1],
  specialUid,
  "UID should remain stable for the same saved plan id"
);

const physicalLines = overnightSpecialCalendar.content.split("\r\n").filter(Boolean);
assert.ok(
  physicalLines.every((line) => Buffer.byteLength(line, "utf8") <= 75),
  "every folded ICS content line should be at most 75 UTF-8 octets"
);
assert.ok(physicalLines.some((line) => line.startsWith(" ")), "long UTF-8 content should use folded continuation lines");
assert.equal(overnightSpecialCalendar.content.replace(/\r\n/g, "").includes("\n"), false, "ICS should only use CRLF line endings");

const unchangedPlanSnapshot = JSON.stringify(overnightSpecialPlan);
const safeFileName = sanitizeCalendarFileName(' 夜读<>:"/\\|?*\n计划. ');
assert.equal(safeFileName, "tongxin-夜读-计划.ics");
assert.equal(overnightSpecialCalendar.fileName, "tongxin-中文很长的晚间阅读计划-含逗号-分号-反斜线-换行与更多中文字符用于验证折行.ics");
assert.equal(JSON.stringify(overnightSpecialPlan), unchangedPlanSnapshot, "calendar export must not mutate ProtectionPlan");

assert.throws(
  () => createProtectionPlanCalendar({ ...mondayPlan, weekdays: [] }),
  (error) => error instanceof CalendarExportError && error.code === "missing_weekdays",
  "a plan without valid weekdays should be refused with a user-facing calendar export error"
);
assert.throws(
  () => createProtectionPlanCalendar({ ...mondayPlan, id: "" }),
  (error) => error instanceof CalendarExportError && error.code === "unsaved_plan",
  "an unsaved plan draft should not produce an incomplete calendar event"
);

const equalTimeCalendar = createProtectionPlanCalendar(
  { ...mondayPlan, id: "plan-equal-time", startTime: "08:00", endTime: "08:00" },
  { fromDate: new Date(2026, 6, 13), now: new Date("2026-07-13T00:00:00.000Z") }
);
assert.match(equalTimeCalendar.content, /DTEND:20260714T080000\r\n/);

const recordsBoundary = {
  protectionPlans: [structuredClone(mondayPlan)],
  eyeUseSessions: [],
  reminderEvents: []
};
let networkRequestCount = 0;
const originalFetch = globalThis.fetch;
globalThis.fetch = async () => {
  networkRequestCount += 1;
  throw new Error("Calendar export must not use the network");
};
const boundaryCalendar = createProtectionPlanCalendar(recordsBoundary.protectionPlans[0], {
  fromDate: new Date(2026, 6, 13),
  now: new Date("2026-07-13T00:00:00.000Z")
});
globalThis.fetch = originalFetch;
assert.deepEqual(recordsBoundary.eyeUseSessions, []);
assert.deepEqual(recordsBoundary.reminderEvents, []);
assert.equal(networkRequestCount, 0);

const clickedAnchors = [];
const appendedAnchors = [];
const removedAnchors = [];
const revokedUrls = [];
const scheduledCleanups = [];
const fakeDocument = {
  createElement(tagName) {
    assert.equal(tagName, "a");
    const anchor = {
      click() {
        clickedAnchors.push(this);
      },
      remove() {
        removedAnchors.push(this);
      }
    };
    return anchor;
  },
  body: {
    append(anchor) {
      appendedAnchors.push(anchor);
    }
  }
};
const fakeUrlApi = {
  createObjectURL(blob) {
    assert.equal(blob.type, "text/calendar;charset=utf-8");
    return "blob:calendar-export-test";
  },
  revokeObjectURL(url) {
    revokedUrls.push(url);
  }
};

downloadCalendarFile(boundaryCalendar, {
  documentRef: fakeDocument,
  urlApi: fakeUrlApi,
  BlobCtor: Blob,
  scheduleCleanup(callback, delay) {
    scheduledCleanups.push({ callback, delay });
  }
});
assert.equal(appendedAnchors.length, 1);
assert.equal(clickedAnchors.length, 1);
assert.equal(removedAnchors.length, 1);
assert.equal(clickedAnchors[0].download, boundaryCalendar.fileName);
assert.equal(clickedAnchors[0].href, "blob:calendar-export-test");
assert.deepEqual(revokedUrls, [], "the Blob URL should remain available while the browser starts the download");
assert.equal(scheduledCleanups.length, 1);
assert.equal(scheduledCleanups[0].delay, 1000);
scheduledCleanups[0].callback();
assert.deepEqual(revokedUrls, ["blob:calendar-export-test"]);

console.log("Smoke calendar export passed: ICS generation and local download boundaries satisfy issue13.");
