import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname } from "node:path";
import { origins, sites } from "./origins.ts";

import { endpoint } from "./relay.ts";

const session = endpoint();
const types: Record<string, string> = {
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".html": "text/html",
  ".json": "application/json",
  ".css": "text/css",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
};
for (const [i, site] of sites.entries()) {
  const port = Number(
    process.env[`${site.toUpperCase()}_PORT`] || new URL(origins[site]).port || 4100 + i,
  );
  createServer(async (req, res) => {
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-DNS-Prefetch-Control", "off");
    res.setHeader("X-Content-Type-Options", "nosniff");
    if (site === "owner" && req.url === "/session") {
      await session(req, res);
      return;
    }
    const path = req.url?.split("?")[0];
    if (
      !path ||
      !/^\/[\w./-]*$/.test(path) ||
      path.includes("..") ||
      !["GET", "HEAD"].includes(req.method || "")
    ) {
      res.writeHead(404).end();
      return;
    }
    const file = path === "/" ? "/index.html" : path;
    try {
      const data = await readFile(`dist/${site}${file}`);
      res.setHeader("Access-Control-Allow-Origin", "*");
      res.setHeader("Content-Type", types[extname(file)] || "text/plain");
      res.end(data);
    } catch {
      res.writeHead(404).end();
    }
  }).listen(port, process.env.NODE_ENV === "production" ? "127.0.0.1" : undefined, () =>
    console.log(site, origins[site]),
  );
}
