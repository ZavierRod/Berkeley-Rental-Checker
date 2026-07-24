import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  Inject,
  NotFoundException,
  Param,
  Patch,
  Post,
  UnauthorizedException
} from "@nestjs/common";

import {
  organizationRelationshipCreateSchema,
  propertyRelationshipCreateSchema,
  relationshipReviewInputSchema
} from "@repo/types";

import { AdminAuthenticator } from "./admin-authenticator.js";
import { RelationshipsService } from "./relationships.service.js";

const idPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
interface ParseSchema<T> {
  safeParse(
    value: unknown
  ):
    | { data: T; success: true }
    | { error: { issues: Array<{ message: string }> }; success: false };
}

const idSchema: ParseSchema<string> = {
  safeParse(value: unknown) {
    return typeof value === "string" && idPattern.test(value)
      ? { data: value, success: true }
      : {
          error: { issues: [{ message: "ID must be a valid UUID." }] },
          success: false
        };
  }
};

@Controller("internal/admin/relationships")
export class RelationshipsController {
  constructor(
    @Inject(AdminAuthenticator)
    private readonly authenticator: AdminAuthenticator,
    @Inject(RelationshipsService)
    private readonly relationships: RelationshipsService
  ) {}

  private authorize(token: string | undefined) {
    if (!this.authenticator.isAuthorized(token)) {
      throw new UnauthorizedException({
        error: {
          code: "ADMIN_AUTH_REQUIRED",
          message: "A valid internal admin review token is required."
        }
      });
    }
  }

  private parse<T>(schema: ParseSchema<T>, value: unknown): T {
    const parsed = schema.safeParse(value);
    if (!parsed.success) {
      throw new BadRequestException({
        error: {
          code: "VALIDATION_ERROR",
          issues: parsed.error.issues.map((issue) => issue.message),
          message: "Relationship validation failed."
        }
      });
    }
    return parsed.data;
  }

  @Get()
  queue(@Headers("x-admin-token") token: string | undefined) {
    this.authorize(token);
    return this.relationships.queue();
  }

  @Post("properties")
  createProperty(
    @Headers("x-admin-token") token: string | undefined,
    @Body() body: unknown
  ) {
    this.authorize(token);
    return this.relationships.createProperty(
      this.parse(propertyRelationshipCreateSchema, body)
    );
  }

  @Post("organizations")
  createOrganization(
    @Headers("x-admin-token") token: string | undefined,
    @Body() body: unknown
  ) {
    this.authorize(token);
    return this.relationships.createOrganization(
      this.parse(organizationRelationshipCreateSchema, body)
    );
  }

  @Patch("properties/:id")
  async reviewProperty(
    @Headers("x-admin-token") token: string | undefined,
    @Param("id") id: string,
    @Body() body: unknown
  ) {
    this.authorize(token);
    const parsedId = this.parse(idSchema, id);
    const result = await this.relationships.reviewProperty(
      parsedId,
      this.parse(relationshipReviewInputSchema, body)
    );
    if (result === null) {
      throw new NotFoundException({
        error: {
          code: "RELATIONSHIP_NOT_FOUND",
          message: "No fictional property relationship was found."
        }
      });
    }
    return result;
  }

  @Patch("organizations/:id")
  async reviewOrganization(
    @Headers("x-admin-token") token: string | undefined,
    @Param("id") id: string,
    @Body() body: unknown
  ) {
    this.authorize(token);
    const parsedId = this.parse(idSchema, id);
    const result = await this.relationships.reviewOrganization(
      parsedId,
      this.parse(relationshipReviewInputSchema, body)
    );
    if (result === null) {
      throw new NotFoundException({
        error: {
          code: "RELATIONSHIP_NOT_FOUND",
          message: "No fictional organization relationship was found."
        }
      });
    }
    return result;
  }
}
