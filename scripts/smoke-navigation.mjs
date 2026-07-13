import { readFile } from "node:fs/promises";
import { access } from "node:fs/promises";
import assert from "node:assert/strict";
import { MASCOT_IMAGES, NAV_ITEMS, PAGES } from "../src/app.js";

const expectedLabels = ["首页", "计划", "恢复", "数据", "我的"];
const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
const manifest = await readFile(new URL("../manifest.webmanifest", import.meta.url), "utf8");

assert.equal(NAV_ITEMS.length, 5, "bottom navigation should contain five items");
assert.deepEqual(
  NAV_ITEMS.map((item) => item.label),
  expectedLabels,
  "bottom navigation labels should match the first-version product scope"
);

for (const item of NAV_ITEMS) {
  assert.ok(PAGES[item.id], `${item.label} should have a reachable page destination`);
  assert.ok(PAGES[item.id].question, `${item.label} should have a visible page heading`);
  if (item.id === "home") {
    assert.equal(PAGES[item.id].mood, undefined, "首页 status copy should come from local behavior, not fixed config");
    assert.equal(PAGES[item.id].mascot, undefined, "首页 mascot should come from local behavior, not fixed config");
  } else {
    assert.ok(PAGES[item.id].mood, `${item.label} should have gentle status copy`);
  }
  assert.ok(PAGES[item.id].alert, `${item.label} should have a primary content card`);
  assert.equal(PAGES[item.id].metrics.length, 2, `${item.label} should keep the two-card status layout`);
}

for (const [state, source] of Object.entries(MASCOT_IMAGES)) {
  const assetPath = new URL(`../${source.replace(/^\.\//, "")}`, import.meta.url);
  await access(assetPath);
  assert.match(source, /^\.\/assets\/mascots\/.+\.png$/, `${state} mascot should use a local project asset`);
}

assert.match(html, /<html lang="zh-CN">/, "app document should use Chinese locale");
assert.match(html, /rel="manifest"/, "app shell should link a PWA manifest");
assert.match(manifest, /"display": "standalone"/, "manifest should request standalone PWA display");
assert.doesNotMatch(
  `${html}\n${manifest}`,
  /原生 App|医学诊断|治疗近视|改善视力|降低医学风险/,
  "shell copy should avoid native-app and medical-product claims"
);

console.log("Smoke navigation passed: 首页 / 计划 / 恢复 / 数据 / 我的 are reachable.");
