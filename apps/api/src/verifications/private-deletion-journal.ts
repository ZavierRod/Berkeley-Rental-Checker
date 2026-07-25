import {
  createHash,
  createHmac,
  randomUUID,
  timingSafeEqual
} from "node:crypto";
import { chmod, mkdir, open, readFile, stat } from "node:fs/promises";
import { dirname } from "node:path";

const journalSchemaVersion = 1;
const digestPattern = /^[a-f0-9]{64}$/;
const signaturePattern = /^[A-Za-z0-9_-]{43}$/;
const maximumJournalBytes = 16 * 1024 * 1024;
const maximumJournalLineBytes = 1024;

interface PrivateDeletionEvent {
  deletedAt: string;
  eventId: string;
  schemaVersion: 1;
  storageKeySha256: string;
}

interface SignedPrivateDeletionEvent {
  event: PrivateDeletionEvent;
  signature: string;
}

function storageKeyDigest(storageKey: string) {
  return createHash("sha256").update(storageKey).digest("hex");
}

function eventPayload(event: PrivateDeletionEvent) {
  return JSON.stringify({
    deletedAt: event.deletedAt,
    eventId: event.eventId,
    schemaVersion: event.schemaVersion,
    storageKeySha256: event.storageKeySha256
  });
}

function signatureFor(event: PrivateDeletionEvent, hmacKey: Buffer) {
  return createHmac("sha256", hmacKey)
    .update(eventPayload(event))
    .digest("base64url");
}

function isDeletionEvent(value: unknown): value is PrivateDeletionEvent {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }
  const event = value as Record<string, unknown>;
  return (
    Object.keys(event).sort().join(",") ===
      "deletedAt,eventId,schemaVersion,storageKeySha256" &&
    event.schemaVersion === journalSchemaVersion &&
    typeof event.eventId === "string" &&
    /^[a-f0-9-]{36}$/i.test(event.eventId) &&
    typeof event.deletedAt === "string" &&
    !Number.isNaN(Date.parse(event.deletedAt)) &&
    typeof event.storageKeySha256 === "string" &&
    digestPattern.test(event.storageKeySha256)
  );
}

function parseSignedEvent(line: string): SignedPrivateDeletionEvent {
  let parsed: unknown;
  try {
    parsed = JSON.parse(line);
  } catch {
    throw new Error("Private deletion journal contains malformed JSON.");
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Private deletion journal entry is invalid.");
  }
  const record = parsed as Record<string, unknown>;
  if (
    Object.keys(record).sort().join(",") !== "event,signature" ||
    !isDeletionEvent(record.event) ||
    typeof record.signature !== "string" ||
    !signaturePattern.test(record.signature)
  ) {
    throw new Error("Private deletion journal entry is invalid.");
  }
  return {
    event: record.event,
    signature: record.signature
  };
}

/**
 * Append-only deletion evidence kept outside the private-object backup set.
 * Entries contain only an opaque storage-key hash and signed deletion time.
 */
export class PrivateDeletionJournal {
  constructor(
    readonly path: string,
    private readonly hmacKey: Buffer
  ) {
    if (hmacKey.byteLength !== 32) {
      throw new Error("Private deletion journal HMAC key must be 32 bytes.");
    }
  }

  async append(storageKey: string, deletedAt = new Date()) {
    const event: PrivateDeletionEvent = {
      deletedAt: deletedAt.toISOString(),
      eventId: randomUUID(),
      schemaVersion: journalSchemaVersion,
      storageKeySha256: storageKeyDigest(storageKey)
    };
    const entry: SignedPrivateDeletionEvent = {
      event,
      signature: signatureFor(event, this.hmacKey)
    };
    const line = `${JSON.stringify(entry)}\n`;
    if (Buffer.byteLength(line) > maximumJournalLineBytes) {
      throw new Error("Private deletion journal entry is too large.");
    }

    const parent = dirname(this.path);
    await mkdir(parent, { mode: 0o700, recursive: true });
    await chmod(parent, 0o700);
    const handle = await open(this.path, "a", 0o600);
    try {
      await handle.write(line);
      await handle.sync();
    } finally {
      await handle.close();
    }
    await chmod(this.path, 0o600);
  }

  async readVerifiedDigests(): Promise<Set<string>> {
    return new Set((await this.readVerifiedDeletions()).keys());
  }

  async readVerifiedDeletions(): Promise<Map<string, Date>> {
    let size: number;
    try {
      size = (await stat(this.path)).size;
    } catch (error) {
      if (
        error instanceof Error &&
        "code" in error &&
        error.code === "ENOENT"
      ) {
        return new Map();
      }
      throw error;
    }
    if (size > maximumJournalBytes) {
      throw new Error("Private deletion journal exceeds its safety limit.");
    }

    const content = await readFile(this.path, "utf8");
    const deletions = new Map<string, Date>();
    for (const line of content.split("\n")) {
      if (line === "") continue;
      if (Buffer.byteLength(line) > maximumJournalLineBytes) {
        throw new Error("Private deletion journal entry is too large.");
      }
      const record = parseSignedEvent(line);
      const expected = Buffer.from(
        signatureFor(record.event, this.hmacKey),
        "utf8"
      );
      const actual = Buffer.from(record.signature, "utf8");
      if (
        expected.byteLength !== actual.byteLength ||
        !timingSafeEqual(expected, actual)
      ) {
        throw new Error("Private deletion journal signature is invalid.");
      }
      const deletedAt = new Date(record.event.deletedAt);
      const existing = deletions.get(record.event.storageKeySha256);
      if (existing === undefined || deletedAt < existing) {
        deletions.set(record.event.storageKeySha256, deletedAt);
      }
    }
    return deletions;
  }
}
