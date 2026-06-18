export interface AppConfig {
  readonly nodeEnv: string;
  readonly port: number;
}

export function readAppConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsedPort = Number.parseInt(env.PORT ?? "3000", 10);

  return {
    nodeEnv: env.NODE_ENV ?? "development",
    port: Number.isFinite(parsedPort) ? parsedPort : 3000
  };
}
