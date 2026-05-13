import { ApiError } from "./api/client";
import type { ApiPaginatedResponse } from "./api/types";

type ApiErrorMessageOptions = Readonly<{
  fallbackMessage?: string;
  statusMessages?: Readonly<Record<number, string>>;
}>;

export function createEmptyPaginatedResponse<T>(
  page = 1,
  pageSize = 20,
): ApiPaginatedResponse<T> {
  return {
    data: [],
    pagination: {
      hasNextPage: false,
      hasPreviousPage: false,
      page,
      pageSize,
      totalItems: 0,
      totalPages: 0,
    },
  };
}

export function getApiErrorMessage(
  error: unknown,
  options?: ApiErrorMessageOptions,
): string {
  if (error instanceof ApiError) {
    const statusMessage = options?.statusMessages?.[error.status];

    return statusMessage ?? error.message;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return options?.fallbackMessage ?? "Something went wrong while loading data.";
}

export function getSingleSearchParam(
  value: string | ReadonlyArray<string> | undefined,
): string | undefined {
  return typeof value === "string" ? value : undefined;
}
