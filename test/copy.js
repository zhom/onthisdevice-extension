/** A copy of a built package that uses SITE in place of the live site. */
import { cp, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export const SITE = process.env.SITE ?? "https://onthisdevice.com";

/** @param {"chromium" | "firefox"} name @param {string} folder @param {string[]} [access] More sites, as if you had allowed them. */
export async function copyExtension(name, folder, access = []) {
  await cp(fileURLToPath(new URL(`../dist/${name}`, import.meta.url)), folder, { recursive: true });
  const edit = async (/** @type {string} */ file, /** @type {(text: string) => string} */ change) => writeFile(join(folder, file), change(await readFile(join(folder, file), "utf8")));
  const { protocol, hostname } = new URL(SITE);
  await edit("manifest.json", (text) => {
    const manifest = JSON.parse(text);
    manifest.host_permissions = [...new Set([`${protocol}//${hostname}/*`, ...access])];
    manifest.content_scripts[0].matches = [`${protocol}//${hostname}/*`];
    return JSON.stringify(manifest);
  });
  await edit("common.js", (text) => text.replace("https://onthisdevice.com", SITE));
}
