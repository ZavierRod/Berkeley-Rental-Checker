import {
  BadRequestException,
  Controller,
  Get,
  Inject,
  Param,
  Query
} from "@nestjs/common";
import { z } from "zod";

import { EvidenceSummaryService } from "./evidence-summary.service.js";

const idSchema = z.string().uuid();
function id(value: string) {
  const parsed = idSchema.safeParse(value);
  if (!parsed.success) throw new BadRequestException("Invalid ID.");
  return parsed.data;
}
function optionalId(value: string | undefined) {
  return value === undefined || value === "" ? null : id(value);
}

@Controller("properties/:propertyId/evidence-summary")
export class EvidenceSummaryController {
  constructor(
    @Inject(EvidenceSummaryService)
    private readonly summaries: EvidenceSummaryService
  ) {}

  @Get()
  current(
    @Param("propertyId") propertyId: string,
    @Query("unitId") unitId: string | undefined
  ) {
    return this.summaries.current(id(propertyId), optionalId(unitId));
  }

  @Get("history")
  history(
    @Param("propertyId") propertyId: string,
    @Query("unitId") unitId: string | undefined
  ) {
    return this.summaries.history(id(propertyId), optionalId(unitId));
  }
}
