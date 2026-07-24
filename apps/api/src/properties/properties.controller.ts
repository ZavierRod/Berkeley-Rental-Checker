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

import { demoDataNotice, propertySearchQuerySchema } from "@repo/types";

import { PropertiesService } from "./properties.service.js";

const propertyIdSchema = z.string().uuid();

function validationError(message: string, issues: string[]) {
  return {
    demoData: true,
    demoNotice: demoDataNotice,
    error: {
      code: "VALIDATION_ERROR",
      issues,
      message
    }
  };
}

@Controller("properties")
export class PropertiesController {
  constructor(
    @Inject(PropertiesService)
    private readonly propertiesService: PropertiesService
  ) {}

  @Get("search")
  async search(@Query() rawQuery: Record<string, unknown>) {
    const parsed = propertySearchQuerySchema.safeParse(rawQuery);

    if (!parsed.success) {
      throw new BadRequestException(
        validationError(
          "Search query validation failed.",
          parsed.error.issues.map((issue) => issue.message)
        )
      );
    }

    return this.propertiesService.search(parsed.data.q, parsed.data.limit);
  }

  @Get(":propertyId")
  async getProperty(@Param("propertyId") propertyId: string) {
    const parsedId = propertyIdSchema.safeParse(propertyId);

    if (!parsedId.success) {
      throw new BadRequestException(
        validationError("Property ID must be a valid UUID.", [
          "Invalid property ID."
        ])
      );
    }

    const property = await this.propertiesService.findPublicProperty(
      parsedId.data
    );

    if (property === null) {
      throw new NotFoundException({
        demoData: true,
        demoNotice: demoDataNotice,
        error: {
          code: "PROPERTY_NOT_FOUND",
          message: "No fictional demo property was found for this ID."
        }
      });
    }

    return property;
  }

  @Get(":propertyId/official-records")
  async getOfficialRecords(@Param("propertyId") propertyId: string) {
    const parsedId = propertyIdSchema.safeParse(propertyId);
    if (!parsedId.success) {
      throw new BadRequestException(
        validationError("Property ID must be a valid UUID.", [
          "Invalid property ID."
        ])
      );
    }
    const records = await this.propertiesService.findOfficialRecords(
      parsedId.data
    );
    if (records === null) {
      throw new NotFoundException({
        demoData: true,
        demoNotice: demoDataNotice,
        error: {
          code: "PROPERTY_NOT_FOUND",
          message: "No fictional demo property was found for this ID."
        }
      });
    }
    return records;
  }

  @Get(":propertyId/source-coverage")
  async getSourceCoverage(@Param("propertyId") propertyId: string) {
    const parsedId = propertyIdSchema.safeParse(propertyId);
    if (!parsedId.success) {
      throw new BadRequestException(
        validationError("Property ID must be a valid UUID.", [
          "Invalid property ID."
        ])
      );
    }
    const coverage = await this.propertiesService.findSourceCoverage(
      parsedId.data
    );
    if (coverage === null) {
      throw new NotFoundException({
        demoData: true,
        demoNotice: demoDataNotice,
        error: {
          code: "PROPERTY_NOT_FOUND",
          message: "No fictional demo property was found for this ID."
        }
      });
    }
    return coverage;
  }

  @Get(":propertyId/relationships")
  async getRelationships(@Param("propertyId") propertyId: string) {
    const parsedId = propertyIdSchema.safeParse(propertyId);
    if (!parsedId.success) {
      throw new BadRequestException(
        validationError("Property ID must be a valid UUID.", [
          "Invalid property ID."
        ])
      );
    }
    const graph = await this.propertiesService.findRelationshipGraph(
      parsedId.data
    );
    if (graph === null) {
      throw new NotFoundException({
        demoData: true,
        demoNotice: demoDataNotice,
        error: {
          code: "PROPERTY_NOT_FOUND",
          message: "No fictional demo property was found for this ID."
        }
      });
    }
    return graph;
  }

  @Get(":propertyId/units/:unitId/rent-record")
  async getRentRecord(
    @Param("propertyId") propertyId: string,
    @Param("unitId") unitId: string
  ) {
    const parsedPropertyId = propertyIdSchema.safeParse(propertyId);
    const parsedUnitId = propertyIdSchema.safeParse(unitId);
    if (!parsedPropertyId.success || !parsedUnitId.success) {
      throw new BadRequestException(
        validationError("Property and unit IDs must be valid UUIDs.", [
          "Invalid property or unit ID."
        ])
      );
    }
    const record = await this.propertiesService.findRentRecord(
      parsedPropertyId.data,
      parsedUnitId.data
    );
    if (record === null) {
      throw new NotFoundException({
        demoData: true,
        demoNotice: demoDataNotice,
        error: {
          code: "PROPERTY_NOT_FOUND",
          message: "No fictional demo property was found for this ID."
        }
      });
    }
    if (record === undefined) {
      throw new NotFoundException({
        demoData: true,
        demoNotice: demoDataNotice,
        error: {
          code: "UNIT_NOT_FOUND",
          message: "The requested unit does not belong to this property."
        }
      });
    }
    return record;
  }
}
