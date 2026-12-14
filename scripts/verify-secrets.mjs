import { execFileSync } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";

import { secretPattern } from "./secret-pattern.mjs";

const files = [
  ...new Set(
    execFileSync(
      "git",
      ["ls-files", "--cached", "--others", "--exclude-standard", "-z"],
      { encoding: "utf8" },
    )
      .split("\0")
      .filter(Boolean),
  ),
];
const failures = [];
for (const name of files) {
  if (!existsSync(name)) continue;
  if (
    /(^|\/)\.(?:env(?:\.|$)|aws\/|ssh\/)|\.pem$|\.key$/i.test(name) &&
    !name.endsWith(".env.example")
  )
    failures.push(name);
  const data = readFileSync(name);
  if (!data.includes(0) && secretPattern.test(data.toString("utf8")))
    failures.push(name);
}
// Review committed history as well, without printing matches or credential values.
const history = execFileSync(
  "git",
  ["log", "--all", "--format=", "-p", "--no-ext-diff", "--no-textconv"],
  { encoding: "utf8", maxBuffer: 32 * 1024 * 1024 },
);
if (secretPattern.test(history)) failures.push("(committed history)");
if (failures.length)
  throw new Error(
    `Possible secret detected in: ${[...new Set(failures)].join(", ")}. Values withheld.`,
  );
console.log(
  `Secret scan passed: ${files.length} source files and committed history; no recognized credentials. This checks known patterns, not every possible secret format.`,
);
