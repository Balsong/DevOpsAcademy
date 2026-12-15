import { copyFileSync, mkdirSync } from "node:fs";
mkdirSync("public/runtime", { recursive: true });
copyFileSync(
  "node_modules/sql.js/dist/sql-wasm.wasm",
  "public/runtime/sql-wasm.wasm",
);
copyFileSync(
  "node_modules/sql.js/LICENSE",
  "public/runtime/sql.js-LICENSE.txt",
);
