import { Controller, Get } from "@nestjs/common";

interface HealthResponse {
  readonly status: "ok";
  readonly service: "agent-gateway";
  readonly timestamp: string;
}

@Controller("health")
export class HealthController {
  @Get()
  getHealth(): HealthResponse {
    return {
      status: "ok",
      service: "agent-gateway",
      timestamp: new Date().toISOString()
    };
  }
}
