import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

import { Injectable } from "@nestjs/common";

export abstract class PrivateObjectStorage {
  abstract delete(key: string): Promise<void>;
  abstract put(key: string, content: Buffer): Promise<void>;
  abstract read(key: string): Promise<Buffer | null>;
}

interface EncryptedObject {
  ciphertext: Buffer;
  iv: Buffer;
  tag: Buffer;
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
}
