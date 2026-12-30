/**
 * The built extension in Firefox, with a real right-click and the real menu. Needs
 * FIREFOX=/path/to/firefox and GECKODRIVER=/path/to/geckodriver.
 */
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { Builder, By } from "selenium-webdriver";
import firefox from "selenium-webdriver/firefox.js";
import { SITE, copyExtension } from "./copy.js";
import { serve } from "./server.js";
import { until } from "./until.js";

const { FIREFOX, GECKODRIVER } = process.env;
const skip = !FIREFOX || !GECKODRIVER;
/** @type {Awaited<ReturnType<typeof serve>>} */ let site;
/** @type {import("selenium-webdriver/firefox.js").Driver} */ let driver;
/** @type {string} */ let folder;

before(async () => {
  if (skip) return;
  site = await serve();
  folder = await mkdtemp(join(tmpdir(), "otd-firefox-"));
  await copyExtension("firefox", join(folder, "extension"));
  driver = /** @type {any} */ (
    await new Builder()
      .forBrowser("firefox")
      .setFirefoxOptions(new firefox.Options().setBinary(/** @type {string} */ (FIREFOX)).addArguments("-headless"))
      .setFirefoxService(new firefox.ServiceBuilder(GECKODRIVER).addArguments("--allow-system-access"))
      .build()
  );
  await driver.installAddon(join(folder, "extension"), true);
});
after(async () => {
  await driver?.quit();
  site?.close();
  if (folder) await rm(folder, { recursive: true, force: true });
});

/** Right-clicks an element, chooses an item of our menu and goes to the tab that opens. @param {string} css @param {string} label */
async function choose(css, label) {
  await driver.switchTo().newWindow("tab");
  await driver.get(site.page);
  const tabs = await driver.getAllWindowHandles();
  await driver.actions().contextClick(await driver.findElement(By.css(css))).perform();
  await driver.setContext(firefox.Context.CHROME);
  const chosen = await until(() =>
    driver.executeScript(
      `const menu = document.getElementById("contentAreaContextMenu");
       if (menu.state !== "open") return null;
       const item = [...menu.querySelectorAll("menuitem")].find((i) => i.label === arguments[0]);
       if (!item) return "missing: " + [...menu.querySelectorAll("menuitem")].map((i) => i.label).join("|");
       const parent = item.closest("menupopup");
       if (parent !== menu && parent.state !== "open") { parent.parentElement.openMenu(true); return null; }
       parent.activateItem(item);
       return "ok";`,
      label,
    ),
  );
  await driver.setContext(firefox.Context.CONTENT);
  assert.equal(chosen, "ok");
  const handle = await until(async () => (await driver.getAllWindowHandles()).find((h) => !tabs.includes(h)));
  await driver.switchTo().window(handle);
}
const shows = (/** @type {string} */ text) => until(() => driver.executeScript("return (document.querySelector('[role=dialog]') ?? document.querySelector('main'))?.textContent.includes(arguments[0])", text));

test("an image of the page opens in the list of tools", { skip }, async () => {
  await choose("img[src='/own.png']", "Choose a tool for this image");
  await shows("own.png");
});
test("an image of a site that shares it opens in a tool", { skip }, async () => {
  await choose("img[src*='/open/']", "Compress this image");
  await shows("shared.png");
  assert.equal(new URL(await driver.getCurrentUrl()).pathname, "/compress-image");
});
test("a file of a closed site asks for access", { skip }, async () => {
  await choose("img[src*='/closed/']", "Choose a tool for this image");
  assert.match(await driver.getCurrentUrl(), /^moz-extension:.*access\.html/);
  await until(async () => (await driver.findElement(By.css("h1")).getText()) === "Allow access to 127.0.0.1?");
});
test("the page opens as a screenshot in the redactor", { skip }, async () => {
  await choose("h1", "Screenshot this page and redact it");
  await until(() => driver.executeScript("return document.querySelector(\"main canvas, main img[src^='blob:']\") !== null"));
  assert.equal(new URL(await driver.getCurrentUrl()).pathname, "/redact-screenshot");
});
