import { seedSampleData } from "@repo/db";
import type {
  SeedResponse,
  SeedService,
  SeedServiceDependencies,
} from "./seed.types.js";

export function createSeedService(
  dependencies: SeedServiceDependencies,
): SeedService {
  return {
    async runSeed(): Promise<SeedResponse> {
      const seeded = await seedSampleData(dependencies.db, new Date());
      const didCreateRecords = seeded.createdEvents > 0 || seeded.createdBookings > 0;

      return {
        message: didCreateRecords
          ? "Sample events seeded successfully."
          : "Sample events already exist. No new records were created.",
        seeded,
        success: true,
      };
    },
  };
}
