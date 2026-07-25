import {
  Inject,
  Injectable,
  OnModuleDestroy,
  OnModuleInit
} from "@nestjs/common";

import { VerificationsService } from "./verifications.service.js";
import { CorrectionsService } from "../corrections/corrections.service.js";
import { OperationalMetricsService } from "../operations/operational-metrics.service.js";

function intervalMilliseconds() {
  const value = Number(
    process.env.VERIFICATION_RETENTION_INTERVAL_MINUTES ?? "60"
  );
  const bounded =
    Number.isInteger(value) && value >= 5 && value <= 1440 ? value : 60;
  return bounded * 60 * 1000;
}

@Injectable()
export class VerificationRetentionScheduler
  implements OnModuleInit, OnModuleDestroy
{
  private timer: NodeJS.Timeout | undefined;

  constructor(
    @Inject(CorrectionsService)
    private readonly corrections: CorrectionsService,
    @Inject(OperationalMetricsService)
    private readonly metrics: OperationalMetricsService,
    @Inject(VerificationsService)
    private readonly verifications: VerificationsService
  ) {}

  onModuleInit() {
    this.timer = setInterval(() => {
      void Promise.all([
        this.verifications.runRetention(),
        this.corrections.runEvidenceRetention()
      ]).then(
        () => this.metrics.recordJob("private_evidence_retention", "succeeded"),
        () => this.metrics.recordJob("private_evidence_retention", "failed")
      );
    }, intervalMilliseconds());
    this.timer.unref();
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }
}
