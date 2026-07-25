import { Inject, Injectable } from "@nestjs/common";

import { checkDatabaseConnection } from "@repo/db";
import type { ApiHealth, DatabaseHealth } from "@repo/types";

import { PrivateObjectStorage } from "../verifications/private-object-storage.js";

function healthyWithin(operation: Promise<unknown>, milliseconds = 2_000) {
  return new Promise<boolean>((resolve) => {
    const timer = setTimeout(() => resolve(false), milliseconds);
    timer.unref();
    void operation.then(
      () => {
        clearTimeout(timer);
        resolve(true);
      },
      () => {
        clearTimeout(timer);
        resolve(false);
      }
    );
  });
}

@Injectable()
export class HealthService {
  constructor(
    @Inject(PrivateObjectStorage)
    private readonly storage: PrivateObjectStorage
  ) {}

  getApiHealth(): ApiHealth {
    return {
      service: "api",
      status: "ok"
    };
  }

  async getDatabaseHealth(): Promise<DatabaseHealth> {
    await checkDatabaseConnection();

    return {
      connected: true,
      service: "database",
      status: "ok"
    };
  }

  async getReadiness() {
    const [database, privateStorage] = await Promise.all([
      healthyWithin(checkDatabaseConnection()),
      healthyWithin(
        this.storage.healthCheck().then((healthy) => {
          if (!healthy) throw new Error("Private storage self-test failed.");
        })
      )
    ]);
    return {
      checks: {
        database: database ? "ok" : "unavailable",
        privateStorage: privateStorage ? "ok" : "unavailable"
      },
      service: "api" as const,
      status:
        database && privateStorage
          ? ("ready" as const)
          : ("unavailable" as const)
    };
  }
}
