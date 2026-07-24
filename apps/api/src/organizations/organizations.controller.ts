import {
  BadRequestException,
  Controller,
  Get,
  Inject,
  NotFoundException,
  Param,
  Query
} from "@nestjs/common";
import { z } from "zod";

import { organizationSearchQuerySchema } from "@repo/types";

import { OrganizationsService } from "./organizations.service.js";

const organizationIdSchema = z.string().uuid();

@Controller("organizations")
export class OrganizationsController {
  constructor(
    @Inject(OrganizationsService)
    private readonly organizations: OrganizationsService
  ) {}

  @Get("search")
  async search(@Query() query: Record<string, unknown>) {
    const parsed = organizationSearchQuerySchema.safeParse(query);
    if (!parsed.success) {
      throw new BadRequestException({
        error: {
          code: "VALIDATION_ERROR",
          issues: parsed.error.issues.map((issue) => issue.message),
          message: "Organization search validation failed."
        }
      });
    }
    return this.organizations.search(parsed.data.q, parsed.data.limit);
  }

  @Get(":organizationId")
  async profile(@Param("organizationId") organizationId: string) {
    const parsed = organizationIdSchema.safeParse(organizationId);
    if (!parsed.success) {
      throw new BadRequestException({
        error: {
          code: "VALIDATION_ERROR",
          issues: ["Organization ID must be a valid UUID."],
          message: "Organization profile validation failed."
        }
      });
    }
    const profile = await this.organizations.findProfile(parsed.data);
    if (profile === null) {
      throw new NotFoundException({
        error: {
          code: "ORGANIZATION_NOT_FOUND",
          message: "No fictional organization was found for this ID."
        }
      });
    }
    return profile;
  }
}
