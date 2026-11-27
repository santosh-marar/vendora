import { defineConfig, env } from "prisma/config";

// Prisma 7 no longer loads .env on its own; Next.js does at runtime, but the
// CLI (migrate, studio, generate, seed) needs it here.
try {
  process.loadEnvFile();
} catch {
  // No .env file (e.g. CI) — rely on the real environment.
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: env("DATABASE_URL"),
  },
});
