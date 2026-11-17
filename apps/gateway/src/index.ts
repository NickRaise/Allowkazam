import Fastify from "fastify";
import { config } from "./config.js";

const fastify = Fastify({
  logger: { level: config.LOG_LEVEL },
});

fastify.get("/", (req, res) => {
  res.send({ hello: "world mate" });
});

try {
  await fastify.listen({ port: config.PORT });
} catch (err) {
  fastify.log.error(err);
  process.exit(1);
}
