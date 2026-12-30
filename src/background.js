/**
 * The right-click menu. It reads the file that you clicked, opens a tool of onthisdevice.com and
 * keeps the file in memory until that tab asks for it (handoff.js). Nothing is sent to a server.
 */
import { FILE_ADDRESS, PREFIX, SITE, api, text } from "./common.js";

/** One message between the parts of an extension holds 64 MB, and base64 adds a third. */
const LIMIT = 40 * 1024 * 1024;

/** @typedef {{ name: string, type: string, data: string }} Packed A file as base64. */

/** @type {{ id: string, contexts: [`${chrome.contextMenus.ContextType}`], tool: string }[]} */
const MENU = [
  { id: "imageAny", contexts: ["image"], tool: "/" },
  { id: "imageCompress", contexts: ["image"], tool: "/compress-image" },
  { id: "imageBackground", contexts: ["image"], tool: "/remove-background" },
  { id: "imageConvert", contexts: ["image"], tool: "/image-converter" },
  { id: "imageCensor", contexts: ["image"], tool: "/censor-image" },
  { id: "imageRead", contexts: ["image"], tool: "/image-to-text" },
  { id: "linkAny", contexts: ["link"], tool: "/" },
  { id: "selectionRedact", contexts: ["selection"], tool: "/redact-text" },
  { id: "screenshot", contexts: ["page"], tool: "/redact-screenshot" },
];

const extensions = FILE_ADDRESS.source.slice(5, -2).replace(/jpe\?g/, "jpg|jpeg").replace(/tiff\?/, "tif|tiff").split("|");
const LINKS = extensions.flatMap((e) => [`*://*/*.${e}`, `*://*/*.${e}?*`]);

api.runtime.onInstalled.addListener(() => {
  api.contextMenus.removeAll(() => {
    for (const { id, contexts } of MENU) {
      api.contextMenus.create({ id, contexts, title: text(id), ...(contexts[0] === "link" ? { targetUrlPatterns: LINKS } : {}) });
    }
  });
});

api.contextMenus.onClicked.addListener((info, tab) => {
  const item = MENU.find((m) => m.id === info.menuItemId);
  if (!item || !tab?.id) return;
  if (item.id === "screenshot") return void screenshot(tab);
  if (item.id === "selectionRedact") return void openTool(item.tool, pack("text.txt", "text/plain", info.selectionText ?? ""), tab);
  const address = info.mediaType === "image" ? info.srcUrl : info.linkUrl;
  if (address) void openAddress(address, item.tool, tab, info.frameId);
});

/** @param {string} name @param {string} type @param {string} content @returns {Packed} */
function pack(name, type, content) {
  return { name, type, data: toBase64(new TextEncoder().encode(content)) };
}

/** @param {Uint8Array} bytes */
function toBase64(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

/** @param {chrome.tabs.Tab} tab */
async function screenshot(tab) {
  const image = await api.tabs.captureVisibleTab(tab.windowId, { format: "png" });
  await openTool("/redact-screenshot", { name: "screenshot.png", type: "image/png", data: image.slice(image.indexOf(",") + 1) }, tab);
}

/**
 * Reads a file and opens it in a tool. The page itself reads it first, because the click gives
 * access to that page. A file on another site that refuses this needs your permission for that
 * site: access.html asks for it.
 *
 * @param {string} address @param {string} tool @param {chrome.tabs.Tab} tab @param {number} [frameId]
 */
async function openAddress(address, tool, tab, frameId = 0) {
  const read = (await readInPage(address, tab, frameId)) ?? (await readHere(address));
  if (read && "data" in read) return openTool(tool, { ...read, name: nameOf(address, read.type) }, tab);
  const query = new URLSearchParams({ address, tool, ...(read ? { tooLarge: "1" } : {}) });
  await api.tabs.create({ url: api.runtime.getURL(`access.html?${query}`), index: tab.index + 1, openerTabId: tab.id });
}

/** @typedef {{ type: string, data: string } | { tooLarge: true } | null} Read */

/** @param {string} address @param {chrome.tabs.Tab} tab @param {number} frameId @returns {Promise<Read>} */
async function readInPage(address, tab, frameId) {
  try {
    const [{ result }] = await api.scripting.executeScript({
      target: { tabId: tab.id ?? 0, frameIds: [frameId] },
      args: [address, LIMIT],
      func: async (/** @type {string} */ url, /** @type {number} */ limit) => {
        try {
          const response = await fetch(url);
          if (!response.ok) return null;
          const blob = await response.blob();
          if (blob.size > limit) return { tooLarge: /** @type {const} */ (true) };
          const reader = new FileReader();
          await new Promise((resolve, reject) => {
            reader.onload = resolve;
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          });
          const content = String(reader.result);
          return { type: blob.type, data: content.slice(content.indexOf(",") + 1) };
        } catch {
          return null;
        }
      },
    });
    return result ?? null;
  } catch {
    return null;
  }
}

/** @param {string} address @returns {Promise<Read>} */
async function readHere(address) {
  try {
    const response = await fetch(address, { credentials: "include" });
    if (!response.ok) return null;
    const blob = await response.blob();
    if (blob.size > LIMIT) return { tooLarge: true };
    return { type: blob.type, data: toBase64(new Uint8Array(await blob.arrayBuffer())) };
  } catch {
    return null;
  }
}

/** The name of a file from its address, with an extension that fits its type. @param {string} address @param {string} type */
function nameOf(address, type) {
  const known = /** @type {Record<string, string>} */ ({ "image/jpeg": "jpg", "image/svg+xml": "svg", "application/pdf": "pdf" });
  let name = "";
  if (/^https?:/.test(address)) {
    const last = new URL(address).pathname.split("/").pop() ?? "";
    try {
      name = decodeURIComponent(last);
    } catch {
      name = last;
    }
  }
  name = name.replace(/[\\/:*?"<>|]/g, "_").slice(-120);
  const extension = known[type] ?? /^(?:image|video|audio)\/([a-z0-9]+)$/.exec(type)?.[1];
  // A server can send another format than the address says ("photo.jpg" as WebP).
  if (extension && !new RegExp(`\\.(?:${extension}${extension === "jpg" ? "|jpeg" : ""})$`, "i").test(name)) name = `${name.replace(/\.\w{2,5}$/, "") || "file"}.${extension}`;
  return name || "file";
}

/** Files that wait for their tab. @type {Map<number, Packed>} */
const waiting = new Map();

/** @param {string} tool @param {Packed} file @param {chrome.tabs.Tab} [from] */
async function openTool(tool, file, from) {
  const path = tool === "/" ? PREFIX || "/" : PREFIX + tool;
  const tab = await api.tabs.create({ url: `${SITE}${path}#open`, ...(from ? { index: from.index + 1, openerTabId: from.id } : {}) });
  if (tab.id) waiting.set(tab.id, file);
}
api.tabs.onRemoved.addListener((id) => waiting.delete(id));

api.runtime.onMessage.addListener((message, sender, answer) => {
  if (message?.type === "take" && sender.tab?.id) {
    answer(waiting.get(sender.tab.id) ?? null);
    waiting.delete(sender.tab.id);
  } else if (message?.type === "open" && sender.id === api.runtime.id) {
    // From access.html, after you gave access to the site.
    void readHere(message.address).then(async (read) => {
      if (read && "data" in read) await openTool(message.tool, { ...read, name: nameOf(message.address, read.type) }, sender.tab);
      answer(read && "data" in read ? "opened" : read ? "tooLarge" : "failed");
    });
    return true;
  } else if (message?.type === "screenshot") {
    void api.tabs.query({ active: true, currentWindow: true }).then(([tab]) => screenshot(tab)).then(() => answer(true), () => answer(false));
    return true;
  } else if (message?.type === "file") {
    void api.tabs.query({ active: true, currentWindow: true }).then(([tab]) => openAddress(tab.url ?? "", "/", tab)).then(() => answer(true), () => answer(false));
    return true;
  }
  return undefined;
});
