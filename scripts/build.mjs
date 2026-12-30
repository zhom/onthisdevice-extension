/**
 * Copies `src` to one folder for each package and zips it. The code ships as it is written. Only
 * the manifest differs: Firefox has no service worker for extensions and needs an ID and a data
 * statement.
 */
import { execFileSync } from "node:child_process";
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const manifest = JSON.parse(await readFile(`${root}src/manifest.json`, "utf8"));

const PACKAGES = {
  chromium: { minimum_chrome_version: "125", background: { service_worker: "background.js", type: "module" } },
  firefox: {
    background: { scripts: ["background.js"], type: "module" },
    browser_specific_settings: {
      gecko: { id: "extension@onthisdevice.com", strict_min_version: "142.0", data_collection_permissions: { required: ["none"] } },
    },
  },
};

await rm(`${root}dist`, { recursive: true, force: true });
for (const [name, own] of Object.entries(PACKAGES)) {
  const folder = `${root}dist/${name}`;
  await mkdir(folder, { recursive: true });
  await cp(`${root}src`, folder, { recursive: true, filter: (path) => !path.endsWith(".d.ts") && !path.endsWith(".DS_Store") });
  await cp(`${root}LICENSE`, `${folder}/LICENSE`);
  await writeFile(`${folder}/manifest.json`, `${JSON.stringify({ ...manifest, ...own }, null, 2)}\n`);
}
for (const name of Object.keys(PACKAGES)) {
  const zip = `${root}dist/onthisdevice-${name}-${manifest.version}.zip`;
  execFileSync("zip", ["-q", "-r", "-X", zip, "."], { cwd: `${root}dist/${name}` });
  console.log(zip);
}
