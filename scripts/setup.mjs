import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";

const pin = "c1083748806d7c1d84fea06e85142630c39f73cb";
const git = (...args) => execFileSync("git", ["-C", ".upstream", ...args], { encoding: "utf8" });
if (!existsSync(".upstream")) {
  execFileSync("git", ["init", ".upstream"]);
  git("fetch", "--depth=1", "https://github.com/cognizant-ai-labs/agentic-web.git", pin);
  git("checkout", "--detach", pin);
}
if (git("rev-parse", "HEAD").trim() !== pin)
  throw Error("Check .upstream against the commit pinned in scripts/setup.mjs");
console.log("Using agentic-web", pin);
