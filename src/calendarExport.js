const CALENDAR_PRODID = "-//Tongxin Guardian//EyeCare Companion PWA//ZH-CN";
const CALENDAR_DESCRIPTION = "打开瞳心守护，开始用眼计时。计时开始后的恢复节奏由App内提醒负责。";

const WEEKDAY_CODES = Object.freeze({
  0: "SU",
  1: "MO",
  2: "TU",
  3: "WE",
  4: "TH",
  5: "FR",
  6: "SA",
  7: "SU"
});
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export class CalendarExportError extends Error {
  constructor(message, code) {
    super(message);
    this.name = "CalendarExportError";
    this.code = code;
  }
}

function pad(value) {
  return String(value).padStart(2, "0");
}

function formatLocalDateTime(date, time) {
  const [hours, minutes] = time.split(":").map(Number);
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}T${pad(hours)}${pad(minutes)}00`;
}

function formatUtcDateTime(date) {
  return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`;
}

function escapeCalendarText(value) {
  return String(value)
    .replace(/\\/g, "\\\\")
    .replace(/\r\n|\r|\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

function foldCalendarLine(line) {
  const encoder = new TextEncoder();
  const folded = [];
  let chunk = "";
  let chunkBytes = 0;
  let byteLimit = 75;

  for (const character of line) {
    const characterBytes = encoder.encode(character).length;

    if (chunk && chunkBytes + characterBytes > byteLimit) {
      folded.push(chunk);
      chunk = " ";
      chunkBytes = 1;
      byteLimit = 75;
    }

    chunk += character;
    chunkBytes += characterBytes;
  }

  if (chunk) folded.push(chunk);
  return folded;
}

function firstMatchingDate(fromDate, weekdays) {
  const allowedDays = new Set(weekdays.map((weekday) => (Number(weekday) === 7 ? 0 : Number(weekday))));

  for (let offset = 0; offset < 7; offset += 1) {
    const candidate = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate() + offset);
    if (allowedDays.has(candidate.getDay())) return candidate;
  }

  return null;
}

function calendarWeekdays(weekdays) {
  const normalized = [
    ...new Set(
      (Array.isArray(weekdays) ? weekdays : [])
        .map(Number)
        .filter((weekday) => Number.isInteger(weekday) && weekday >= 0 && weekday <= 7)
        .map((weekday) => (weekday === 7 ? 0 : weekday))
    )
  ];
  return normalized.sort((left, right) => (left === 0 ? 7 : left) - (right === 0 ? 7 : right));
}

function addLocalDays(date, days) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

function stableUid(planId) {
  const encodedId = encodeURIComponent(planId).replace(/%/g, "").toLowerCase();
  return `tongxin-plan-${encodedId}@eyecare-companion.local`;
}

export function sanitizeCalendarFileName(planName) {
  const normalizedName = String(planName || "")
    .normalize("NFKC")
    .replace(/[<>:"/\\|?*\u0000-\u001f\u007f,;]+/g, "-")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[.\s-]+|[.\s-]+$/g, "");
  const safeName = Array.from(normalizedName || "protection-plan").slice(0, 64).join("");
  return `tongxin-${safeName}.ics`;
}

/**
 * DTSTART/DTEND intentionally use floating local time (no Z and no TZID).
 * Calendar apps therefore interpret the plan clock time in the user's current calendar timezone.
 */
export function createProtectionPlanCalendar(plan, { fromDate = new Date(), now = new Date() } = {}) {
  if (!plan || typeof plan.id !== "string" || !plan.id.trim()) {
    throw new CalendarExportError("请先保存护眼计划，再导出日历提醒。", "unsaved_plan");
  }

  const normalizedWeekdays = calendarWeekdays(plan.weekdays);
  if (normalizedWeekdays.length === 0) {
    throw new CalendarExportError("请先为护眼计划选择至少一个适用星期。", "missing_weekdays");
  }

  if (!TIME_PATTERN.test(plan.startTime) || !TIME_PATTERN.test(plan.endTime)) {
    throw new CalendarExportError("请先填写有效的计划开始和结束时间。", "invalid_time");
  }

  const firstDate = firstMatchingDate(fromDate, normalizedWeekdays);
  const [startHours, startMinutes] = plan.startTime.split(":").map(Number);
  const [endHours, endMinutes] = plan.endTime.split(":").map(Number);
  const crossesMidnight = endHours * 60 + endMinutes <= startHours * 60 + startMinutes;
  const endDate = crossesMidnight ? addLocalDays(firstDate, 1) : firstDate;
  const byDay = normalizedWeekdays.map((weekday) => WEEKDAY_CODES[weekday]).join(",");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:${CALENDAR_PRODID}`,
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${stableUid(plan.id)}`,
    `DTSTAMP:${formatUtcDateTime(now)}`,
    `DTSTART:${formatLocalDateTime(firstDate, plan.startTime)}`,
    `DTEND:${formatLocalDateTime(endDate, plan.endTime)}`,
    `SUMMARY:${escapeCalendarText(`瞳心守护｜开始${plan.name}用眼计时`)}`,
    `DESCRIPTION:${escapeCalendarText(CALENDAR_DESCRIPTION)}`,
    `RRULE:FREQ=WEEKLY;BYDAY=${byDay}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "TRIGGER:PT0M",
    "DESCRIPTION:打开瞳心守护并开始用眼计时",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR"
  ];

  return {
    content: `${lines.flatMap(foldCalendarLine).join("\r\n")}\r\n`,
    fileName: sanitizeCalendarFileName(plan.name),
    firstOccurrenceDate: firstDate
  };
}

export function downloadCalendarFile(
  calendar,
  {
    documentRef = globalThis.document,
    urlApi = globalThis.URL,
    BlobCtor = globalThis.Blob,
    scheduleCleanup = globalThis.setTimeout
  } = {}
) {
  const blob = new BlobCtor([calendar.content], { type: "text/calendar;charset=utf-8" });
  const objectUrl = urlApi.createObjectURL(blob);
  const anchor = documentRef.createElement("a");

  anchor.href = objectUrl;
  anchor.download = calendar.fileName;
  anchor.rel = "noopener";
  anchor.style = "display:none";
  documentRef.body.append(anchor);

  try {
    anchor.click();
  } finally {
    anchor.remove();
    scheduleCleanup(() => urlApi.revokeObjectURL(objectUrl), 1000);
  }
}
