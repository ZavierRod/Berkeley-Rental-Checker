import {
  BadRequestException,
  Body,
  Controller,
  HttpException,
  HttpStatus,
  Inject,
  Ip,
  Post
} from "@nestjs/common";

import { researchRequestInputSchema } from "@repo/types";

import { ResearchRequestRateLimiter } from "./research-request-rate-limiter.js";
import { ResearchRequestsService } from "./research-requests.service.js";

@Controller("research-requests")
export class ResearchRequestsController {
  constructor(
    @Inject(ResearchRequestsService)
    private readonly researchRequestsService: ResearchRequestsService,
    @Inject(ResearchRequestRateLimiter)
    private readonly rateLimiter: ResearchRequestRateLimiter
  ) {}

  @Post()
  async create(@Body() rawBody: unknown, @Ip() clientIp: string | undefined) {
    const parsed = researchRequestInputSchema.safeParse(rawBody);

    if (!parsed.success) {
      throw new BadRequestException({
        error: {
          code: "VALIDATION_ERROR",
          issues: parsed.error.issues.map((issue) => issue.message),
          message: "Research request validation failed."
        }
      });
    }

    const rateLimit = this.rateLimiter.consume(clientIp ?? "unknown-client");

    if (!rateLimit.allowed) {
      throw new HttpException(
        {
          error: {
            code: "RATE_LIMITED",
            message: "Too many research requests. Please try again later.",
            retryAfterSeconds: rateLimit.retryAfterSeconds
          }
        },
        HttpStatus.TOO_MANY_REQUESTS
      );
    }

    return this.researchRequestsService.submit(parsed.data);
  }
}
