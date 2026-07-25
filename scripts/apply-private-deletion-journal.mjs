import { createHash } from "node:crypto";
import { unlink } from "node:fs/promises";
import { isAbsolute, resolve, sep } from "node:path";

const canonicalKeyPattern = /^[A-Za-z0-9+/]{43}=$/;

function requiredEnvironment(name) {
  const value = process.env[name];
  if (value === undefined || value === "") {
    throw new Error(`${name} is required.`);
  }
  return value;
}

function validateConfiguration() {
  const directory = requiredEnvironment("PRIVATE_STORAGE_DIRECTORY");
  const journalPath = requiredEnvironment("PRIVATE_DELETION_JOURNAL_PATH");
  const encodedKey = requiredEnvironment("PRIVATE_DELETION_JOURNAL_HMAC_KEY");
  const resolvedDirectory = resolve(directory);
  const resolvedJournal = resolve(journalPath);
  if (
    !isAbsolute(directory) ||
    !isAbsolute(journalPath) ||
    resolvedDirectory === "/" ||
    resolvedJournal === "/" ||
    resolvedJournal === resolvedDirectory ||
    resolvedJournal.startsWith(`${resolvedDirectory}${sep}`)
  ) {
    throw new Error(
      "Private storage and its deletion journal must be explicit absolute, separate paths."
    );
  }
  const key = Buffer.from(encodedKey, "base64");
  if (
    !canonicalKeyPattern.test(encodedKey) ||
    key.byteLength !== 32 ||
    key.toString("base64") !== encodedKey
  ) {
    throw new Error(
      "PRIVATE_DELETION_JOURNAL_HMAC_KEY must be canonical base64 for exactly 32 bytes."
    );
  }
  return {
    apply: process.env.PRIVATE_DELETION_RESTORE_APPLY === "true",
    directory: resolvedDirectory,
    journalPath: resolvedJournal,
    key
  };
}

function digest(storageKey) {
  return createHash("sha256").update(storageKey).digest("hex");
}

async function unlinkObject(directory, storageKeySha256) {
  try {
    await unlink(`${directory}/${storageKeySha256}.brcobj`);
    return true;
  } catch (error) {
    if (error instanceof Error && error.code === "ENOENT") return false;
    throw error;
  }
}

async function main() {
  const configuration = validateConfiguration();
  const [{ prisma }, { PrivateDeletionJournal }] = await Promise.all([
    import("../packages/db/dist/index.js"),
    import("../apps/api/dist/verifications/private-deletion-journal.js")
  ]);
  try {
    const journal = new PrivateDeletionJournal(
      configuration.journalPath,
      configuration.key
    );
    const deletions = await journal.readVerifiedDeletions();
    const [verifications, correctionEvidence] = await Promise.all([
      prisma.tenancyVerification.findMany({
        select: { id: true, storageKey: true },
        where: { storageKey: { not: null } }
      }),
      prisma.correctionEvidence.findMany({
        select: { id: true, storageKey: true },
        where: { storageKey: { not: null } }
      })
    ]);
    const matches = [
      ...verifications.map((record) => ({
        id: record.id,
        kind: "verification",
        storageKey: record.storageKey
      })),
      ...correctionEvidence.map((record) => ({
        id: record.id,
        kind: "correction",
        storageKey: record.storageKey
      }))
    ].filter(
      (record) =>
        record.storageKey !== null && deletions.has(digest(record.storageKey))
    );

    let objectsRemoved = 0;
    let metadataRowsCleared = 0;
    if (configuration.apply) {
      for (const match of matches) {
        const storageKeySha256 = digest(match.storageKey);
        if (await unlinkObject(configuration.directory, storageKeySha256)) {
          objectsRemoved += 1;
        }
        const deletedAt = deletions.get(storageKeySha256);
        if (deletedAt === undefined) {
          throw new Error("Verified deletion disappeared during application.");
        }
        const result =
          match.kind === "verification"
            ? await prisma.tenancyVerification.updateMany({
                data: {
                  byteSize: null,
                  contentSha256: null,
                  contentType: null,
                  deletedAt,
                  status: "DELETED",
                  storageKey: null,
                  uploadedAt: null
                },
                where: {
                  id: match.id,
                  storageKey: match.storageKey
                }
              })
            : await prisma.correctionEvidence.updateMany({
                data: {
                  byteSize: null,
                  contentSha256: null,
                  contentType: null,
                  deletedAt,
                  storageKey: null,
                  uploadedAt: null
                },
                where: {
                  id: match.id,
                  storageKey: match.storageKey
                }
              });
        metadataRowsCleared += result.count;
      }
    }

    process.stdout.write(
      `${JSON.stringify(
        {
          apply: configuration.apply,
          journalDigests: deletions.size,
          matchedMetadataRows: matches.length,
          metadataRowsCleared,
          objectsRemoved,
          status: configuration.apply ? "applied" : "dry-run"
        },
        null,
        2
      )}\n`
    );
  } finally {
    await prisma.$disconnect();
  }
}

await main();
