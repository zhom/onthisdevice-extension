/**
 * Runs on onthisdevice.com. When the extension opened the page (#open), it takes the waiting file
 * and gives it to the page, from script to script in this tab.
 */
(() => {
  if (location.hash !== "#open") return;
  const api = globalThis.browser ?? globalThis.chrome;
  const taken = api.runtime.sendMessage({ type: "take" });
  let given = false;

  addEventListener("message", async (event) => {
    if (event.origin !== location.origin || event.data?.type !== "onthisdevice:ready" || given) return;
    given = true;
    const packed = await taken;
    if (!packed) return;
    const bytes = Uint8Array.from(atob(packed.data), (c) => c.charCodeAt(0));
    const files = [new File([bytes], packed.name, { type: packed.type })];
    postMessage({ type: "onthisdevice:files", files }, location.origin);
  });
  postMessage({ type: "onthisdevice:hello" }, location.origin);
})();
