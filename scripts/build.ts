import { cpSync, mkdirSync, writeFileSync } from "node:fs";
import { build } from "esbuild";
import { network } from "./network.ts";
import { origins, sites } from "./origins.ts";

for (const site of sites) {
  const dir = `dist/${site}`;

  if (process.argv.includes("--check")) {
    network(site, dir, true);
    continue;
  }
  mkdirSync(dir, { recursive: true });
  for (const entry of ["app", "site-actions", "bridge/bridge-actions"]) {
    await build({
      entryPoints: [`src/${entry === "app" ? `${site}.tsx` : "actions.ts"}`],
      outfile: `${dir}/${entry}.js`,
      bundle: true,
      minify: true,
      format: "esm",
      target: "es2022",
      define: {
        SITE: JSON.stringify(site),
        ORIGINS: JSON.stringify(origins),
        BRIDGE: JSON.stringify(entry.startsWith("bridge")),
      },
      loader: { ".woff2": "file", ".woff": "file" },
    });
  }
  for (const font of [
    "@fontsource-variable/dm-sans",
    "@fontsource-variable/fraunces",
    "@fontsource/caveat",
  ]) {
    cpSync(`node_modules/${font}/LICENSE`, `${dir}/LICENSE-${font.split("/")[1]}.txt`);
  }
  for (const pkg of ["react", "react-dom", "scheduler", "lucide-react"]) {
    cpSync(`node_modules/${pkg}/LICENSE`, `${dir}/LICENSE-${pkg}.txt`);
  }
  cpSync("LICENSE", `${dir}/LICENSE.txt`);
  network(site, dir);
  writeFileSync(
    `${dir}/index.html`,
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="referrer" content="no-referrer"><title>${site === "alder" ? "Alder Mutual · Sample guide" : `Kindfold · ${site === "owner" ? "Share the question. Keep the rest private." : "Helper"}`}</title><link rel="icon" href="data:,"><link rel="stylesheet" href="/app.css"></head><body><div id="root"></div><script type="module" src="/app.js"></script></body></html>`,
  );
}
