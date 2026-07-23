import { describe, expect, it, vi } from "vitest";

vi.mock("@prisma/client", () => ({
  PrismaClient: class {
    $queryRaw = vi.fn().mockResolvedValue([{ "?column?": 1 }]);
  }
}));

describe("database health check", () => {
  it("returns true after the database responds", async () => {
    const { checkDatabaseConnection } = await import("./index.js");

    await expect(checkDatabaseConnection()).resolves.toBe(true);
  });
});
