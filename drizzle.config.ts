import { defineConfig } from "drizzle-kit";

// schema 是唯一真相；`pnpm db:generate` 产出 SQL 迁移到 ./drizzle
export default defineConfig({
  dialect: "sqlite",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  strict: true,
  verbose: true,
});
