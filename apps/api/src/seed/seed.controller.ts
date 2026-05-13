import type { NextFunction, Request, RequestHandler, Response } from "express";
import { assertValidAdminApiKey } from "../lib/admin-auth.js";
import type { ApiItemResponse, SeedResponse, SeedService } from "./seed.types.js";

type SeedControllerDependencies = Readonly<{
  writeApiKey: string;
  service: SeedService;
}>;

export function createSeedController(
  dependencies: SeedControllerDependencies,
): Readonly<{
  runSeed: RequestHandler;
}> {
  const runSeed: RequestHandler = (
    request: Request,
    response: Response<ApiItemResponse<SeedResponse>>,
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
      .runSeed()
      .then((result) => {
        response.status(200).json({
          data: result,
        });
      })
      .catch(next);
  };

  return {
    runSeed,
  };
}
