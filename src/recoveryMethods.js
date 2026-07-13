import {
  createGuidedRecoveryState,
  createOffScreenRecoveryState
} from "./localData.js";

export const RECOVERY_METHOD_TYPES = Object.freeze({
  OFF_SCREEN: "off-screen-30",
  BREATHING: "breathing-relaxation",
  EYE_MOVEMENT: "eye-movement-guidance"
});

export const RECOVERY_METHOD_CATALOG = Object.freeze([
  Object.freeze({
    id: RECOVERY_METHOD_TYPES.OFF_SCREEN,
    type: RECOVERY_METHOD_TYPES.OFF_SCREEN,
    name: "30 秒离屏恢复",
    description: "把视线移向远处，让屏幕暂时离开注意力。",
    recommendationLabel: "大多数近距离用眼的首选",
    basePriority: 100,
    launchTarget: "off-screen-recovery",
    encouragesOffScreen: true,
    contexts: Object.freeze(["default", "learning", "reading", "phone", "video", "custom"])
  }),
  Object.freeze({
    id: RECOVERY_METHOD_TYPES.BREATHING,
    type: RECOVERY_METHOD_TYPES.BREATHING,
    name: "呼吸放松",
    description: "跟随几次缓慢呼吸，适合夜间或想要低刺激的时候。",
    recommendationLabel: "夜间低刺激选择",
    basePriority: 70,
    launchTarget: "guided-recovery",
    encouragesOffScreen: false,
    contexts: Object.freeze(["night", "low-stimulation", "stress"])
  }),
  Object.freeze({
    id: RECOVERY_METHOD_TYPES.EYE_MOVEMENT,
    type: RECOVERY_METHOD_TYPES.EYE_MOVEMENT,
    name: "眼动引导",
    description: "按舒适节奏轻轻移动视线，随时可以停下。",
    recommendationLabel: "可选温和引导",
    basePriority: 40,
    launchTarget: "guided-recovery",
    encouragesOffScreen: false,
    contexts: Object.freeze(["optional"])
  })
]);

export function getRecoveryMethod(type) {
  return RECOVERY_METHOD_CATALOG.find((method) => method.type === type) || null;
}

export function recommendRecoveryMethods({ sceneType = null, hour = new Date().getHours(), lowStimulation = false } = {}) {
  const normalizedHour = Number.isFinite(Number(hour)) ? Number(hour) : 12;
  const isNight = normalizedHour >= 21 || normalizedHour < 6;

  return RECOVERY_METHOD_CATALOG.map((method, catalogIndex) => {
    let score = method.basePriority;
    if (method.type === RECOVERY_METHOD_TYPES.BREATHING && (isNight || lowStimulation)) score += 45;
    if (method.type === RECOVERY_METHOD_TYPES.OFF_SCREEN && ["learning", "reading", "phone", "video"].includes(sceneType)) score += 10;
    return { method, score, catalogIndex };
  })
    .sort((left, right) => right.score - left.score || left.catalogIndex - right.catalogIndex)
    .map(({ method }) => method);
}

export function startRecoveryMethod(type, options = {}, now) {
  const method = getRecoveryMethod(type);
  if (!method) throw new RangeError(`Unknown recovery method: ${type}`);

  const input = {
    eyeUseSessionId: options.eyeUseSessionId || null,
    returnTo: options.returnTo || "recovery",
    origin: options.origin === "reminder" ? "reminder" : "active"
  };
  const state = method.type === RECOVERY_METHOD_TYPES.OFF_SCREEN
    ? createOffScreenRecoveryState(input, now)
    : createGuidedRecoveryState({ ...input, type: method.type }, now);

  return { method, state, launchTarget: method.launchTarget };
}
