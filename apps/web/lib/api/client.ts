import { webEnv } from "../env";

export class ApiError extends Error {
  public readonly details?: unknown;
  public readonly status: number;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.details = details;
    this.status = status;
  }
}

type RequestOptions = Readonly<{
  body?: string;
  method?: "GET" | "POST";
}>;

type ErrorPayload = Readonly<{
  details?: unknown;
  error?: string;
  message?: string;
}>;

async function parseErrorPayload(response: Response): Promise<ErrorPayload | null> {
  try {
    return (await response.json()) as ErrorPayload;
  } catch {
    return null;
  }
}

function createApiUrl(path: string): string {
  const apiBaseUrl =
    typeof window === "undefined"
      ? webEnv.INTERNAL_API_URL
      : webEnv.NEXT_PUBLIC_API_URL;

  return new URL(path, apiBaseUrl).toString();
}

/**
 * Shared API fetch helper for Server Components and Server Actions.
 */
export async function requestApi<T>(
  path: string,
  options?: RequestOptions,
): Promise<T> {
  const requestInit: RequestInit = {
    method: options?.method ?? "GET",
    cache: "no-store",
  };

  if (options?.body) {
    requestInit.body = options.body;
    requestInit.headers = {
      "content-type": "application/json",
    };
  }

  const response = await fetch(createApiUrl(path), requestInit);

  if (!response.ok) {
    const payload = await parseErrorPayload(response);

    throw new ApiError(
      payload?.error ?? payload?.message ?? `API request failed with ${response.status}.`,
      response.status,
      payload?.details,
    );
  }

  return (await response.json()) as T;
}
