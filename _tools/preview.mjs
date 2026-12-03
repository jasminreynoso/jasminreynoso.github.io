import { createServer } from "node:http";
import { createReadStream } from "node:fs";
import { readdir, stat } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const types = {
  ".css": "text/css", ".html": "text/html", ".js": "text/javascript",
  ".json": "application/json", ".jpg": "image/jpeg", ".mp4": "video/mp4",
  ".png": "image/png", ".svg": "image/svg+xml", ".txt": "text/plain",
  ".vtt": "text/vtt", ".webm": "video/webm", ".webp": "image/webp", ".xml": "application/xml",
};
const escape = (value) => value.replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[char]);

async function readEntries(folder) {
  return readdir(folder, { withFileTypes: true }).catch((error) => {
    if (error.code === "ENOENT") return [];
    throw error;
  });
}

async function listContent(source) {
  const paths = [];
  for (const group of ["notes", "clips"]) {
    const groupPath = resolve(source, group);
    for (const folder of await readEntries(groupPath)) {
      if (!folder.isDirectory() || folder.name.startsWith(".")) continue;
      for (const file of await readEntries(resolve(groupPath, folder.name))) {
        if (file.isFile() && !file.name.startsWith(".")) paths.push([group, folder.name, file.name].join("/"));
      }
    }
  }
  return paths.sort();
}

function renderIndex(paths) {
  const sections = ["notes", "clips"].map((group) => {
    const links = paths.filter((path) => path.startsWith(group + "/") && /\/(?:notes\.txt|video\.(?:mp4|webm))$/.test(path))
      .map((path) => `<li><a href="${path.split("/").map(encodeURIComponent).join("/")}">${escape(path.slice(group.length + 1))}</a></li>`)
      .join("");
    return `<section id="${group}"><h2>${group}</h2><ul>${links}</ul></section>`;
  }).join("");
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Content files</title><link rel="stylesheet" href="styles.css?v=6"><script src="archive-images.js?v=2" defer></script><main class="sheet raw-content"><p><a href="garden.html">Garden</a> · <a href="cabinet.html#clips">Finds · clips</a></p><header class="room-heading"><h1>Content files</h1><figure class="archive-plate" data-archive-plate>  <img src="images/archive/crystals.jpg" width="782" height="1000" alt="Individual snow crystals photographed against dark ground.">  <figcaption class="label"><a href="image-sources.html#crystals" data-archive-credit aria-label="Image source for Snow Crystals">source</a></figcaption></figure></header>${sections}<footer class="site-footer"><p>jasmin was here</p></footer></main></html>`;
}

export function createPreview(source = root) {
  const base = resolve(source);
  return createServer(async (request, response) => {
    if (!["HEAD", "GET"].includes(request.method)) {
      response.writeHead(405, { Allow: "HEAD, GET" }).end();
      return;
    }
    try {
      const pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
      const name = pathname.slice(1) || "index.html";
      const mime = types[extname(name)];
      if (!mime || name.split("/").some((part) => !part || part.startsWith(".") || part.startsWith("_") || part.includes("\\"))) {
        response.writeHead(404).end();
        return;
      }
      response.setHeader("Content-Type", mime);
      response.setHeader("Cache-Control", "no-store");

      if (name === "content-index.json" || name === "content-files.html") {
        const paths = await listContent(base);
        const body = name.endsWith(".json") ? JSON.stringify(paths) : renderIndex(paths);
        response.end(request.method === "HEAD" ? undefined : body);
        return;
      }

      const file = resolve(base, name);
      if (!file.startsWith(base + sep)) {
        response.writeHead(404).end();
        return;
      }
      const info = await stat(file);
      if (!info.isFile()) {
        response.writeHead(404).end();
        return;
      }
      response.setHeader("Accept-Ranges", "bytes");
      let selection;
      if (request.headers.range) {
        const match = /^bytes=(\d*)-(\d*)$/.exec(request.headers.range);
        const first = match?.[1] ? Number(match[1]) : Math.max(0, info.size - Number(match?.[2]));
        const last = match?.[1] && match[2] ? Math.min(Number(match[2]), info.size - 1) : info.size - 1;
        if (!match || !Number.isSafeInteger(first) || !Number.isSafeInteger(last) || first > last || first >= info.size) {
          response.writeHead(416, { "Content-Range": "bytes */" + info.size }).end();
          return;
        }
        selection = { start: first, end: last };
        response.statusCode = 206;
        response.setHeader("Content-Range", `bytes ${first}-${last}/${info.size}`);
        response.setHeader("Content-Length", last - first + 1);
      } else {
        response.setHeader("Content-Length", info.size);
      }
      if (request.method === "HEAD") response.end();
      else createReadStream(file, selection).on("error", () => response.destroy()).pipe(response);
    } catch (error) {
      response.writeHead(error.code === "ENOENT" || error instanceof URIError ? 404 : 500).end();
    }
  });
}

if (typeof process !== "undefined" && process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.argv[2] ?? 8000);
  createPreview().listen(port, "127.0.0.1", () => {
    console.log("Preview: http://127.0.0.1:" + port + "/");
  });
}
