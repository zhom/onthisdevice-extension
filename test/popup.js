/**
 * Clicks the toolbar icon through the DevTools protocol, so the access to the tab comes from the
 * click, as it does for a person. Gives a function that runs an expression in the popup.
 */
import { until } from "./until.js";

/** @param {import("playwright").BrowserContext} context @param {import("playwright").Page} page @param {string} id */
export async function openPopup(context, page, id) {
  const browser = /** @type {import("playwright").Browser} */ (context.browser());
  const cdp = await browser.newBrowserCDPSession();
  const { targetInfos: tabs } = await cdp.send("Target.getTargets", { filter: [{ type: "tab" }] });
  const targetId = tabs.find((t) => t.url === page.url())?.targetId;
  // @ts-expect-error The Extensions domain is not in the public types.
  await cdp.send("Extensions.triggerAction", { id, targetId });
  const target = await until(async () => (await cdp.send("Target.getTargets")).targetInfos.find((t) => t.url === `chrome-extension://${id}/popup.html`));
  const { sessionId } = await cdp.send("Target.attachToTarget", { targetId: target.targetId, flatten: false });
  let calls = 0;
  /** @param {string} expression @returns {Promise<unknown>} */
  const evaluate = (expression) =>
    new Promise((resolve, reject) => {
      const call = ++calls;
      /** @param {{ sessionId: string, message: string }} event */
      const listen = (event) => {
        const answer = event.sessionId === sessionId ? JSON.parse(event.message) : {};
        if (answer.id !== call) return;
        cdp.off("Target.receivedMessageFromTarget", listen);
        if (answer.result?.exceptionDetails) reject(new Error(answer.result.exceptionDetails.text));
        else resolve(answer.result?.result.value);
      };
      cdp.on("Target.receivedMessageFromTarget", listen);
      const message = JSON.stringify({ id: call, method: "Runtime.evaluate", params: { expression, awaitPromise: true, returnByValue: true, userGesture: true } });
      cdp.send("Target.sendMessageToTarget", { sessionId, message }).catch(reject);
    });
  await until(() => evaluate("document.readyState === 'complete'").catch(() => false));
  return evaluate;
}
