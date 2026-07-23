import { Controller, Get } from "@nestjs/common";

import type { ApiHealth, DatabaseHealth } from "@repo/types";

import { HealthService } from "./health.service.js";

@Controller("health")
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  getApiHealth(): ApiHealth {
    return this.healthService.getApiHealth();
  }

  @Get("database")
  getDatabaseHealth(): Promise<DatabaseHealth> {
    return this.healthService.getDatabaseHealth();
  }
}
