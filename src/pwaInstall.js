export const PWA_INSTALL_DISMISSED_KEY = "eyecare-companion:pwa-install-dismissed";

export function detectPwaInstallEnvironment(options = {}) {
  const userAgent = options.userAgent ?? globalThis.navigator?.userAgent ?? "";
  const platform = options.platform ?? globalThis.navigator?.platform ?? "";
  const maxTouchPoints = options.maxTouchPoints ?? globalThis.navigator?.maxTouchPoints ?? 0;
  const standalone = options.standalone ?? globalThis.navigator?.standalone === true;
  const displayModeStandalone =
    options.displayModeStandalone ?? globalThis.matchMedia?.("(display-mode: standalone)")?.matches === true;
  const installed = Boolean(standalone || displayModeStandalone);
  const iosDevice =
    /iPad|iPhone|iPod/i.test(userAgent) || (platform === "MacIntel" && maxTouchPoints > 1);
  const safari =
    /Safari/i.test(userAgent) && !/CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo/i.test(userAgent);

  return {
    installed,
    mobile: iosDevice || /Android|Mobile/i.test(userAgent),
    kind: installed ? "standalone" : iosDevice && safari ? "ios-safari" : "browser"
  };
}

export function getPwaInstallPresentation({ environment, promptAvailable = false, dismissed = false }) {
  if (environment.installed || (dismissed && promptAvailable)) {
    return { visible: false, kind: "hidden" };
  }

  if (environment.kind === "ios-safari") {
    return {
      visible: true,
      kind: "ios-instructions",
      title: "添加到 iPhone 或 iPad 主屏幕",
      description: "在 Safari 中点击分享按钮，再选择“添加到主屏幕”。不需要 App Store 或 TestFlight。"
    };
  }

  if (promptAvailable) {
    return {
      visible: true,
      kind: "prompt",
      title: "把瞳心守护放到桌面",
      description: "以后可以像打开普通工具一样进入；本机记录仍只保存在当前浏览器中。",
      actionLabel: "添加到桌面"
    };
  }

  return {
    visible: true,
    kind: "browser-help",
    title: "添加到桌面",
    description: "如果浏览器支持，可在浏览器菜单中选择“安装应用”或“添加到主屏幕”。这不会影响当前功能。"
  };
}
