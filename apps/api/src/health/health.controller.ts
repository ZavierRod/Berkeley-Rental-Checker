import {
  Controller,
  Get,
  Inject,
  ServiceUnavailableException
} from "@nestjs/common";

import type { ApiHealth, DatabaseHealth } from "@repo/types";

import { HealthService } from "./health.service.js";

@Controller("health")
export class HealthController {
  constructor(
    @Inject(HealthService)
    private readonly healthService: HealthService
  ) {}

  @Get()
  getApiHealth(): ApiHealth {
    return this.healthService.getApiHealth();
  }

  @Get("live")
  getLiveness(): ApiHealth {
    return this.healthService.getApiHealth();
  }

  @Get("ready")
  async getReadiness() {
    const readiness = await this.healthService.getReadiness();
    if (readiness.status !== "ready") {
      throw new ServiceUnavailableException(readiness);
    }
    return readiness;
  }

  @Get("database")
  getDatabaseHealth(): Promise<DatabaseHealth> {
    return this.healthService.getDatabaseHealth();
  }
}
