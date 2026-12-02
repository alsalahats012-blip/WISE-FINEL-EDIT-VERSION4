import { config as loadDotEnv } from "dotenv";
import { defineConfig } from "prisma/config";
import { resolveWiseDatabasePath } from "./src/lib/database-url.mjs";

loadDotEnv({ path: ".env.local" });

const databasePath = resolveWiseDatabasePath(process.env["WISE_DATABASE_URL"]);

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/auth-v2-migrations",
  },
  datasource: {
    url: `file:${databasePath}`,
  },
});
