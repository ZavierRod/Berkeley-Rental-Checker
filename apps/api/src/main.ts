import { NestFactory } from "@nestjs/core";

import { getApiEnv } from "@repo/config";

import { AppModule } from "./app.module.js";

async function bootstrap() {
  const env = getApiEnv(process.env);
  const app = await NestFactory.create(AppModule);

  app.setGlobalPrefix("api");
  app.enableCors({
    credentials: true,
    origin: env.WEB_ORIGIN
  });

  await app.listen(env.API_PORT);
}

void bootstrap();
