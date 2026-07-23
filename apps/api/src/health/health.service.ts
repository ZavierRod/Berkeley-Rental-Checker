import { Injectable } from "@nestjs/common";

import { checkDatabaseConnection } from "@repo/db";
import type { ApiHealth, DatabaseHealth } from "@repo/types";

@Injectable()
export class HealthService {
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
}
