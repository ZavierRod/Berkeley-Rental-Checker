import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
  randomUUID
} from "node:crypto";
import { chmod, mkdir, open, readFile, rename, unlink } from "node:fs/promises";
import { join } from "node:path";

import { Injectable } from "@nestjs/common";

import { getApiEnv } from "@repo/config";

import { PrivateDeletionJournal } from "./private-deletion-journal.js";

export abstract class PrivateObjectStorage {
  abstract delete(key: string): Promise<void>;
  abstract healthCheck(): Promise<boolean>;
  abstract put(key: string, content: Buffer): Promise<void>;
  abstract read(key: string): Promise<Buffer | null>;
}

interface EncryptedObject {
  ciphertext: Buffer;
  iv: Buffer;
  tag: Buffer;
}

const filesystemMagic = Buffer.from("BRCENC01", "ascii");
const filesystemIvBytes = 12;
const filesystemTagBytes = 16;
const minimumEncryptedFileBytes =
  filesystemMagic.length + filesystemIvBytes + filesystemTagBytes;
const storageKeyPattern =
  /^(?:[A-Za-z0-9][A-Za-z0-9_-]{0,127})(?:\/[A-Za-z0-9][A-Za-z0-9_-]{0,127}){1,7}$/;

function assertStorageKey(key: string) {
  if (key.length > 512 || !storageKeyPattern.test(key)) {
    throw new Error("Private object key is invalid.");
  }
}

function encrypt(encryptionKey: Buffer, objectKey: string, content: Buffer) {
  const iv = randomBytes(filesystemIvBytes);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey, iv);
  cipher.setAAD(Buffer.from(objectKey, "utf8"));
  const ciphertext = Buffer.concat([cipher.update(content), cipher.final()]);
  return Buffer.concat([filesystemMagic, iv, cipher.getAuthTag(), ciphertext]);
}

function decrypt(encryptionKey: Buffer, objectKey: string, encrypted: Buffer) {
  if (
    encrypted.byteLength < minimumEncryptedFileBytes ||
    !encrypted.subarray(0, filesystemMagic.length).equals(filesystemMagic)
  ) {
    throw new Error("Private object envelope is invalid.");
  }
  const ivStart = filesystemMagic.length;
  const tagStart = ivStart + filesystemIvBytes;
  const ciphertextStart = tagStart + filesystemTagBytes;
  const decipher = createDecipheriv(
    "aes-256-gcm",
    encryptionKey,
    encrypted.subarray(ivStart, tagStart)
  );
  decipher.setAAD(Buffer.from(objectKey, "utf8"));
  decipher.setAuthTag(encrypted.subarray(tagStart, ciphertextStart));
  return Buffer.concat([
    decipher.update(encrypted.subarray(ciphertextStart)),
    decipher.final()
  ]);
}

@Injectable()
export class EncryptedMemoryPrivateObjectStorage extends PrivateObjectStorage {
  private readonly encryptionKey = randomBytes(32);
  private readonly objects = new Map<string, EncryptedObject>();

  async put(key: string, content: Buffer) {
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", this.encryptionKey, iv);
    const ciphertext = Buffer.concat([cipher.update(content), cipher.final()]);
    this.objects.set(key, {
      ciphertext,
      iv,
      tag: cipher.getAuthTag()
    });
  }

  async read(key: string) {
    const stored = this.objects.get(key);
    if (!stored) return null;
    const decipher = createDecipheriv(
      "aes-256-gcm",
      this.encryptionKey,
      stored.iv
    );
    decipher.setAuthTag(stored.tag);
    return Buffer.concat([
      decipher.update(stored.ciphertext),
      decipher.final()
    ]);
  }

  async delete(key: string) {
    this.objects.delete(key);
  }

  async healthCheck() {
    const key = `health/${randomUUID()}`;
    const expected = randomBytes(16);
    try {
      await this.put(key, expected);
      return (await this.read(key))?.equals(expected) ?? false;
    } finally {
      await this.delete(key);
    }
  }
}

export class EncryptedFilesystemPrivateObjectStorage extends PrivateObjectStorage {
  constructor(
    private readonly directory: string,
    private readonly encryptionKey: Buffer,
    private readonly deletionJournal?: PrivateDeletionJournal
  ) {
    super();
    if (encryptionKey.byteLength !== 32) {
      throw new Error("Private storage encryption key must be 32 bytes.");
    }
  }

  private objectPath(key: string) {
    assertStorageKey(key);
    const filename = `${createHash("sha256").update(key).digest("hex")}.brcobj`;
    return join(this.directory, filename);
  }

  private async prepareDirectory() {
    await mkdir(this.directory, { mode: 0o700, recursive: true });
    await chmod(this.directory, 0o700);
  }

  async put(key: string, content: Buffer) {
    const target = this.objectPath(key);
    await this.prepareDirectory();
    const temporary = join(
      this.directory,
      `.pending-${randomUUID().replaceAll("-", "")}`
    );
    try {
      const handle = await open(temporary, "wx", 0o600);
      try {
        await handle.writeFile(encrypt(this.encryptionKey, key, content));
        await handle.sync();
      } finally {
        await handle.close();
      }
      await rename(temporary, target);
      await chmod(target, 0o600);
      await this.syncDirectory();
    } catch (error) {
      await unlink(temporary).catch(() => undefined);
      throw error;
    }
  }

  async read(key: string) {
    const target = this.objectPath(key);
    let encrypted: Buffer;
    try {
      encrypted = await readFile(target);
    } catch (error) {
      if (
        error instanceof Error &&
        "code" in error &&
        error.code === "ENOENT"
      ) {
        return null;
      }
      throw error;
    }
    return decrypt(this.encryptionKey, key, encrypted);
  }

  async delete(key: string) {
    assertStorageKey(key);
    await this.deletionJournal?.append(key);
    await this.deleteWithoutJournal(key);
  }

  private async deleteWithoutJournal(key: string) {
    const target = this.objectPath(key);
    try {
      await unlink(target);
      await this.syncDirectory();
    } catch (error) {
      if (
        error instanceof Error &&
        "code" in error &&
        error.code === "ENOENT"
      ) {
        return;
      }
      throw error;
    }
  }

  async healthCheck() {
    const key = `health/${randomUUID()}`;
    const expected = randomBytes(16);
    try {
      await this.put(key, expected);
      return (await this.read(key))?.equals(expected) ?? false;
    } finally {
      await this.deleteWithoutJournal(key);
    }
  }

  private async syncDirectory() {
    const handle = await open(this.directory, "r");
    try {
      await handle.sync();
    } finally {
      await handle.close();
    }
  }
}

export function configuredPrivateObjectStorage() {
  const env = getApiEnv(process.env);
  if (
    env.PRIVATE_STORAGE_PROVIDER === "encrypted-filesystem" &&
    env.PRIVATE_STORAGE_DIRECTORY !== undefined &&
    env.PRIVATE_STORAGE_ENCRYPTION_KEY !== undefined &&
    env.PRIVATE_DELETION_JOURNAL_PATH !== undefined &&
    env.PRIVATE_DELETION_JOURNAL_HMAC_KEY !== undefined
  ) {
    return new EncryptedFilesystemPrivateObjectStorage(
      env.PRIVATE_STORAGE_DIRECTORY,
      Buffer.from(env.PRIVATE_STORAGE_ENCRYPTION_KEY, "base64"),
      new PrivateDeletionJournal(
        env.PRIVATE_DELETION_JOURNAL_PATH,
        Buffer.from(env.PRIVATE_DELETION_JOURNAL_HMAC_KEY, "base64")
      )
    );
  }
  return new EncryptedMemoryPrivateObjectStorage();
}
