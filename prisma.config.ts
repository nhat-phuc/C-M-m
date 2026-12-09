// Prisma CLI configuration.
// A database URL is only required for commands that connect to PostgreSQL
// (such as migrations). Build-time prisma generate can run without one.
import "dotenv/config";
import { defineConfig } from "prisma/config";

const datasourceUrl = process.env.DIRECT_URL ?? process.env.DATABASE_URL;

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  engine: "classic",
  ...(datasourceUrl ? { datasource: { url: datasourceUrl } } : {}),
});
