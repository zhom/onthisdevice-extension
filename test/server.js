/**
 * Two local sites: a page, and a host for its files. "/open/" allows other sites to read a file,
 * "/closed/" does not.
 */
import http from "node:http";
import { deflateSync } from "node:zlib";
import { crc32 } from "node:zlib";

/** A small PNG with one colour. */
function png(width = 64, height = 48) {
  const chunk = (/** @type {string} */ type, /** @type {Buffer} */ data) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length);
    body.copy(out, 4);
    out.writeUInt32BE(crc32(body), body.length + 4);
    return out;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(width);
  head.writeUInt32BE(height, 4);
  head.set([8, 2], 8);
  const row = Buffer.concat([Buffer.from([0]), Buffer.alloc(width * 3, 0x66)]);
  return Buffer.concat([Buffer.from("89504e470d0a1a0a", "hex"), chunk("IHDR", head), chunk("IDAT", deflateSync(Buffer.concat(Array(height).fill(row)))), chunk("IEND", Buffer.alloc(0))]);
}

export async function serve() {
  const files = http.createServer((request, response) => {
    if (request.url?.startsWith("/open/")) response.setHeader("access-control-allow-origin", "*");
    response.setHeader("content-type", "image/png");
    response.end(png());
  });
  await new Promise((resolve) => files.listen(0, "127.0.0.1", () => resolve(null)));
  const host = `http://127.0.0.1:${/** @type {import("node:net").AddressInfo} */ (files.address()).port}`;
  const pages = http.createServer((request, response) => {
    if (request.url?.endsWith(".png")) return response.setHeader("content-type", "image/png").end(png());
    response.setHeader("content-type", "text/html");
    response.end(`<!doctype html><title>Test page</title><h1>Order 4711</h1><p>Write to maria.keller@example.com</p>
      <img src="/own.png"><img src="${host}/open/shared.png"><img src="${host}/closed/private.png">`);
  });
  await new Promise((resolve) => pages.listen(0, "127.0.0.1", () => resolve(null)));
  return {
    page: `http://localhost:${/** @type {import("node:net").AddressInfo} */ (pages.address()).port}`,
    host,
    close: () => (files.close(), pages.close()),
  };
}
