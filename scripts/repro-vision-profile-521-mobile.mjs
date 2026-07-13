import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium, devices } from "playwright";

const baseURL = process.env.BASE_URL || "http://127.0.0.1:4173";
const tracePath = new URL("../output/playwright/vision-profile-521-events.json", import.meta.url);
const browser = await chromium.launch({ channel: "msedge", headless: true });
const context = await browser.newContext({
  ...devices["iPhone 13"],
  viewport: { width: 375, height: 812 },
  screen: { width: 375, height: 812 }
});
const page = await context.newPage();
const events = [];
let diagnosticData = {};

await page.exposeFunction("__recordVisionProfile521Event", (event) => events.push(event));

await page.addInitScript(() => {
  window.__visionProfile521Events = [];
  const record = (kind, event = {}) => {
    const target = event.target;
    const detail = {
      at: Math.round(performance.now() * 10) / 10,
      kind,
      type: event.type || null,
      inputType: event.inputType || null,
      data: event.data ?? null,
      value: target && "value" in target ? target.value : null,
      name: target?.name || null,
      activeName: document.activeElement?.name || null,
      visibilityState: document.visibilityState,
      hash: location.hash
    };
    window.__visionProfile521Events.push(detail);
    window.__recordVisionProfile521Event(detail);
  };

  for (const type of [
    "beforeinput", "input", "compositionstart", "compositionupdate",
    "compositionend", "blur", "focus", "focusin", "focusout"
  ]) {
    document.addEventListener(type, (event) => record("event", event), true);
  }
  document.addEventListener("visibilitychange", (event) => record("event", event), true);
  window.addEventListener("hashchange", (event) => record("event", event), true);

  new MutationObserver((records) => {
    const relevant = records.some((recordItem) => {
      const node = recordItem.target.nodeType === Node.ELEMENT_NODE
        ? recordItem.target
        : recordItem.target.parentElement;
      return node?.closest?.('form:has([name="leftMyopiaDegree"]), [data-vision-profile-panel]')
        || [...recordItem.addedNodes, ...recordItem.removedNodes].some((changed) =>
          changed.nodeType === Node.ELEMENT_NODE
          && (changed.matches?.('form:has([name="leftMyopiaDegree"]), [data-vision-profile-panel]')
            || changed.querySelector?.('[name="leftMyopiaDegree"], [data-vision-profile-panel]'))
        );
    });
    if (relevant) record("vision-profile-dom-mutation");
  }).observe(document.documentElement, { childList: true, subtree: true, attributes: true });
});

async function openVisionProfileEditor() {
  await page.locator("nav button").last().click();
  const form = page.locator('form:has([name="leftMyopiaDegree"])');
  if (!await form.count()) {
    const openButton = page.locator('[data-vision-profile-action]:not([data-vision-profile-action="back"])').first();
    if (await openButton.count()) {
      await openButton.click();
    }
  }
  if (!await form.count()) {
    const buttons = await page.locator("button").evaluateAll((items) => items.map((item) => item.outerHTML));
    throw new Error(`vision profile form did not open; buttons=${JSON.stringify(buttons)}`);
  }
  await form.waitFor();
}

try {
  await page.goto(baseURL, { waitUntil: "networkidle" });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: "networkidle" });
  await openVisionProfileEditor();

  const leftAstigmatism = page.locator('[name="leftAstigmatism"]');
  const editingEventStart = events.length;
  const inputVisualStates = [];
  await leftAstigmatism.tap();
  for (const digit of "521") {
    await page.keyboard.type(digit);
    inputVisualStates.push(await leftAstigmatism.evaluate((element) => {
      const style = getComputedStyle(element);
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d");
      context.font = style.font;
      return {
        value: element.value,
        textWidth: context.measureText(element.value).width,
        innerWidth: element.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight),
        font: style.font,
        fontFamily: style.fontFamily
      };
    }));
    await page.waitForTimeout(300);
  }
  const valueAfterTyping = await leftAstigmatism.inputValue();
  const inputElement = await leftAstigmatism.elementHandle();
  await page.screenshot({
    path: fileURLToPath(new URL("../output/playwright/vision-profile-astigmatism-521-editor.png", import.meta.url)),
    animations: "disabled"
  });

  await page.evaluate((element) => {
    element.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true, data: "521" }));
    element.dispatchEvent(new CompositionEvent("compositionupdate", { bubbles: true, data: "521" }));
    element.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true, data: "521" }));
    window.dispatchEvent(new HashChangeEvent("hashchange", {
      oldURL: window.location.href,
      newURL: window.location.href
    }));
    document.dispatchEvent(new Event("visibilitychange", { bubbles: true }));
  }, inputElement);

  const coverPage = await context.newPage();
  await coverPage.goto("about:blank");
  await coverPage.bringToFront();
  await coverPage.close();
  await page.bringToFront();
  await page.waitForFunction(() => document.visibilityState === "visible");
  await page.waitForTimeout(50);

  assert.equal(await leftAstigmatism.inputValue(), "521", "composition, hashchange, and visibility return must preserve the complete astigmatism draft");
  assert.equal(await inputElement.evaluate((element) => element.isConnected), true, "lifecycle events must not replace the active input node");

  const editingEvents = events.slice(editingEventStart);
  assert.deepEqual(
    editingEvents.filter((event) => event.type === "input" && event.name === "leftAstigmatism").map((event) => event.value),
    ["5", "52", "521"],
    "mobile input events must retain every sequential digit"
  );
  assert.deepEqual(
    editingEvents.filter((event) => event.type === "beforeinput" && event.name === "leftAstigmatism").map((event) => event.data),
    ["5", "2", "1"],
    "beforeinput must observe the complete 521 sequence"
  );
  assert.deepEqual(
    editingEvents.filter((event) => event.type?.startsWith("composition")).map((event) => event.type),
    ["compositionstart", "compositionupdate", "compositionend"],
    "composition lifecycle must not disturb the numeric draft"
  );
  assert.equal(editingEvents.some((event) => event.type === "hashchange"), true, "hashchange must be exercised while editing");
  assert.equal(editingEvents.some((event) => event.type === "visibilitychange"), true, "visibilitychange must be exercised while editing");
  assert.equal(editingEvents.some((event) => event.kind === "vision-profile-dom-mutation"), false, "editing lifecycle must not redraw the active form");

  await page.locator('form:has([name="leftMyopiaDegree"]) button[type="submit"]').click();
  const summaryValue = page.locator(".vision-profile-summary article").first().locator("small");
  const visualState = await summaryValue.evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const textRect = range.getBoundingClientRect();
    const textNode = element.firstChild;
    const digitRects = [...textNode.data].flatMap((character, index) => {
      if (!/\d/.test(character)) return [];
      const digitRange = document.createRange();
      digitRange.setStart(textNode, index);
      digitRange.setEnd(textNode, index + 1);
      const rect = digitRange.getBoundingClientRect();
      return [{ character, left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom, width: rect.width }];
    });
    const articleRect = element.closest("article").getBoundingClientRect();
    const ancestors = [];
    for (let current = element; current; current = current.parentElement) {
      const rect = current.getBoundingClientRect();
      const style = getComputedStyle(current);
      ancestors.push({
        tag: current.tagName,
        className: current.className,
        left: rect.left,
        right: rect.right,
        width: rect.width,
        clientWidth: current.clientWidth,
        scrollWidth: current.scrollWidth,
        overflowX: style.overflowX,
        minWidth: style.minWidth,
        fontSize: style.fontSize,
        letterSpacing: style.letterSpacing,
        whiteSpace: style.whiteSpace,
        textOverflow: style.textOverflow
      });
    }
    const clippingAncestor = ancestors.find((ancestor) =>
      ["hidden", "clip", "auto", "scroll"].includes(ancestor.overflowX)
      && textRect.right > ancestor.right + 0.5
    );
    return {
      text: element.textContent.trim(),
      textRect: { left: textRect.left, right: textRect.right, width: textRect.width },
      digitRects,
      visibleDigitCount: digitRects.filter((rect) =>
        rect.right > articleRect.left && rect.left < articleRect.right
        && rect.bottom > articleRect.top && rect.top < articleRect.bottom
      ).length,
      clippingAncestor,
      ancestors
    };
  });
  await page.locator(".vision-profile-summary").screenshot({
    path: fileURLToPath(new URL("../output/playwright/vision-profile-astigmatism-521-mobile-regression.png", import.meta.url)),
    animations: "disabled"
  });
  await page.reload({ waitUntil: "networkidle" });
  await openVisionProfileEditor();
  const savedValue = await page.locator('[name="leftAstigmatism"]').inputValue();
  const blurValue = events.find((event) => event.type === "blur" && event.name === "leftAstigmatism")?.value;

  diagnosticData = { valueAfterTyping, inputVisualStates, blurValue, savedValue, visualState };
  writeFileSync(tracePath, `${JSON.stringify({ ...diagnosticData, events }, null, 2)}\n`);

  assert.equal(
    savedValue,
    "521",
    `mobile sequential astigmatism input must save the full value 521 (after typing: ${valueAfterTyping}; after reload: ${savedValue})`
  );
  assert.equal(blurValue, "521", "blur must observe the complete astigmatism value before save");
  assert.equal(visualState.text, "散光 521 度", "the saved summary must contain the complete astigmatism value");
  assert.equal(
    visualState.visibleDigitCount,
    3,
    `mobile astigmatism summary must visibly render all digits in 521, not only one; layout=${JSON.stringify(visualState)}`
  );
  assert.equal(
    inputVisualStates.every((state) => state.textWidth <= state.innerWidth),
    true,
    `mobile editor must visibly render the complete astigmatism draft at 5 → 52 → 521; states=${JSON.stringify(inputVisualStates)}`
  );
  assert.equal(
    visualState.clippingAncestor,
    undefined,
    `mobile summary must render the complete “521 度” text without clipping; layout=${JSON.stringify(visualState)}`
  );
  console.log("PASS: iPhone 13 path visibly preserves and saves astigmatism 521.");
} catch (error) {
  writeFileSync(tracePath, `${JSON.stringify({ ...diagnosticData, error: error.message, events }, null, 2)}\n`);
  throw error;
} finally {
  await browser.close();
}
