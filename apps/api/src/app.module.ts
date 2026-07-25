import { MiddlewareConsumer, Module, type NestModule } from "@nestjs/common";

import {
  AccountController,
  ModerationFoundationController,
  UserAdministrationController
} from "./auth/account.controller.js";
import { AccountService } from "./auth/account.service.js";
import { AuthController } from "./auth/auth.controller.js";
import { SessionAuthGuard } from "./auth/auth.guard.js";
import { AuthenticationProvider } from "./auth/authentication-provider.js";
import { LocalAuthenticationProvider } from "./auth/local-authentication-provider.js";
import { SessionService } from "./auth/session.service.js";
import { CorrectionsController } from "./corrections/corrections.controller.js";
import { CorrectionsService } from "./corrections/corrections.service.js";
import { OwnerResponsesService } from "./corrections/owner-responses.service.js";
import { EvidenceSummaryController } from "./decision-support/evidence-summary.controller.js";
import { EvidenceSummaryService } from "./decision-support/evidence-summary.service.js";
import { SavesSharesController } from "./decision-support/saves-shares.controller.js";
import { SavesSharesService } from "./decision-support/saves-shares.service.js";
import { HealthController } from "./health/health.controller.js";
import { HealthService } from "./health/health.service.js";
import { GuidanceController } from "./guidance/guidance.controller.js";
import { GuidanceService } from "./guidance/guidance.service.js";
import { IngestionController } from "./ingestion/ingestion.controller.js";
import { IngestionJobAuthenticator } from "./ingestion/ingestion-job-authenticator.js";
import { IngestionService } from "./ingestion/ingestion.service.js";
import { ModerationController } from "./moderation/moderation.controller.js";
import { ModerationService } from "./moderation/moderation.service.js";
import { OrganizationsController } from "./organizations/organizations.controller.js";
import { OrganizationsService } from "./organizations/organizations.service.js";
import { AlertDeliveryService } from "./operations/alert-delivery.service.js";
import { OperationalMetricsService } from "./operations/operational-metrics.service.js";
import { OperationsController } from "./operations/operations.controller.js";
import { PlatformSecurityMiddleware } from "./operations/platform-security.middleware.js";
import { PropertiesController } from "./properties/properties.controller.js";
import { PropertiesService } from "./properties/properties.service.js";
import { PublicReviewsController } from "./public-reviews/public-reviews.controller.js";
import { PublicReviewsService } from "./public-reviews/public-reviews.service.js";
import { ResearchRequestRateLimiter } from "./research-requests/research-request-rate-limiter.js";
import { ResearchRequestsController } from "./research-requests/research-requests.controller.js";
import { ResearchRequestsService } from "./research-requests/research-requests.service.js";
import { ReviewsController } from "./reviews/reviews.controller.js";
import { ReviewsService } from "./reviews/reviews.service.js";
import { AdminAuthenticator } from "./relationships/admin-authenticator.js";
import { RelationshipsController } from "./relationships/relationships.controller.js";
import { RelationshipsService } from "./relationships/relationships.service.js";
import {
  configuredPrivateObjectStorage,
  PrivateObjectStorage
} from "./verifications/private-object-storage.js";
import { VerificationsController } from "./verifications/verifications.controller.js";
import { VerificationRetentionScheduler } from "./verifications/verification-retention.scheduler.js";
import { VerificationsService } from "./verifications/verifications.service.js";

@Module({
  controllers: [
    AccountController,
    AuthController,
    CorrectionsController,
    EvidenceSummaryController,
    GuidanceController,
    HealthController,
    IngestionController,
    ModerationController,
    OrganizationsController,
    OperationsController,
    PropertiesController,
    PublicReviewsController,
    ResearchRequestsController,
    SavesSharesController,
    ReviewsController,
    RelationshipsController,
    VerificationsController,
    ModerationFoundationController,
    UserAdministrationController
  ],
  providers: [
    HealthService,
    CorrectionsService,
    EvidenceSummaryService,
    GuidanceService,
    OwnerResponsesService,
    IngestionJobAuthenticator,
    IngestionService,
    ModerationService,
    OrganizationsService,
    AlertDeliveryService,
    OperationalMetricsService,
    PlatformSecurityMiddleware,
    AdminAuthenticator,
    PropertiesService,
    PublicReviewsService,
    ResearchRequestRateLimiter,
    ResearchRequestsService,
    ReviewsService,
    SavesSharesService,
    RelationshipsService,
    VerificationsService,
    VerificationRetentionScheduler,
    AccountService,
    SessionAuthGuard,
    SessionService,
    {
      provide: AuthenticationProvider,
      useClass: LocalAuthenticationProvider
    },
    {
      provide: PrivateObjectStorage,
      useFactory: configuredPrivateObjectStorage
    }
  ]
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(PlatformSecurityMiddleware).forRoutes("*");
  }
}
