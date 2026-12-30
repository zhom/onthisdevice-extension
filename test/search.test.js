import assert from "node:assert/strict";
import { test } from "node:test";
import { readIndex, search } from "../src/search.js";

const index = {
  c: [["pdf", "PDF Tools", "pdf", ""], ["image", "Image Converters", "image", ""]],
  t: [
    ["png-to-jpg", "PNG to JPG", 1, "convert png|png to jpeg", "", "png", 3, []],
    ["jpg-to-png", "JPG to PNG", 1, "convert jpg|jpeg to png", "", "jpg", 9, []],
    ["merge-pdf", "Merge PDF", 0, "combine pdf|join pdf", "", "pdf", 1, []],
    ["compress-pdf", "Compress PDF", 0, "shrink pdf|reduce pdf size", "", "pdf", 2, []],
  ],
};
const tools = readIndex(/** @type {any} */ (index));
const names = (/** @type {string} */ q) => search(tools, q).map((t) => t.title);

test("the order of the words decides between two directions", () => {
  assert.equal(names("jpg to png")[0], "JPG to PNG");
  assert.equal(names("png to jpg")[0], "PNG to JPG");
});
test("words that people search for find a tool", () => assert.deepEqual(names("combine pdf"), ["Merge PDF"]));
test("the start of a word is enough", () => assert.deepEqual(names("comp pd"), ["Compress PDF"]));
test("each word must fit", () => assert.deepEqual(names("merge video"), []));
