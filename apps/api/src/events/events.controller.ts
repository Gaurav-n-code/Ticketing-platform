import type { NextFunction, Request, RequestHandler, Response } from "express";
import { assertValidAdminApiKey } from "../lib/admin-auth.js";
import {
  parseCreateEventBody,
  parseEventIdParams,
  parseListEventsQuery,
} from "./events.schemas.js";
import type {
  ApiItemResponse,
  EventDetail,
  EventsService,
} from "./events.types.js";

type EventsControllerDependencies = Readonly<{
  service: EventsService;
  writeApiKey: string;
}>;

function sendItemResponse<T>(
  response: Response<ApiItemResponse<T>>,
  statusCode: number,
  data: T,
): void {
  response.status(statusCode).json({ data });
}

export function createEventsController(
  dependencies: EventsControllerDependencies,
): Readonly<{
  createEvent: RequestHandler;
  getEventById: RequestHandler;
  listEvents: RequestHandler;
}> {
  const listEvents: RequestHandler = (
    request: Request,
    response: Response,
    next: NextFunction,
  ): void => {
    void dependencies.service
      .listUpcomingEvents(parseListEventsQuery(request.query))
      .then((result) => {
        response.status(200).json(result);
      })
      .catch(next);
  };

  const getEventById: RequestHandler = (
    request: Request,
    response: Response<ApiItemResponse<EventDetail>>,
    next: NextFunction,
  ): void => {
    void dependencies.service
      .getEventById(parseEventIdParams(request.params))
      .then((event) => {
        sendItemResponse(response, 200, event);
      })
      .catch(next);
  };

  const createEvent: RequestHandler = (
    request: Request,
    response: Response<ApiItemResponse<EventDetail>>,
    next: NextFunction,
  ): void => {
    try {
      assertValidAdminApiKey(
        dependencies.writeApiKey,
        request.header("x-api-key") ?? undefined,
      );
    } catch (error: unknown) {
      next(error);
      return;
    }

    void dependencies.service
      .createEvent(parseCreateEventBody(request.body))
      .then((event) => {
        sendItemResponse(response, 201, event);
      })
      .catch(next);
  };

  return {
    createEvent,
    getEventById,
    listEvents,
  };
}
