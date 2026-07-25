import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards
} from "@nestjs/common";
import { z } from "zod";

import {
  tenantResourceInputSchema,
  tourChecklistItemUpdateSchema
} from "@repo/types";

import {
  type AuthenticatedRequest,
  RequireRoles,
  SessionAuthGuard
} from "../auth/auth.guard.js";
import { GuidanceService } from "./guidance.service.js";

const idSchema = z.string().uuid();
function id(value: string) {
  const parsed = idSchema.safeParse(value);
  if (!parsed.success) throw new BadRequestException("Invalid ID.");
  return parsed.data;
}
function optionalId(value: string | undefined) {
  return value === undefined || value === "" ? null : id(value);
}
function parse<T>(
  schema: {
    safeParse(value: unknown): { success: true; data: T } | { success: false };
  },
  body: unknown
) {
  const parsed = schema.safeParse(body);
  if (!parsed.success)
    throw new BadRequestException({
      error: {
        code: "VALIDATION_ERROR",
        message: "Guidance validation failed."
      }
    });
  return parsed.data;
}

@Controller()
export class GuidanceController {
  constructor(
    @Inject(GuidanceService)
    private readonly guidance: GuidanceService
  ) {}

  @Get("properties/:propertyId/questions")
  questions(
    @Param("propertyId") propertyId: string,
    @Query("unitId") unitId: string | undefined
  ) {
    return this.guidance.questions(id(propertyId), optionalId(unitId));
  }

  @Get("resources")
  resources() {
    return this.guidance.resources();
  }

  @Get("admin/resources")
  @RequireRoles("ADMINISTRATOR")
  @UseGuards(SessionAuthGuard)
  allResources() {
    return this.guidance.allResources();
  }

  @Post("admin/resources")
  @RequireRoles("ADMINISTRATOR")
  @UseGuards(SessionAuthGuard)
  createResource(@Body() body: unknown) {
    return this.guidance.upsertResource(
      null,
      parse(tenantResourceInputSchema, body)
    );
  }

  @Patch("admin/resources/:resourceId")
  @RequireRoles("ADMINISTRATOR")
  @UseGuards(SessionAuthGuard)
  updateResource(
    @Param("resourceId") resourceId: string,
    @Body() body: unknown
  ) {
    return this.guidance.upsertResource(
      id(resourceId),
      parse(tenantResourceInputSchema, body)
    );
  }

  @Get("properties/:propertyId/tour-checklist")
  @UseGuards(SessionAuthGuard)
  checklist(
    @Req() request: AuthenticatedRequest,
    @Param("propertyId") propertyId: string,
    @Query("unitId") unitId: string | undefined
  ) {
    return this.guidance.checklist(
      request.auth.user.id,
      id(propertyId),
      optionalId(unitId)
    );
  }

  @Patch("tour-checklists/:checklistId/items/:itemKey")
  @UseGuards(SessionAuthGuard)
  updateItem(
    @Req() request: AuthenticatedRequest,
    @Param("checklistId") checklistId: string,
    @Param("itemKey") itemKey: string,
    @Body() body: unknown
  ) {
    const parsedKey = z
      .string()
      .regex(/^[A-Z][A-Z0-9_]{1,79}$/)
      .safeParse(itemKey);
    if (!parsedKey.success) throw new BadRequestException("Invalid item key.");
    return this.guidance.updateChecklistItem(
      request.auth.user.id,
      id(checklistId),
      parsedKey.data,
      parse(tourChecklistItemUpdateSchema, body)
    );
  }
}
