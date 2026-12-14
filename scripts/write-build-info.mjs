import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
const commit =
  process.env.GITHUB_SHA ||
  execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
writeFileSync(
  "dist/build-info.json",
  JSON.stringify({
    commit,
    base: process.env.VITE_BASE_PATH || "/",
    builtAt: new Date().toISOString(),
  }) + "\n",
);
