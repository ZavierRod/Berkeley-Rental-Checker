import {
  ConflictException,
  Injectable,
  ServiceUnavailableException
} from "@nestjs/common";

import { Prisma, prisma } from "@repo/db";
import {
  authenticatedUserSchema,
  type LocalLoginInput,
  type LocalRegisterInput
} from "@repo/types";

import {
  AuthenticationProvider,
  type AuthenticationResult
} from "./authentication-provider.js";
import { hashPassword, verifyPassword } from "./password-credential.js";

export function normalizeEmail(value: string) {
  return value.normalize("NFKC").trim().toLowerCase();
}

function ensureLocalEnabled() {
  if (process.env.LOCAL_AUTH_ENABLED !== "true") {
    throw new ServiceUnavailableException({
      error: {
        code: "LOCAL_AUTH_DISABLED",
        message: "The local development authentication provider is disabled."
      }
    });
  }
}

@Injectable()
export class LocalAuthenticationProvider extends AuthenticationProvider {
  async register(input: LocalRegisterInput): Promise<AuthenticationResult> {
    ensureLocalEnabled();
    const normalizedEmail = normalizeEmail(input.email);
    const credentialHash = await hashPassword(input.password);
    try {
      const user = await prisma.user.create({
        data: {
          accountAuditEvents: {
            create: {
              action: "REGISTERED",
              actor: "local-auth-provider",
              metadata: { provider: "LOCAL" }
            }
          },
          email: input.email.trim(),
          identities: {
            create: {
              credentialHash,
              provider: "LOCAL",
              providerSubject: normalizedEmail
            }
          },
          normalizedEmail,
          profile: {
            create: {
              displayName: input.displayName,
              locale: "en-US"
            }
          }
        },
        include: { profile: true }
      });
      return {
        user: authenticatedUserSchema.parse({
          email: user.email,
          id: user.id,
          profile: user.profile,
          role: user.role,
          status: user.status
        }),
        userId: user.id
      };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw new ConflictException({
          error: {
            code: "ACCOUNT_EXISTS",
            message: "An account already exists for this email."
          }
        });
      }
      throw error;
    }
  }

  async authenticate(
    input: LocalLoginInput
  ): Promise<AuthenticationResult | null> {
    ensureLocalEnabled();
    const normalizedEmail = normalizeEmail(input.email);
    const identity = await prisma.authenticationIdentity.findUnique({
      include: {
        user: { include: { profile: true } }
      },
      where: {
        provider_providerSubject: {
          provider: "LOCAL",
          providerSubject: normalizedEmail
        }
      }
    });
    const valid = await verifyPassword(
      input.password,
      identity?.credentialHash ?? null
    );
    if (
      !valid ||
      identity === null ||
      identity.user.status !== "ACTIVE" ||
      identity.user.profile === null
    ) {
      return null;
    }
    return {
      user: authenticatedUserSchema.parse({
        email: identity.user.email,
        id: identity.user.id,
        profile: identity.user.profile,
        role: identity.user.role,
        status: identity.user.status
      }),
      userId: identity.user.id
    };
  }
}
