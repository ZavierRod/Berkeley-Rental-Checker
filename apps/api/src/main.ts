import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";

import { getApiEnv } from "@repo/config";

import { AppModule } from "./app.module.js";

async function bootstrap() {
  const env = getApiEnv(process.env);
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bodyParser: false
  });

  app.setGlobalPrefix("api");
  app.set("trust proxy", env.TRUST_PROXY_HOPS);
  app.useBodyParser("json", { limit: env.API_JSON_BODY_LIMIT_BYTES });
  app.enableCors({
    credentials: true,
    origin: env.WEB_ORIGIN
  });
  app.enableShutdownHooks();

  await app.listen(env.API_PORT);
}

void bootstrap();
