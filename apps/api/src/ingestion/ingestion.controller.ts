import {
  BadRequestException,
  Body,
  Controller,
  Headers,
  Inject,
  Post,
  UnauthorizedException
} from "@nestjs/common";

import { fictionalIngestionBatchSchema } from "@repo/types";

import { IngestionJobAuthenticator } from "./ingestion-job-authenticator.js";
import { IngestionService } from "./ingestion.service.js";

@Controller("internal/ingestion")
export class IngestionController {
  constructor(
    @Inject(IngestionJobAuthenticator)
    private readonly authenticator: IngestionJobAuthenticator,
    @Inject(IngestionService)
    private readonly ingestionService: IngestionService
  ) {}

  @Post("fictional")
  async ingestFictionalFixture(
    @Headers("x-ingestion-token") token: string | undefined,
    @Body() rawBody: unknown
  ) {
    if (!this.authenticator.isAuthorized(token)) {
      throw new UnauthorizedException({
        error: {
          code: "INGESTION_AUTH_REQUIRED",
          message: "A valid internal ingestion token is required."
        }
      });
    }

    const parsed = fictionalIngestionBatchSchema.safeParse(rawBody);

    if (!parsed.success) {
      throw new BadRequestException({
        error: {
          code: "VALIDATION_ERROR",
          issues: parsed.error.issues.map((issue) => issue.message),
          message: "Only a valid versioned fictional fixture batch is accepted."
        }
      });
    }

    return this.ingestionService.ingest(parsed.data);
  }
}
