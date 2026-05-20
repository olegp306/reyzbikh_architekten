import { createApp } from "./app";

const port = Number(process.env.API_PORT ?? 4100);
const app = createApp();

app.listen(port, () => {
  console.log(`Reyzbikh CRM API listening on http://localhost:${port}`);
});
