import { Injectable } from "@nestjs/common";
import { timingSafeEqual } from "node:crypto";

@Injectable()
export class AdminAuthenticator {
  isAuthorized(presentedToken: string | undefined): boolean {
    const expectedToken = process.env.ADMIN_REVIEW_TOKEN;
    if (!expectedToken || !presentedToken) return false;
    const expected = Buffer.from(expectedToken);
    const presented = Buffer.from(presentedToken);
    return (
      expected.length === presented.length &&
      timingSafeEqual(expected, presented)
    );
  }
}
