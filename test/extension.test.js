/**
 * The built extension in Chromium, on the live site (SITE=http://... tests another build of it).
 * Browser menus are outside the page, so the test fires the menu event in the background script.
 * A click there gives access to the tab. The test gives the same access in its copy of the manifest.
 */
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { chromium } from "playwright";
import { SITE, copyExtension } from "./copy.js";
import { openPopup } from "./popup.js";
import { serve } from "./server.js";
import { until } from "./until.js";

/** @type {Awaited<ReturnType<typeof serve>>} */ let site;
/** @type {import("playwright").BrowserContext} */ let context;
/** @type {import("playwright").Worker} */ let worker;
/** @type {string} */ let folder;
/** @type {string} */ let id;

before(async () => {
  site = await serve();
  folder = await mkdtemp(join(tmpdir(), "otd-extension-"));
  const extension = join(folder, "extension");
  await copyExtension("chromium", extension, ["http://localhost/*"]);
  context = await chromium.launchPersistentContext(join(folder, "profile"), {
    ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : { channel: "chromium" }),
    ignoreDefaultArgs: ["--disable-extensions"],
    args: ["--enable-unsafe-extension-debugging"],
  });
  // Chrome ignores --load-extension, so the DevTools protocol loads the folder.
  const cdp = await /** @type {import("playwright").Browser} */ (context.browser()).newBrowserCDPSession();
  // @ts-expect-error The Extensions domain is not in the public types.
  await cdp.send("Extensions.loadUnpacked", { path: extension });
  worker = context.serviceWorkers()[0] ?? (await context.waitForEvent("serviceworker"));
  id = new URL(worker.url()).host;
});
after(async () => {
  await context?.close();
  site?.close();
  await rm(folder, { recursive: true, force: true });
});

/** Fires a menu item on the test page and gives the tab that it opens. @param {string} item @param {object} info */
async function choose(item, info) {
  const page = await context.newPage();
  await page.goto(site.page);
  await page.bringToFront();
  const opened = context.waitForEvent("page");
  await worker.evaluate(
    async ([menuItemId, more, url]) => {
      const [tab] = await chrome.tabs.query({ url: `${url}/*` }).then((tabs) => tabs.filter((t) => t.active));
      // @ts-expect-error dispatch is not in the public types.
      chrome.contextMenus.onClicked.dispatch({ menuItemId, frameId: 0, editable: false, pageUrl: url, ...more }, tab);
    },
    /** @type {const} */ ([item, info, site.page]),
  );
  const tab = await opened;
  await tab.waitForLoadState();
  return tab;
}
const content = (/** @type {import("playwright").Page} */ page) => page.evaluate(() => (document.querySelector("[role=dialog]") ?? document.querySelector("main"))?.textContent ?? "");
const shows = (/** @type {import("playwright").Page} */ page, /** @type {string} */ text) => until(async () => (await content(page)).includes(text));

test("an image of the page opens in the list of tools", async () => {
  const tab = await choose("imageAny", { mediaType: "image", srcUrl: `${site.page}/own.png` });
  await shows(tab, "own.png");
  assert.equal(tab.url(), `${SITE}/`);
});
test("an image of a site that shares it opens in a tool", async () => {
  const tab = await choose("imageCompress", { mediaType: "image", srcUrl: `${site.host}/open/shared.png` });
  await shows(tab, "shared.png");
  assert.equal(new URL(tab.url()).pathname, "/compress-image");
});
test("a file of a closed site asks for access", async () => {
  const tab = await choose("imageAny", { mediaType: "image", srcUrl: `${site.host}/closed/private.png` });
  assert.match(tab.url(), /^chrome-extension:.*access\.html/);
  assert.equal(await tab.locator("h1").textContent(), "Allow access to 127.0.0.1?");
  assert.equal(await tab.getByRole("button", { name: "Allow and open the file" }).isVisible(), true);
});
test("selected text opens in the text redactor", async () => {
  const tab = await choose("selectionRedact", { selectionText: "Write to maria.keller@example.com" });
  await until(() => tab.evaluate(() => document.body.innerHTML.includes("maria.keller") || [...document.querySelectorAll("textarea")].some((t) => t.value.includes("maria.keller"))));
});
test("the button in the popup takes a screenshot and opens it in the redactor", async () => {
  const page = await context.newPage();
  await page.goto(site.page);
  await page.bringToFront();
  const opened = context.waitForEvent("page", { predicate: (p) => p.url().startsWith(SITE) });
  const popup = await openPopup(context, page, id);
  assert.equal(await popup("document.getElementById('file').hidden"), true);
  await popup("document.getElementById('screenshot').click()");
  const tab = await opened;
  assert.equal(new URL(tab.url()).pathname, "/redact-screenshot");
  await until(() => tab.evaluate(() => document.querySelector("main canvas, main img[src^='blob:']") !== null));
});
test("the popup finds a tool and opens it", async () => {
  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${id}/popup.html`);
  await popup.getByRole("combobox").fill("jpg to png");
  const first = popup.getByRole("option").first();
  await first.waitFor();
  assert.match((await first.textContent()) ?? "", /^JPG to PNG/);
  const [tab] = await Promise.all([context.waitForEvent("page"), popup.keyboard.press("Enter").catch(() => {})]);
  await tab.waitForLoadState();
  assert.equal(new URL(tab.url()).pathname, "/jpg-to-png");
});
