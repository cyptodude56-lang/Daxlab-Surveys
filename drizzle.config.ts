import { defineConfig } from "drizzle-kit";

// drizzle-kit does not read .env.local on its own, so load it here.
try {
  process.loadEnvFile(".env.local");
} catch {
  // file missing – rely on variables already in the environment
}

const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL_UNPOOLED is not set – run `neon deploy` first");

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dbCredentials: { url }, // direct (unpooled) connection for schema changes
});
