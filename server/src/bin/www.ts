import { createApp } from "@/app";
import { env } from "@/env";
import { logger } from "@/logger";

const app = createApp();

app.listen(env.SERVER_PORT, env.HOST, () => {
  logger.info(`Server listening on ${env.HOST}:${env.SERVER_PORT}`);
});
