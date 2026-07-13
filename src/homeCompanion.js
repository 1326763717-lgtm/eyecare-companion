import {
  getActiveEyeUseSession,
  isEffectiveCompletedRecoverySession
} from "./localData.js";

export const HOME_COMPLETION_FEEDBACK_DURATION_MS = 2 * 60 * 1000;

const HOME_ACTIONS = Object.freeze({
  START: Object.freeze({
    key: "start-eye-use",
    label: "开始用眼计时",
    target: "home",
    startsCountdown: false
  }),
  VIEW_TIMING: Object.freeze({
    key: "view-eye-use-timing",
    label: "继续查看用眼计时",
    target: "focus",
    startsCountdown: false
  }),
  CHOOSE_RECOVERY: Object.freeze({
    key: "choose-recovery",
    label: "选择恢复方式",
    target: "recovery-method-selection",
    startsCountdown: false
  })
});

function timestamp(value) {
  const milliseconds = value instanceof Date ? value.getTime() : Date.parse(value);
  return Number.isFinite(milliseconds) ? milliseconds : null;
}

function getLatestEffectiveRecovery(records, eyeUseSessionId, sessionStartedAt, now) {
  const sessionStartMilliseconds = timestamp(sessionStartedAt) ?? 0;
  return (records?.recoverySessions || [])
    .filter((recovery) =>
      isEffectiveCompletedRecoverySession(recovery, now) &&
      recovery.eyeUseSessionId === eyeUseSessionId &&
      (timestamp(recovery.endTime || recovery.createdAt) ?? -1) >= sessionStartMilliseconds
    )
    .sort((left, right) =>
      (timestamp(right.endTime || right.createdAt) ?? 0) -
      (timestamp(left.endTime || left.createdAt) ?? 0)
    )[0] || null;
}

function getCurrentCadence(records, activeSession, now) {
  const intervalMinutes = Number(activeSession.activeReminderIntervalMinutes);
  const intervalMilliseconds =
    Number.isFinite(intervalMinutes) && intervalMinutes > 0 ? intervalMinutes * 60_000 : 40 * 60_000;
  const latestRecovery = getLatestEffectiveRecovery(records, activeSession.id, activeSession.startTime, now);
  const latestRecoveryMilliseconds = timestamp(latestRecovery?.endTime || latestRecovery?.createdAt);
  const recordedCadenceStart = timestamp(activeSession.recoveryCadenceStartedAt);
  const sessionStart = timestamp(activeSession.startTime) ?? 0;
  const cadenceStartedAt = Math.max(
    sessionStart,
    recordedCadenceStart ?? sessionStart,
    latestRecoveryMilliseconds ?? sessionStart
  );
  const effectiveNow = timestamp(activeSession.pausedAt) ?? timestamp(now) ?? cadenceStartedAt;
  const cadenceElapsedMilliseconds = Math.max(0, effectiveNow - cadenceStartedAt);
  const currentCycle = Math.floor(cadenceElapsedMilliseconds / intervalMilliseconds);
  const historyStartedAt = latestRecoveryMilliseconds ?? sessionStart;

  const shownCycles = new Set(
    (records?.reminderEvents || [])
      .filter((event) => {
        const eventTime = timestamp(event?.createdAt || event?.shownAt);
        return event?.type === "reminder_shown" &&
          event.eyeUseSessionId === activeSession.id &&
          eventTime !== null &&
          eventTime >= historyStartedAt &&
          eventTime <= effectiveNow;
      })
      .map((event) => Number(event.reminderNumber ?? event.cycleIndex))
      .filter((cycle) => Number.isInteger(cycle) && cycle > 0 && cycle < currentCycle)
  );

  return {
    currentCycle,
    consecutiveMissedRecoveryOpportunities: shownCycles.size,
    latestRecovery,
    latestRecoveryMilliseconds
  };
}

function stateForMissedCount(missed, needsRecovery) {
  const primaryAction = needsRecovery ? HOME_ACTIONS.CHOOSE_RECOVERY : HOME_ACTIONS.VIEW_TIMING;

  if (missed >= 3) {
    return {
      status: "tired",
      mascotImageKey: "tired",
      headline: "眼睛有点累了，适合做一次短短的离屏恢复。",
      primaryAction,
      reasonCode: "SUSTAINED_MISSED_RECOVERY"
    };
  }
  if (missed === 2) {
    return {
      status: "clear-reminder",
      mascotImageKey: "calm",
      headline: "已经连续用眼一段时间了，现在做一次短恢复会更舒服。",
      primaryAction,
      reasonCode: "REPEATED_MISSED_RECOVERY"
    };
  }
  if (missed === 1) {
    return {
      status: "gentle-reminder",
      mascotImageKey: "calm",
      headline: "该让视线离开屏幕一小会儿了，我们慢慢来。",
      primaryAction,
      reasonCode: "FIRST_MISSED_RECOVERY"
    };
  }

  return {
    status: "active-calm",
    mascotImageKey: "calm",
    headline: needsRecovery
      ? "该让眼睛离开屏幕 30 秒了，先选一种轻松的恢复方式吧。"
      : "用眼计时正在进行，记得给视线留一点远处。",
    primaryAction,
    reasonCode: needsRecovery ? "RECOVERY_DUE" : "ACTIVE_BEFORE_REMINDER"
  };
}

export function deriveHomeCompanionState(records, now = new Date()) {
  const activeSession = getActiveEyeUseSession(records);

  if (!activeSession) {
    return {
      status: "idle",
      mascotImageKey: "calm",
      headline: "准备好时，再开始一段轻松的用眼计时。",
      primaryAction: HOME_ACTIONS.START,
      reasonCode: "NO_ACTIVE_EYE_USE_SESSION",
      consecutiveMissedRecoveryOpportunities: 0
    };
  }

  const cadence = getCurrentCadence(records, activeSession, now);
  const nowMilliseconds = timestamp(now);
  const completionIsRecent = cadence.latestRecoveryMilliseconds !== null &&
    nowMilliseconds !== null &&
    nowMilliseconds >= cadence.latestRecoveryMilliseconds &&
    nowMilliseconds - cadence.latestRecoveryMilliseconds <= HOME_COMPLETION_FEEDBACK_DURATION_MS;

  if (completionIsRecent) {
    return {
      status: "recovery-complete",
      mascotImageKey: "fresh",
      headline: "这次短恢复完成了，小精灵也恢复了一点精神。",
      primaryAction: HOME_ACTIONS.VIEW_TIMING,
      reasonCode: "RECENT_EFFECTIVE_RECOVERY",
      consecutiveMissedRecoveryOpportunities: 0
    };
  }

  return {
    ...stateForMissedCount(
      cadence.consecutiveMissedRecoveryOpportunities,
      cadence.currentCycle > 0
    ),
    consecutiveMissedRecoveryOpportunities: cadence.consecutiveMissedRecoveryOpportunities
  };
}
