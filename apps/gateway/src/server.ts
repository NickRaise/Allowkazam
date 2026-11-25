import { buildApp } from "./app.js";
import { config } from "./config.js";

const app = buildApp(config);

try {
  await app.listen({ port: config.PORT });
} catch (err) {
  app.log.error(err);
  process.exit(1);
}
