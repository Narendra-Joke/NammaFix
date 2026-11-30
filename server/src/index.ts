import { app } from "./app.js";
import { closeDatabasePool } from "./db.js";
import { runMigrations } from "./db/migrate.js";

const port = Number(process.env.PORT ?? 3001);

const server = await (async () => {
  try {
    await runMigrations();
  } catch {
    console.error("NammaFix could not complete database setup; the API was not started.");
    await closeDatabasePool();
    process.exit(1);
  }
  return app.listen(port, "0.0.0.0", () => {
    console.log(`NammaFix API listening on 0.0.0.0:${port}`);
  });
})();

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    server.close(() => {
      void closeDatabasePool().finally(() => process.exit(0));
    });
  });
}
