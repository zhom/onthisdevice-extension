import { PREFIX, SITE, api, isFile, localize, text } from "./common.js";
import { readIndex, search } from "./search.js";

const $ = (/** @type {string} */ id) => /** @type {HTMLElement} */ (document.getElementById(id));
const query = /** @type {HTMLInputElement} */ ($("query"));
const list = $("tools");
const status = $("status");

localize();
query.placeholder = text("search");
query.setAttribute("aria-label", text("search"));

/** @param {string} key */
function say(key) {
  status.textContent = text(key);
  status.hidden = false;
}

/** @type {Promise<import("./search.js").Tool[]>} */
const tools = fetch(`${SITE}${PREFIX}/search-index.json`)
  .then((response) => {
    if (!response.ok) throw new Error(String(response.status));
    return response.json();
  })
  .then(readIndex);
tools.catch(() => say("offline"));

/** @param {number} index */
function select(index) {
  [...list.querySelectorAll("a")].forEach((a, i) => a.setAttribute("aria-selected", String(i === index)));
  query.setAttribute("aria-activedescendant", list.children[index] ? `tool-${index}` : "");
}
const selected = () => [...list.querySelectorAll("a")].findIndex((a) => a.getAttribute("aria-selected") === "true");

query.addEventListener("input", async () => {
  const found = search(await tools, query.value);
  list.replaceChildren(
    ...found.map((tool, i) => {
      const item = document.createElement("li");
      const link = Object.assign(document.createElement("a"), { href: `${SITE}${PREFIX}${tool.path}`, id: `tool-${i}`, target: "_blank", tabIndex: -1 });
      link.setAttribute("role", "option");
      const category = Object.assign(document.createElement("span"), { textContent: tool.category });
      link.append(tool.title, category);
      item.append(link);
      return item;
    }),
  );
  query.setAttribute("aria-expanded", String(found.length > 0));
  select(0);
  if (query.value.trim() && !found.length) say("nothing");
  else status.hidden = true;
});

query.addEventListener("keydown", (event) => {
  const count = list.children.length;
  if (!count) return;
  if (event.key === "ArrowDown") select((selected() + 1) % count);
  else if (event.key === "ArrowUp") select((selected() + count - 1) % count);
  else if (event.key === "Enter") list.querySelectorAll("a")[selected()]?.click();
  else return;
  event.preventDefault();
});

list.addEventListener("click", (event) => {
  const link = event.target instanceof Element ? event.target.closest("a") : null;
  if (!link) return;
  event.preventDefault();
  void api.tabs.create({ url: link.href }).then(() => close());
});

for (const type of ["file", "screenshot"]) {
  $(type).addEventListener("click", async () => {
    if (await api.runtime.sendMessage({ type })) close();
    else say("cannotRead");
  });
}

const [tab] = await api.tabs.query({ active: true, currentWindow: true });
$("file").hidden = !isFile(tab?.url ?? "");
