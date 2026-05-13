import type {
  ApiItemResponse,
  ApiPaginatedResponse,
  EventDetail,
  EventListItem,
} from "./types";
import { ApiError, requestApi } from "./client";

/**
 * Event API helpers used by App Router pages.
 */
export async function getEvents(
  page = 1,
  pageSize = 20,
): Promise<ApiPaginatedResponse<EventListItem>> {
  const searchParams = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
  });

  return requestApi<ApiPaginatedResponse<EventListItem>>(
    `/api/events?${searchParams.toString()}`,
  );
}

export async function getEventById(
  eventId: string,
): Promise<ApiItemResponse<EventDetail> | null> {
  try {
    return await requestApi<ApiItemResponse<EventDetail>>(`/api/events/${eventId}`);
  } catch (error: unknown) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }

    throw error;
  }
}
