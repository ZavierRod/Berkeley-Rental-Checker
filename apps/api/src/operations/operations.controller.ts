import { Controller, Get, Inject, Post, UseGuards } from "@nestjs/common";

import { RequireRoles, SessionAuthGuard } from "../auth/auth.guard.js";
import { AlertDeliveryService } from "./alert-delivery.service.js";
import { OperationalMetricsService } from "./operational-metrics.service.js";

@Controller("internal/operations")
@UseGuards(SessionAuthGuard)
@RequireRoles("ADMINISTRATOR")
export class OperationsController {
  constructor(
    @Inject(AlertDeliveryService)
    private readonly alerts: AlertDeliveryService,
    @Inject(OperationalMetricsService)
    private readonly metrics: OperationalMetricsService
  ) {}

  @Get("metrics")
  snapshot() {
    return this.metrics.snapshotWithIngestion();
  }

  @Post("alerts/test")
  testAlert() {
    return this.alerts.sendDeliveryTest();
  }
}
