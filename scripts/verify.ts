import { execFileSync } from "node:child_process";
import { skill } from "./network.ts";
import { origins, sites } from "./origins.ts";

let failures = 0;
function run(...args: string[]) {
  try {
    execFileSync(process.execPath, args, { stdio: "inherit" });
  } catch {
    failures++;
  }
}
const local = origins.owner.startsWith("http://");
for (const site of sites) {
  const home = origins[site];
  if (process.argv.includes("--pages")) {
    run(".upstream/conformance/check_site.mjs", `${home}/`, ...(local ? ["--local-site"] : []));
  } else {
    run(`${skill}/scripts/check_partner.mjs`, `${home}/${site}_guide`);
    if (site !== "alder")
      run(`${skill}/scripts/check_partner.mjs`, `${origins.alder}/alder_guide`, "--origin", home);
  }
}
if (failures) process.exitCode = 1;
