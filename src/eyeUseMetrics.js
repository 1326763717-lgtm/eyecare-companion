export const EYE_USE_METRIC_RULES = Object.freeze({
  cumulative: Object.freeze({ maxScore: 40, capMinutes: 240 }),
  continuous: Object.freeze({ maxScore: 35, capMinutes: 120 }),
  overdue: Object.freeze({ maxScore: 15, capIntervals: 2 }),
  night: Object.freeze({ maxScore: 10, capMinutes: 120, startHour: 22, endHour: 6 })
});

export const RECOVERY_RHYTHM_RULES = Object.freeze({
  reminderCompletion: Object.freeze({ maxScore: 50 }),
  coverage: Object.freeze({ maxScore: 20 }),
  stability: Object.freeze({ maxScore: 20, neutralScore: 10, minimumIntervals: 2 }),
  streak: Object.freeze({ maxScore: 10, capDays: 7 })
});

const DEFAULT_REMINDER_INTERVAL_MINUTES = 40;
const MINUTE_MS = 60_000;
const DAY_MS = 86_400_000;

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function validDate(value) {
  if (value === null || value === undefined || value === "") return null;
  const date = value instanceof Date ? new Date(value) : new Date(value);
  return Number.isFinite(date.getTime()) ? date : null;
}

function clamp(value, minimum = 0, maximum = 100) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? Math.min(maximum, Math.max(minimum, numeric)) : minimum;
}

function roundOne(value) {
  return Math.round(clamp(value, 0, Number.MAX_SAFE_INTEGER) * 10) / 10;
}

function startOfLocalDay(value) {
  const date = validDate(value) || new Date(0);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addLocalDays(value, amount) {
  const date = startOfLocalDay(value);
  date.setDate(date.getDate() + amount);
  return date;
}

export function getLocalDateKey(value) {
  const date = validDate(value);
  if (!date) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function reminderInterval(session) {
  const value = Number(session?.activeReminderIntervalMinutes);
  return Number.isFinite(value) && value > 0 ? value : DEFAULT_REMINDER_INTERVAL_MINUTES;
}

function overlapMilliseconds(start, end, windowStart, windowEnd) {
  return Math.max(0, Math.min(end, windowEnd) - Math.max(start, windowStart));
}

function getSessionBounds(session, now) {
  const start = validDate(session?.startTime)?.getTime();
  const explicitEnd = validDate(session?.endTime)?.getTime();
  const pausedAt = validDate(session?.pausedAt)?.getTime();
  const fallbackEnd = validDate(now)?.getTime();
  const end = explicitEnd ?? pausedAt ?? fallbackEnd;
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return null;
  return { start, end };
}

function getExplicitPauseIntervals(session, bounds) {
  const intervals = asArray(session?.pauseIntervals)
    .map((pause) => {
      const start = validDate(pause?.startTime)?.getTime();
      const end = validDate(pause?.endTime)?.getTime();
      return Number.isFinite(start) && Number.isFinite(end) && end > start
        ? { start: Math.max(bounds.start, start), end: Math.min(bounds.end, end) }
        : null;
    })
    .filter((pause) => pause && pause.end > pause.start)
    .sort((left, right) => left.start - right.start);
  return intervals.reduce((merged, interval) => {
    const previous = merged[merged.length - 1];
    if (previous && interval.start <= previous.end) {
      previous.end = Math.max(previous.end, interval.end);
    } else {
      merged.push({ ...interval });
    }
    return merged;
  }, []);
}

function getLegacyActiveRatio(session, bounds, pauses) {
  const explicitPause = pauses.reduce((total, pause) => total + pause.end - pause.start, 0);
  const accumulatedPause = clamp(session?.accumulatedPausedMilliseconds, 0, bounds.end - bounds.start);
  const unplacedLegacyPause = Math.max(0, accumulatedPause - explicitPause);
  const rawActiveTime = Math.max(0, bounds.end - bounds.start - explicitPause);
  return rawActiveTime > 0 ? clamp((rawActiveTime - unplacedLegacyPause) / rawActiveTime, 0, 1) : 0;
}

function getSessionSlice(session, dayStart, dayEnd, now, recoverySessions = []) {
  const bounds = getSessionBounds(session, now);
  if (!bounds) return { intersects: false, effectiveMinutes: 0, nightMinutes: 0, longestContinuousMinutes: 0 };
  const overlap = overlapMilliseconds(bounds.start, bounds.end, dayStart, dayEnd);
  const intersects = overlap > 0 || (bounds.start >= dayStart && bounds.start < dayEnd);
  if (!intersects) return { intersects: false, effectiveMinutes: 0, nightMinutes: 0, longestContinuousMinutes: 0 };

  const pauses = getExplicitPauseIntervals(session, bounds);
  const activeRatio = getLegacyActiveRatio(session, bounds, pauses);
  const pauseOverlap = pauses.reduce(
    (total, pause) => total + overlapMilliseconds(pause.start, pause.end, dayStart, dayEnd),
    0
  );
  const effectiveMilliseconds = Math.max(0, overlap - pauseOverlap) * activeRatio;

  const localDay = new Date(dayStart);
  const nightEnd = new Date(localDay.getFullYear(), localDay.getMonth(), localDay.getDate(), EYE_USE_METRIC_RULES.night.endHour).getTime();
  const nightStart = new Date(localDay.getFullYear(), localDay.getMonth(), localDay.getDate(), EYE_USE_METRIC_RULES.night.startHour).getTime();
  const rawNightOverlap =
    overlapMilliseconds(bounds.start, bounds.end, dayStart, nightEnd) +
    overlapMilliseconds(bounds.start, bounds.end, nightStart, dayEnd);
  const nightPauseOverlap = pauses.reduce(
    (total, pause) =>
      total +
      overlapMilliseconds(pause.start, pause.end, dayStart, nightEnd) +
      overlapMilliseconds(pause.start, pause.end, nightStart, dayEnd),
    0
  );
  const nightMilliseconds = Math.max(0, rawNightOverlap - nightPauseOverlap) * activeRatio;

  const rangeStart = Math.max(bounds.start, dayStart);
  const rangeEnd = Math.min(bounds.end, dayEnd);
  const activeSegments = [];
  let cursor = rangeStart;
  pauses.forEach((pause) => {
    if (pause.end <= rangeStart || pause.start >= rangeEnd) return;
    if (pause.start > cursor) activeSegments.push([cursor, Math.min(pause.start, rangeEnd)]);
    cursor = Math.max(cursor, pause.end);
  });
  if (cursor < rangeEnd) activeSegments.push([cursor, rangeEnd]);
  const recoveryCuts = asArray(recoverySessions)
    .filter((recovery) => recovery?.completed === true && recovery.eyeUseSessionId === session.id)
    .map((recovery) => validDate(recovery.startTime)?.getTime() ?? recordTime(recovery))
    .filter((timestamp) => Number.isFinite(timestamp) && timestamp > rangeStart && timestamp < rangeEnd)
    .sort((left, right) => left - right);
  const splitSegments = activeSegments.flatMap(([segmentStart, segmentEnd]) => {
    const cuts = recoveryCuts.filter((cut) => cut > segmentStart && cut < segmentEnd);
    const points = [segmentStart, ...cuts, segmentEnd];
    return points.slice(1).map((point, index) => [points[index], point]);
  });
  const longestContinuousMilliseconds = splitSegments.reduce(
    (longest, [segmentStart, segmentEnd]) => Math.max(longest, (segmentEnd - segmentStart) * activeRatio),
    0
  );

  return {
    intersects,
    effectiveMinutes: effectiveMilliseconds / MINUTE_MS,
    nightMinutes: nightMilliseconds / MINUTE_MS,
    longestContinuousMinutes: longestContinuousMilliseconds / MINUTE_MS
  };
}

function getEffectiveMinutesBetween(session, rangeStart, rangeEnd, now) {
  if (!Number.isFinite(rangeStart) || !Number.isFinite(rangeEnd) || rangeEnd <= rangeStart) return 0;
  const bounds = getSessionBounds(session, now);
  if (!bounds) return 0;
  const start = Math.max(bounds.start, rangeStart);
  const end = Math.min(bounds.end, rangeEnd);
  if (end <= start) return 0;
  const pauses = getExplicitPauseIntervals(session, bounds);
  const paused = pauses.reduce(
    (total, pause) => total + overlapMilliseconds(pause.start, pause.end, start, end),
    0
  );
  return Math.max(0, end - start - paused) * getLegacyActiveRatio(session, bounds, pauses) / MINUTE_MS;
}

function recordTime(record) {
  return validDate(record?.endTime || record?.createdAt || record?.startTime)?.getTime() ?? null;
}

function isTimeInDay(timestamp, dayStart, dayEnd) {
  return Number.isFinite(timestamp) && timestamp >= dayStart && timestamp < dayEnd;
}

function uniqueReminderShownEvents(events, recoverySessions = []) {
  const seen = new Set();
  const completedBySession = new Map();
  asArray(recoverySessions)
    .filter((session) => session?.completed === true && session.eyeUseSessionId)
    .sort((left, right) => (recordTime(left) ?? 0) - (recordTime(right) ?? 0))
    .forEach((session) => {
      const list = completedBySession.get(session.eyeUseSessionId) || [];
      list.push(session);
      completedBySession.set(session.eyeUseSessionId, list);
    });
  return asArray(events)
    .filter((event) => event?.type === "reminder_shown" && event.eyeUseSessionId)
    .filter((event) => {
      const shownAt = recordTime(event);
      const priorRecovery = (completedBySession.get(event.eyeUseSessionId) || [])
        .filter((session) => recordTime(session) <= shownAt)
        .at(-1);
      const cadenceKey = priorRecovery?.id || recordTime(priorRecovery) || "initial";
      const key = Number.isFinite(Number(event.reminderNumber))
        ? `${event.eyeUseSessionId}:${cadenceKey}:${Number(event.reminderNumber)}`
        : event.id || `${event.eyeUseSessionId}:${event.createdAt}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((left, right) => (recordTime(left) ?? 0) - (recordTime(right) ?? 0));
}

export function matchReminderCompletions(reminderEvents = [], recoverySessions = []) {
  const reminders = uniqueReminderShownEvents(reminderEvents, recoverySessions);
  const available = new Set(reminders.map((_, index) => index));
  const matches = [];
  const completed = asArray(recoverySessions)
    .filter((session) => session?.completed === true && session.eyeUseSessionId)
    .sort((left, right) => (recordTime(left) ?? 0) - (recordTime(right) ?? 0));

  completed.forEach((recovery) => {
    const completedAt = recordTime(recovery);
    let matchedIndex = -1;
    reminders.forEach((reminder, index) => {
      if (!available.has(index)) return;
      const shownAt = recordTime(reminder);
      if (
        reminder.eyeUseSessionId === recovery.eyeUseSessionId &&
        Number.isFinite(shownAt) &&
        Number.isFinite(completedAt) &&
        shownAt <= completedAt &&
        (matchedIndex < 0 || shownAt > recordTime(reminders[matchedIndex]))
      ) {
        matchedIndex = index;
      }
    });
    if (matchedIndex >= 0) {
      available.delete(matchedIndex);
      matches.push({ reminder: reminders[matchedIndex], recovery });
    }
  });

  return { reminders, matches };
}

export function getEyeUseLoadStatus(score, hasData = true, { home = false } = {}) {
  if (!hasData) return "暂无记录";
  const safeScore = clamp(score);
  if (safeScore <= 29) return "较轻";
  if (safeScore <= 59) return "适中";
  if (safeScore <= 79) return "偏高";
  return home ? "适合休息" : "适合尽快休息";
}

export function getRecoveryRhythmStatus(score, hasData = true, { home = false } = {}) {
  if (!hasData) return "暂无记录";
  const safeScore = clamp(score);
  if (safeScore <= 39) return "可以慢慢建立";
  if (safeScore <= 69) return "还可以更稳定";
  if (safeScore <= 89) return "节奏不错";
  return home ? "节奏不错" : "保持得很好";
}

function calculateStreakDays(records, dayStart) {
  const completionDays = new Set(
    asArray(records?.recoverySessions)
      .filter((session) => session?.completed === true)
      .map((session) => getLocalDateKey(recordTime(session)))
      .filter(Boolean)
  );
  let streak = 0;
  for (let offset = 0; offset < 366; offset += 1) {
    if (!completionDays.has(getLocalDateKey(addLocalDays(dayStart, -offset)))) break;
    streak += 1;
  }
  return streak;
}

function calculateStability(records, completedToday, sessionById, now) {
  const observedIntervals = [];
  const completedBySession = new Map();
  asArray(records?.recoverySessions)
    .filter((session) => session?.completed === true && session.eyeUseSessionId)
    .sort((left, right) => (recordTime(left) ?? 0) - (recordTime(right) ?? 0))
    .forEach((session) => {
      const list = completedBySession.get(session.eyeUseSessionId) || [];
      list.push(session);
      completedBySession.set(session.eyeUseSessionId, list);
    });

  completedToday.forEach((recovery) => {
    const session = sessionById.get(recovery.eyeUseSessionId);
    if (!session) return;
    const allCompletions = completedBySession.get(recovery.eyeUseSessionId) || [];
    const index = allCompletions.findIndex((candidate) => candidate === recovery || candidate.id === recovery.id);
    const previousTime = index > 0 ? recordTime(allCompletions[index - 1]) : validDate(session.startTime)?.getTime();
    const currentTime = recordTime(recovery);
    if (!Number.isFinite(previousTime) || !Number.isFinite(currentTime) || currentTime <= previousTime) return;
    const actualMinutes = getEffectiveMinutesBetween(session, previousTime, currentTime, now);
    const targetMinutes = reminderInterval(session);
    observedIntervals.push(clamp(1 - Math.abs(actualMinutes - targetMinutes) / targetMinutes, 0, 1));
  });

  if (observedIntervals.length < RECOVERY_RHYTHM_RULES.stability.minimumIntervals) {
    return RECOVERY_RHYTHM_RULES.stability.neutralScore;
  }
  return (
    observedIntervals.reduce((total, value) => total + value, 0) /
    observedIntervals.length *
    RECOVERY_RHYTHM_RULES.stability.maxScore
  );
}

export function calculateDailyEyeUseMetrics(records = {}, now = new Date(), date = now) {
  const safeNow = validDate(now) || new Date();
  const dayStartDate = startOfLocalDay(date);
  const dayEndDate = addLocalDays(dayStartDate, 1);
  const dayStart = dayStartDate.getTime();
  const dayEnd = dayEndDate.getTime();
  const sessions = asArray(records?.eyeUseSessions);
  const recoveries = asArray(records?.recoverySessions);
  const sessionById = new Map(sessions.map((session) => [session.id, session]));
  const slices = sessions.map((session) => ({
    session,
    ...getSessionSlice(session, dayStart, dayEnd, safeNow, recoveries)
  }));
  const sessionsToday = slices.filter((slice) => slice.intersects);
  const totalEyeUseMinutes = sessionsToday.reduce((total, slice) => total + slice.effectiveMinutes, 0);
  const longestContinuousEyeUseMinutes = sessionsToday.reduce(
    (longest, slice) => Math.max(longest, slice.longestContinuousMinutes),
    0
  );
  const nightEyeUseMinutes = sessionsToday.reduce((total, slice) => total + slice.nightMinutes, 0);
  const recoveriesToday = recoveries.filter((session) => isTimeInDay(recordTime(session), dayStart, dayEnd));
  const completedToday = recoveriesToday.filter((session) => session.completed === true);
  const incompleteToday = recoveriesToday.filter((session) => session.completed === false);
  const reminderMatching = matchReminderCompletions(records?.reminderEvents, recoveries);
  const remindersToday = reminderMatching.reminders.filter((event) => isTimeInDay(recordTime(event), dayStart, dayEnd));
  const completedAfterReminder = reminderMatching.matches.filter(({ reminder }) =>
    isTimeInDay(recordTime(reminder), dayStart, dayEnd)
  ).length;
  const activeSession = sessions.find((session) => session?.endTime == null && !session?.pausedAt) || null;
  let overdueScore = 0;
  if (activeSession && getLocalDateKey(safeNow) === getLocalDateKey(dayStartDate)) {
    const cadenceStart = validDate(activeSession.recoveryCadenceStartedAt || activeSession.startTime);
    if (cadenceStart) {
      const elapsed = getEffectiveMinutesBetween(
        activeSession,
        cadenceStart.getTime(),
        safeNow.getTime(),
        safeNow
      );
      const interval = reminderInterval(activeSession);
      overdueScore = clamp(
        ((elapsed / interval - 1) / (EYE_USE_METRIC_RULES.overdue.capIntervals - 1)) * EYE_USE_METRIC_RULES.overdue.maxScore,
        0,
        EYE_USE_METRIC_RULES.overdue.maxScore
      );
    }
  }

  const cumulativeScore = Math.min(
    EYE_USE_METRIC_RULES.cumulative.maxScore,
    totalEyeUseMinutes / EYE_USE_METRIC_RULES.cumulative.capMinutes * EYE_USE_METRIC_RULES.cumulative.maxScore
  );
  const continuousScore = Math.min(
    EYE_USE_METRIC_RULES.continuous.maxScore,
    longestContinuousEyeUseMinutes / EYE_USE_METRIC_RULES.continuous.capMinutes * EYE_USE_METRIC_RULES.continuous.maxScore
  );
  const nightScore = Math.min(
    EYE_USE_METRIC_RULES.night.maxScore,
    nightEyeUseMinutes / EYE_USE_METRIC_RULES.night.capMinutes * EYE_USE_METRIC_RULES.night.maxScore
  );
  const expectedRecoveryCount = sessionsToday.reduce(
    (total, slice) => total + Math.floor(slice.effectiveMinutes / reminderInterval(slice.session)),
    0
  );
  const reminderCompletionScore = remindersToday.length
    ? completedAfterReminder / remindersToday.length * RECOVERY_RHYTHM_RULES.reminderCompletion.maxScore
    : 0;
  const coverageScore = Math.min(
    RECOVERY_RHYTHM_RULES.coverage.maxScore,
    completedToday.length / Math.max(1, expectedRecoveryCount) * RECOVERY_RHYTHM_RULES.coverage.maxScore
  );
  const stabilityScore = calculateStability(records, completedToday, sessionById, safeNow);
  const streakDays = calculateStreakDays(records, dayStartDate);
  const streakScore = Math.min(
    RECOVERY_RHYTHM_RULES.streak.maxScore,
    streakDays / RECOVERY_RHYTHM_RULES.streak.capDays * RECOVERY_RHYTHM_RULES.streak.maxScore
  );
  const hasData = sessionsToday.length > 0 || recoveriesToday.length > 0 || remindersToday.length > 0;
  const eyeUseLoad = Math.round(clamp(cumulativeScore + continuousScore + overdueScore + nightScore));
  const recoveryRhythm = Math.round(clamp(reminderCompletionScore + coverageScore + stabilityScore + streakScore));
  const latestCompletedRecovery = recoveries
    .filter((session) => session.completed === true && recordTime(session) <= safeNow.getTime())
    .sort((left, right) => recordTime(right) - recordTime(left))[0];
  const latestRecoveryAt = latestCompletedRecovery ? new Date(recordTime(latestCompletedRecovery)).toISOString() : null;

  return {
    date: getLocalDateKey(dayStartDate),
    hasData,
    totalEyeUseMinutes: roundOne(totalEyeUseMinutes),
    longestContinuousEyeUseMinutes: roundOne(longestContinuousEyeUseMinutes),
    nightEyeUseMinutes: roundOne(nightEyeUseMinutes),
    recoveryCount: recoveriesToday.length,
    completedRecoveryCount: completedToday.length,
    incompleteRecoveryCount: incompleteToday.length,
    reminderShownCount: remindersToday.length,
    completedAfterReminder,
    expectedRecoveryCount,
    streakDays,
    latestRecoveryAt,
    minutesSinceLastRecovery: latestRecoveryAt
      ? roundOne((safeNow.getTime() - Date.parse(latestRecoveryAt)) / MINUTE_MS)
      : null,
    eyeUseLoad,
    eyeUseLoadStatus: getEyeUseLoadStatus(eyeUseLoad, hasData),
    recoveryRhythm,
    recoveryRhythmStatus: getRecoveryRhythmStatus(recoveryRhythm, hasData),
    components: {
      cumulative: roundOne(cumulativeScore),
      continuous: roundOne(continuousScore),
      overdue: roundOne(overdueScore),
      night: roundOne(nightScore),
      reminderCompletion: roundOne(reminderCompletionScore),
      coverage: roundOne(coverageScore),
      stability: roundOne(stabilityScore),
      streak: roundOne(streakScore)
    }
  };
}

function weekdayLabel(date, isToday) {
  if (isToday) return "今天";
  return ["周日", "周一", "周二", "周三", "周四", "周五", "周六"][date.getDay()];
}

export function buildSevenDayTrend(records = {}, now = new Date()) {
  const today = startOfLocalDay(now);
  return Array.from({ length: 7 }, (_, index) => {
    const date = addLocalDays(today, index - 6);
    const metrics = calculateDailyEyeUseMetrics(records, now, date);
    return { ...metrics, label: weekdayLabel(date, index === 6), isToday: index === 6 };
  });
}

export function getTrendConclusion(trend = []) {
  const available = asArray(trend).filter((day) => day?.hasData);
  if (available.length < 3) return "记录几次用眼和恢复后，这里会形成趋势。";
  const split = Math.ceil(available.length / 2);
  const earlier = available.slice(0, split);
  const later = available.slice(split);
  const average = (items, field) => items.reduce((total, item) => total + item[field], 0) / Math.max(1, items.length);
  const rhythmChange = average(later, "recoveryRhythm") - average(earlier, "recoveryRhythm");
  const loadChange = average(later, "eyeUseLoad") - average(earlier, "eyeUseLoad");
  if (rhythmChange >= 5) return "最近几天的恢复节奏更稳定了。";
  if (rhythmChange <= -5) return "最近的恢复节奏有些波动，可以从下一次短恢复慢慢找回节奏。";
  if (loadChange <= -5) return "最近几天的用眼负荷比前几天更轻。";
  if (loadChange >= 5) return "最近几天的用眼负荷有所增加，适合多留一次短恢复。";
  return "最近几天的用眼负荷与恢复节奏整体较平稳。";
}

export function getHomeIndicatorStatuses(records = {}, now = new Date()) {
  const metrics = calculateDailyEyeUseMetrics(records, now, now);
  return {
    hasData: metrics.hasData,
    eyeUseLoad: getEyeUseLoadStatus(metrics.eyeUseLoad, metrics.hasData, { home: true }),
    recoveryRhythm: getRecoveryRhythmStatus(metrics.recoveryRhythm, metrics.hasData, { home: true }),
    completedRecoveryCount: metrics.completedRecoveryCount
  };
}
