import { timingSafeEqual } from "node:crypto";

export const ADMIN_AUTH_ERROR_CODES = {
  apiKeyUnauthorized: "ADMIN_API_KEY_UNAUTHORIZED",
} as const;

export type AdminAuthErrorCode =
  (typeof ADMIN_AUTH_ERROR_CODES)[keyof typeof ADMIN_AUTH_ERROR_CODES];

export class AdminAuthError extends Error {
  public readonly code: AdminAuthErrorCode;
  public readonly statusCode: number;

  constructor(
    code: AdminAuthErrorCode,
    message: string,
    statusCode: number,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = "AdminAuthError";
    this.code = code;
    this.statusCode = statusCode;
  }
}

export class AdminApiKeyUnauthorizedError extends AdminAuthError {
  constructor() {
    super(
      ADMIN_AUTH_ERROR_CODES.apiKeyUnauthorized,
      "A valid x-api-key header is required for this operation.",
      401,
    );
  }
}

function areApiKeysEqual(expected: string, received: string): boolean {
  const expectedBuffer = Buffer.from(expected);
  const receivedBuffer = Buffer.from(received);

  if (expectedBuffer.length !== receivedBuffer.length) {
    return false;
  }

  return timingSafeEqual(expectedBuffer, receivedBuffer);
}

export function assertValidAdminApiKey(
  expectedApiKey: string,
  receivedApiKey: string | undefined,
): void {
  if (!receivedApiKey || !areApiKeysEqual(expectedApiKey, receivedApiKey)) {
    throw new AdminApiKeyUnauthorizedError();
  }
}

export function isAdminAuthError(error: unknown): error is AdminAuthError {
  return error instanceof AdminAuthError;
}
