import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadDatabaseEnvFiles } from "../load-env.mjs";
import { closeDatabaseConnection, getDb } from "./client.js";
import { getDatabaseEnv } from "./env.js";
import { getSeededEventSummaries, seedSampleData } from "./seed-data.js";

const sourceDirectory = fileURLToPath(new URL(".", import.meta.url));
const packageDirectory = resolve(sourceDirectory, "..");

loadDatabaseEnvFiles(packageDirectory);

function redactConnectionString(connectionString: string): string {
  const parsedUrl = new URL(connectionString);

  return `${parsedUrl.protocol}//${parsedUrl.hostname}:${parsedUrl.port}${parsedUrl.pathname}`;
}

/**
 * Seed sample event and booking data for local development.
 */
async function main() {
  const { DATABASE_URL } = getDatabaseEnv();
  const db = getDb();
  const now = new Date();

  console.info(`Seeding database at ${redactConnectionString(DATABASE_URL)}`);

  const seedResult = await seedSampleData(db, now);
  const seededEvents = await getSeededEventSummaries(db);

  console.info(
    `Seeded ${seedResult.createdEvents} new events and ${seedResult.createdBookings} booking groups. Skipped ${seedResult.skippedEventNames.length} existing events.`,
  );
  console.info(`Database now contains ${seedResult.totalEventsAfterSeed} events.`);

  for (const event of seededEvents) {
    const latestBooking = [...event.bookings].sort(
      (left, right) =>
        right.createdAt.getTime() - left.createdAt.getTime(),
    )[0];

    console.info(
      `- ${event.name}: ${event.bookedTickets}/${event.totalTickets} tickets booked; current price ${event.currentPrice}; latest booking ${latestBooking?.userEmail ?? "n/a"}`,
    );
  }
}

main().catch((error: unknown) => {
  console.error("Seed bootstrap failed.", error);
  process.exitCode = 1;
}).finally(async () => {
  await closeDatabaseConnection();
});
