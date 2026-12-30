/** Draws the toolbar and store icons from the mark of the site. */
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = fileURLToPath(new URL("..", import.meta.url));
const MARK = `<path d="M11.313 2H5.5A3.5 3.5 0 0 0 2 5.5V18.5A3.5 3.5 0 0 0 5.5 22H11.313V16.771A4.821 4.821 0 0 1 11.313 7.229ZM12.688 2H18.5A3.5 3.5 0 0 1 22 5.5V18.5A3.5 3.5 0 0 1 18.5 22H12.688V16.771A4.821 4.821 0 0 0 12.688 7.229Z"/><circle cx="12" cy="12" r="3.446"/>`;

/** The stores want empty space around the 128 px icon. A white edge keeps the mark visible on dark toolbars. */
const ICONS = [
  { path: "src/icons/16.png", size: 16, margin: 0 },
  { path: "src/icons/32.png", size: 32, margin: 0 },
  { path: "src/icons/48.png", size: 48, margin: 0 },
  { path: "src/icons/128.png", size: 128, margin: 16 },
  { path: "store/images/logo-300.png", size: 300, margin: 0 },
];

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
for (const { path, size, margin } of ICONS) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(
    `<style>body{margin:${margin}px}svg{display:block;width:${size - 2 * margin}px}</style><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect width="24" height="24" rx="5" fill="#fff"/><g transform="translate(12 12) scale(.9) translate(-12 -12)">${MARK}</g></svg>`,
  );
  await page.screenshot({ path: root + path, omitBackground: true });
  await page.close();
}
await browser.close();
