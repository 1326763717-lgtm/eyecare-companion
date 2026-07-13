export const LOCAL_RECORDS_STORAGE_KEY = "eyecare-companion.local-records.v1";
export const LOCAL_RECORDS_SCHEMA_VERSION = 1;
export const BACKUP_KIND = "eyecare-companion-local-records-backup";
export const REMINDER_INTERVAL_OPTIONS = [25, 40, 60, 90];
export const DEFAULT_REMINDER_INTERVAL_MINUTES = 40;
export const MIN_REMINDER_INTERVAL_MINUTES = 1;
export const MAX_REMINDER_INTERVAL_MINUTES = 240;
export const DEFAULT_PLAN_WEEKDAYS = [1, 2, 3, 4, 5];
export const OFF_SCREEN_RECOVERY_TYPE = "off-screen-30";
export const OFF_SCREEN_RECOVERY_DURATION_SECONDS = 30;
export const RECOVERY_EXIT_REASON_USER_EXIT = "user_exit";
export const GUIDED_RECOVERY_DURATIONS = Object.freeze({
  "breathing-relaxation": 60,
  "eye-movement-guidance": 45
});
export const DAILY_MASCOT_REWARD_POINTS_CAP = 24;

const MASCOT_REWARD_POINTS = Object.freeze({ full: 8, small: 2, none: 0 });
const EFFECTIVE_RECOVERY_DURATION_SECONDS = Object.freeze({
  [OFF_SCREEN_RECOVERY_TYPE]: OFF_SCREEN_RECOVERY_DURATION_SECONDS,
  "off-screen": OFF_SCREEN_RECOVERY_DURATION_SECONDS,
  ...GUIDED_RECOVERY_DURATIONS
});

export const PROTECTION_PLAN_TEMPLATES = [
  {
    id: "learning",
    label: "学习",
    sceneType: "learning",
    defaultName: "学习护眼计划",
    startTime: "19:00",
    endTime: "21:00"
  },
  {
    id: "reading",
    label: "阅读",
    sceneType: "reading",
    defaultName: "阅读护眼计划",
    startTime: "20:00",
    endTime: "21:30"
  },
  {
    id: "phone",
    label: "刷手机",
    sceneType: "phone",
    defaultName: "刷手机护眼计划",
    startTime: "21:00",
    endTime: "22:30"
  },
  {
    id: "video",
    label: "看视频",
    sceneType: "video",
    defaultName: "看视频护眼计划",
    startTime: "20:30",
    endTime: "22:00"
  },
  {
    id: "custom",
    label: "自定义",
    sceneType: "custom",
    defaultName: "自定义护眼计划",
    startTime: "09:00",
    endTime: "10:00"
  }
];

const SCENE_TYPES = PROTECTION_PLAN_TEMPLATES.map((template) => template.sceneType);
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_INPUT_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export const VISION_PROFILE_INPUT_RANGES = Object.freeze({
  myopiaDegree: Object.freeze({ min: 0, max: 2000 }),
  astigmatism: Object.freeze({ min: 0, max: 1000 })
});

export class VisionProfileValidationError extends Error {
  constructor(message, field) {
    super(message);
    this.name = "VisionProfileValidationError";
    this.field = field;
  }
}

function getNowIso() {
  return new Date().toISOString();
}

function getBrowserStorage() {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function asRecord(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}

function createId(prefix) {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }

  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function localDateKey(value) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return null;
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}

function normalizeStoredVisionNumber(value) {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function normalizeStoredVisionProfile(value) {
  const source = asRecord(value);
  const leftMyopiaDegree = normalizeStoredVisionNumber(source.leftMyopiaDegree);
  const rightMyopiaDegree = normalizeStoredVisionNumber(source.rightMyopiaDegree);
  const leftAstigmatism = normalizeStoredVisionNumber(source.leftAstigmatism);
  const rightAstigmatism = normalizeStoredVisionNumber(source.rightAstigmatism);
  const lastCheckDate = typeof source.lastCheckDate === "string" && DATE_INPUT_PATTERN.test(source.lastCheckDate)
    ? source.lastCheckDate
    : null;
  const updatedAt = typeof source.updatedAt === "string" ? source.updatedAt : null;
  const isLegacyFalsePlaceholder = source.wearsGlasses === false &&
    updatedAt === null &&
    leftMyopiaDegree === null &&
    rightMyopiaDegree === null &&
    leftAstigmatism === null &&
    rightAstigmatism === null &&
    lastCheckDate === null;

  return {
    leftMyopiaDegree,
    rightMyopiaDegree,
    leftAstigmatism,
    rightAstigmatism,
    wearsGlasses: isLegacyFalsePlaceholder
      ? null
      : source.wearsGlasses === true || source.wearsGlasses === false ? source.wearsGlasses : null,
    lastCheckDate,
    updatedAt
  };
}

function normalizeOptionalDegreeInput(value, { field, label, max, myopia = false }) {
  if (value === null || value === undefined || value === "" || (typeof value === "string" && value.trim() === "")) return null;
  const number = Number(value);
  if (!Number.isInteger(number)) {
    throw new VisionProfileValidationError(`${label}请输入整数度数。`, field);
  }
  if (number < 0 || number > max) {
    throw new VisionProfileValidationError(`${label}请填写 0–${max} 度之间的整数。`, field);
  }

  if (number === 0) return 0;
  return Number(((myopia ? -number : number) / 100).toFixed(2));
}

function normalizeWearsGlassesInput(value) {
  if (value === null || value === undefined || value === "") return null;
  if (value === true || value === "true") return true;
  if (value === false || value === "false") return false;
  throw new VisionProfileValidationError("请选择是否佩戴眼镜，或保留为未选择。", "wearsGlasses");
}

function normalizeLastCheckDateInput(value, today) {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value !== "string" || !DATE_INPUT_PATTERN.test(value)) {
    throw new VisionProfileValidationError("最近验光日期请使用有效日期。", "lastCheckDate");
  }

  const [year, month, day] = value.split("-").map(Number);
  const candidate = new Date(year, month - 1, day);
  const isCalendarDate = candidate.getFullYear() === year && candidate.getMonth() === month - 1 && candidate.getDate() === day;
  if (!isCalendarDate) {
    throw new VisionProfileValidationError("最近验光日期请使用有效日期。", "lastCheckDate");
  }
  if (value > today) {
    throw new VisionProfileValidationError("最近验光日期不能晚于今天。", "lastCheckDate");
  }
  return value;
}

export function normalizeVisionProfileInput(input = {}, today = localDateKey(new Date())) {
  const source = asRecord(input);
  return {
    leftMyopiaDegree: normalizeOptionalDegreeInput(source.leftMyopiaDegree, {
      field: "leftMyopiaDegree", label: "左眼近视度数", max: VISION_PROFILE_INPUT_RANGES.myopiaDegree.max, myopia: true
    }),
    rightMyopiaDegree: normalizeOptionalDegreeInput(source.rightMyopiaDegree, {
      field: "rightMyopiaDegree", label: "右眼近视度数", max: VISION_PROFILE_INPUT_RANGES.myopiaDegree.max, myopia: true
    }),
    leftAstigmatism: normalizeOptionalDegreeInput(source.leftAstigmatism, {
      field: "leftAstigmatism", label: "左眼散光度数", max: VISION_PROFILE_INPUT_RANGES.astigmatism.max
    }),
    rightAstigmatism: normalizeOptionalDegreeInput(source.rightAstigmatism, {
      field: "rightAstigmatism", label: "右眼散光度数", max: VISION_PROFILE_INPUT_RANGES.astigmatism.max
    }),
    wearsGlasses: normalizeWearsGlassesInput(source.wearsGlasses),
    lastCheckDate: normalizeLastCheckDateInput(source.lastCheckDate, today)
  };
}

function storedMyopiaToInputDegree(value) {
  if (value === null) return "";
  if (value > 20) return String(value);
  return String(Math.round(Math.abs(value) * 100));
}

function storedAstigmatismToInputDegree(value) {
  if (value === null) return "";
  if (Math.abs(value) > 10) return String(value);
  return String(Math.round(Math.abs(value) * 100));
}

export function visionProfileToFormValues(value) {
  const profile = normalizeStoredVisionProfile(value);
  return {
    leftMyopiaDegree: storedMyopiaToInputDegree(profile.leftMyopiaDegree),
    rightMyopiaDegree: storedMyopiaToInputDegree(profile.rightMyopiaDegree),
    leftAstigmatism: storedAstigmatismToInputDegree(profile.leftAstigmatism),
    rightAstigmatism: storedAstigmatismToInputDegree(profile.rightAstigmatism),
    wearsGlasses: profile.wearsGlasses === null ? "" : String(profile.wearsGlasses),
    lastCheckDate: profile.lastCheckDate || ""
  };
}

function getRecoveryRewardPoints(session) {
  const level = session?.rewardLevel || (session?.rewardGranted ? "full" : "none");
  return MASCOT_REWARD_POINTS[level] || 0;
}

function getActiveRecoveryRewardLevel(records, recoveryState, now) {
  let rewardLevel = "full";
  if (recoveryState.origin === "active") {
    const repeatWindowStart = Date.parse(now) - 5 * 60 * 1000;
    const hasRecentActiveCompletion = records.recoverySessions.some(
      (session) => session.completed && session.rewardLevel === "small" && Date.parse(session.endTime) >= repeatWindowStart
    );
    rewardLevel = hasRecentActiveCompletion ? "none" : "small";
  }

  const today = localDateKey(now);
  const rewardedToday = records.recoverySessions
    .filter((session) => session.completed && localDateKey(session.endTime || session.createdAt) === today)
    .reduce((total, session) => total + getRecoveryRewardPoints(session), 0);
  return rewardedToday + MASCOT_REWARD_POINTS[rewardLevel] > DAILY_MASCOT_REWARD_POINTS_CAP
    ? "none"
    : rewardLevel;
}

function applyMascotGrowth(mascotState, rewardLevel, now) {
  const rewardPoints = MASCOT_REWARD_POINTS[rewardLevel] || 0;
  if (rewardPoints === 0) return mascotState;
  const badges = new Set(asArray(mascotState?.badges));
  badges.add("first-recovery");
  return {
    ...mascotState,
    energy: Math.min(100, Math.max(0, Number(mascotState?.energy) || 0) + rewardPoints),
    badges: [...badges],
    updatedAt: now
  };
}

function normalizeSceneType(sceneType) {
  return SCENE_TYPES.includes(sceneType) ? sceneType : "custom";
}

function normalizeReminderInterval(value) {
  const interval = Number(value);
  return Number.isInteger(interval) &&
    interval >= MIN_REMINDER_INTERVAL_MINUTES &&
    interval <= MAX_REMINDER_INTERVAL_MINUTES
    ? interval
    : DEFAULT_REMINDER_INTERVAL_MINUTES;
}

function timestampMilliseconds(value) {
  const milliseconds = Date.parse(value);
  return Number.isFinite(milliseconds) ? milliseconds : null;
}

export function isEffectiveCompletedRecoverySession(session, now = getNowIso()) {
  const requiredDurationSeconds = EFFECTIVE_RECOVERY_DURATION_SECONDS[session?.type];
  const startMilliseconds = timestampMilliseconds(session?.startTime);
  const endMilliseconds = timestampMilliseconds(session?.endTime || session?.createdAt);
  const nowMilliseconds = timestampMilliseconds(now);
  return session?.completed === true &&
    Number.isFinite(requiredDurationSeconds) &&
    Number(session.durationSeconds) >= requiredDurationSeconds &&
    startMilliseconds !== null &&
    endMilliseconds !== null &&
    endMilliseconds >= startMilliseconds &&
    (nowMilliseconds === null || endMilliseconds <= nowMilliseconds);
}

export function getActiveEyeUseSession(records) {
  return [...asArray(records?.eyeUseSessions)]
    .reverse()
    .find((session) => session?.endTime === null) || null;
}

function getRecoveryCadenceStartedAt(session) {
  const recordedCadenceStartedAt = timestampMilliseconds(session?.recoveryCadenceStartedAt);
  if (recordedCadenceStartedAt !== null) return session.recoveryCadenceStartedAt;
  return timestampMilliseconds(session?.startTime) !== null ? session.startTime : null;
}

function isReminderEventInCadence(event, eyeUseSessionId, cadenceStartedAt) {
  if (event?.eyeUseSessionId !== eyeUseSessionId) return false;

  const eventCadenceMilliseconds = timestampMilliseconds(event.cadenceStartedAt);
  const cadenceMilliseconds = timestampMilliseconds(cadenceStartedAt);
  if (eventCadenceMilliseconds !== null && cadenceMilliseconds !== null) {
    return eventCadenceMilliseconds === cadenceMilliseconds;
  }

  // Legacy events did not persist a cadence identity. They only belong to a
  // cadence when they were created on or after that cadence began.
  const createdMilliseconds = timestampMilliseconds(event.createdAt);
  return eventCadenceMilliseconds === null &&
    cadenceMilliseconds !== null &&
    createdMilliseconds !== null &&
    createdMilliseconds >= cadenceMilliseconds;
}

function normalizeTime(value, fallback) {
  return typeof value === "string" && TIME_PATTERN.test(value) ? value : fallback;
}

function normalizeWeekdays(value) {
  const weekdays = asArray(value)
    .map((weekday) => Number(weekday))
    .filter((weekday) => Number.isInteger(weekday) && weekday >= 0 && weekday <= 6);
  const uniqueWeekdays = [...new Set(weekdays)].sort((left, right) => left - right);

  return uniqueWeekdays.length > 0 ? uniqueWeekdays : [...DEFAULT_PLAN_WEEKDAYS];
}

function getTemplateByScene(sceneType) {
  return PROTECTION_PLAN_TEMPLATES.find((template) => template.sceneType === sceneType) || PROTECTION_PLAN_TEMPLATES[4];
}

function timeToMinutes(value) {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

function dateToLocalMinutes(date) {
  return date.getHours() * 60 + date.getMinutes();
}

function isTimeInPlanWindow(plan, at) {
  const currentMinutes = dateToLocalMinutes(at);
  const startMinutes = timeToMinutes(plan.startTime);
  const endMinutes = timeToMinutes(plan.endTime);

  if (startMinutes === endMinutes) {
    return true;
  }

  if (startMinutes < endMinutes) {
    return currentMinutes >= startMinutes && currentMinutes < endMinutes;
  }

  return currentMinutes >= startMinutes || currentMinutes < endMinutes;
}

export function createProtectionPlanDraft(templateId = "learning", now = getNowIso()) {
  const template =
    PROTECTION_PLAN_TEMPLATES.find((candidate) => candidate.id === templateId) || PROTECTION_PLAN_TEMPLATES[0];

  return {
    id: "",
    name: template.defaultName,
    sceneType: template.sceneType,
    weekdays: [...DEFAULT_PLAN_WEEKDAYS],
    startTime: template.startTime,
    endTime: template.endTime,
    reminderIntervalMinutes: DEFAULT_REMINDER_INTERVAL_MINUTES,
    enabled: true,
    createdAt: now,
    updatedAt: now
  };
}

export function normalizeProtectionPlan(value, now = getNowIso()) {
  const source = asRecord(value);
  const sceneType = normalizeSceneType(source.sceneType);
  const template = getTemplateByScene(sceneType);
  const createdAt = typeof source.createdAt === "string" ? source.createdAt : now;

  return {
    id: typeof source.id === "string" && source.id ? source.id : createId("plan"),
    name: typeof source.name === "string" && source.name.trim() ? source.name.trim() : template.defaultName,
    sceneType,
    weekdays: normalizeWeekdays(source.weekdays),
    startTime: normalizeTime(source.startTime, template.startTime),
    endTime: normalizeTime(source.endTime, template.endTime),
    reminderIntervalMinutes: normalizeReminderInterval(source.reminderIntervalMinutes),
    enabled: source.enabled !== false,
    createdAt,
    updatedAt: typeof source.updatedAt === "string" ? source.updatedAt : createdAt
  };
}

export function createProtectionPlan(input, now = getNowIso()) {
  return normalizeProtectionPlan(
    {
      ...input,
      id: createId("plan"),
      createdAt: now,
      updatedAt: now
    },
    now
  );
}

export function getActiveProtectionPlanContext(plans, at = new Date()) {
  const activePlans = asArray(plans)
    .map((plan) => normalizeProtectionPlan(plan))
    .filter((plan) => plan.enabled && plan.weekdays.includes(at.getDay()) && isTimeInPlanWindow(plan, at));

  if (activePlans.length === 0) {
    return {
      activePlans: [],
      planIds: [],
      primaryPlanId: null,
      sceneType: null,
      activeReminderIntervalMinutes: null
    };
  }

  const activeReminderIntervalMinutes = Math.min(
    ...activePlans.map((plan) => plan.reminderIntervalMinutes)
  );
  const primaryPlan = activePlans.find(
    (plan) => plan.reminderIntervalMinutes === activeReminderIntervalMinutes
  );

  return {
    activePlans,
    planIds: activePlans.map((plan) => plan.id),
    primaryPlanId: primaryPlan.id,
    sceneType: primaryPlan.sceneType,
    activeReminderIntervalMinutes
  };
}

export function startEyeUseSession(input = {}, storage = getBrowserStorage(), now = getNowIso()) {
  const records = loadLocalRecords(storage);
  const sceneType = SCENE_TYPES.includes(input.sceneType) ? input.sceneType : null;
  const eyeUseSession = {
    id: createId("eye-use"),
    planId: typeof input.planId === "string" && input.planId ? input.planId : null,
    sceneType,
    startTime: now,
    endTime: null,
    durationMinutes: null,
    pausedAt: null,
    accumulatedPausedMilliseconds: 0,
    pauseIntervals: [],
    activeReminderIntervalMinutes: normalizeReminderInterval(input.activeReminderIntervalMinutes),
    completedRecoveryCount: 0,
    recoveryCadenceStartedAt: now,
    createdAt: now
  };

  return saveLocalRecords(
    { ...records, eyeUseSessions: [...records.eyeUseSessions, eyeUseSession] },
    storage
  );
}

export function getEyeUseSessionTiming(session, now = getNowIso()) {
  const startMilliseconds = timestampMilliseconds(session?.startTime);
  const currentMilliseconds = timestampMilliseconds(session?.pausedAt || session?.endTime || now);
  const pausedMilliseconds = Math.max(0, Number(session?.accumulatedPausedMilliseconds) || 0);
  const elapsedMilliseconds = startMilliseconds !== null && currentMilliseconds !== null
    ? Math.max(0, currentMilliseconds - startMilliseconds - pausedMilliseconds)
    : 0;
  const elapsedSeconds = Number.isFinite(elapsedMilliseconds) ? Math.floor(elapsedMilliseconds / 1000) : 0;
  const reminderSeconds = normalizeReminderInterval(session?.activeReminderIntervalMinutes) * 60;
  const cadenceStartedAt = getRecoveryCadenceStartedAt(session);
  const cadenceStartMilliseconds = timestampMilliseconds(cadenceStartedAt);
  const cadenceElapsedMilliseconds = cadenceStartMilliseconds !== null && currentMilliseconds !== null
    ? Math.max(0, currentMilliseconds - cadenceStartMilliseconds)
    : 0;
  const cadenceElapsedSeconds = Number.isFinite(cadenceElapsedMilliseconds)
    ? Math.floor(cadenceElapsedMilliseconds / 1000)
    : 0;

  return {
    elapsedSeconds,
    cadenceStartedAt,
    cadenceElapsedSeconds,
    secondsUntilRecovery: Math.max(0, reminderSeconds - cadenceElapsedSeconds),
    isPaused: Boolean(session?.pausedAt)
  };
}

export function getRecoveryReminderState(session, reminderEvents = [], now = getNowIso()) {
  const timing = getEyeUseSessionTiming(session, now);
  const reminderSeconds = normalizeReminderInterval(session?.activeReminderIntervalMinutes) * 60;
  const reminderNumber = Math.floor(timing.cadenceElapsedSeconds / reminderSeconds);
  const wasShown = asArray(reminderEvents).some(
    (event) =>
      event.type === "reminder_shown" &&
      event.reminderNumber === reminderNumber &&
      isReminderEventInCadence(event, session?.id, timing.cadenceStartedAt)
  );
  const postponedEvent = [...asArray(reminderEvents)].reverse().find(
    (event) =>
      event.type === "reminder_postponed" &&
      event.reminderNumber === reminderNumber &&
      isReminderEventInCadence(event, session?.id, timing.cadenceStartedAt)
  );
  const postponementExpired = postponedEvent &&
    timestampMilliseconds(now) !== null &&
    timestampMilliseconds(postponedEvent.postponedUntil) !== null &&
    timestampMilliseconds(now) >= timestampMilliseconds(postponedEvent.postponedUntil);

  return {
    reminderNumber,
    cadenceStartedAt: timing.cadenceStartedAt,
    shouldShow:
      Boolean(session?.id) &&
      session.endTime === null &&
      !timing.isPaused &&
      reminderNumber > 0 &&
      (!wasShown || Boolean(postponementExpired))
  };
}

export function postponeRecoveryReminder(
  eyeUseSessionId,
  cadenceStartedAt,
  reminderNumber,
  postponedUntil,
  storage = getBrowserStorage(),
  now = getNowIso()
) {
  const records = loadLocalRecords(storage);
  const existingEvent = records.reminderEvents.find(
    (event) =>
      event.type === "reminder_postponed" &&
      event.reminderNumber === reminderNumber &&
      isReminderEventInCadence(event, eyeUseSessionId, cadenceStartedAt)
  );
  const reminderEvent = {
    ...existingEvent,
    id: existingEvent?.id || createId("reminder-postponed"),
    type: "reminder_postponed",
    eyeUseSessionId,
    cadenceStartedAt,
    reminderNumber,
    postponedUntil,
    createdAt: existingEvent?.createdAt || now,
    updatedAt: now
  };
  const reminderEvents = existingEvent
    ? records.reminderEvents.map((event) => event.id === existingEvent.id ? reminderEvent : event)
    : [...records.reminderEvents, reminderEvent];

  return saveLocalRecords({ ...records, reminderEvents }, storage);
}

export function recordRecoveryReminderShown(
  eyeUseSessionId,
  cadenceStartedAt,
  reminderNumber,
  storage = getBrowserStorage(),
  now = getNowIso()
) {
  const records = loadLocalRecords(storage);
  const alreadyRecorded = records.reminderEvents.some(
    (event) =>
      event.type === "reminder_shown" &&
      event.reminderNumber === reminderNumber &&
      isReminderEventInCadence(event, eyeUseSessionId, cadenceStartedAt)
  );

  if (alreadyRecorded) {
    return records;
  }

  const reminderEvent = {
    id: createId("reminder"),
    type: "reminder_shown",
    eyeUseSessionId,
    cadenceStartedAt,
    reminderNumber,
    createdAt: now
  };

  return saveLocalRecords(
    { ...records, reminderEvents: [...records.reminderEvents, reminderEvent] },
    storage
  );
}

export function createOffScreenRecoveryState(input = {}, now = getNowIso()) {
  return {
    id: createId("recovery-flow"),
    type: OFF_SCREEN_RECOVERY_TYPE,
    eyeUseSessionId: typeof input.eyeUseSessionId === "string" && input.eyeUseSessionId ? input.eyeUseSessionId : null,
    returnTo: input.returnTo === "recovery" ? "recovery" : input.eyeUseSessionId ? "focus" : "home",
    origin: input.origin === "active" ? "active" : "reminder",
    startTime: now,
    status: "countdown",
    completedRecoverySessionId: null,
    incompleteRecoverySessionId: null
  };
}

export function createGuidedRecoveryState(input = {}, now = getNowIso()) {
  const durationSeconds = GUIDED_RECOVERY_DURATIONS[input.type];
  if (!durationSeconds) throw new RangeError(`Unsupported guided recovery type: ${input.type}`);
  return {
    id: createId("recovery-flow"),
    type: input.type,
    eyeUseSessionId: typeof input.eyeUseSessionId === "string" && input.eyeUseSessionId ? input.eyeUseSessionId : null,
    returnTo: input.returnTo === "focus" ? "focus" : "recovery",
    origin: input.origin === "reminder" ? "reminder" : "active",
    startTime: now,
    durationSeconds,
    status: "guidance",
    completedRecoverySessionId: null,
    incompleteRecoverySessionId: null
  };
}

export function getGuidedRecoveryTiming(recoveryState, now = getNowIso()) {
  const elapsed = Math.max(0, Math.floor((Date.parse(now) - Date.parse(recoveryState?.startTime)) / 1000));
  const durationSeconds = GUIDED_RECOVERY_DURATIONS[recoveryState?.type] || 0;
  return {
    elapsedSeconds: Number.isFinite(elapsed) ? elapsed : 0,
    remainingSeconds: Math.max(0, durationSeconds - elapsed),
    canConfirm: durationSeconds > 0 && elapsed >= durationSeconds
  };
}

function finishGuidedRecovery(recoveryState, completed, storage, now, exitReason = null) {
  const records = loadLocalRecords(storage);
  if (!recoveryState?.id || !GUIDED_RECOVERY_DURATIONS[recoveryState.type]) {
    return { records, recoveryState, recoverySession: null };
  }
  const existing = records.recoverySessions.find((session) => session.flowId === recoveryState.id);
  if (existing) return { records, recoveryState, recoverySession: existing };
  const timing = getGuidedRecoveryTiming(recoveryState, now);
  if (completed && !timing.canConfirm) return { records, recoveryState, recoverySession: null };
  const linked = records.eyeUseSessions.find(
    (session) => session.id === recoveryState.eyeUseSessionId && session.endTime === null
  );
  const rewardLevel = completed ? getActiveRecoveryRewardLevel(records, recoveryState, now) : "none";
  const rewardGranted = rewardLevel === "full";
  const recoverySession = {
    id: createId("recovery"), flowId: recoveryState.id, eyeUseSessionId: linked?.id || null,
    type: recoveryState.type, startTime: recoveryState.startTime, endTime: now,
    durationSeconds: completed ? recoveryState.durationSeconds : timing.elapsedSeconds,
    completed, exitReason: completed ? null : exitReason || RECOVERY_EXIT_REASON_USER_EXIT,
    rewardGranted, rewardLevel, createdAt: now
  };
  const eyeUseSessions = completed
    ? records.eyeUseSessions.map((session) => session.id === linked?.id
      ? {
          ...session,
          completedRecoveryCount: (Number(session.completedRecoveryCount) || 0) + 1,
          recoveryCadenceStartedAt: now
        }
      : session)
    : records.eyeUseSessions;
  const saved = saveLocalRecords(
    {
      ...records,
      eyeUseSessions,
      recoverySessions: [...records.recoverySessions, recoverySession],
      mascotState: completed ? applyMascotGrowth(records.mascotState, rewardLevel, now) : records.mascotState
    },
    storage
  );
  return {
    records: saved,
    recoveryState: {
      ...recoveryState,
      status: completed ? "completed" : "exited",
      completedRecoverySessionId: completed ? recoverySession.id : null,
      incompleteRecoverySessionId: completed ? null : recoverySession.id
    },
    recoverySession
  };
}

export function completeGuidedRecovery(recoveryState, storage = getBrowserStorage(), now = getNowIso()) {
  return finishGuidedRecovery(recoveryState, true, storage, now);
}

export function exitGuidedRecovery(recoveryState, storage = getBrowserStorage(), now = getNowIso(), exitReason) {
  return finishGuidedRecovery(recoveryState, false, storage, now, exitReason);
}

export function getOffScreenRecoveryTiming(recoveryState, now = getNowIso()) {
  const elapsedMilliseconds = Date.parse(now) - Date.parse(recoveryState?.startTime);
  const elapsedSeconds = Number.isFinite(elapsedMilliseconds)
    ? Math.max(0, Math.floor(elapsedMilliseconds / 1000))
    : 0;

  return {
    elapsedSeconds,
    remainingSeconds: Math.max(0, OFF_SCREEN_RECOVERY_DURATION_SECONDS - elapsedSeconds),
    canConfirm: elapsedSeconds >= OFF_SCREEN_RECOVERY_DURATION_SECONDS
  };
}

export function advanceOffScreenRecoveryState(recoveryState, now = getNowIso()) {
  if (!recoveryState || recoveryState.status !== "countdown") return recoveryState;
  return getOffScreenRecoveryTiming(recoveryState, now).canConfirm
    ? { ...recoveryState, status: "awaiting-confirmation" }
    : recoveryState;
}

export function completeOffScreenRecovery(recoveryState, storage = getBrowserStorage(), now = getNowIso()) {
  const timing = getOffScreenRecoveryTiming(recoveryState, now);
  const records = loadLocalRecords(storage);

  if (!recoveryState?.id || recoveryState.type !== OFF_SCREEN_RECOVERY_TYPE || !timing.canConfirm) {
    return { records, recoveryState, recoverySession: null };
  }

  const existingRecoverySession = records.recoverySessions.find((session) => session.flowId === recoveryState.id);
  if (existingRecoverySession) {
    return {
      records,
      recoveryState: {
        ...recoveryState,
        status: existingRecoverySession.completed ? "completed" : "exited",
        completedRecoverySessionId: existingRecoverySession.completed ? existingRecoverySession.id : null,
        incompleteRecoverySessionId: existingRecoverySession.completed ? null : existingRecoverySession.id
      },
      recoverySession: existingRecoverySession
    };
  }

  const activeEyeUseSession = records.eyeUseSessions.find(
    (session) => session.id === recoveryState.eyeUseSessionId && session.endTime === null
  );
  const rewardLevel = getActiveRecoveryRewardLevel(records, recoveryState, now);
  const recoverySession = {
    id: createId("recovery"),
    flowId: recoveryState.id,
    eyeUseSessionId: activeEyeUseSession?.id || null,
    type: OFF_SCREEN_RECOVERY_TYPE,
    startTime: recoveryState.startTime,
    endTime: now,
    durationSeconds: OFF_SCREEN_RECOVERY_DURATION_SECONDS,
    completed: true,
    exitReason: null,
    rewardGranted: rewardLevel === "full",
    rewardLevel,
    createdAt: now
  };
  const eyeUseSessions = records.eyeUseSessions.map((session) =>
    session.id === activeEyeUseSession?.id
      ? {
          ...session,
          completedRecoveryCount: (Number(session.completedRecoveryCount) || 0) + 1,
          recoveryCadenceStartedAt: now
        }
      : session
  );
  const savedRecords = saveLocalRecords(
    {
      ...records,
      eyeUseSessions,
      recoverySessions: [...records.recoverySessions, recoverySession],
      mascotState: applyMascotGrowth(records.mascotState, rewardLevel, now)
    },
    storage
  );

  return {
    records: savedRecords,
    recoveryState: { ...recoveryState, status: "completed", completedRecoverySessionId: recoverySession.id },
    recoverySession
  };
}

export function exitOffScreenRecovery(
  recoveryState,
  storage = getBrowserStorage(),
  now = getNowIso(),
  exitReason = RECOVERY_EXIT_REASON_USER_EXIT
) {
  const records = loadLocalRecords(storage);

  if (!recoveryState?.id || recoveryState.type !== OFF_SCREEN_RECOVERY_TYPE) {
    return { records, recoveryState, recoverySession: null };
  }

  const existingRecoverySession = records.recoverySessions.find((session) => session.flowId === recoveryState.id);
  if (existingRecoverySession) {
    return {
      records,
      recoveryState: {
        ...recoveryState,
        status: existingRecoverySession.completed ? "completed" : "exited",
        completedRecoverySessionId: existingRecoverySession.completed ? existingRecoverySession.id : null,
        incompleteRecoverySessionId: existingRecoverySession.completed ? null : existingRecoverySession.id
      },
      recoverySession: existingRecoverySession
    };
  }

  const timing = getOffScreenRecoveryTiming(recoveryState, now);
  const linkedEyeUseSession = records.eyeUseSessions.find((session) => session.id === recoveryState.eyeUseSessionId);
  const recoverySession = {
    id: createId("recovery"),
    flowId: recoveryState.id,
    eyeUseSessionId: linkedEyeUseSession?.id || null,
    type: OFF_SCREEN_RECOVERY_TYPE,
    startTime: recoveryState.startTime,
    endTime: now,
    durationSeconds: timing.elapsedSeconds,
    completed: false,
    exitReason,
    rewardGranted: false,
    rewardLevel: "none",
    createdAt: now
  };
  const savedRecords = saveLocalRecords(
    { ...records, recoverySessions: [...records.recoverySessions, recoverySession] },
    storage
  );

  return {
    records: savedRecords,
    recoveryState: {
      ...recoveryState,
      status: "exited",
      completedRecoverySessionId: null,
      incompleteRecoverySessionId: recoverySession.id
    },
    recoverySession
  };
}

function updateEyeUseSession(sessionId, updater, storage, now) {
  const records = loadLocalRecords(storage);
  let changed = false;
  const eyeUseSessions = records.eyeUseSessions.map((session) => {
    if (session.id !== sessionId || session.endTime !== null) {
      return session;
    }

    changed = true;
    return updater(session);
  });

  return changed ? saveLocalRecords({ ...records, eyeUseSessions }, storage, now) : records;
}

export function pauseEyeUseSession(sessionId, storage = getBrowserStorage(), now = getNowIso()) {
  return updateEyeUseSession(
    sessionId,
    (session) => (session.pausedAt ? session : { ...session, pausedAt: now }),
    storage,
    now
  );
}

export function resumeEyeUseSession(sessionId, storage = getBrowserStorage(), now = getNowIso()) {
  return updateEyeUseSession(
    sessionId,
    (session) => {
      if (!session.pausedAt) {
        return session;
      }

      return resumeEyeUseSessionSnapshot(session, now);
    },
    storage,
    now
  );
}

export function endEyeUseSession(sessionId, storage = getBrowserStorage(), now = getNowIso()) {
  return updateEyeUseSession(
    sessionId,
    (session) => {
      const sessionAtEnd = session.pausedAt
        ? resumeEyeUseSessionSnapshot(session, now)
        : session;
      const timing = getEyeUseSessionTiming(sessionAtEnd, now);

      return {
        ...sessionAtEnd,
        endTime: now,
        durationMinutes: Math.floor(timing.elapsedSeconds / 60)
      };
    },
    storage,
    now
  );
}

function resumeEyeUseSessionSnapshot(session, now) {
  const resumeMilliseconds = timestampMilliseconds(now);
  const pausedMilliseconds = timestampMilliseconds(session.pausedAt);
  const pauseDuration = resumeMilliseconds !== null && pausedMilliseconds !== null
    ? Math.max(0, resumeMilliseconds - pausedMilliseconds)
    : 0;
  const previousCadenceStartedAt = getRecoveryCadenceStartedAt(session);
  const previousCadenceMilliseconds = timestampMilliseconds(previousCadenceStartedAt);
  const recoveryCadenceStartedAt = previousCadenceMilliseconds !== null
    ? new Date(previousCadenceMilliseconds + pauseDuration).toISOString()
    : session.recoveryCadenceStartedAt;
  return {
    ...session,
    pausedAt: null,
    recoveryCadenceStartedAt,
    pauseIntervals: [
      ...asArray(session.pauseIntervals),
      { startTime: session.pausedAt, endTime: now }
    ],
    accumulatedPausedMilliseconds:
      (Number(session.accumulatedPausedMilliseconds) || 0) + (Number.isFinite(pauseDuration) ? pauseDuration : 0)
  };
}

export function createInitialLocalRecords(now = getNowIso()) {
  return {
    schemaVersion: LOCAL_RECORDS_SCHEMA_VERSION,
    updatedAt: now,
    protectionPlans: [],
    eyeUseSessions: [],
    recoverySessions: [],
    reminderEvents: [],
    dailySummaries: [],
    mascotState: {
      level: 1,
      energy: 60,
      currentForm: "seedling",
      badges: [],
      streakDays: 0,
      updatedAt: now
    },
    visionProfile: {
      leftMyopiaDegree: null,
      rightMyopiaDegree: null,
      leftAstigmatism: null,
      rightAstigmatism: null,
      wearsGlasses: null,
      lastCheckDate: null,
      updatedAt: null
    }
  };
}

export function normalizeLocalRecords(value, now = getNowIso()) {
  const source = asRecord(value);
  const initial = createInitialLocalRecords(now);
  const mascotState = asRecord(source.mascotState);

  return {
    ...initial,
    schemaVersion: LOCAL_RECORDS_SCHEMA_VERSION,
    updatedAt: typeof source.updatedAt === "string" ? source.updatedAt : now,
    protectionPlans: asArray(source.protectionPlans).map((plan) => normalizeProtectionPlan(plan, now)),
    eyeUseSessions: asArray(source.eyeUseSessions),
    recoverySessions: asArray(source.recoverySessions),
    reminderEvents: asArray(source.reminderEvents),
    dailySummaries: asArray(source.dailySummaries),
    mascotState: {
      ...initial.mascotState,
      ...mascotState,
      badges: asArray(mascotState.badges)
    },
    visionProfile: normalizeStoredVisionProfile(source.visionProfile)
  };
}

export function readLocalRecordsFromStorage(storage = getBrowserStorage()) {
  if (!storage) {
    return createInitialLocalRecords();
  }

  const rawValue = storage.getItem(LOCAL_RECORDS_STORAGE_KEY);

  if (!rawValue) {
    return createInitialLocalRecords();
  }

  try {
    return normalizeLocalRecords(JSON.parse(rawValue));
  } catch {
    return createInitialLocalRecords();
  }
}

export function saveLocalRecords(records, storage = getBrowserStorage()) {
  const normalizedRecords = {
    ...normalizeLocalRecords(records),
    updatedAt: getNowIso()
  };

  if (storage) {
    storage.setItem(LOCAL_RECORDS_STORAGE_KEY, JSON.stringify(normalizedRecords));
  }

  return normalizedRecords;
}

export function loadLocalRecords(storage = getBrowserStorage()) {
  const records = readLocalRecordsFromStorage(storage);

  if (storage && !storage.getItem(LOCAL_RECORDS_STORAGE_KEY)) {
    return saveLocalRecords(records, storage);
  }

  return records;
}

export function createLocalRecordsBackup(records = loadLocalRecords(), now = getNowIso()) {
  return {
    kind: BACKUP_KIND,
    app: "EyeCare Companion",
    schemaVersion: LOCAL_RECORDS_SCHEMA_VERSION,
    exportedAt: now,
    records: normalizeLocalRecords(records, now)
  };
}

export function exportLocalRecords(records = loadLocalRecords()) {
  return JSON.stringify(createLocalRecordsBackup(records), null, 2);
}

export function parseLocalRecordsBackup(payload) {
  const parsedPayload = typeof payload === "string" ? JSON.parse(payload) : payload;
  const parsedRecord = asRecord(parsedPayload);
  const records = parsedRecord.records || parsedRecord;

  return normalizeLocalRecords(records);
}

export function importLocalRecords(payload, storage = getBrowserStorage()) {
  return saveLocalRecords(parseLocalRecordsBackup(payload), storage);
}

export function clearLocalRecords(storage = getBrowserStorage()) {
  if (storage) {
    storage.removeItem(LOCAL_RECORDS_STORAGE_KEY);
  }

  return createInitialLocalRecords();
}

export function saveVisionProfile(
  input,
  storage = getBrowserStorage(),
  now = getNowIso(),
  today = localDateKey(new Date())
) {
  const records = loadLocalRecords(storage);
  const visionProfile = {
    ...normalizeVisionProfileInput(input, today),
    updatedAt: now
  };
  return saveLocalRecords({ ...records, visionProfile }, storage);
}

export function saveProtectionPlan(input, storage = getBrowserStorage(), now = getNowIso()) {
  const records = loadLocalRecords(storage);
  const existingPlan = records.protectionPlans.find((plan) => plan.id === input.id);
  const plan = normalizeProtectionPlan(
    {
      ...existingPlan,
      ...input,
      id: existingPlan ? existingPlan.id : input.id || createId("plan"),
      createdAt: existingPlan ? existingPlan.createdAt : now,
      updatedAt: now
    },
    now
  );
  const protectionPlans = existingPlan
    ? records.protectionPlans.map((candidate) => (candidate.id === plan.id ? plan : candidate))
    : [...records.protectionPlans, plan];

  return saveLocalRecords({ ...records, protectionPlans }, storage);
}

export function toggleProtectionPlan(planId, storage = getBrowserStorage()) {
  const records = loadLocalRecords(storage);
  const protectionPlans = records.protectionPlans.map((plan) =>
    plan.id === planId ? { ...plan, enabled: !plan.enabled, updatedAt: getNowIso() } : plan
  );

  return saveLocalRecords({ ...records, protectionPlans }, storage);
}

export function deleteProtectionPlan(planId, storage = getBrowserStorage()) {
  const records = loadLocalRecords(storage);
  const protectionPlans = records.protectionPlans.filter((plan) => plan.id !== planId);

  return saveLocalRecords({ ...records, protectionPlans }, storage);
}

export function formatLocalDataSummary(records = loadLocalRecords()) {
  return {
    protectionPlans: records.protectionPlans.length,
    eyeUseSessions: records.eyeUseSessions.length,
    recoverySessions: records.recoverySessions.length,
    dailySummaries: records.dailySummaries.length,
    mascotLevel: records.mascotState.level,
    mascotEnergy: records.mascotState.energy,
    hasVisionProfile:
      records.visionProfile.leftMyopiaDegree !== null ||
      records.visionProfile.rightMyopiaDegree !== null ||
      records.visionProfile.leftAstigmatism !== null ||
      records.visionProfile.rightAstigmatism !== null ||
      records.visionProfile.wearsGlasses !== null ||
      Boolean(records.visionProfile.lastCheckDate)
  };
}
