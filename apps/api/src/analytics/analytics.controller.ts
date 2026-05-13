import type { NextFunction, Request, RequestHandler, Response } from "express";
import { parseAnalyticsEventParams } from "./analytics.schemas.js";
import type {
  AnalyticsService,
  AnalyticsSummaryResponse,
  ApiItemResponse,
  EventAnalyticsResponse,
} from "./analytics.types.js";

type AnalyticsControllerDependencies = Readonly<{
  service: AnalyticsService;
}>;

function sendItemResponse<T>(
  response: Response<ApiItemResponse<T>>,
  statusCode: number,
  data: T,
): void {
  response.status(statusCode).json({ data });
}

export function createAnalyticsController(
  dependencies: AnalyticsControllerDependencies,
): Readonly<{
  getEventAnalytics: RequestHandler;
  getSummaryAnalytics: RequestHandler;
}> {
  const getEventAnalytics: RequestHandler = (
    request: Request,
    response: Response<ApiItemResponse<EventAnalyticsResponse>>,
    next: NextFunction,
  ): void => {
    void dependencies.service
      .getEventAnalytics(parseAnalyticsEventParams(request.params))
      .then((result) => {
        sendItemResponse(response, 200, result);
      })
      .catch(next);
  };

  const getSummaryAnalytics: RequestHandler = (
    _request: Request,
    response: Response<ApiItemResponse<AnalyticsSummaryResponse>>,
    next: NextFunction,
  ): void => {
    void dependencies.service
      .getSummaryAnalytics()
      .then((result) => {
        sendItemResponse(response, 200, result);
      })
      .catch(next);
  };

  return {
    getEventAnalytics,
    getSummaryAnalytics,
  };
}
