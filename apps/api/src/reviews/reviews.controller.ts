import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  Req,
  UseGuards
} from "@nestjs/common";
import { z } from "zod";

import {
  reviewCreateInputSchema,
  reviewSaveInputSchema,
  reviewSubmitInputSchema
} from "@repo/types";

import {
  type AuthenticatedRequest,
  SessionAuthGuard
} from "../auth/auth.guard.js";
import { ReviewsService } from "./reviews.service.js";

const idSchema = z.string().uuid();

function invalid(issues: string[]) {
  return new BadRequestException({
    error: {
      code: "VALIDATION_ERROR",
      issues,
      message: "Private experience input validation failed."
    }
  });
}

function parseId(value: string) {
  const parsed = idSchema.safeParse(value);
  if (!parsed.success) throw invalid(["Review ID must be a valid UUID."]);
  return parsed.data;
}

@Controller("reviews")
@UseGuards(SessionAuthGuard)
export class ReviewsController {
  constructor(
    @Inject(ReviewsService) private readonly reviews: ReviewsService
  ) {}

  @Post()
  create(@Req() request: AuthenticatedRequest, @Body() body: unknown) {
    const input = reviewCreateInputSchema.safeParse(body);
    if (!input.success) {
      throw invalid(input.error.issues.map((issue) => issue.message));
    }
    return this.reviews.create(request.auth.user.id, input.data);
  }

  @Get()
  list(@Req() request: AuthenticatedRequest) {
    return this.reviews.list(request.auth.user.id);
  }

  @Get(":reviewId")
  find(
    @Req() request: AuthenticatedRequest,
    @Param("reviewId") reviewId: string
  ) {
    return this.reviews.find(request.auth.user.id, parseId(reviewId));
  }

  @Patch(":reviewId")
  save(
    @Req() request: AuthenticatedRequest,
    @Param("reviewId") reviewId: string,
    @Body() body: unknown
  ) {
    const input = reviewSaveInputSchema.safeParse(body);
    if (!input.success) {
      throw invalid(input.error.issues.map((issue) => issue.message));
    }
    return this.reviews.save(
      request.auth.user.id,
      parseId(reviewId),
      input.data
    );
  }

  @Post(":reviewId/submit")
  submit(
    @Req() request: AuthenticatedRequest,
    @Param("reviewId") reviewId: string,
    @Body() body: unknown
  ) {
    const input = reviewSubmitInputSchema.safeParse(body);
    if (!input.success) {
      throw invalid(input.error.issues.map((issue) => issue.message));
    }
    return this.reviews.submit(
      request.auth.user.id,
      parseId(reviewId),
      input.data.revision
    );
  }
}
