import { app } from "./app.js";
import { closeDatabasePool } from "./db.js";

const port = Number(process.env.PORT ?? 3001);

const server = app.listen(port, "0.0.0.0", () => {
  console.log(`NammaFix API listening on 0.0.0.0:${port}`);
});

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    server.close(() => {
      void closeDatabasePool().finally(() => process.exit(0));
    });
  });
}
