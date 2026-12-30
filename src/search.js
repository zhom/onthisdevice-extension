/** Finds tools by their name and by the words that people search for. */

/** @typedef {{ path: string, title: string, category: string, words: string[], extra: string[], rank: number }} Tool */

const split = (/** @type {string} */ s) => s.toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "").split(/[^\p{L}\p{N}]+/u).filter(Boolean);

/** Reads the search index of the site. @param {{ c: string[][], t: [string, string, number, string, string, string, number, number[]][] }} index @returns {Tool[]} */
export function readIndex(index) {
  return index.t.map(([slug, title, category, phrases, , , rank]) => ({
    path: `/${slug}`,
    title,
    category: index.c[category]?.[1] ?? "",
    words: split(title),
    extra: split(phrases),
    rank: rank || 1000,
  }));
}

/** @param {Tool[]} tools @param {string} query @param {number} [limit] */
export function search(tools, query, limit = 6) {
  const wanted = split(query);
  if (!wanted.length) return [];
  /** @type {{ tool: Tool, score: number }[]} */
  const found = [];
  for (const tool of tools) {
    let score = 0;
    const fits = wanted.every((word) => {
      if (tool.words.includes(word)) score += 6;
      else if (tool.words.some((w) => w.startsWith(word))) score += 4;
      else if (tool.extra.includes(word)) score += 2;
      else if (tool.extra.some((w) => w.startsWith(word))) score += 1;
      else return false;
      return true;
    });
    if (!fits) continue;
    // "jpg to png" and "png to jpg" have the same words: the order decides.
    if (tool.words.join(" ").includes(wanted.join(" "))) score += 5;
    found.push({ tool, score: score - tool.words.length / 10 - tool.rank / 1e5 });
  }
  return found.sort((a, b) => b.score - a.score).slice(0, limit).map((f) => f.tool);
}
