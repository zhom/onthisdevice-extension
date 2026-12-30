/** What the background script, the popup and the access page share. */

/** @type {typeof chrome} */
export const api = globalThis.browser ?? globalThis.chrome;

export const SITE = "https://onthisdevice.com";
const LANGUAGES = ["es", "pt", "fr", "de", "ru", "ar", "hi", "id", "ja", "zh"];

const language = api.i18n.getUILanguage().slice(0, 2);
/** The start of a path on the site in the language of the browser: "" or "/de". */
export const PREFIX = LANGUAGES.includes(language) ? `/${language}` : "";

/** @param {string} key @param {string} [value] */
export const text = (key, value) => api.i18n.getMessage(key, value === undefined ? undefined : [value]);

/** Fills each element that has a `data-text` with its text. */
export function localize() {
  document.documentElement.lang = api.i18n.getUILanguage();
  document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
  for (const element of document.querySelectorAll("[data-text]")) {
    element.textContent = text(/** @type {HTMLElement} */ (element).dataset.text ?? "");
  }
}

/** Addresses that are a file and not a page. */
export const FILE_ADDRESS = /\.(?:pdf|jpe?g|png|webp|avif|gif|bmp|tiff?|heic|svg|mp4|mov|webm|mkv|mp3|m4a|wav|flac|ogg|csv|json|docx|xlsx)$/i;

/** @param {string} address */
export function isFile(address) {
  try {
    const { protocol, pathname } = new URL(address);
    return /^https?:$/.test(protocol) && FILE_ADDRESS.test(pathname);
  } catch {
    return false;
  }
}
