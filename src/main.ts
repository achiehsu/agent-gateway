import { FastifyAdapter, NestFastifyApplication } from "@nestjs/platform-fastify";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";
import { readAppConfig } from "./config/app.config";

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter()
  );
  const config = readAppConfig();

  app.enableShutdownHooks();
  app.setGlobalPrefix("api");

  await app.listen(config.port, "0.0.0.0");
}

void bootstrap();