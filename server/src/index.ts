import express from "express";

const app = express();
const port = Number(process.env.PORT ?? 3001);

app.disable("x-powered-by");
app.get("/api/health", (_request, response) => {
  response.status(200).json({ status: "ok" });
});

app.listen(port, "0.0.0.0", () => {
  console.log(`NammaFix API listening on 0.0.0.0:${port}`);
});
