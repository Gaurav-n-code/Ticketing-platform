import type { DatabaseClient, SeedSampleDataResult } from "@repo/db";

export type SeedServiceDependencies = Readonly<{
  db: DatabaseClient;
}>;

export type SeedResponse = Readonly<{
  message: string;
  seeded: SeedSampleDataResult;
  success: boolean;
}>;

export type ApiItemResponse<T> = Readonly<{
  data: T;
}>;

export type SeedService = Readonly<{
  runSeed: () => Promise<SeedResponse>;
}>;
