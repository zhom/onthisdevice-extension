/** Asks for access to the site of one file, after the page itself was not allowed to read it. */
import { api, localize, text } from "./common.js";

const $ = (/** @type {string} */ id) => /** @type {HTMLElement} */ (document.getElementById(id));
const params = new URLSearchParams(location.search);
const address = params.get("address") ?? "";
const tool = params.get("tool") ?? "/";

localize();

/** @param {string} title @param {string} reason */
function fail(title, reason) {
  $("title").textContent = title;
  $("reason").textContent = reason;
  $("allow").hidden = true;
}

const url = URL.canParse(address) ? new URL(address) : null;
if (params.has("tooLarge")) fail(text("tooLarge"), text("saveFirst"));
else if (!url || !/^https?:$/.test(url.protocol)) fail(text("cannotRead"), text("saveFirst"));
else {
  $("title").textContent = text("accessTitle", url.hostname);
  $("reason").textContent = text("accessReason");
  $("allow").addEventListener("click", async () => {
    if (!(await api.permissions.request({ origins: [`${url.origin}/*`] }))) return;
    const result = await api.runtime.sendMessage({ type: "open", address, tool });
    if (result === "opened") close();
    else fail(text(result === "tooLarge" ? "tooLarge" : "cannotRead"), text("saveFirst"));
  });
}
