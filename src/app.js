import {
  advanceOffScreenRecoveryState,
  clearLocalRecords,
  completeOffScreenRecovery,
  completeGuidedRecovery,
  createOffScreenRecoveryState,
  createProtectionPlanDraft,
  DEFAULT_REMINDER_INTERVAL_MINUTES,
  MAX_REMINDER_INTERVAL_MINUTES,
  MIN_REMINDER_INTERVAL_MINUTES,
  deleteProtectionPlan,
  endEyeUseSession,
  exitOffScreenRecovery,
  exitGuidedRecovery,
  exportLocalRecords,
  getActiveEyeUseSession,
  getActiveProtectionPlanContext,
  getEyeUseSessionTiming,
  getOffScreenRecoveryTiming,
  getGuidedRecoveryTiming,
  getRecoveryReminderState,
  importLocalRecords,
  loadLocalRecords,
  PROTECTION_PLAN_TEMPLATES,
  REMINDER_INTERVAL_OPTIONS,
  pauseEyeUseSession,
  postponeRecoveryReminder,
  resumeEyeUseSession,
  recordRecoveryReminderShown,
  saveProtectionPlan,
  saveVisionProfile,
  startEyeUseSession,
  toggleProtectionPlan,
  visionProfileToFormValues
} from "./localData.js";
import {
  CalendarExportError,
  createProtectionPlanCalendar,
  downloadCalendarFile
} from "./calendarExport.js";
import {
  RECOVERY_METHOD_TYPES,
  recommendRecoveryMethods,
  startRecoveryMethod
} from "./recoveryMethods.js";
import {
  buildSevenDayTrend,
  calculateDailyEyeUseMetrics,
  getHomeIndicatorStatuses,
  getTrendConclusion
} from "./eyeUseMetrics.js";
import { deriveHomeCompanionState } from "./homeCompanion.js";
import {
  detectPwaInstallEnvironment,
  getPwaInstallPresentation,
  PWA_INSTALL_DISMISSED_KEY
} from "./pwaInstall.js";
import { registerServiceWorker } from "./registerServiceWorker.js";

export const NAV_ITEMS = [
  { id: "home", label: "首页", icon: "home" },
  { id: "plans", label: "计划", icon: "calendar" },
  { id: "recovery", label: "恢复", icon: "leaf" },
  { id: "data", label: "数据", icon: "bars" },
  { id: "mine", label: "我的", icon: "user" }
];

export const MASCOT_IMAGES = {
  tired: "./assets/mascots/mascot-tired.png",
  calm: "./assets/mascots/mascot-recovery-guide.png",
  fresh: "./assets/mascots/mascot-complete.png",
  growth: "./assets/mascots/mascot-growth.png"
};

export const PAGES = {
  home: {
    greeting: "下午好",
    question: "你的眼睛感觉如何？",
    metrics: [
      { label: "用眼负荷", value: "暂无记录", icon: "pulse", tone: "green", displayMode: "status" },
      { label: "恢复节奏", value: "0", inlineUnit: "次", icon: "coffee", tone: "blue", displayMode: "count" }
    ],
    alert: {
      title: "该离屏恢复了",
      detail: "今日用眼已达到 3 小时",
      message: "这次很短，完成后再继续。",
      icon: "warning",
      actions: ["开始恢复", "查看数据详情"]
    },
    sectionTitle: "快速放松",
    list: [
      { title: "闭眼放松", detail: "深呼吸 1 分钟可以帮你缓解焦虑", tone: "green" },
      { title: "眼动恢复", detail: "做一次轻量眼动训练", tone: "blue" },
      { title: "离屏远眺", detail: "让眼睛离开屏幕 30 秒", tone: "mint" }
    ]
  },
  plans: {
    greeting: "护眼计划",
    question: "把提醒放进真实场景里",
    mood: "选择一个熟悉的用眼场景，提醒会更容易坚持",
    mascot: "calm",
    metrics: [
      { label: "默认间隔", value: "40", inlineUnit: "min", icon: "clock", tone: "green" },
      { label: "计划模板", value: "5", inlineUnit: "个", icon: "calendar", tone: "blue" }
    ],
    alert: {
      title: "当前没有启用中的计划",
      detail: "可以先从学习、阅读、刷手机或看视频开始",
      message: "创建计划后，首页会自动展示当前用眼状态。",
      icon: "calendar",
      actions: ["新建护眼计划", "查看模板"]
    },
    sectionTitle: "计划入口",
    list: [
      { title: "学习", detail: "适合长时间作业或复习", tone: "green" },
      { title: "阅读", detail: "适合纸书和电子书场景", tone: "blue" },
      { title: "刷手机", detail: "适合短间隔温和提醒", tone: "warm" }
    ]
  },
  recovery: {
    greeting: "恢复",
    question: "先做一次短短的离屏恢复吧",
    mood: "30 秒就够，重点是让视线离开屏幕",
    mascot: "fresh",
    metrics: [
      { label: "推荐方式", value: "30", status: "秒", icon: "eye", tone: "green" },
      { label: "可选恢复", value: "3", status: "种", icon: "leaf", tone: "blue" }
    ],
    alert: {
      title: "推荐 30 秒离屏远眺",
      detail: "倒计时期间尽量把手机放下",
      message: "我们做一次很短的离屏恢复吧。",
      icon: "spark",
      actions: ["开始 30 秒恢复", "稍后提醒"]
    },
    sectionTitle: "恢复方式",
    list: [
      { title: "离屏远眺", detail: "第一版主恢复动作", tone: "green" },
      { title: "呼吸放松", detail: "适合夜间或压力场景", tone: "blue" },
      { title: "眼动训练", detail: "作为可选引导使用", tone: "warm" }
    ]
  },
  data: {
    greeting: "数据",
    question: "看见用眼负荷与恢复节奏",
    mood: "这里展示行为估算，不代表医学检测结果",
    mascot: "calm",
    metrics: [
      { label: "用眼负荷", value: "待", status: "记录", icon: "pulse", tone: "green" },
      { label: "恢复节奏", value: "待", status: "记录", icon: "coffee", tone: "blue" }
    ],
    alert: {
      title: "指标用于习惯提醒",
      detail: "根据用眼计时和恢复记录估算",
      message: "数据页会帮助你理解节奏，不制造医学焦虑。",
      icon: "bars",
      actions: ["查看今日概览", "指标说明"]
    },
    sectionTitle: "数据概览",
    list: [
      { title: "今日用眼", detail: "等待第一次用眼计时", tone: "green" },
      { title: "近 7 天趋势", detail: "有记录后会显示变化", tone: "blue" },
      { title: "指标解释", detail: "说明估算方式和边界", tone: "warm" }
    ]
  },
  mine: {
    greeting: "我的",
    question: "本机记录由你保管",
    mood: "第一版不要求登录，也不做云同步",
    mascot: "growth",
    metrics: [
      { label: "隐私边界", value: "本机", status: "优先", icon: "user", tone: "green" },
      { label: "可选记录", value: "视力", status: "档案", icon: "eye", tone: "blue" }
    ],
    alert: {
      title: "数据与隐私",
      detail: "支持导出、导入和清除本机数据",
      message: "你的记录默认保存在当前设备中。",
      icon: "user",
      actions: ["管理本机数据", "查看视力档案"],
      actionIds: ["manage-local-data", "edit-vision-profile"]
    },
    sectionTitle: "我的工具",
    list: [
      { title: "视力档案", detail: "可选记录个人验光信息", tone: "green", action: "edit-vision-profile" },
      { title: "精灵成长", detail: "恢复完成后的轻量反馈", tone: "blue" },
      { title: "导入导出", detail: "备份或恢复本机记录", tone: "warm" }
    ]
  }
};

const iconPaths = {
  home: ["M4 11.5 12 5l8 6.5", "M6.5 10.5V20h11v-9.5", "M10 20v-5h4v5"],
  calendar: ["M7 4v3", "M17 4v3", "M5 8h14", "M6 6h12a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Z"],
  leaf: ["M19 4C10 5 5 10 5 19", "M19 4c1 8-4 13-12 12", "M8 16c3-2 5-5 6-8"],
  bars: ["M5 19V5", "M5 19h14", "M9 16v-5", "M13 16V8", "M17 16v-3"],
  user: ["M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z", "M5 20a7 7 0 0 1 14 0"],
  eye: [
    "M4 12s2.8-4.4 8-4.4 8 4.4 8 4.4-2.8 4.4-8 4.4S4 12 4 12Z",
    "M12 14.7a2.7 2.7 0 1 0 0-5.4 2.7 2.7 0 0 0 0 5.4Z",
    "M7.2 6.2 6 4.4",
    "M12 5.3V3.4",
    "M16.8 6.2 18 4.4",
    "M17.5 15.8l1.4 1.4",
    "M6.5 15.8l-1.4 1.4"
  ],
  bubble: [
    "M5.2 12a6.8 6.8 0 0 1 11.4-5",
    "M18.8 12a6.8 6.8 0 0 1-11.4 5",
    "M15.4 6.8h2.1V4.7",
    "M8.6 17.2H6.5v2.1",
    "M8.8 12c1.4.1 2.5.8 3.2 2 .7-1.2 1.8-1.9 3.2-2",
    "M12 14v2.2"
  ],
  pulse: ["M3.5 12h4l2-4.5 3.2 9 3-6.5 1.8 2H21"],
  coffee: [
    "M5 9h11v4.5a4.5 4.5 0 0 1-4.5 4.5h-2A4.5 4.5 0 0 1 5 13.5V9Z",
    "M16 10h1.5a2.5 2.5 0 0 1 0 5H16",
    "M9 6.5c0-1 1-1.2 1-2.2"
  ],
  warning: ["M12 4 21 20H3L12 4Z", "M12 9v5", "M12 17h.01"],
  clock: ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z", "M12 7v5l3 2"],
  spark: ["M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"],
  recoveryLeaf: ["M18.6 4.4c-6.4.8-10.3 4.4-11.7 10.8", "M18.6 4.4c.5 6.6-3 10.6-9.4 10.8", "M7.2 16.8c2.3-1.7 4.4-4.2 6.3-7.4"],
  cloud: ["M6.2 16.9h11.1a3.25 3.25 0 0 0 .35-6.48A5.25 5.25 0 0 0 7.7 11.8a2.7 2.7 0 0 0-1.5 5.1Z"],
  arrowRight: ["M5 12h13", "m14 7 5 5-5 5"],
  arrowLeft: ["M19 12H6", "m10 5-5 5 5 5"],
  grass: ["M5.5 18.5c.4-3.7 1.8-6.3 4.2-7.7", "M10.7 18.5c0-4 1.2-7 3.6-9", "M15.7 18.5c.1-2.6 1-4.6 2.8-6.1", "M4 19h16"],
  download: ["M12 4v10", "M8 10l4 4 4-4", "M5 20h14"],
  upload: ["M12 20V10", "M8 14l4-4 4 4", "M5 4h14"],
  trash: ["M5 7h14", "M9 7V5h6v2", "M8 10v9", "M16 10v9", "M6 7l1 13h10l1-13"]
};

const WEEKDAY_OPTIONS = [
  { value: 1, label: "一" },
  { value: 2, label: "二" },
  { value: 3, label: "三" },
  { value: 4, label: "四" },
  { value: 5, label: "五" },
  { value: 6, label: "六" },
  { value: 0, label: "日" }
];

const SCENE_LABELS = Object.fromEntries(
  PROTECTION_PLAN_TEMPLATES.map((template) => [template.sceneType, template.label])
);

function renderIcon(name, className = "icon") {
  const paths = (iconPaths[name] || iconPaths.leaf)
    .map((path) => `<path d="${path}" />`)
    .join("");

  return `
    <svg class="${className}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      ${paths}
    </svg>
  `;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function getActivePageId() {
  const requestedPage = window.location.hash.replace("#", "");
  return ["focus", "recovery-method-selection", "off-screen-recovery", "guided-recovery", "guided-recovery-complete", "guided-recovery-incomplete", "recovery-complete", "recovery-incomplete"].includes(requestedPage) ||
    NAV_ITEMS.some((item) => item.id === requestedPage)
    ? requestedPage
    : "home";
}

export function renderMetricCard(metric) {
  const isStatusValue = metric.displayMode === "status";
  const metricValue = isStatusValue
    ? escapeHtml(metric.value)
    : String(metric.value)
        .split("")
        .map((character) => `<i>${escapeHtml(character)}</i>`)
        .join("");
  const valueClasses = [
    "metric-value",
    metric.inlineUnit ? "metric-value--inline-unit" : "",
    isStatusValue ? "metric-value--status" : "",
    metric.displayMode === "count" ? "metric-value--count" : ""
  ]
    .filter(Boolean)
    .join(" ");

  return `
    <article class="metric-card metric-card--${metric.tone}">
      <div class="metric-orb">${renderIcon(metric.icon, "metric-icon")}</div>
      <span>${metric.label}</span>
      <div class="${valueClasses}" aria-label="${escapeHtml(`${metric.value}${metric.inlineUnit || ""}`)}">
        ${metricValue}${metric.inlineUnit ? `<b class="metric-unit">${metric.inlineUnit}</b>` : ""}
      </div>
      ${metric.status ? `<small>${metric.status}</small>` : ""}
    </article>
  `;
}

function renderAccent(text) {
  return String(text).replace(/\d/g, (digit) => `<b>${digit}</b>`);
}

function renderMascotImage(state, className = "mascot-image") {
  const src = MASCOT_IMAGES[state] || MASCOT_IMAGES.calm;

  return `<img class="${className}" src="${src}" alt="" aria-hidden="true" loading="eager" />`;
}

function renderActionCard(alert) {
  return `
    <section class="alert-card" aria-label="${alert.title}">
      <div class="alert-top">
        <div class="alert-icon">${renderIcon(alert.icon, "alert-symbol")}</div>
        <div>
          <h2>${alert.title}${alert.accent ? `<em>${renderAccent(alert.accent)}</em>` : ""}</h2>
          <p>${alert.detail}</p>
        </div>
      </div>
      <p class="alert-message">${alert.message}</p>
      <div class="action-row">
        ${alert.actions
          .map(
            (action, index) => `
              <button class="soft-action ${index === 0 ? "soft-action--primary" : ""}" type="button" ${alert.actionIds?.[index] === "edit-vision-profile" ? 'data-vision-profile-action="edit-vision-profile"' : ""}>
                ${renderIcon(index === 0 ? "spark" : "bars", "button-icon")}
                <span>${action}</span>
              </button>
            `
          )
          .join("")}
      </div>
    </section>
  `;
}

function renderListItem(item) {
  return `
    <button class="relax-item relax-item--${item.tone}" type="button" ${item.action === "edit-vision-profile" ? 'data-vision-profile-action="edit-vision-profile"' : ""}>
      <span class="relax-badge">${renderIcon(item.tone === "blue" ? "bubble" : "leaf", "relax-icon")}</span>
      <span class="relax-copy">
        <strong>${item.title}</strong>
        <span>${item.detail}</span>
      </span>
      <span class="relax-arrow" aria-hidden="true">→</span>
    </button>
  `;
}

let selectedPlanTemplateId = "learning";
let editingPlanId = null;
let protectionPlanNotice = "";
let localDataNotice = "";
let visionProfileEditorOpen = false;
let visionProfileDraft = null;
let visionProfileNotice = "";
let visionProfileErrorField = "";
let eyeUseTimingNotice = "";
let homeStateRefreshTimer = null;
let focusRefreshTimer = null;
let recoveryRefreshTimer = null;
let selectedManualEyeUseScene = null;
let activeRecoveryReminder = null;
const ACTIVE_RECOVERY_STORAGE_KEY = "eyecare-companion.active-recovery.v1";
let deferredInstallPrompt = null;
let pwaInstallCompleted = false;
let pwaInstallNotice = "";

function loadPwaInstallDismissed() {
  try {
    return window.sessionStorage.getItem(PWA_INSTALL_DISMISSED_KEY) === "true";
  } catch {
    return false;
  }
}

let pwaInstallDismissed = typeof window === "undefined" ? false : loadPwaInstallDismissed();

export function shouldRefreshForVisibilityChange({
  visibilityState = typeof document === "undefined" ? "hidden" : document.visibilityState,
  isVisionProfileEditing = visionProfileEditorOpen,
  activePageId = typeof window === "undefined" ? null : getActivePageId()
} = {}) {
  return visibilityState === "visible" && !(activePageId === "mine" && isVisionProfileEditing);
}

export function shouldPreserveActiveVisionProfileForm({
  activePageId = typeof window === "undefined" ? null : getActivePageId(),
  isVisionProfileEditing = visionProfileEditorOpen,
  hasActiveForm = typeof document !== "undefined" && Boolean(document.querySelector("#vision-profile-form"))
} = {}) {
  return activePageId === "mine" && isVisionProfileEditing && hasActiveForm;
}

function loadActiveRecoveryState() {
  try {
    return JSON.parse(window.sessionStorage.getItem(ACTIVE_RECOVERY_STORAGE_KEY)) || null;
  } catch {
    return null;
  }
}

function saveActiveRecoveryState(state) {
  try {
    if (state) window.sessionStorage.setItem(ACTIVE_RECOVERY_STORAGE_KEY, JSON.stringify(state));
    else window.sessionStorage.removeItem(ACTIVE_RECOVERY_STORAGE_KEY);
  } catch {
    // Session storage is optional; the current in-memory flow still works.
  }
}

const restoredRecoveryState = typeof window === "undefined" ? null : loadActiveRecoveryState();
let activeOffScreenRecovery = restoredRecoveryState?.type === RECOVERY_METHOD_TYPES.OFF_SCREEN ? restoredRecoveryState : null;
let recoveryExitConfirmationVisible = false;
let activeGuidedRecovery = restoredRecoveryState && restoredRecoveryState.type !== RECOVERY_METHOD_TYPES.OFF_SCREEN
  ? restoredRecoveryState
  : null;

export function launchRecoveryMethod(type, { origin = "active", returnTo = "recovery" } = {}) {
  const activeSession = getActiveEyeUseSession(loadLocalRecords());
  const launch = startRecoveryMethod(type, {
    origin,
    returnTo,
    eyeUseSessionId: activeSession?.id || null
  });
  if (launch.launchTarget === "off-screen-recovery") {
    activeOffScreenRecovery = launch.state;
    saveActiveRecoveryState(activeOffScreenRecovery);
  } else {
    activeGuidedRecovery = launch.state;
    saveActiveRecoveryState(activeGuidedRecovery);
  }
  window.location.hash = launch.launchTarget;
  return launch;
}

export function startOffScreenRecovery({ eyeUseSessionId = null, returnTo = "home" } = {}) {
  activeOffScreenRecovery = createOffScreenRecoveryState({ eyeUseSessionId, returnTo });
  saveActiveRecoveryState(activeOffScreenRecovery);
  recoveryExitConfirmationVisible = false;
  window.location.hash = "off-screen-recovery";
  return activeOffScreenRecovery;
}

function formatWeekdays(weekdays) {
  const weekdaySet = new Set(weekdays);

  if ([1, 2, 3, 4, 5].every((weekday) => weekdaySet.has(weekday)) && weekdaySet.size === 5) {
    return "工作日";
  }

  if (WEEKDAY_OPTIONS.every((option) => weekdaySet.has(option.value))) {
    return "每天";
  }

  return WEEKDAY_OPTIONS.filter((option) => weekdaySet.has(option.value))
    .map((option) => option.label)
    .join("、");
}

function renderTemplateButton(template) {
  const isSelected = !editingPlanId && selectedPlanTemplateId === template.id;
  const templateIcons = {
    learning: "calendar",
    reading: "eye",
    phone: "bubble",
    video: "spark",
    custom: "leaf"
  };

  return `
    <button
      class="plan-template ${isSelected ? "is-selected" : ""}"
      type="button"
      data-plan-template="${template.id}"
      aria-pressed="${isSelected}"
    >
      <span class="plan-template-icon">${renderIcon(templateIcons[template.id] || "calendar", "plan-template-symbol")}</span>
      <span class="plan-template-copy">
        <strong>${template.label}</strong>
        <span class="plan-template-time">${template.startTime} - ${template.endTime}</span>
      </span>
    </button>
  `;
}

function renderWeekdayOption(option, selectedWeekdays) {
  const isChecked = selectedWeekdays.includes(option.value);

  return `
    <label class="weekday-choice">
      <input type="checkbox" name="weekdays" value="${option.value}" ${isChecked ? "checked" : ""} />
      <span>${option.label}</span>
    </label>
  `;
}

function renderPlanForm(plan) {
  const usesCustomReminderInterval = !REMINDER_INTERVAL_OPTIONS.includes(plan.reminderIntervalMinutes);

  return `
    <form class="plan-form" id="protection-plan-form">
      <input type="hidden" name="id" value="${escapeHtml(plan.id)}" />

      <label class="field-stack">
        <span>计划名称</span>
        <input name="name" type="text" value="${escapeHtml(plan.name)}" maxlength="24" required />
      </label>

      <div class="field-grid">
        <label class="field-stack">
          <span>用眼场景</span>
          <select name="sceneType">
            ${PROTECTION_PLAN_TEMPLATES.map(
              (template) => `
                <option value="${template.sceneType}" ${template.sceneType === plan.sceneType ? "selected" : ""}>
                  ${template.label}
                </option>
              `
            ).join("")}
          </select>
        </label>

        <div class="field-stack reminder-interval-field">
          <span>提醒间隔</span>
          <select name="reminderIntervalPreset" data-reminder-interval-preset>
            ${REMINDER_INTERVAL_OPTIONS.map(
              (minutes) => `
                <option value="${minutes}" ${minutes === plan.reminderIntervalMinutes ? "selected" : ""}>
                  ${minutes} 分钟
                </option>
              `
            ).join("")}
            <option value="custom" ${usesCustomReminderInterval ? "selected" : ""}>自定义</option>
          </select>
          <label class="custom-interval ${usesCustomReminderInterval ? "" : "is-hidden"}" data-custom-interval>
            <span class="custom-interval-control">
              <input
                name="customReminderIntervalMinutes"
                type="number"
                min="${MIN_REMINDER_INTERVAL_MINUTES}"
                max="${MAX_REMINDER_INTERVAL_MINUTES}"
                step="1"
                inputmode="numeric"
                value="${usesCustomReminderInterval ? plan.reminderIntervalMinutes : DEFAULT_REMINDER_INTERVAL_MINUTES}"
                aria-label="自定义提醒间隔分钟数"
                ${usesCustomReminderInterval ? "required" : "disabled"}
              />
              <b>分钟</b>
            </span>
            <small>请输入 ${MIN_REMINDER_INTERVAL_MINUTES}–${MAX_REMINDER_INTERVAL_MINUTES} 分钟</small>
          </label>
        </div>
      </div>

      <div class="field-grid">
        <label class="field-stack">
          <span>开始时间</span>
          <input name="startTime" type="time" value="${plan.startTime}" required />
        </label>

        <label class="field-stack">
          <span>结束时间</span>
          <input name="endTime" type="time" value="${plan.endTime}" required />
        </label>
      </div>

      <fieldset class="weekday-field">
        <legend>适用星期</legend>
        <div class="weekday-row">
          ${WEEKDAY_OPTIONS.map((option) => renderWeekdayOption(option, plan.weekdays)).join("")}
        </div>
      </fieldset>

      <label class="switch-row">
        <input type="checkbox" name="enabled" ${plan.enabled ? "checked" : ""} />
        <span>启用这条护眼计划</span>
      </label>

      <div class="plan-form-actions">
        <button class="soft-action soft-action--primary" type="submit">
          ${renderIcon("calendar", "button-icon")}
          <span>${editingPlanId ? "保存修改" : "创建计划"}</span>
        </button>
        ${
          editingPlanId
            ? `
              <button class="soft-action" type="button" data-plan-cancel-edit>
                ${renderIcon("leaf", "button-icon")}
                <span>取消编辑</span>
              </button>
            `
            : ""
        }
      </div>
    </form>
  `;
}

function renderPlanCard(plan) {
  return `
    <article class="plan-card ${plan.enabled ? "" : "is-disabled"}">
      <div class="plan-card-main">
        <span class="plan-scene">${SCENE_LABELS[plan.sceneType] || "自定义"}</span>
        <h3>${escapeHtml(plan.name)}</h3>
        <div class="plan-card-meta">
          <span class="plan-meta-item plan-meta-item--weekdays">
            <small>适用</small>
            <strong>${formatWeekdays(plan.weekdays)}</strong>
          </span>
          <span class="plan-meta-item">
            <small>时段</small>
            <strong>${plan.startTime} - ${plan.endTime}</strong>
          </span>
          <span class="plan-meta-item">
            <small>间隔</small>
            <strong>${plan.reminderIntervalMinutes} 分钟</strong>
          </span>
        </div>
      </div>
      <div class="plan-calendar-export">
        <button
          class="plan-calendar-action"
          type="button"
          data-plan-calendar="${escapeHtml(plan.id)}"
          aria-label="导出${escapeHtml(plan.name)}的日历提醒"
        >
          ${renderIcon("download", "button-icon")}
          <span>导出日历提醒</span>
        </button>
        ${plan.enabled ? "" : "<small>计划当前未启用，导出不会替你启用计划。</small>"}
      </div>
      <div class="plan-card-actions">
        <button type="button" data-plan-edit="${plan.id}">编辑</button>
        <button type="button" data-plan-toggle="${plan.id}">${plan.enabled ? "停用" : "启用"}</button>
        <button class="danger-link" type="button" data-plan-delete="${plan.id}">删除</button>
      </div>
    </article>
  `;
}

function renderActivePlanSummary(records) {
  const context = getActiveProtectionPlanContext(records.protectionPlans);

  if (context.activePlans.length === 0) {
    return `
      <div class="plan-context">
        <strong>当前没有命中的护眼计划</strong>
        <span>手动开始用眼计时时，后续可以再选择场景。</span>
      </div>
    `;
  }

  const overlapText =
    context.activePlans.length > 1
      ? `${context.activePlans.length} 条计划重叠，按最短间隔提醒`
      : "当前只命中一条计划";

  return `
    <div class="plan-context is-active">
      <strong>当前提醒间隔 ${context.activeReminderIntervalMinutes} 分钟</strong>
      <span>${overlapText}</span>
    </div>
  `;
}

function renderEyeUseTimingPanel(homeCompanionState) {
  const records = loadLocalRecords();
  const activeSession = getActiveEyeUseSession(records);
  const context = getActiveProtectionPlanContext(records.protectionPlans);

  if (activeSession) {
    const sceneLabel = activeSession.sceneType ? SCENE_LABELS[activeSession.sceneType] || "其他" : "未选择场景";
    const startedAt = new Date(activeSession.startTime).toLocaleTimeString("zh-CN", {
      hour: "2-digit",
      minute: "2-digit"
    });

    return `
      <section class="eye-use-card is-running" aria-label="当前用眼计时">
        <span class="eye-use-status">用眼计时进行中</span>
        <h2>${sceneLabel}</h2>
        <p>${startedAt} 开始 · ${activeSession.activeReminderIntervalMinutes} 分钟恢复间隔</p>
        <button class="eye-use-primary" type="button" ${homeCompanionState?.primaryAction.key === "choose-recovery" ? "data-open-recovery-selection" : "data-open-focus"}>
          ${renderIcon(homeCompanionState?.primaryAction.key === "choose-recovery" ? "recoveryLeaf" : "clock", "button-icon")}
          <span>${escapeHtml(homeCompanionState?.primaryAction.label || "继续查看用眼计时")}</span>
        </button>
      </section>
    `;
  }

  if (context.activePlans.length > 0) {
    const primaryPlan = context.activePlans.find((plan) => plan.id === context.primaryPlanId);
    const overlapText = context.activePlans.length > 1 ? `，已按 ${context.activePlans.length} 条重叠计划中的最短间隔` : "";

    return `
      <section class="eye-use-card is-active-plan" aria-label="当前护眼计划">
        <span class="eye-use-status">当前命中护眼计划</span>
        <h2>${escapeHtml(primaryPlan.name)}</h2>
        <p>${SCENE_LABELS[context.sceneType] || "自定义"} · ${context.activeReminderIntervalMinutes} 分钟恢复间隔${overlapText}</p>
        <button class="eye-use-primary" type="button" data-start-eye-use="active-plan">
          ${renderIcon("spark", "button-icon")}
          <span>按当前计划开始用眼计时</span>
        </button>
        ${eyeUseTimingNotice ? `<small role="status">${eyeUseTimingNotice}</small>` : ""}
      </section>
    `;
  }

  return `
    <section class="eye-use-card" aria-label="手动开始用眼计时">
      <span class="eye-use-status">
        ${renderIcon("leaf", "eye-use-status-icon")}
        <span>当前没有命中的护眼计划</span>
      </span>
      <div class="eye-use-heading">
        <h2>手动开始用眼计时</h2>
        <p>场景可选，也可以留空直接开始。<strong>默认 ${DEFAULT_REMINDER_INTERVAL_MINUTES} 分钟恢复间隔</strong></p>
      </div>
      <fieldset class="scene-choices">
        <legend>
          <span>选择场景</span>
          <small>可选</small>
        </legend>
        <div>
          ${PROTECTION_PLAN_TEMPLATES.slice(0, 4)
            .map(
              (template) => `
                <label>
                  <input type="radio" name="eye-use-scene" value="${template.sceneType}" ${selectedManualEyeUseScene === template.sceneType ? "checked" : ""} />
                  <span>
                    <i class="scene-choice-icon">${renderIcon(
                      { learning: "calendar", reading: "eye", phone: "bubble", video: "spark" }[template.sceneType],
                      "scene-choice-symbol"
                    )}</i>
                    <b>${template.label}</b>
                    <em aria-hidden="true">✓</em>
                  </span>
                </label>
              `
            )
            .join("")}
          <label>
            <input type="radio" name="eye-use-scene" value="custom" ${selectedManualEyeUseScene === "custom" ? "checked" : ""} />
            <span>
              <i class="scene-choice-icon">${renderIcon("leaf", "scene-choice-symbol")}</i>
              <b>其他</b>
              <em aria-hidden="true">✓</em>
            </span>
          </label>
        </div>
      </fieldset>
      <button class="eye-use-primary" type="button" data-start-eye-use="manual">
        <i class="eye-use-button-icon">${renderIcon("clock", "button-icon")}</i>
        <span>开始用眼计时</span>
        <span class="eye-use-button-arrow" aria-hidden="true">→</span>
      </button>
      ${eyeUseTimingNotice ? `<small role="status">${eyeUseTimingNotice}</small>` : ""}
    </section>
  `;
}

function bindEyeUseTimingActions() {
  document.querySelector("[data-open-focus]")?.addEventListener("click", () => {
    window.location.hash = "focus";
  });

  document.querySelector("[data-open-recovery-selection]")?.addEventListener("click", () => {
    const records = loadLocalRecords();
    const activeSession = getActiveEyeUseSession(records);
    if (!activeSession) return;
    const reminderState = getRecoveryReminderState(activeSession, records.reminderEvents);
    activeRecoveryReminder = {
      eyeUseSessionId: activeSession.id,
      cadenceStartedAt: reminderState.cadenceStartedAt,
      reminderNumber: reminderState.reminderNumber
    };
    recordRecoveryReminderShown(
      activeSession.id,
      reminderState.cadenceStartedAt,
      reminderState.reminderNumber
    );
    window.location.hash = "recovery-method-selection";
  });

  document.querySelectorAll('input[name="eye-use-scene"]').forEach((input) => {
    input.addEventListener("change", () => {
      selectedManualEyeUseScene = input.value;
    });
  });

  document.querySelector('[data-start-eye-use="active-plan"]')?.addEventListener("click", () => {
    const records = loadLocalRecords();
    const context = getActiveProtectionPlanContext(records.protectionPlans);

    if (context.activePlans.length === 0) {
      eyeUseTimingNotice = "当前计划状态已变化，请重新选择开始方式。";
      renderApp();
      return;
    }

    startEyeUseSession({
      planId: context.primaryPlanId,
      sceneType: context.sceneType,
      activeReminderIntervalMinutes: context.activeReminderIntervalMinutes
    });
    window.location.hash = "focus";
  });

  document.querySelector('[data-start-eye-use="manual"]')?.addEventListener("click", () => {
    startEyeUseSession({ sceneType: selectedManualEyeUseScene });
    selectedManualEyeUseScene = null;
    window.location.hash = "focus";
  });
}

function formatElapsedTime(totalSeconds) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds].map((part) => String(part).padStart(2, "0")).join(":");
}

function renderFocusPage() {
  const pageElement = document.querySelector("#page");
  const records = loadLocalRecords();
  const activeSession = getActiveEyeUseSession(records);

  if (!activeSession) {
    window.location.hash = "home";
    return;
  }

  const timing = getEyeUseSessionTiming(activeSession);
  const minutesUntilRecovery = Math.ceil(timing.secondsUntilRecovery / 60);
  pageElement.className = "page page--focus";
  pageElement.innerHTML = `
    <section class="focus-content" aria-labelledby="focus-title">
      <div class="focus-status">
        <span class="focus-status-dot" aria-hidden="true"></span>
        <span>${timing.isPaused ? "用眼计时已暂停" : "正在用眼"}</span>
      </div>
      <div class="focus-timing">
        <h1 id="focus-title" data-focus-elapsed aria-label="已持续 ${formatElapsedTime(timing.elapsedSeconds)}">${formatElapsedTime(timing.elapsedSeconds)}</h1>
        <span>已持续时间</span>
      </div>
      <p class="focus-next" data-focus-next>下次恢复大约 ${minutesUntilRecovery} 分钟后</p>
      <div class="focus-actions">
        <button class="focus-button focus-button--secondary" type="button" data-focus-pause>
          ${timing.isPaused ? "继续" : "暂停"}
        </button>
        <button class="focus-button" type="button" data-focus-end>结束</button>
      </div>
    </section>
  `;

  document.querySelector("[data-focus-pause]")?.addEventListener("click", () => {
    if (timing.isPaused) {
      resumeEyeUseSession(activeSession.id);
    } else {
      pauseEyeUseSession(activeSession.id);
    }
    renderApp();
  });

  document.querySelector("[data-focus-end]")?.addEventListener("click", () => {
    endEyeUseSession(activeSession.id);
    window.location.hash = "home";
  });

}

function renderRecoveryMethodSelectionPage() {
  const records = loadLocalRecords();
  const activeSession = getActiveEyeUseSession(records);

  if (!activeSession || activeRecoveryReminder?.eyeUseSessionId !== activeSession.id) {
    activeRecoveryReminder = null;
    window.location.hash = activeSession ? "focus" : "home";
    return;
  }

  const methods = recommendRecoveryMethods({ sceneType: activeSession.sceneType, hour: new Date().getHours() });
  const recommended = methods.find(({ type }) => type === RECOVERY_METHOD_TYPES.OFF_SCREEN);
  const secondary = methods.filter(({ type }) => type !== RECOVERY_METHOD_TYPES.OFF_SCREEN);
  const pageElement = document.querySelector("#page");
  pageElement.className = "page page--focus page--recovery-method-selection";
  pageElement.innerHTML = `
    <section class="recovery-method-selection" aria-labelledby="recovery-selection-title">
      <header class="recovery-selection-header">
        <p>给眼睛一点空白</p>
        <h1 id="recovery-selection-title">选一种，慢慢来</h1>
        <span>从屏幕移开一会儿就好。</span>
      </header>
      <button class="recovery-selection-primary" type="button" data-reminder-method="${recommended.type}">
        <span class="recovery-method-icon recovery-method-icon--leaf">${renderIcon("recoveryLeaf", "recovery-method-symbol")}</span>
        <span class="recovery-selection-primary-copy">
          <small>推荐</small>
          <strong>离屏远眺 <em>30 秒</em></strong>
          <span>抬头看看远处</span>
        </span>
      </button>
      <div class="recovery-selection-secondary" aria-label="其他恢复方式">
        ${secondary.map((method) => `
          <button type="button" data-reminder-method="${method.type}">
            <span class="recovery-method-icon ${method.type === RECOVERY_METHOD_TYPES.BREATHING ? "recovery-method-icon--breathe" : "recovery-method-icon--motion"}">
              ${renderIcon(method.type === RECOVERY_METHOD_TYPES.BREATHING ? "cloud" : "grass", "recovery-method-symbol")}
            </span>
            <strong>${method.type === RECOVERY_METHOD_TYPES.BREATHING ? "呼吸放松" : "眼动训练"}</strong>
            <span>${method.type === RECOVERY_METHOD_TYPES.BREATHING ? "跟着呼吸，慢一点" : "轻轻移动视线"}</span>
          </button>
        `).join("")}
      </div>
      <button class="recovery-selection-later" type="button" data-postpone-reminder>稍后再说</button>
    </section>
  `;

  document.querySelectorAll("[data-reminder-method]").forEach((button) => {
    button.addEventListener("click", () => {
      activeRecoveryReminder = null;
      launchRecoveryMethod(button.dataset.reminderMethod, { origin: "reminder", returnTo: "focus" });
    });
  });
  document.querySelector("[data-postpone-reminder]")?.addEventListener("click", () => {
    const postponedUntil = new Date(Date.now() + 5 * 60_000).toISOString();
    postponeRecoveryReminder(
      activeRecoveryReminder.eyeUseSessionId,
      activeRecoveryReminder.cadenceStartedAt,
      activeRecoveryReminder.reminderNumber,
      postponedUntil
    );
    activeRecoveryReminder = null;
    window.location.hash = "focus";
  });
}

function renderOffScreenRecoveryPage() {
  if (!activeOffScreenRecovery) {
    window.location.hash = "recovery";
    return;
  }

  activeOffScreenRecovery = advanceOffScreenRecoveryState(activeOffScreenRecovery);
  saveActiveRecoveryState(activeOffScreenRecovery);
  const timing = getOffScreenRecoveryTiming(activeOffScreenRecovery);
  const pageElement = document.querySelector("#page");
  pageElement.className = "page page--focus page--off-screen-recovery";
  pageElement.innerHTML = `
    <section class="off-screen-recovery" aria-labelledby="off-screen-title">
      <header class="off-screen-header">
        <p class="off-screen-kicker"><span>30 秒</span><b>离屏恢复</b></p>
        <h1 id="off-screen-title">把视线轻轻移开屏幕</h1>
        <p>找一个远处的安静落点，让眼睛慢慢松下来。</p>
      </header>
      <div class="off-screen-visual" aria-live="polite">
        <div class="off-screen-orbit" aria-hidden="true">
          <span class="off-screen-horizon"></span>
          <i></i><i></i><i></i>
        </div>
        <div class="off-screen-timer">
          <span class="off-screen-timer-label">剩余</span>
          <strong data-recovery-remaining>${timing.remainingSeconds}</strong>
          <span class="off-screen-timer-unit">秒</span>
        </div>
        <p data-recovery-guidance>${timing.canConfirm ? "可以回来轻轻确认了" : "不用盯着数字，把手机放在一旁"}</p>
      </div>
      <div class="off-screen-actions">
        <button class="off-screen-complete" type="button" data-confirm-recovery ${timing.canConfirm ? "" : "hidden disabled"}>
          <span>我完成了</span><span aria-hidden="true">→</span>
        </button>
        ${
          recoveryExitConfirmationVisible
            ? `<div class="off-screen-exit-confirm" role="group" aria-label="确认退出 30 秒离屏恢复">
                <p>这次先停在这里也可以。确定退出吗？</p>
                <div>
                  <button type="button" data-cancel-exit>继续恢复</button>
                  <button type="button" data-confirm-exit>确认退出</button>
                </div>
              </div>`
            : `<button class="off-screen-exit" type="button" data-exit-recovery>紧急退出</button>`
        }
      </div>
    </section>
  `;

  document.querySelector("[data-confirm-recovery]")?.addEventListener("click", () => {
    const result = completeOffScreenRecovery(activeOffScreenRecovery);
    if (!result.recoverySession) return;
    activeOffScreenRecovery = result.recoveryState;
    saveActiveRecoveryState(activeOffScreenRecovery);
    window.location.hash = "recovery-complete";
  });
  document.querySelector("[data-exit-recovery]")?.addEventListener("click", () => {
    recoveryExitConfirmationVisible = true;
    renderOffScreenRecoveryPage();
  });
  document.querySelector("[data-cancel-exit]")?.addEventListener("click", () => {
    recoveryExitConfirmationVisible = false;
    renderOffScreenRecoveryPage();
  });
  document.querySelector("[data-confirm-exit]")?.addEventListener("click", () => {
    const result = exitOffScreenRecovery(activeOffScreenRecovery);
    if (!result.recoverySession || result.recoverySession.completed) return;
    activeOffScreenRecovery = result.recoveryState;
    saveActiveRecoveryState(activeOffScreenRecovery);
    recoveryExitConfirmationVisible = false;
    window.location.hash = "recovery-incomplete";
  });
}

function refreshOffScreenRecovery() {
  if (!activeOffScreenRecovery || getActivePageId() !== "off-screen-recovery") return;
  const previousStatus = activeOffScreenRecovery.status;
  activeOffScreenRecovery = advanceOffScreenRecoveryState(activeOffScreenRecovery);
  saveActiveRecoveryState(activeOffScreenRecovery);
  const timing = getOffScreenRecoveryTiming(activeOffScreenRecovery);
  const remainingElement = document.querySelector("[data-recovery-remaining]");
  const confirmButton = document.querySelector("[data-confirm-recovery]");
  const guidanceElement = document.querySelector("[data-recovery-guidance]");
  if (!remainingElement || !confirmButton) {
    renderApp();
    return;
  }
  remainingElement.textContent = String(timing.remainingSeconds);
  confirmButton.disabled = !timing.canConfirm;
  confirmButton.hidden = !timing.canConfirm;
  if (guidanceElement) {
    guidanceElement.textContent = timing.canConfirm ? "可以回来轻轻确认了" : "不用盯着数字，把手机放在一旁";
  }
  if (previousStatus !== activeOffScreenRecovery.status) renderOffScreenRecoveryPage();
}

function renderRecoveryCompletePage() {
  if (!activeOffScreenRecovery?.completedRecoverySessionId) {
    window.location.hash = "recovery";
    return;
  }
  const records = loadLocalRecords();
  const today = new Date().toLocaleDateString("sv-SE");
  const todayCount = records.recoverySessions.filter(
    (session) => session.completed && new Date(session.endTime).toLocaleDateString("sv-SE") === today
  ).length;
  const linkedEyeUseSession = records.eyeUseSessions.find(
    (session) => session.id === activeOffScreenRecovery.eyeUseSessionId && session.endTime === null
  );
  const hasActiveEyeUseSession = Boolean(linkedEyeUseSession);
  const pageElement = document.querySelector("#page");
  pageElement.className = "page page--recovery-complete";
  pageElement.innerHTML = `
    <section class="recovery-complete" aria-labelledby="recovery-complete-title">
      ${renderMascotImage("fresh", "recovery-complete-mascot")}
      <p class="recovery-complete-kicker"><span aria-hidden="true">✓</span> 离屏恢复已完成</p>
      <h1 id="recovery-complete-title" aria-label="你完成了一次 30 秒离屏恢复">
        <span class="recovery-complete-duration"><i>3</i><i>0</i><b>秒</b></span>
        <span class="recovery-complete-note">视线已经离开屏幕一会儿</span>
      </h1>
      <div class="recovery-complete-summary">
        <article>
          <p>今日恢复</p>
          <strong><em>+</em>1</strong>
          <small>今天已完成 ${todayCount} 次</small>
        </article>
        <article>
          <p>恢复节奏</p>
          <strong><em>+</em>1</strong>
          <small>节奏轻轻向前一步</small>
        </article>
      </div>
      <p class="recovery-complete-mascot-copy"><span aria-hidden="true">✦</span> 小精灵恢复了一点精神</p>
      <button class="recovery-complete-action" type="button" data-finish-recovery>${hasActiveEyeUseSession ? "继续用眼计时" : activeOffScreenRecovery.returnTo === "recovery" ? "返回恢复页" : "返回首页"}</button>
    </section>
  `;
  document.querySelector("[data-finish-recovery]")?.addEventListener("click", () => {
    const target = hasActiveEyeUseSession ? "focus" : activeOffScreenRecovery.returnTo;
    activeOffScreenRecovery = null;
    saveActiveRecoveryState(null);
    window.location.hash = target;
  });
}

function renderRecoveryIncompletePage() {
  if (!activeOffScreenRecovery?.incompleteRecoverySessionId) {
    window.location.hash = "recovery";
    return;
  }
  const records = loadLocalRecords();
  const linkedEyeUseSession = records.eyeUseSessions.find(
    (session) => session.id === activeOffScreenRecovery.eyeUseSessionId && session.endTime === null
  );
  const hasActiveEyeUseSession = Boolean(linkedEyeUseSession);
  const pageElement = document.querySelector("#page");
  pageElement.className = "page page--recovery-incomplete";
  pageElement.innerHTML = `
    <section class="recovery-incomplete" aria-labelledby="recovery-incomplete-title">
      <p class="off-screen-kicker">未完成恢复已保存到本机记录</p>
      <h1 id="recovery-incomplete-title">没关系，稍后我再轻轻提醒你。</h1>
      <p>这次先停在这里也可以，不会获得完整奖励。</p>
      <button class="eye-use-primary" type="button" data-leave-incomplete>
        ${hasActiveEyeUseSession ? "返回低干扰专注页" : activeOffScreenRecovery.returnTo === "recovery" ? "返回恢复页" : "返回首页"}
      </button>
    </section>
  `;
  document.querySelector("[data-leave-incomplete]")?.addEventListener("click", () => {
    const target = hasActiveEyeUseSession ? "focus" : activeOffScreenRecovery.returnTo;
    activeOffScreenRecovery = null;
    saveActiveRecoveryState(null);
    window.location.hash = target;
  });
}

function renderGuidedRecoveryPage() {
  if (!activeGuidedRecovery) { window.location.hash = "recovery"; return; }
  const methodName = activeGuidedRecovery.type === RECOVERY_METHOD_TYPES.BREATHING ? "呼吸放松" : "眼动引导";
  const timing = getGuidedRecoveryTiming(activeGuidedRecovery);
  const isBreathing = activeGuidedRecovery.type === RECOVERY_METHOD_TYPES.BREATHING;
  const pageElement = document.querySelector("#page");
  pageElement.className = "page page--guided-recovery";
  pageElement.innerHTML = `
    <section class="guided-recovery" aria-labelledby="guided-title">
      <p class="guided-kicker">${methodName}</p>
      <h1 id="guided-title">${isBreathing ? "慢慢吸气，再轻轻呼出" : "让视线按舒适节奏移动"}</h1>
      <p>${isBreathing ? "不用追赶节奏，觉得舒服就好。" : "先看左侧，再看右侧，然后望向稍远处。"}</p>
      <div class="guided-cue" aria-live="polite">
        <strong data-guided-remaining>${timing.remainingSeconds}</strong><span>秒</span>
        <small>${timing.canConfirm ? "可以轻轻确认了" : "不需要持续盯着屏幕"}</small>
      </div>
      <button class="eye-use-primary" type="button" data-complete-guided ${timing.canConfirm ? "" : "disabled"}>我完成了</button>
      <button class="guided-exit" type="button" data-exit-guided>退出</button>
    </section>`;
  document.querySelector("[data-complete-guided]")?.addEventListener("click", () => {
    const result = completeGuidedRecovery(activeGuidedRecovery);
    if (!result.recoverySession) return;
    activeGuidedRecovery = result.recoveryState;
    saveActiveRecoveryState(activeGuidedRecovery);
    window.location.hash = "guided-recovery-complete";
  });
  document.querySelector("[data-exit-guided]")?.addEventListener("click", () => {
    const result = exitGuidedRecovery(activeGuidedRecovery);
    activeGuidedRecovery = result.recoveryState;
    saveActiveRecoveryState(activeGuidedRecovery);
    window.location.hash = "guided-recovery-incomplete";
  });
}

function renderGuidedRecoveryResult(completed) {
  const state = activeGuidedRecovery;
  if (!state) { window.location.hash = "recovery"; return; }
  const pageElement = document.querySelector("#page");
  pageElement.className = `page page--guided-result`;
  pageElement.innerHTML = `
    <section class="guided-result">
      <p>${completed ? "这次短恢复完成了" : "未完成恢复已保存到本机记录"}</p>
      <h1>${completed ? "给自己留出了一小段舒缓时间。" : "没关系，想继续时再回来。"}</h1>
      <p>${completed ? "主动恢复只保留轻量反馈，不鼓励重复刷取。" : "中途退出不会获得完整奖励。"}</p>
      <button class="eye-use-primary" type="button" data-leave-guided>${state.eyeUseSessionId ? "返回低干扰专注页" : "返回恢复页"}</button>
    </section>`;
  document.querySelector("[data-leave-guided]")?.addEventListener("click", () => {
    const target = state.eyeUseSessionId ? "focus" : state.returnTo;
    activeGuidedRecovery = null;
    saveActiveRecoveryState(null);
    window.location.hash = target;
  });
}

function routeOverdueRecoveryReminder(now = new Date().toISOString()) {
  const activePageId = getActivePageId();
  const protectedRecoveryPages = [
    "recovery-method-selection",
    "off-screen-recovery",
    "guided-recovery",
    "guided-recovery-complete",
    "guided-recovery-incomplete",
    "recovery-complete",
    "recovery-incomplete"
  ];

  if (protectedRecoveryPages.includes(activePageId)) {
    return false;
  }

  const records = loadLocalRecords();
  const activeSession = getActiveEyeUseSession(records);
  if (!activeSession) {
    return false;
  }

  const reminderState = getRecoveryReminderState(activeSession, records.reminderEvents, now);
  if (!reminderState.shouldShow) {
    return false;
  }

  activeRecoveryReminder = {
    eyeUseSessionId: activeSession.id,
    cadenceStartedAt: reminderState.cadenceStartedAt,
    reminderNumber: reminderState.reminderNumber
  };
  recordRecoveryReminderShown(
    activeSession.id,
    reminderState.cadenceStartedAt,
    reminderState.reminderNumber,
    undefined,
    now
  );
  window.location.hash = "recovery-method-selection";
  return true;
}

function renderRecoveryTab() {
  const records = loadLocalRecords();
  const activeSession = getActiveEyeUseSession(records);
  const methods = recommendRecoveryMethods({ sceneType: activeSession?.sceneType, hour: new Date().getHours() });
  const [recommended, ...secondary] = methods;
  const isOffScreenRecommended = recommended.type === RECOVERY_METHOD_TYPES.OFF_SCREEN;
  const recommendedTitle = isOffScreenRecommended ? "望向远处" : recommended.type === RECOVERY_METHOD_TYPES.BREATHING ? "慢慢呼吸" : "轻轻移动视线";
  const recommendedSubtitle = isOffScreenRecommended ? "让屏幕安静一会儿" : recommended.type === RECOVERY_METHOD_TYPES.BREATHING ? "给自己一点低刺激时间" : "按舒适节奏完成短引导";
  const recoveryMethodIcon = (method) => method.type === RECOVERY_METHOD_TYPES.OFF_SCREEN
    ? "leaf"
    : method.type === RECOVERY_METHOD_TYPES.BREATHING ? "cloud" : "coffee";
  const pageElement = document.querySelector("#page");
  pageElement.className = "page page--recovery";
  pageElement.innerHTML = `
    <header class="recovery-tab-header"><p>恢复</p><h1>现在适合哪种短恢复？</h1><span>按当前场景轻量排序，你也可以主动选择。</span></header>
    <section class="recovery-recommended recovery-recommended--${isOffScreenRecommended ? "horizon" : "calm"}" aria-labelledby="recommended-title">
      <div class="recovery-recommended-main">
        <div class="recovery-recommended-copy">
          <h2 id="recommended-title">${recommendedTitle}</h2>
          <strong>${recommendedSubtitle}</strong>
        </div>
        <div class="recovery-view" aria-hidden="true">
          <span class="recovery-view-sun"></span>
          <span class="recovery-view-horizon"></span>
          <span class="recovery-view-land recovery-view-land--back"></span>
          <span class="recovery-view-land recovery-view-land--front"></span>
          ${isOffScreenRecommended ? renderIcon("horizon", "recovery-view-icon") : renderIcon("cloud", "recovery-view-icon")}
        </div>
      </div>
      <button class="recovery-start-button" type="button" data-recovery-method="${recommended.type}">
        <span class="recovery-start-glyph" aria-hidden="true">${renderIcon("spark", "recovery-start-icon")}</span>
        <span class="recovery-start-label"><span>开始</span><span>${recommended.name}</span></span>
      </button>
    </section>
    <section class="recovery-options" aria-label="其他恢复方式"><h2>其他温和选择</h2>
      ${secondary.map((method) => `<button class="recovery-option-card recovery-option-card--${method.type === RECOVERY_METHOD_TYPES.BREATHING ? "breathing" : "movement"}" type="button" data-recovery-method="${method.type}">
        <span class="recovery-method-orb">${renderIcon(recoveryMethodIcon(method), "recovery-method-icon")}</span>
        <span class="recovery-option-copy"><strong>${method.name}</strong><span>${method.description}</span><small>${method.recommendationLabel}</small></span>
        <span class="recovery-option-arrow" aria-hidden="true">${renderIcon("arrowRight", "recovery-option-arrow-icon")}</span>
      </button>`).join("")}
    </section>
    <p class="recovery-boundary">恢复建议来自用眼场景与时间段的本机规则，不读取屏幕时间、摄像头或传感器。</p>`;
  document.querySelectorAll("[data-recovery-method]").forEach((button) => button.addEventListener("click", () => {
    launchRecoveryMethod(button.dataset.recoveryMethod, { origin: "active", returnTo: "recovery" });
  }));
}

function refreshFocusTiming() {
  const activeSession = getActiveEyeUseSession(loadLocalRecords());
  const elapsedElement = document.querySelector("[data-focus-elapsed]");
  const nextElement = document.querySelector("[data-focus-next]");

  if (!activeSession || !elapsedElement || !nextElement) {
    renderApp();
    return;
  }

  const timing = getEyeUseSessionTiming(activeSession);
  if (routeOverdueRecoveryReminder()) {
    return;
  }

  const elapsedText = formatElapsedTime(timing.elapsedSeconds);
  elapsedElement.textContent = elapsedText;
  elapsedElement.setAttribute("aria-label", `已持续 ${elapsedText}`);
  nextElement.textContent = `下次恢复大约 ${Math.ceil(timing.secondsUntilRecovery / 60)} 分钟后`;
}

function renderProtectionPlanPanel() {
  const records = loadLocalRecords();
  const editingPlan = records.protectionPlans.find((plan) => plan.id === editingPlanId);
  const plan = editingPlan || createProtectionPlanDraft(selectedPlanTemplateId);

  if (editingPlanId && !editingPlan) {
    editingPlanId = null;
  }

  return `
    <section class="plan-manager" aria-label="护眼计划管理">
      <div class="plan-manager-header">
        <div>
          <h2>护眼计划管理</h2>
          <p>本机保存，不登录，不同步。重叠计划会合并为一套提醒。</p>
        </div>
        <span class="data-pill">${records.protectionPlans.filter((item) => item.enabled).length} 条启用</span>
      </div>

      ${renderActivePlanSummary(records)}

      <div class="template-strip" aria-label="默认计划模板">
        ${PROTECTION_PLAN_TEMPLATES.map(renderTemplateButton).join("")}
      </div>

      ${renderPlanForm(plan)}

      ${protectionPlanNotice ? `<p class="data-notice" role="status">${protectionPlanNotice}</p>` : ""}

      <div class="calendar-export-note">
        <strong>${renderIcon("calendar", "button-icon")} 系统日历提醒</strong>
        <p>日历只提醒你在计划开始时打开瞳心守护；开始用眼计时后的恢复节奏由App内提醒负责。</p>
        <small>删除本机计划不会自动移除已加入系统日历的事件。</small>
      </div>

      <div class="plan-list" aria-label="已创建的护眼计划">
        ${
          records.protectionPlans.length
            ? records.protectionPlans.map(renderPlanCard).join("")
            : `<p class="empty-note">还没有护眼计划。可以先从学习、阅读、刷手机、看视频或自定义开始。</p>`
        }
      </div>
    </section>
  `;
}

function bindProtectionPlanActions() {
  const form = document.querySelector("#protection-plan-form");
  const reminderIntervalPreset = form?.querySelector("[data-reminder-interval-preset]");
  const customIntervalField = form?.querySelector("[data-custom-interval]");
  const customIntervalInput = customIntervalField?.querySelector("input");

  reminderIntervalPreset?.addEventListener("change", () => {
    const isCustom = reminderIntervalPreset.value === "custom";
    customIntervalField?.classList.toggle("is-hidden", !isCustom);

    if (customIntervalInput) {
      customIntervalInput.disabled = !isCustom;
      customIntervalInput.required = isCustom;

      if (isCustom) {
        customIntervalInput.focus();
      }
    }
  });

  document.querySelectorAll("[data-plan-template]").forEach((button) => {
    button.addEventListener("click", () => {
      selectedPlanTemplateId = button.dataset.planTemplate;
      editingPlanId = null;
      protectionPlanNotice = "";
      renderApp();
    });
  });

  document.querySelectorAll("[data-plan-edit]").forEach((button) => {
    button.addEventListener("click", () => {
      editingPlanId = button.dataset.planEdit;
      protectionPlanNotice = "";
      renderApp();
    });
  });

  document.querySelectorAll("[data-plan-calendar]").forEach((button) => {
    button.addEventListener("click", () => {
      const plan = loadLocalRecords().protectionPlans.find((item) => item.id === button.dataset.planCalendar);

      if (!plan) {
        protectionPlanNotice = "没有找到这条护眼计划，请刷新后再试。";
        renderApp();
        return;
      }

      if (!plan.enabled) {
        const confirmed = window.confirm("这条计划当前未启用。仍要导出计划开始提醒吗？导出不会启用计划。");
        if (!confirmed) return;
      }

      try {
        downloadCalendarFile(createProtectionPlanCalendar(plan));
        protectionPlanNotice = "日历提醒已导出，可在系统日历中打开并添加。";
      } catch (error) {
        protectionPlanNotice =
          error instanceof CalendarExportError ? error.message : "暂时无法导出日历提醒，请稍后再试。";
      }

      renderApp();
    });
  });

  document.querySelectorAll("[data-plan-toggle]").forEach((button) => {
    button.addEventListener("click", () => {
      toggleProtectionPlan(button.dataset.planToggle);
      protectionPlanNotice = "计划启用状态已更新。";
      renderApp();
    });
  });

  document.querySelectorAll("[data-plan-delete]").forEach((button) => {
    button.addEventListener("click", () => {
      const confirmed = window.confirm("删除后这条护眼计划会从本机记录中移除。确定删除吗？");

      if (!confirmed) {
        return;
      }

      deleteProtectionPlan(button.dataset.planDelete);
      if (editingPlanId === button.dataset.planDelete) {
        editingPlanId = null;
      }
      protectionPlanNotice = "护眼计划已删除。";
      renderApp();
    });
  });

  document.querySelector("[data-plan-cancel-edit]")?.addEventListener("click", () => {
    editingPlanId = null;
    protectionPlanNotice = "";
    renderApp();
  });

  form?.addEventListener("submit", (event) => {
    event.preventDefault();

    const formData = new FormData(form);
    const weekdays = formData.getAll("weekdays").map(Number);
    const reminderIntervalMinutes =
      formData.get("reminderIntervalPreset") === "custom"
        ? formData.get("customReminderIntervalMinutes")
        : formData.get("reminderIntervalPreset");

    if (weekdays.length === 0) {
      protectionPlanNotice = "请至少选择一个适用星期。";
      renderApp();
      return;
    }

    saveProtectionPlan({
      id: editingPlanId || "",
      name: formData.get("name"),
      sceneType: formData.get("sceneType"),
      weekdays,
      startTime: formData.get("startTime"),
      endTime: formData.get("endTime"),
      reminderIntervalMinutes,
      enabled: formData.get("enabled") === "on"
    });

    editingPlanId = null;
    protectionPlanNotice = "护眼计划已保存到本机。";
    renderApp();
  });
}

function renderLocalDataPanel() {
  return `
    <section class="data-control-card mine-data-card" aria-labelledby="local-data-title">
      <div class="data-control-header">
        <div>
          <span class="mine-section-kicker">数据与隐私</span>
          <h2 id="local-data-title">本机数据由你掌握</h2>
          <p>无需登录，不会云同步。你可以随时备份、恢复或清除全部本机记录。</p>
        </div>
        <span class="data-pill">本机优先</span>
      </div>

      <div class="data-actions">
        <button class="data-action" type="button" data-local-action="export">
          ${renderIcon("download", "button-icon")}
          <span>导出备份</span>
        </button>
        <button class="data-action" type="button" data-local-action="import">
          ${renderIcon("upload", "button-icon")}
          <span>导入备份</span>
        </button>
        <button class="data-action data-action--danger" type="button" data-local-action="clear">
          ${renderIcon("trash", "button-icon")}
          <span>清除本机数据</span>
        </button>
        <input class="visually-hidden" id="backup-file-input" type="file" accept="application/json,.json" />
      </div>

      ${localDataNotice ? `<p class="data-notice" role="status">${localDataNotice}</p>` : ""}
    </section>
  `;
}

export function renderPwaInstallPanel(options = {}) {
  const environment = options.environment || detectPwaInstallEnvironment();
  const presentation = getPwaInstallPresentation({
    environment: pwaInstallCompleted ? { ...environment, installed: true } : environment,
    promptAvailable: options.promptAvailable ?? Boolean(deferredInstallPrompt),
    dismissed: options.dismissed ?? pwaInstallDismissed
  });

  if (!presentation.visible) {
    return "";
  }

  const guidance = presentation.kind === "ios-instructions"
    ? `<ol class="pwa-install-steps"><li>点击 Safari 底部或顶部的分享按钮</li><li>选择“添加到主屏幕”</li></ol>`
    : `<p>${presentation.description}</p>`;

  return `
    <section class="data-control-card pwa-install-card" aria-labelledby="pwa-install-title">
      <div class="pwa-install-icon" aria-hidden="true">${renderIcon("download", "pwa-install-symbol")}</div>
      <div class="pwa-install-copy">
        <span class="mine-section-kicker">桌面入口</span>
        <h2 id="pwa-install-title">${presentation.title}</h2>
        ${guidance}
        <small>首次成功打开后，核心页面和本机记录可在弱网或离线时继续使用。</small>
      </div>
      ${presentation.kind === "prompt" ? `<button class="pwa-install-action" type="button" data-pwa-install-action>${presentation.actionLabel}</button>` : ""}
      ${pwaInstallNotice ? `<p class="pwa-install-notice" role="status">${pwaInstallNotice}</p>` : ""}
    </section>
  `;
}

function getTodayDateInputValue(date = new Date()) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}

function formatVisionDegree(value) {
  return value === "" ? "未填写" : `${value} 度`;
}

function renderVisionProfileField({ name, label, value, max, errorField }) {
  const hasError = errorField === name;
  return `
    <label class="vision-field">
      <span class="vision-field-label">${label}<small>度</small></span>
      <span class="vision-input-wrap">
        <input
          type="number"
          name="${name}"
          value="${escapeHtml(value)}"
          min="0"
          max="${max}"
          step="1"
          inputmode="numeric"
          placeholder="例如 300"
          aria-invalid="${hasError}"
          ${hasError ? 'aria-describedby="vision-profile-error"' : ""}
        />
      </span>
    </label>
  `;
}

export function renderVisionProfilePanel(options = {}) {
  const profile = options.profile || loadLocalRecords().visionProfile;
  const editorOpen = options.editorOpen ?? visionProfileEditorOpen;
  const draft = options.draft ?? visionProfileDraft;
  const notice = options.notice ?? visionProfileNotice;
  const errorField = options.errorField ?? visionProfileErrorField;
  const values = draft || visionProfileToFormValues(profile);
  const hasSavedValue = Object.entries(profile).some(([key, value]) => key !== "updatedAt" && value !== null);

  return `
    <section class="vision-profile-card" aria-labelledby="vision-profile-title">
      ${editorOpen ? `
        <button class="vision-profile-back" type="button" data-vision-profile-action="back" aria-label="返回我的">
          ${renderIcon("arrowLeft", "vision-profile-back-icon")}
          <span>返回我的</span>
        </button>
      ` : ""}
      <div class="vision-profile-heading">
        <div>
          <span class="mine-section-kicker">个人记录</span>
          <h2 id="vision-profile-title">视力档案</h2>
          <p>选填，不填写也能正常使用全部护眼功能。</p>
        </div>
        <span class="vision-optional-pill">选填</span>
      </div>
      <div class="vision-profile-privacy">${renderIcon("user", "vision-privacy-icon")}<p>视力档案仅用于个人记录，默认保存在当前设备中，不参与医学风险评分。</p></div>

      ${editorOpen ? `
        <form class="vision-profile-form" id="vision-profile-form" novalidate>
          <section class="vision-eye-section" aria-labelledby="left-eye-title">
            <div class="vision-eye-heading"><h3 id="left-eye-title">左眼</h3><span>均可留空</span></div>
            <div class="vision-fields">
              ${renderVisionProfileField({ name: "leftMyopiaDegree", label: "近视度数", value: values.leftMyopiaDegree, max: 2000, errorField })}
              ${renderVisionProfileField({ name: "leftAstigmatism", label: "散光度数", value: values.leftAstigmatism, max: 1000, errorField })}
            </div>
          </section>
          <section class="vision-eye-section" aria-labelledby="right-eye-title">
            <div class="vision-eye-heading"><h3 id="right-eye-title">右眼</h3><span>均可留空</span></div>
            <div class="vision-fields">
              ${renderVisionProfileField({ name: "rightMyopiaDegree", label: "近视度数", value: values.rightMyopiaDegree, max: 2000, errorField })}
              ${renderVisionProfileField({ name: "rightAstigmatism", label: "散光度数", value: values.rightAstigmatism, max: 1000, errorField })}
            </div>
          </section>
          <div class="vision-profile-meta-fields">
            <label class="vision-field">
              <span class="vision-field-label">是否佩戴眼镜</span>
              <select name="wearsGlasses" aria-invalid="${errorField === "wearsGlasses"}">
                <option value="" ${values.wearsGlasses === "" ? "selected" : ""}>未选择</option>
                <option value="true" ${values.wearsGlasses === "true" ? "selected" : ""}>是</option>
                <option value="false" ${values.wearsGlasses === "false" ? "selected" : ""}>否</option>
              </select>
            </label>
            <label class="vision-field">
              <span class="vision-field-label">最近一次验光时间</span>
              <input type="date" name="lastCheckDate" value="${escapeHtml(values.lastCheckDate)}" max="${getTodayDateInputValue()}" aria-invalid="${errorField === "lastCheckDate"}" />
            </label>
          </div>
          ${notice ? `<p class="vision-profile-notice ${errorField ? "is-error" : ""}" id="vision-profile-error" role="${errorField ? "alert" : "status"}">${escapeHtml(notice)}</p>` : ""}
          <p class="vision-profile-guidance">如需了解视力状况，请以专业验光或医疗机构意见为准。</p>
          <div class="vision-profile-actions">
            <button class="vision-profile-cancel" type="button" data-vision-profile-action="cancel">取消</button>
            <button class="vision-profile-save" type="submit">保存到本机</button>
          </div>
        </form>
      ` : `
        <div class="vision-profile-summary" aria-label="已保存的视力档案">
          <article><span>左眼</span><strong>${formatVisionDegree(values.leftMyopiaDegree)}</strong><small>散光 ${formatVisionDegree(values.leftAstigmatism)}</small></article>
          <article><span>右眼</span><strong>${formatVisionDegree(values.rightMyopiaDegree)}</strong><small>散光 ${formatVisionDegree(values.rightAstigmatism)}</small></article>
        </div>
        <div class="vision-profile-entry-row">
          <p>${hasSavedValue ? "已保存在当前设备，可随时修改。" : "暂未填写，不影响用眼计时与恢复功能。"}</p>
          <button type="button" data-vision-profile-action="edit-vision-profile">${hasSavedValue ? "编辑档案" : "填写档案"}</button>
        </div>
        ${notice ? `<p class="vision-profile-notice" role="status">${escapeHtml(notice)}</p>` : ""}
      `}
    </section>
  `;
}

function renderMinePage() {
  const pageElement = document.querySelector("#page");
  pageElement.className = "page page--mine";
  pageElement.innerHTML = `
    <header class="mine-page-header">
      <span>我的</span>
      <h1 id="page-title">个人记录与数据</h1>
      <p>简单记录，安心保存在当前设备。</p>
    </header>
    <div class="mine-page-content">
      ${renderVisionProfilePanel()}
      ${renderPwaInstallPanel()}
      ${renderLocalDataPanel()}
    </div>
  `;
  bindLocalDataActions();
}

function downloadTextFile(fileName, content) {
  const blob = new Blob([content], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function bindLocalDataActions() {
  const exportButton = document.querySelector('[data-local-action="export"]');
  const importButton = document.querySelector('[data-local-action="import"]');
  const clearButton = document.querySelector('[data-local-action="clear"]');
  const fileInput = document.querySelector("#backup-file-input");
  const editVisionProfileButtons = document.querySelectorAll('[data-vision-profile-action="edit-vision-profile"]');
  const cancelVisionProfileButton = document.querySelector('[data-vision-profile-action="cancel"]');
  const backVisionProfileButton = document.querySelector('[data-vision-profile-action="back"]');
  const visionProfileForm = document.querySelector("#vision-profile-form");
  const pwaInstallButton = document.querySelector("[data-pwa-install-action]");

  const captureVisionProfileDraft = () => {
    if (!visionProfileForm) return null;
    const formData = new FormData(visionProfileForm);
    visionProfileDraft = {
      leftMyopiaDegree: formData.get("leftMyopiaDegree"),
      rightMyopiaDegree: formData.get("rightMyopiaDegree"),
      leftAstigmatism: formData.get("leftAstigmatism"),
      rightAstigmatism: formData.get("rightAstigmatism"),
      wearsGlasses: formData.get("wearsGlasses"),
      lastCheckDate: formData.get("lastCheckDate")
    };
    return visionProfileDraft;
  };

  editVisionProfileButtons.forEach((button) => {
    button.addEventListener("click", () => {
      visionProfileEditorOpen = true;
      visionProfileDraft = null;
      visionProfileNotice = "";
      visionProfileErrorField = "";
      renderApp();
      document.querySelector("#vision-profile-title")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  const closeVisionProfileEditor = () => {
    visionProfileEditorOpen = false;
    visionProfileDraft = null;
    visionProfileNotice = "";
    visionProfileErrorField = "";
    renderApp();
  };

  cancelVisionProfileButton?.addEventListener("click", closeVisionProfileEditor);
  backVisionProfileButton?.addEventListener("click", closeVisionProfileEditor);

  visionProfileForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    captureVisionProfileDraft();
    try {
      saveVisionProfile(visionProfileDraft);
      visionProfileEditorOpen = false;
      visionProfileDraft = null;
      visionProfileErrorField = "";
      visionProfileNotice = "视力档案已轻轻保存到本机。";
      renderApp();
    } catch (error) {
      visionProfileErrorField = error?.field || "";
      visionProfileNotice = error instanceof Error ? error.message : "这次没有保存，请检查填写内容。";
      renderApp({ preserveVisionProfileForm: false });
    }
  });

  visionProfileForm?.addEventListener("input", captureVisionProfileDraft);
  visionProfileForm?.addEventListener("change", captureVisionProfileDraft);

  pwaInstallButton?.addEventListener("click", async () => {
    const promptEvent = deferredInstallPrompt;
    if (!promptEvent) {
      return;
    }

    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      deferredInstallPrompt = null;
      if (choice?.outcome === "accepted") {
        pwaInstallCompleted = true;
        pwaInstallNotice = "已添加到桌面，可以从新入口打开瞳心守护。";
      } else {
        pwaInstallDismissed = true;
        pwaInstallNotice = "没关系，需要时仍可从浏览器菜单添加。";
        try {
          window.sessionStorage.setItem(PWA_INSTALL_DISMISSED_KEY, "true");
        } catch {
          // Session storage is optional; the in-memory dismissal still prevents repeat prompts.
        }
      }
    } catch {
      deferredInstallPrompt = null;
      pwaInstallNotice = "这次没有打开安装提示，当前功能仍可正常使用。";
    }
    renderApp();
  });

  if (!exportButton || !importButton || !clearButton || !fileInput) {
    return;
  }

  exportButton.addEventListener("click", () => {
    const dateText = new Date().toISOString().slice(0, 10);
    downloadTextFile(`tongxin-guardian-local-records-${dateText}.json`, exportLocalRecords());
    localDataNotice = "已生成本机数据备份文件。";
    renderApp();
  });

  importButton.addEventListener("click", () => {
    fileInput.click();
  });

  fileInput.addEventListener("change", async () => {
    const file = fileInput.files && fileInput.files[0];

    if (!file) {
      return;
    }

    try {
      importLocalRecords(await file.text());
      visionProfileEditorOpen = false;
      visionProfileDraft = null;
      visionProfileNotice = "";
      visionProfileErrorField = "";
      localDataNotice = "导入完成，本机记录已恢复。";
    } catch {
      localDataNotice = "导入失败，请选择由瞳心守护导出的 JSON 备份。";
    }

    fileInput.value = "";
    renderApp();
  });

  clearButton.addEventListener("click", () => {
    const confirmed = window.confirm("清除后会回到初始本机状态，已导出的备份仍可再导入。确定清除吗？");

    if (!confirmed) {
      return;
    }

    clearLocalRecords();
    visionProfileEditorOpen = false;
    visionProfileDraft = null;
    visionProfileNotice = "";
    visionProfileErrorField = "";
    localDataNotice = "本机数据已清除，应用已回到初始状态。";
    renderApp();
  });
}

function formatMetricDuration(minutes) {
  const safeMinutes = Math.max(0, Math.round(Number(minutes) || 0));
  if (safeMinutes < 60) return `${safeMinutes} 分钟`;
  const hours = Math.floor(safeMinutes / 60);
  const remainder = safeMinutes % 60;
  return remainder ? `${hours} 小时 ${remainder} 分钟` : `${hours} 小时`;
}

function formatTimeSinceRecovery(minutes) {
  if (!Number.isFinite(minutes)) return "暂无记录";
  if (minutes < 1) return "刚刚";
  if (minutes < 60) return `${Math.floor(minutes)} 分钟`;
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)} 小时 ${Math.floor(minutes % 60)} 分钟`;
  return `${Math.floor(minutes / (24 * 60))} 天`;
}

function renderPrimaryMetricCard({ type, title, score, status, hasData, explanation }) {
  const displayScore = hasData ? score : "--";
  return `
    <article class="data-metric-card data-metric-card--${type}" aria-label="${title}：${hasData ? `${score} 分，${status}` : status}">
      <div class="data-metric-heading">
        <div>
          <span>${title}</span>
          <strong>${displayScore}</strong>
        </div>
        <button class="metric-help-button" type="button" data-open-metric-help aria-label="查看${title}指标解释">?</button>
      </div>
      <p class="data-metric-status">${status}</p>
      <p class="data-metric-explanation">${explanation}</p>
      <div class="data-score-track" aria-hidden="true"><span style="width:${hasData ? score : 0}%"></span></div>
    </article>
  `;
}

function renderTrendDay(day) {
  const accessible = day.hasData
    ? `${day.label}，用眼负荷 ${day.eyeUseLoad}，恢复节奏 ${day.recoveryRhythm}`
    : `${day.label}，暂无记录`;
  return `
    <li class="trend-day ${day.isToday ? "is-today" : ""} ${day.hasData ? "" : "is-empty"}" aria-label="${accessible}">
      <div class="trend-bars" aria-hidden="true">
        ${day.hasData
          ? `<span class="trend-bar trend-bar--load" style="height:${Math.max(5, day.eyeUseLoad)}%"></span>
             <span class="trend-bar trend-bar--rhythm" style="height:${Math.max(5, day.recoveryRhythm)}%"></span>`
          : `<span class="trend-empty-mark">--</span>`}
      </div>
      <span class="trend-day-label">${day.label}</span>
      <small>${day.hasData ? `${day.eyeUseLoad} / ${day.recoveryRhythm}` : "无数据"}</small>
    </li>
  `;
}

function bindDataPageActions() {
  const dialog = document.querySelector("#metrics-explanation-dialog");
  document.querySelectorAll("[data-open-metric-help]").forEach((button) => {
    button.addEventListener("click", () => {
      if (typeof dialog?.showModal === "function") dialog.showModal();
      else dialog?.setAttribute("open", "");
    });
  });
  document.querySelector("[data-close-metric-help]")?.addEventListener("click", () => {
    if (typeof dialog?.close === "function") dialog.close();
    else dialog?.removeAttribute("open");
  });
  dialog?.addEventListener("click", (event) => {
    if (event.target === dialog && typeof dialog.close === "function") dialog.close();
  });
}

function renderDataPage() {
  const pageElement = document.querySelector("#page");
  const now = new Date();
  const records = loadLocalRecords();
  const today = calculateDailyEyeUseMetrics(records, now, now);
  const trend = buildSevenDayTrend(records, now);
  const conclusion = getTrendConclusion(trend);
  pageElement.className = "page page--data";
  pageElement.innerHTML = `
    <header class="data-page-header">
      <p>行为数据</p>
      <h1 id="page-title">看见用眼与恢复的节奏</h1>
      <span>根据本机计时与恢复记录估算，帮你找到下一次短休息。</span>
    </header>

    <section class="data-metric-stack" aria-label="今日核心指标">
      ${renderPrimaryMetricCard({
        type: "load",
        title: "用眼负荷",
        score: today.eyeUseLoad,
        status: today.eyeUseLoadStatus,
        hasData: today.hasData,
        explanation: today.hasData
          ? `${today.eyeUseLoadStatus === "偏高" || today.eyeUseLoadStatus.includes("休息") ? "当前连续用眼累积较多，适合安排一次短恢复。" : "当前记录下的连续用眼与累计时长仍比较温和。"}`
          : "开始一次用眼计时后，这里会显示今天的行为估算。"
      })}
      ${renderPrimaryMetricCard({
        type: "rhythm",
        title: "恢复节奏",
        score: today.recoveryRhythm,
        status: today.recoveryRhythmStatus,
        hasData: today.hasData,
        explanation: today.hasData
          ? `${today.recoveryRhythm >= 70 ? "最近的短恢复完成得较及时，继续保持轻松节奏。" : "完成几次提醒后的短恢复，节奏会逐渐更稳定。"}`
          : "完成提醒后的短恢复后，这里会慢慢形成你的节奏。"
      })}
    </section>

    <section class="today-summary-card" aria-labelledby="today-summary-title">
      <div class="data-section-heading">
        <div><p>今天</p><h2 id="today-summary-title">今日摘要</h2></div>
        <span>${today.hasData ? "已按本地日期汇总" : "等待第一条记录"}</span>
      </div>
      <dl class="today-summary-grid">
        <div><dt>累计用眼</dt><dd>${formatMetricDuration(today.totalEyeUseMinutes)}</dd></div>
        <div><dt>恢复次数</dt><dd>${today.recoveryCount} 次</dd></div>
        <div><dt>完成恢复</dt><dd>${today.completedRecoveryCount} 次</dd></div>
        <div><dt>未完成恢复</dt><dd>${today.incompleteRecoveryCount} 次</dd></div>
        <div><dt>最长连续用眼</dt><dd>${formatMetricDuration(today.longestContinuousEyeUseMinutes)}</dd></div>
        <div><dt>距离上次恢复</dt><dd>${formatTimeSinceRecovery(today.minutesSinceLastRecovery)}</dd></div>
      </dl>
    </section>

    <section class="trend-card" aria-labelledby="trend-title">
      <div class="data-section-heading">
        <div><p class="trend-period-label">近七天</p><h2 id="trend-title">负荷与恢复趋势</h2></div>
      </div>
      <div class="trend-legend" aria-label="图例：蓝色表示用眼负荷，绿色表示恢复节奏">
        <span><i class="trend-key trend-key--load"></i>用眼负荷</span>
        <span><i class="trend-key trend-key--rhythm"></i>恢复节奏</span>
      </div>
      <ul class="trend-chart" aria-label="近 7 天用眼负荷与恢复节奏，每日数字依次为用眼负荷和恢复节奏">
        ${trend.map(renderTrendDay).join("")}
      </ul>
      <p class="trend-conclusion">${conclusion}</p>
    </section>

    <p class="data-boundary-note">分数用于理解休息习惯，不用于判断身体状况。</p>

    <dialog class="metrics-dialog" id="metrics-explanation-dialog" aria-labelledby="metrics-dialog-title">
      <div class="metrics-dialog-content">
        <button class="metrics-dialog-close" type="button" data-close-metric-help aria-label="关闭指标解释">×</button>
        <p>指标说明</p>
        <h2 id="metrics-dialog-title">这些数字从哪里来？</h2>
        <section><h3>用眼负荷</h3><p>综合今日累计用眼、最长连续用眼、超过提醒间隔后的未恢复程度和夜间用眼估算。</p></section>
        <section><h3>恢复节奏</h3><p>综合提醒后完成情况、今日恢复覆盖、恢复间隔稳定性和连续坚持天数估算。</p></section>
        <strong>这些指标根据用眼计时和恢复记录估算，仅用于帮助建立用眼休息习惯，不代表医学检测结果。</strong>
      </div>
    </dialog>
  `;
  bindDataPageActions();
}

function renderPage(pageId) {
  if (pageId === "data") { renderDataPage(); return; }
  if (pageId === "recovery") { renderRecoveryTab(); return; }
  if (pageId === "mine") { renderMinePage(); return; }
  const page = PAGES[pageId];
  const homeRecords = pageId === "home" ? loadLocalRecords() : null;
  const homeStatuses = homeRecords ? getHomeIndicatorStatuses(homeRecords, new Date()) : null;
  const homeCompanionState = homeRecords ? deriveHomeCompanionState(homeRecords, new Date()) : null;
  const pageMascot = homeCompanionState?.mascotImageKey || page.mascot;
  const pageMood = homeCompanionState?.headline || page.mood;
  const pageMetrics = homeStatuses
    ? [
        { label: "用眼负荷", value: homeStatuses.eyeUseLoad, icon: "pulse", tone: "green", displayMode: "status" },
        {
          label: "恢复节奏",
          value: String(homeStatuses.completedRecoveryCount),
          inlineUnit: "次",
          icon: "coffee",
          tone: "blue",
          displayMode: "count"
        }
      ]
    : page.metrics;
  const pageElement = document.querySelector("#page");
  pageElement.className = `page page--${pageId}`;
  pageElement.innerHTML = `
    <header class="top-bar">
      <div>
        <p>${page.greeting}</p>
        <h1 id="page-title">${page.question}</h1>
      </div>
      <button class="profile-button" type="button" aria-label="我的状态">
        ${renderMascotImage("growth", "profile-mascot")}
      </button>
    </header>

    <section class="mascot-stage" aria-labelledby="page-title">
      <div class="mascot-frame mascot-frame--${pageMascot}" aria-hidden="true">
        ${renderMascotImage(pageMascot)}
      </div>
      <p>${escapeHtml(pageMood)}</p>
    </section>

    <section class="metric-grid" aria-label="当前状态概览">
      ${pageMetrics.map(renderMetricCard).join("")}
    </section>

    ${pageId === "home" ? renderEyeUseTimingPanel(homeCompanionState) : renderActionCard(page.alert)}

    <section class="quick-section" aria-label="${page.sectionTitle}">
      <h2>${page.sectionTitle}</h2>
      <div class="relax-list">
        ${page.list.map(renderListItem).join("")}
      </div>
    </section>

    ${pageId === "plans" ? renderProtectionPlanPanel() : ""}
  `;

  if (pageId === "plans") {
    bindProtectionPlanActions();
  }

  if (pageId === "home") {
    bindEyeUseTimingActions();
  }

}

function renderNavigation(activePageId) {
  const nav = document.querySelector("#bottom-nav");
  const isImmersivePage = ["focus", "recovery-method-selection", "off-screen-recovery", "guided-recovery", "guided-recovery-complete", "guided-recovery-incomplete", "recovery-complete", "recovery-incomplete"].includes(activePageId);
  nav.hidden = isImmersivePage;
  if (isImmersivePage) {
    nav.innerHTML = "";
    return;
  }
  nav.innerHTML = NAV_ITEMS.map(
    (item) => `
      <button
        class="nav-item ${item.id === activePageId ? "is-active" : ""}"
        type="button"
        data-page="${item.id}"
        aria-current="${item.id === activePageId ? "page" : "false"}"
        aria-label="${item.label}"
      >
        ${renderIcon(item.icon, "nav-icon")}
        <span>${item.label}</span>
      </button>
    `
  ).join("");

  nav.querySelectorAll(".nav-item").forEach((button) => {
    button.addEventListener("click", () => {
      const targetPage = button.dataset.page;
      if (targetPage && targetPage !== getActivePageId()) {
        window.location.hash = targetPage;
      }
    });
  });
}

function renderApp({ preserveVisionProfileForm = true } = {}) {
  const activePageId = getActivePageId();

  if (routeOverdueRecoveryReminder()) {
    return;
  }

  if (preserveVisionProfileForm && shouldPreserveActiveVisionProfileForm({ activePageId })) {
    return;
  }

  if (homeStateRefreshTimer) {
    window.clearTimeout(homeStateRefreshTimer);
    homeStateRefreshTimer = null;
  }
  if (focusRefreshTimer) {
    window.clearInterval(focusRefreshTimer);
    focusRefreshTimer = null;
  }
  if (recoveryRefreshTimer) {
    window.clearInterval(recoveryRefreshTimer);
    recoveryRefreshTimer = null;
  }

  if (activePageId === "focus") {
    renderFocusPage();
  } else if (activePageId === "recovery-method-selection") {
    renderRecoveryMethodSelectionPage();
  } else if (activePageId === "off-screen-recovery") {
    renderOffScreenRecoveryPage();
  } else if (activePageId === "guided-recovery") {
    renderGuidedRecoveryPage();
  } else if (activePageId === "guided-recovery-complete") {
    renderGuidedRecoveryResult(true);
  } else if (activePageId === "guided-recovery-incomplete") {
    renderGuidedRecoveryResult(false);
  } else if (activePageId === "recovery-complete") {
    renderRecoveryCompletePage();
  } else if (activePageId === "recovery-incomplete") {
    renderRecoveryIncompletePage();
  } else {
    renderPage(activePageId);
  }
  renderNavigation(activePageId);

  if (activePageId === "home") {
    const now = new Date();
    const millisecondsUntilNextMinute =
      60_000 - (now.getSeconds() * 1_000 + now.getMilliseconds()) + 50;
    homeStateRefreshTimer = window.setTimeout(renderApp, millisecondsUntilNextMinute);
  }
  if (activePageId === "focus") {
    focusRefreshTimer = window.setInterval(refreshFocusTiming, 1_000);
  }
  if (activePageId === "off-screen-recovery") {
    recoveryRefreshTimer = window.setInterval(refreshOffScreenRecovery, 1_000);
  }
  if (activePageId === "guided-recovery") {
    recoveryRefreshTimer = window.setInterval(renderGuidedRecoveryPage, 1_000);
  }
}

if (typeof window !== "undefined" && typeof document !== "undefined") {
  let previousPageId = getActivePageId();
  window.addEventListener("hashchange", () => {
    const nextPageId = getActivePageId();
    if (
      previousPageId === "off-screen-recovery" &&
      nextPageId !== "off-screen-recovery" &&
      ["countdown", "awaiting-confirmation"].includes(activeOffScreenRecovery?.status)
    ) {
      const result = exitOffScreenRecovery(activeOffScreenRecovery);
      activeOffScreenRecovery = result.recoveryState;
      saveActiveRecoveryState(activeOffScreenRecovery);
      recoveryExitConfirmationVisible = false;
      previousPageId = "recovery-incomplete";
      window.location.hash = "recovery-incomplete";
      return;
    }
    if (
      previousPageId === "guided-recovery" &&
      nextPageId !== "guided-recovery" &&
      activeGuidedRecovery?.status === "guidance"
    ) {
      const result = exitGuidedRecovery(activeGuidedRecovery);
      activeGuidedRecovery = result.recoveryState;
      saveActiveRecoveryState(activeGuidedRecovery);
      previousPageId = "guided-recovery-incomplete";
      window.location.hash = "guided-recovery-incomplete";
      return;
    }
    previousPageId = nextPageId;
    renderApp();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      if (!routeOverdueRecoveryReminder() && shouldRefreshForVisibilityChange()) {
        renderApp();
      }
    }
  });
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    if (pwaInstallDismissed) {
      return;
    }
    deferredInstallPrompt = event;
    if (getActivePageId() === "mine") {
      renderApp();
    }
  });
  window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null;
    pwaInstallCompleted = true;
    pwaInstallNotice = "已添加到桌面。";
    try {
      window.sessionStorage.removeItem(PWA_INSTALL_DISMISSED_KEY);
    } catch {
      // The installed state is also held in memory for this page session.
    }
    if (getActivePageId() === "mine") {
      renderApp();
    }
  });
  const scheduleServiceWorkerRegistration = () => registerServiceWorker();
  if (document.readyState === "complete") {
    scheduleServiceWorkerRegistration();
  } else {
    window.addEventListener("load", scheduleServiceWorkerRegistration, { once: true });
  }
  renderApp();
}
