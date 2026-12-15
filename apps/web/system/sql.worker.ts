import initSqlJs, { type Database } from "sql.js";
let db: Database;
const ready = initSqlJs({
  locateFile: () => `${import.meta.env.BASE_URL}runtime/sql-wasm.wasm`,
}).then((SQL) => {
  db = new SQL.Database();
  db.run(
    "CREATE TABLE offers(id INTEGER PRIMARY KEY, source TEXT NOT NULL, product TEXT NOT NULL, price INTEGER NOT NULL CHECK(price>=0)); INSERT INTO offers VALUES(1,'alpha','phone',1200),(2,'beta','phone',1100),(3,'alpha','laptop',5000),(4,'beta','laptop',4800),(5,'alpha','cable',100);",
  );
});
self.onmessage = async (e: MessageEvent<string>) => {
  try {
    await ready;
    const result = db.exec(e.data);
    self.postMessage({ result });
  } catch (error) {
    self.postMessage({
      error: error instanceof Error ? error.message : String(error),
    });
  }
};
