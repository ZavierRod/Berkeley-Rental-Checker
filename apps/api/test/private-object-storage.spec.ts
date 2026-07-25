import { createHash, randomBytes } from "node:crypto";
import {
  mkdtemp,
  readFile,
  readdir,
  rm,
  stat,
  writeFile
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import {
  configuredPrivateObjectStorage,
  EncryptedFilesystemPrivateObjectStorage
} from "../src/verifications/private-object-storage.js";
import { PrivateDeletionJournal } from "../src/verifications/private-deletion-journal.js";

const directories: string[] = [];

async function temporaryDirectory() {
  const directory = await mkdtemp(join(tmpdir(), "brc-private-storage-"));
  directories.push(directory);
  return directory;
}

afterEach(async () => {
  await Promise.all(
    directories
      .splice(0)
      .map((directory) => rm(directory, { force: true, recursive: true }))
  );
});

describe("encrypted filesystem private-object storage", () => {
  it("persists authenticated ciphertext across adapter instances", async () => {
    const directory = await temporaryDirectory();
    const key = randomBytes(32);
    const content = Buffer.from("private fictional evidence");
    const objectKey =
      "private-verifications/00000000-0000-4000-8000-000000000001/token_1";
    const first = new EncryptedFilesystemPrivateObjectStorage(directory, key);
    await first.put(objectKey, content);

    const files = await readdir(directory);
    expect(files).toHaveLength(1);
    expect(files[0]).toMatch(/^[a-f0-9]{64}\.brcobj$/);
    const encrypted = await readFile(join(directory, files[0]!));
    expect(encrypted.includes(content)).toBe(false);
    expect(encrypted.subarray(0, 8).toString("ascii")).toBe("BRCENC01");
    expect((await stat(directory)).mode & 0o777).toBe(0o700);
    expect((await stat(join(directory, files[0]!))).mode & 0o777).toBe(0o600);

    const restarted = new EncryptedFilesystemPrivateObjectStorage(
      directory,
      key
    );
    expect(await restarted.read(objectKey)).toEqual(content);
  });

  it("detects ciphertext tampering and a wrong encryption key", async () => {
    const directory = await temporaryDirectory();
    const key = randomBytes(32);
    const objectKey =
      "corrections/00000000-0000-4000-8000-000000000001/evidence-1";
    const storage = new EncryptedFilesystemPrivateObjectStorage(directory, key);
    await storage.put(objectKey, Buffer.from("private"));
    const [filename] = await readdir(directory);
    const path = join(directory, filename!);
    const encrypted = await readFile(path);
    const finalIndex = encrypted.length - 1;
    encrypted[finalIndex] = encrypted[finalIndex]! ^ 0xff;
    await writeFile(path, encrypted);
    await expect(storage.read(objectKey)).rejects.toThrow();

    await storage.put(objectKey, Buffer.from("private"));
    const wrongKey = new EncryptedFilesystemPrivateObjectStorage(
      directory,
      randomBytes(32)
    );
    await expect(wrongKey.read(objectKey)).rejects.toThrow();
  });

  it("deletes idempotently and leaves no health-check object", async () => {
    const directory = await temporaryDirectory();
    const storage = new EncryptedFilesystemPrivateObjectStorage(
      directory,
      randomBytes(32)
    );
    const objectKey =
      "corrections/00000000-0000-4000-8000-000000000001/evidence-2";
    await storage.put(objectKey, Buffer.from("private"));
    await storage.delete(objectKey);
    await storage.delete(objectKey);
    expect(await storage.read(objectKey)).toBeNull();
    expect(await storage.healthCheck()).toBe(true);
    expect(await readdir(directory)).toEqual([]);
  });

  it("journals deletions without retaining an object key or health-check event", async () => {
    const root = await temporaryDirectory();
    const objectDirectory = join(root, "objects");
    const journalPath = join(root, "journal", "private-deletions.jsonl");
    const journalKey = randomBytes(32);
    const journal = new PrivateDeletionJournal(journalPath, journalKey);
    const storage = new EncryptedFilesystemPrivateObjectStorage(
      objectDirectory,
      randomBytes(32),
      journal
    );
    const objectKey =
      "private-verifications/00000000-0000-4000-8000-000000000001/private-token";
    await storage.put(objectKey, Buffer.from("private fictional evidence"));
    await storage.delete(objectKey);
    await storage.delete(objectKey);

    const journalBeforeHealth = await readFile(journalPath, "utf8");
    expect(journalBeforeHealth).not.toContain(objectKey);
    expect(journalBeforeHealth).not.toContain("private fictional evidence");
    expect(await journal.readVerifiedDigests()).toEqual(
      new Set([createHash("sha256").update(objectKey).digest("hex")])
    );
    expect((await stat(journalPath)).mode & 0o777).toBe(0o600);

    expect(await storage.healthCheck()).toBe(true);
    expect(await readFile(journalPath, "utf8")).toBe(journalBeforeHealth);
  });

  it("rejects a tampered deletion journal or the wrong HMAC key", async () => {
    const root = await temporaryDirectory();
    const journalPath = join(root, "private-deletions.jsonl");
    const journalKey = randomBytes(32);
    const journal = new PrivateDeletionJournal(journalPath, journalKey);
    await journal.append(
      "corrections/00000000-0000-4000-8000-000000000001/evidence-3"
    );

    await expect(
      new PrivateDeletionJournal(
        journalPath,
        randomBytes(32)
      ).readVerifiedDigests()
    ).rejects.toThrow(/signature is invalid/i);

    const content = await readFile(journalPath, "utf8");
    const parsed = JSON.parse(content.trim()) as {
      event: { deletedAt: string };
      signature: string;
    };
    parsed.event.deletedAt = "2026-07-25T00:00:00.000Z";
    await writeFile(journalPath, `${JSON.stringify(parsed)}\n`);
    await expect(journal.readVerifiedDigests()).rejects.toThrow(
      /signature is invalid/i
    );
  });

  it("rejects traversal, malformed keys, and invalid key lengths", async () => {
    const directory = await temporaryDirectory();
    expect(
      () =>
        new EncryptedFilesystemPrivateObjectStorage(directory, Buffer.alloc(31))
    ).toThrow(/32 bytes/);
    const storage = new EncryptedFilesystemPrivateObjectStorage(
      directory,
      randomBytes(32)
    );
    await expect(storage.put("../escape", Buffer.from("x"))).rejects.toThrow(
      /key is invalid/i
    );
    await expect(storage.read("single-segment")).rejects.toThrow(
      /key is invalid/i
    );
  });

  it("selects the durable adapter from validated environment configuration", async () => {
    const directory = await temporaryDirectory();
    const previous = {
      databaseUrl: process.env.DATABASE_URL,
      directory: process.env.PRIVATE_STORAGE_DIRECTORY,
      journalKey: process.env.PRIVATE_DELETION_JOURNAL_HMAC_KEY,
      journalPath: process.env.PRIVATE_DELETION_JOURNAL_PATH,
      key: process.env.PRIVATE_STORAGE_ENCRYPTION_KEY,
      provider: process.env.PRIVATE_STORAGE_PROVIDER
    };
    try {
      process.env.DATABASE_URL =
        "postgresql://example.test/private-storage-test";
      process.env.PRIVATE_STORAGE_DIRECTORY = join(directory, "objects");
      process.env.PRIVATE_STORAGE_ENCRYPTION_KEY =
        randomBytes(32).toString("base64");
      process.env.PRIVATE_DELETION_JOURNAL_PATH = join(
        directory,
        "journal",
        "private-deletions.jsonl"
      );
      process.env.PRIVATE_DELETION_JOURNAL_HMAC_KEY =
        randomBytes(32).toString("base64");
      process.env.PRIVATE_STORAGE_PROVIDER = "encrypted-filesystem";
      const storage = configuredPrivateObjectStorage();
      expect(storage).toBeInstanceOf(EncryptedFilesystemPrivateObjectStorage);
      expect(await storage.healthCheck()).toBe(true);
    } finally {
      for (const [name, value] of [
        ["DATABASE_URL", previous.databaseUrl],
        ["PRIVATE_STORAGE_DIRECTORY", previous.directory],
        ["PRIVATE_DELETION_JOURNAL_HMAC_KEY", previous.journalKey],
        ["PRIVATE_DELETION_JOURNAL_PATH", previous.journalPath],
        ["PRIVATE_STORAGE_ENCRYPTION_KEY", previous.key],
        ["PRIVATE_STORAGE_PROVIDER", previous.provider]
      ] as const) {
        if (value === undefined) delete process.env[name];
        else process.env[name] = value;
      }
    }
  });
});
