export const LOCAL_RECORDS_STORAGE_KEY = "eyecare-companion.local-records.v1";
export const LOCAL_RECORDS_SCHEMA_VERSION = 1;
export const BACKUP_KIND = "eyecare-companion-local-records-backup";
export const REMINDER_INTERVAL_OPTIONS = [25, 40, 60, 90];
export const DEFAULT_REMINDER_INTERVAL_MINUTES = 40;
export const DEFAULT_PLAN_WEEKDAYS = [1, 2, 3, 4, 5];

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

function normalizeSceneType(sceneType) {
  return SCENE_TYPES.includes(sceneType) ? sceneType : "custom";
}

function normalizeReminderInterval(value) {
  const interval = Number(value);
  return REMINDER_INTERVAL_OPTIONS.includes(interval) ? interval : DEFAULT_REMINDER_INTERVAL_MINUTES;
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
    activeReminderIntervalMinutes: normalizeReminderInterval(input.activeReminderIntervalMinutes),
    completedRecoveryCount: 0,
    createdAt: now
  };

  return saveLocalRecords(
    { ...records, eyeUseSessions: [...records.eyeUseSessions, eyeUseSession] },
    storage
  );
}

export function getEyeUseSessionTiming(session, now = getNowIso()) {
  const startMilliseconds = Date.parse(session?.startTime);
  const currentMilliseconds = Date.parse(session?.pausedAt || session?.endTime || now);
  const pausedMilliseconds = Math.max(0, Number(session?.accumulatedPausedMilliseconds) || 0);
  const elapsedMilliseconds = Math.max(0, currentMilliseconds - startMilliseconds - pausedMilliseconds);
  const elapsedSeconds = Number.isFinite(elapsedMilliseconds) ? Math.floor(elapsedMilliseconds / 1000) : 0;
  const reminderSeconds = normalizeReminderInterval(session?.activeReminderIntervalMinutes) * 60;

  return {
    elapsedSeconds,
    secondsUntilRecovery: Math.max(0, reminderSeconds - elapsedSeconds),
    isPaused: Boolean(session?.pausedAt)
  };
}

export function getRecoveryReminderState(session, reminderEvents = [], now = getNowIso()) {
  const timing = getEyeUseSessionTiming(session, now);
  const reminderSeconds = normalizeReminderInterval(session?.activeReminderIntervalMinutes) * 60;
  const cadenceStartMilliseconds = Date.parse(session?.recoveryCadenceStartedAt || session?.startTime);
  const currentMilliseconds = Date.parse(session?.pausedAt || session?.endTime || now);
  const cadenceElapsedSeconds = Math.max(0, Math.floor((currentMilliseconds - cadenceStartMilliseconds) / 1000));
  const reminderNumber = Math.floor(cadenceElapsedSeconds / reminderSeconds);
  const wasShown = asArray(reminderEvents).some(
    (event) =>
      event.type === "reminder_shown" &&
      event.eyeUseSessionId === session?.id &&
      event.reminderNumber === reminderNumber &&
      Date.parse(event.createdAt) >= cadenceStartMilliseconds
  );

  return {
    reminderNumber,
    shouldShow:
      Boolean(session?.id) &&
      session.endTime === null &&
      !timing.isPaused &&
      reminderNumber > 0 &&
      !wasShown
  };
}

export function recordRecoveryReminderShown(
  eyeUseSessionId,
  reminderNumber,
  storage = getBrowserStorage(),
  now = getNowIso()
) {
  const records = loadLocalRecords(storage);
  const alreadyRecorded = records.reminderEvents.some(
    (event) =>
      event.type === "reminder_shown" &&
      event.eyeUseSessionId === eyeUseSessionId &&
      event.reminderNumber === reminderNumber
  );

  if (alreadyRecorded) {
    return records;
  }

  const reminderEvent = {
    id: createId("reminder"),
    type: "reminder_shown",
    eyeUseSessionId,
    reminderNumber,
    createdAt: now
  };

  return saveLocalRecords(
    { ...records, reminderEvents: [...records.reminderEvents, reminderEvent] },
    storage
  );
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
  const pauseDuration = Math.max(0, Date.parse(now) - Date.parse(session.pausedAt));
  return {
    ...session,
    pausedAt: null,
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
      wearsGlasses: false,
      lastCheckDate: null,
      updatedAt: null
    }
  };
}

export function normalizeLocalRecords(value, now = getNowIso()) {
  const source = asRecord(value);
  const initial = createInitialLocalRecords(now);
  const mascotState = asRecord(source.mascotState);
  const visionProfile = asRecord(source.visionProfile);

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
    visionProfile: {
      ...initial.visionProfile,
      ...visionProfile
    }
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
    hasVisionProfile:
      records.visionProfile.leftMyopiaDegree !== null ||
      records.visionProfile.rightMyopiaDegree !== null ||
      records.visionProfile.leftAstigmatism !== null ||
      records.visionProfile.rightAstigmatism !== null ||
      Boolean(records.visionProfile.lastCheckDate)
  };
}
