import {
  Inject,
  Injectable,
  OnModuleDestroy,
  OnModuleInit
} from "@nestjs/common";

import { VerificationsService } from "./verifications.service.js";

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
    @Inject(VerificationsService)
    private readonly verifications: VerificationsService
  ) {}

  onModuleInit() {
    this.timer = setInterval(() => {
      void this.verifications.runRetention().catch(() => undefined);
    }, intervalMilliseconds());
    this.timer.unref();
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }
}
