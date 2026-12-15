import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve, join, relative } from "node:path";
import { secretPattern } from "./secret-pattern.mjs";

const root = resolve(process.argv[2] || "dist");
const base = process.env.VITE_BASE_PATH || "/";
const origin = "https://balsong.github.io";
const index = readFileSync(join(root, "index.html"), "utf8");
const manifest = JSON.parse(
  readFileSync(join(root, "manifest.webmanifest"), "utf8"),
);
const info = JSON.parse(readFileSync(join(root, "build-info.json"), "utf8"));
assert.equal(info.base, base, "Build metadata base is incorrect");
assert.match(info.commit, /^[a-f0-9]{40}$/, "Build commit is missing");
for (const key of ["id", "start_url", "scope"])
  assert.equal(manifest[key], base, `Incorrect PWA ${key}`);
assert.ok(existsSync(join(root, "sw.js")), "Service worker missing");
const refs = [...index.matchAll(/(?:src|href)="([^"]+)"/g)].map((m) => m[1]);
for (const ref of [...refs, ...manifest.icons.map((icon) => icon.src)]) {
  const url = new URL(ref, origin + base);
  assert.equal(url.origin, origin, "Unexpected external runtime resource");
  assert.ok(
    url.pathname.startsWith(base),
    `Resource escapes Pages base: ${ref}`,
  );
  assert.ok(
    existsSync(join(root, decodeURIComponent(url.pathname.slice(base.length)))),
    `Missing resource: ${ref}`,
  );
}
const css = readdirSync(join(root, "assets"))
  .filter((n) => n.endsWith(".css"))
  .map((n) => readFileSync(join(root, "assets", n), "utf8"))
  .join("\n");
assert.ok(
  css.includes(`${base}fonts/golos-text-variable.ttf`),
  "Font escapes Pages base",
);
assert.ok(
  readFileSync(join(root, "sw.js"), "utf8").includes(
    "fonts/golos-text-variable.ttf",
  ),
  "Font absent from offline precache",
);
for (const asset of [
  "runtime/sql-wasm.wasm",
  "labs/system-design/workspace.zip",
]) {
  assert.ok(
    existsSync(join(root, asset)),
    `Missing offline course asset: ${asset}`,
  );
  assert.ok(
    readFileSync(join(root, "sw.js"), "utf8").includes(asset),
    `Course asset absent from precache: ${asset}`,
  );
}
assert.equal(
  readFileSync(join(root, "runtime/sql-wasm.wasm"))
    .subarray(0, 4)
    .toString("hex"),
  "0061736d",
  "Invalid SQLite WASM",
);
assert.ok(index.includes(`${base}assets/`), "Vite JS/CSS base is incorrect");
let count = 0;
function inspect(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    const name = relative(root, path);
    count++;
    assert.ok(!entry.isSymbolicLink(), `Symlink in static artifact: ${name}`);
    assert.ok(
      !/(^|\/)(?:\.env(?:\.|$)|\.git(?:\/|$)|\.aws(?:\/|$)|node_modules(?:\/|$)|validators(?:\/|$)|lab-agent(?:\/|$))|\.(?:pdf|py|pem|key)$/i.test(
        name,
      ),
      `Private/server file in artifact: ${name}`,
    );
    if (entry.isDirectory()) inspect(path);
    else {
      const bytes = readFileSync(path);
      if (!bytes.includes(0))
        assert.ok(
          !secretPattern.test(bytes.toString("utf8")),
          `Possible secret in artifact: ${name}`,
        );
    }
  }
}
inspect(root);
console.log(
  `Static artifact passed: ${count} entries, base=${base}, valid PWA, local font and no server/private files.`,
);
