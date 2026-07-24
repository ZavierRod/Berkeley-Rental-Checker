import type {
  AuthenticatedUser,
  LocalLoginInput,
  LocalRegisterInput
} from "@repo/types";

export interface AuthenticationResult {
  user: AuthenticatedUser;
  userId: string;
}

export abstract class AuthenticationProvider {
  abstract authenticate(
    input: LocalLoginInput
  ): Promise<AuthenticationResult | null>;

  abstract register(input: LocalRegisterInput): Promise<AuthenticationResult>;
}
