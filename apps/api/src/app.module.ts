import { Module } from "@nestjs/common";

import { HealthController } from "./health/health.controller.js";
import { HealthService } from "./health/health.service.js";
import { IngestionController } from "./ingestion/ingestion.controller.js";
import { IngestionJobAuthenticator } from "./ingestion/ingestion-job-authenticator.js";
import { IngestionService } from "./ingestion/ingestion.service.js";
import { PropertiesController } from "./properties/properties.controller.js";
import { PropertiesService } from "./properties/properties.service.js";
import { ResearchRequestRateLimiter } from "./research-requests/research-request-rate-limiter.js";
import { ResearchRequestsController } from "./research-requests/research-requests.controller.js";
import { ResearchRequestsService } from "./research-requests/research-requests.service.js";

@Module({
  controllers: [
    HealthController,
    IngestionController,
    PropertiesController,
    ResearchRequestsController
  ],
  providers: [
    HealthService,
    IngestionJobAuthenticator,
    IngestionService,
    PropertiesService,
    ResearchRequestRateLimiter,
    ResearchRequestsService
  ]
})
export class AppModule {}
