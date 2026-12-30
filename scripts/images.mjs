/**
 * Takes the store screenshots of the real menu and the real tools, 1280x800. Runs on Linux in a
 * virtual screen, because the menu of the browser is outside the page:
 *
 *   CHROMIUM=/usr/bin/google-chrome xvfb-run -a -s "-screen 0 1280x800x24" node scripts/images.mjs PHOTO.jpg
 *
 * Needs xdotool and scrot.
 */
import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import http from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { openPopup } from "../test/popup.js";
import { until } from "../test/until.js";

const root = fileURLToPath(new URL("..", import.meta.url));
const photo = await readFile(process.argv[2]);
const pages = { "/": await readFile(`${root}store/demo.html`), "/orders/58213": await readFile(`${root}store/demo-order.html`) };
const server = http.createServer((q, r) => (q.url === "/milo.jpg" ? r.setHeader("content-type", "image/jpeg").end(photo) : r.setHeader("content-type", "text/html").end(/** @type {Record<string, Buffer>} */ (pages)[q.url ?? ""] ?? ""))).listen(8080);
const folder = await mkdtemp(join(tmpdir(), "otd-images-"));
const wait = (/** @type {number} */ ms) => new Promise((resolve) => setTimeout(resolve, ms));
const x = (/** @type {(string | number)[]} */ ...args) => void execFileSync("xdotool", args.map(String));
const shot = (/** @type {string} */ name) => execFileSync("scrot", ["-o", `${root}store/images/${name}-1280x800.png`]);

const context = await chromium.launchPersistentContext(join(folder, "profile"), {
  executablePath: process.env.CHROMIUM,
  headless: false,
  viewport: null,
  colorScheme: "light",
  ignoreDefaultArgs: ["--disable-extensions", "--enable-automation"],
  args: ["--enable-unsafe-extension-debugging", "--window-size=1280,800", "--window-position=0,0", "--no-first-run", "--host-resolver-rules=MAP oakfield.example 127.0.0.1:8080", "--test-type"],
});
const cdp = await /** @type {import("playwright").Browser} */ (context.browser()).newBrowserCDPSession();
// @ts-expect-error The Extensions domain is not in the public types.
const { id } = await cdp.send("Extensions.loadUnpacked", { path: `${root}dist/chromium` });

/** Opens a demo page. */
async function page(path = "/") {
  const tab = await context.newPage();
  await tab.goto(`http://oakfield.example${path}`);
  await tab.bringToFront();
  await wait(800);
  return tab;
}
const place = (/** @type {import("playwright").Page} */ tab, /** @type {string} */ css, dx = 0.5, dy = 0.5) =>
  tab.evaluate(([c, a, b]) => {
    const r = document.querySelector(String(c))?.getBoundingClientRect() ?? new DOMRect();
    return [Math.round(r.x + r.width * Number(a)), Math.round(r.y + r.height * Number(b) + outerHeight - innerHeight)];
  }, [css, dx, dy]);

/** The tab that a menu item opens. */
async function opened(/** @type {() => void | Promise<void>} */ act) {
  const [tab] = await Promise.all([context.waitForEvent("page", { predicate: (p) => p.url().startsWith("https://onthisdevice.com") }), act()]);
  await tab.waitForLoadState();
  await tab.bringToFront();
  return tab;
}
const toTool = (/** @type {import("playwright").Page} */ tab) => tab.evaluate(() => scrollTo(0, scrollY + (document.querySelector("#tool")?.getBoundingClientRect().top ?? 0) - 90));
/** Waits for a text in the tool. The first use downloads a model, which can take minutes. */
const shows = (/** @type {import("playwright").Page} */ tab, /** @type {RegExp} */ wanted, /** @type {RegExp} */ busy) =>
  until(async () => {
    const text = await tab.locator("#tool").innerText();
    return wanted.test(text) && !busy.test(text);
  }, 420_000);

// 1. The menu of an image. Our submenu is the item before the last one.
const first = await page();
await context.pages()[0].close();
const [px, py] = await place(first, "img", 0.3, 0.12);
x("mousemove", px, py, "click", 3);
await wait(700);
x("key", "Up", "Up", "Right");
await wait(700);
shot("1-menu");

// 2. "Remove the background" is the third item.
const cut = await opened(() => x("key", "Down", "Down", "Return"));
await shows(cut, /Drag to compare/, /Downloading/);
await toTool(cut);
await wait(1500);
shot("2-background");

// 3. The search in the popup.
await first.bringToFront();
const popup = await openPopup(context, first, id);
x("type", "--delay", "40", "jpg to pdf");
await until(async () => /** @type {boolean} */ (await popup("document.querySelectorAll('#tools a').length > 0")));
await wait(500);
shot("3-search");

// 4. The screenshot of the page in the redactor.
const order = await page("/orders/58213");
const button = await openPopup(context, order, id);
const redact = await opened(async () => void (await button("document.getElementById('screenshot').click()")));
await shows(redact, /Uncheck an item/, /Downloading|Looking for/);
await redact.getByRole("button", { name: "Load the model" }).click();
await shows(redact, /Hannah/, /Downloading|Looking for/);
await toTool(redact);
await wait(1500);
shot("4-redact");

await context.close();
server.close();
await rm(folder, { recursive: true, force: true });
