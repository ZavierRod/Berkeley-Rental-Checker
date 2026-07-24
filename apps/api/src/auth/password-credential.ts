import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const cost = 16_384;
const blockSize = 8;
const parallelization = 1;
const keyLength = 64;
const maxmem = 32 * 1024 * 1024;

function derive(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(
      password,
      salt,
      keyLength,
      { N: cost, maxmem, p: parallelization, r: blockSize },
      (error, derivedKey) => {
        if (error) reject(error);
        else resolve(derivedKey);
      }
    );
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await derive(password, salt);
  return [
    "scrypt",
    cost,
    blockSize,
    parallelization,
    salt.toString("base64url"),
    hash.toString("base64url")
  ].join("$");
}

export async function verifyPassword(
  password: string,
  credential: string | null
): Promise<boolean> {
  if (credential === null) {
    await derive(password, Buffer.alloc(16, 0));
    return false;
  }
  const [algorithm, rawCost, rawBlockSize, rawParallel, rawSalt, rawHash] =
    credential.split("$");
  if (
    algorithm !== "scrypt" ||
    Number(rawCost) !== cost ||
    Number(rawBlockSize) !== blockSize ||
    Number(rawParallel) !== parallelization ||
    !rawSalt ||
    !rawHash
  ) {
    await derive(password, Buffer.alloc(16, 0));
    return false;
  }
  const expected = Buffer.from(rawHash, "base64url");
  const actual = await derive(password, Buffer.from(rawSalt, "base64url"));
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
