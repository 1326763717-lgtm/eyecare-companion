import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import vm from "node:vm";
import {
  detectPwaInstallEnvironment,
  getPwaInstallPresentation
} from "../src/pwaInstall.js";
import { registerServiceWorker } from "../src/registerServiceWorker.js";
import { renderPwaInstallPanel } from "../src/app.js";

const rootUrl = new URL("../", import.meta.url);
const manifest = JSON.parse(await readFile(new URL("manifest.webmanifest", rootUrl), "utf8"));
const html = await readFile(new URL("index.html", rootUrl), "utf8");

assert.equal(manifest.name, "瞳心守护 EyeCare Companion");
assert.equal(manifest.short_name, "瞳心守护");
assert.equal(manifest.display, "standalone");
assert.equal(manifest.lang, "zh-CN");
assert.match(manifest.start_url, /^\.\//, "start_url should remain relative for subdirectory deployment");
assert.match(manifest.scope, /^\.\//, "scope should remain relative for subdirectory deployment");

const requiredIcons = [
  ["192x192", "image/png"],
  ["512x512", "image/png"]
];

for (const [size, type] of requiredIcons) {
  const icon = manifest.icons.find((candidate) => candidate.sizes === size && candidate.type === type);
  assert.ok(icon, `manifest should provide a ${size} PNG icon`);
  const iconUrl = new URL(icon.src, new URL("manifest.webmanifest", rootUrl));
  await access(iconUrl);
  const iconBuffer = await readFile(iconUrl);
  const [expectedWidth, expectedHeight] = size.split("x").map(Number);
  assert.equal(iconBuffer.readUInt32BE(16), expectedWidth, `${size} icon width should match metadata`);
  assert.equal(iconBuffer.readUInt32BE(20), expectedHeight, `${size} icon height should match metadata`);
}

assert.ok(
  manifest.icons.some((icon) => icon.purpose?.split(/\s+/).includes("maskable")),
  "manifest should provide a maskable icon"
);
assert.match(html, /rel="manifest"[^>]+href="\.\/manifest\.webmanifest"/);
assert.match(html, /name="theme-color"[^>]+content="#79CFA0"/);
assert.match(html, /name="apple-mobile-web-app-capable"[^>]+content="yes"/);
assert.match(html, /name="apple-mobile-web-app-status-bar-style"/);
assert.match(html, /rel="apple-touch-icon"[^>]+\.png/);
assert.match(html, /viewport-fit=cover/);

const serviceWorkerSource = await readFile(new URL("service-worker.js", rootUrl), "utf8");
const listeners = new Map();
const scope = "https://example.test/preview/eyecare/";
const storedResponses = new Map();
const deletedCacheNames = [];
const initialCacheNames = ["eyecare-companion-pwa-v0", "another-app-cache"];
let installedAssetUrls = [];
let claimedClients = false;
let skippedWaiting = false;

const cache = {
  async addAll(urls) {
    const normalizedUrls = urls.map(String);
    if (normalizedUrls.some((url) => url.endsWith("mascot-growth.png"))) {
      throw new Error("one non-critical visual asset failed");
    }
    installedAssetUrls.push(...normalizedUrls);
    for (const url of normalizedUrls) {
      storedResponses.set(url, new Response(`cached:${url}`));
    }
  },
  async add(url) {
    const normalizedUrl = String(url);
    if (normalizedUrl.endsWith("mascot-growth.png")) {
      throw new Error("one non-critical visual asset failed");
    }
    installedAssetUrls.push(normalizedUrl);
    storedResponses.set(normalizedUrl, new Response(`cached:${normalizedUrl}`));
  },
  async match(request) {
    return storedResponses.get(typeof request === "string" ? request : request.url);
  },
  async put(request, response) {
    storedResponses.set(typeof request === "string" ? request : request.url, response);
  }
};

const caches = {
  async open() { return cache; },
  async keys() { return initialCacheNames; },
  async delete(name) { deletedCacheNames.push(name); return true; },
  async match(request) { return cache.match(request); }
};

const self = {
  location: new URL(scope),
  registration: { scope },
  clients: { async claim() { claimedClients = true; } },
  async skipWaiting() { skippedWaiting = true; },
  addEventListener(type, listener) { listeners.set(type, listener); }
};

vm.runInNewContext(serviceWorkerSource, {
  self,
  caches,
  fetch: async () => { throw new TypeError("offline"); },
  URL,
  Request,
  Response,
  console,
  Promise,
  setTimeout,
  clearTimeout
});

async function dispatchExtendableEvent(type) {
  let pending;
  listeners.get(type)?.({ waitUntil(promise) { pending = Promise.resolve(promise); } });
  await pending;
}

await dispatchExtendableEvent("install");
assert.equal(skippedWaiting, true, "new worker should become available without forcing an app reload");
for (const relativePath of [
  "index.html",
  "manifest.webmanifest",
  "src/app.js",
  "src/localData.js",
  "src/recoveryMethods.js",
  "src/pwaInstall.js",
  "src/registerServiceWorker.js",
  "src/styles.css",
  "assets/mascots/mascot-complete.png",
  "assets/icon-192.png"
]) {
  assert.ok(
    installedAssetUrls.some((url) => new URL(url).pathname.endsWith(relativePath)),
    `install should cache ${relativePath}`
  );
}
assert.ok(
  installedAssetUrls.every((url) => url.startsWith(scope)),
  "app shell assets should resolve from the actual deployment scope"
);

await dispatchExtendableEvent("activate");
assert.equal(claimedClients, true);
assert.deepEqual(deletedCacheNames, ["eyecare-companion-pwa-v0"]);

let navigationResponse;
listeners.get("fetch")?.({
  request: { method: "GET", mode: "navigate", url: `${scope}index.html` },
  respondWith(promise) { navigationResponse = Promise.resolve(promise); }
});
assert.match(await (await navigationResponse).text(), /^cached:/, "offline navigation should fall back to app shell");

let postIntercepted = false;
listeners.get("fetch")?.({
  request: { method: "POST", mode: "cors", url: `${scope}records` },
  respondWith() { postIntercepted = true; }
});
assert.equal(postIntercepted, false, "service worker should not intercept POST requests");

let blobIntercepted = false;
listeners.get("fetch")?.({
  request: { method: "GET", mode: "same-origin", url: "blob:https://example.test/export" },
  respondWith() { blobIntercepted = true; }
});
assert.equal(blobIntercepted, false, "service worker should not intercept local blob downloads");

const iosEnvironment = detectPwaInstallEnvironment({
  userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1",
  platform: "iPhone",
  maxTouchPoints: 5,
  standalone: false,
  displayModeStandalone: false
});
assert.equal(iosEnvironment.kind, "ios-safari");
assert.match(getPwaInstallPresentation({ environment: iosEnvironment }).description, /Safari.*分享按钮.*添加到主屏幕/);
assert.match(renderPwaInstallPanel({ environment: iosEnvironment }), /分享按钮/);
assert.doesNotMatch(renderPwaInstallPanel({ environment: iosEnvironment }), /data-pwa-install-action/);

const installedEnvironment = detectPwaInstallEnvironment({
  userAgent: "Mozilla/5.0 (Linux; Android 15) Chrome/134 Mobile Safari/537.36",
  platform: "Linux armv8l",
  maxTouchPoints: 5,
  standalone: false,
  displayModeStandalone: true
});
assert.equal(getPwaInstallPresentation({ environment: installedEnvironment }).visible, false);

const chromiumPresentation = getPwaInstallPresentation({
  environment: { kind: "browser", installed: false, mobile: true },
  promptAvailable: true,
  dismissed: false
});
assert.equal(chromiumPresentation.kind, "prompt");
assert.equal(chromiumPresentation.actionLabel, "添加到桌面");
assert.match(
  renderPwaInstallPanel({
    environment: { kind: "browser", installed: false, mobile: true },
    promptAvailable: true,
    dismissed: false
  }),
  /data-pwa-install-action/
);
assert.equal(
  getPwaInstallPresentation({
    environment: { kind: "browser", installed: false, mobile: true },
    promptAvailable: true,
    dismissed: true
  }).visible,
  false,
  "a declined prompt should not repeatedly bother the user during the session"
);

await access(
  new URL(
    "docs/01-%E9%9C%80%E6%B1%82%E4%B8%8E%E8%A7%84%E5%88%92/2026-07-13-%E7%9E%B3%E5%BF%83%E5%AE%88%E6%8A%A4PWA-3%E5%A4%A9%E5%B0%8F%E8%8C%83%E5%9B%B4%E8%AF%95%E7%94%A8%E6%B8%85%E5%8D%95-v1.0.md",
    rootUrl
  )
);

let registrationCalls = 0;
const fakeServiceWorkerContainer = {
  async register(scriptUrl, options) {
    registrationCalls += 1;
    assert.equal(scriptUrl, "./service-worker.js");
    assert.deepEqual(options, { scope: "./" });
    return { scope: `${scope}` };
  }
};
const registrationOptions = {
  navigatorObject: { serviceWorker: fakeServiceWorkerContainer },
  locationObject: new URL(`${scope}index.html`),
  consoleObject: { info() {} }
};
assert.ok(await registerServiceWorker(registrationOptions));
assert.ok(await registerServiceWorker(registrationOptions));
assert.equal(registrationCalls, 1, "service worker registration should be deduplicated");
assert.equal(
  await registerServiceWorker({
    navigatorObject: { serviceWorker: { async register() { throw new Error("blocked"); } } },
    locationObject: new URL("https://example.test/app/"),
    consoleObject: { info() { throw new Error("production should not expose technical diagnostics"); } }
  }),
  null,
  "registration failure should not block the online app"
);

console.log("Smoke PWA passed: metadata, scoped app shell caching, cleanup, and offline fallback work.");
