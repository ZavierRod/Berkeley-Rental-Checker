import { Injectable } from "@nestjs/common";

import { prisma } from "@repo/db";
import {
  researchRequestResponseSchema,
  type ResearchRequestResponse
} from "@repo/types";

@Injectable()
export class ResearchRequestsService {
  async submit(input: {
    displayAddress: string;
    normalizedAddress: string;
  }): Promise<ResearchRequestResponse> {
    const request = await prisma.researchRequest.upsert({
      create: {
        displayAddress: input.displayAddress,
        normalizedAddress: input.normalizedAddress
      },
      update: {
        displayAddress: input.displayAddress,
        lastRequestedAt: new Date(),
        requestCount: {
          increment: 1
        },
        status: "QUEUED"
      },
      where: {
        normalizedAddress: input.normalizedAddress
      }
    });
    const created = request.requestCount === 1;

    return researchRequestResponseSchema.parse({
      data: {
        created,
        displayAddress: request.displayAddress,
        id: request.id,
        normalizedAddress: request.normalizedAddress,
        requestCount: request.requestCount,
        status: request.status
      },
      message: created
        ? "Your anonymous research request was added to the queue."
        : "This address was already queued, so your request was consolidated with it."
    });
  }
}
