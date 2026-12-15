import assert from "node:assert/strict";
const site = new URL(
  process.env.SITE_URL || "https://balsong.github.io/DevOpsAcademy/",
);
const expectedCommit = process.env.EXPECTED_COMMIT || process.env.GITHUB_SHA;
assert.equal(site.protocol, "https:");
async function get(url) {
  const response = await fetch(url, {
    headers: { "Cache-Control": "no-cache" },
    signal: AbortSignal.timeout(20000),
  });
  assert.equal(
    response.status,
    200,
    `HTTP ${response.status}: ${url.pathname}`,
  );
  return response;
}
let last;
for (let attempt = 0; attempt < 12; attempt++) {
  try {
    const html = await (await get(site)).text();
    assert.ok(html.includes("DevOps Academy"), "Not the Academy HTML");
    const manifest = await (
      await get(new URL("manifest.webmanifest", site))
    ).json();
    assert.equal(manifest.start_url, site.pathname);
    assert.equal(manifest.scope, site.pathname);
    const infoUrl = new URL("build-info.json", site);
    if (expectedCommit) infoUrl.searchParams.set("commit", expectedCommit);
    const info = await (await get(infoUrl)).json();
    assert.equal(info.base, site.pathname);
    if (expectedCommit)
      assert.equal(
        info.commit,
        expectedCommit,
        "Published version does not match the deployed commit",
      );
    const refs = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map((m) => m[1]);
    for (const ref of [
      ...refs,
      ...manifest.icons.map((i) => i.src),
      "sw.js",
      "fonts/golos-text-variable.ttf",
      "runtime/sql-wasm.wasm",
      "labs/system-design/workspace.zip",
    ]) {
      const url = new URL(ref, site);
      assert.equal(url.origin, site.origin);
      assert.ok(
        url.pathname.startsWith(site.pathname),
        `Resource escapes site: ${ref}`,
      );
      const response = await get(url);
      if (ref.endsWith(".wasm")) {
        const bytes = new Uint8Array(await response.arrayBuffer());
        assert.deepEqual(
          [...bytes.slice(0, 4)],
          [0, 97, 115, 109],
          "Published SQLite WASM missing",
        );
      }
      if (ref.endsWith(".zip")) {
        const bytes = new Uint8Array(await response.arrayBuffer());
        assert.deepEqual(
          [...bytes.slice(0, 2)],
          [80, 75],
          "Published lab ZIP missing",
        );
      }
    }
    console.log(
      `Published site passed: ${site.href}; HTML, JS, CSS, manifest, icons, font and service worker return HTTP 200.`,
    );
    process.exit(0);
  } catch (error) {
    last = error;
    if (attempt < 11) await new Promise((r) => setTimeout(r, 5000));
  }
}
throw last;
