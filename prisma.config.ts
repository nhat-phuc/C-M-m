// Prisma CLI configuration.
// Prefer a direct PostgreSQL connection for migrations, but allow builds
// (including prisma generate on Vercel) to use DATABASE_URL when DIRECT_URL
// has not been configured.
import "dotenv/config";
import { defineConfig } from "prisma/config";

const datasourceUrl = process.env.DIRECT_URL ?? process.env.DATABASE_URL;

if (!datasourceUrl) {
  throw new Error(
    "Missing database connection. Configure DIRECT_URL or DATABASE_URL in the environment."
  );
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  engine: "classic",
  datasource: {
    url: datasourceUrl,
  },
});
