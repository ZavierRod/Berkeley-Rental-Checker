import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Post
} from "@nestjs/common";
import { z } from "zod";

import { reviewReportInputSchema } from "@repo/types";

import { PublicReviewsService } from "./public-reviews.service.js";

const idSchema = z.string().uuid();
function id(value: string) {
  const parsed = idSchema.safeParse(value);
  if (!parsed.success) throw new BadRequestException("Invalid ID.");
  return parsed.data;
}

@Controller()
export class PublicReviewsController {
  constructor(
    @Inject(PublicReviewsService)
    private readonly reviews: PublicReviewsService
  ) {}

  @Get("properties/:propertyId/reviews")
  propertyReviews(@Param("propertyId") propertyId: string) {
    return this.reviews.forProperty(id(propertyId));
  }

  @Get("organizations/:organizationId/reviews")
  organizationReviews(@Param("organizationId") organizationId: string) {
    return this.reviews.forOrganization(id(organizationId));
  }

  @Get("organizations/:organizationId/ratings")
  ratings(@Param("organizationId") organizationId: string) {
    return this.reviews.ratings(id(organizationId));
  }

  @Post("reviews/:reviewId/reports")
  report(@Param("reviewId") reviewId: string, @Body() body: unknown) {
    const input = reviewReportInputSchema.safeParse(body);
    if (!input.success)
      throw new BadRequestException("Review report validation failed.");
    return this.reviews.report(id(reviewId), input.data);
  }
}
