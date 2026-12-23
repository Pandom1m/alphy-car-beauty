import { execSync } from "node:child_process";

function run(cmd, env = process.env) {
  console.log(`\n> ${cmd}`);
  execSync(cmd, { stdio: "inherit", env });
}

// 1. Always generate Prisma Client for the current platform/provider
run("npx prisma generate");

// 2. When deployed with a PostgreSQL DATABASE_URL, sync schema and auto-seed once if empty
const dbUrl = process.env.DATABASE_URL || "";
const directDbUrl =
  process.env.DATABASE_URL_UNPOOLED ||
  process.env.POSTGRES_URL_NON_POOLING ||
  process.env.DIRECT_URL ||
  dbUrl;

if (dbUrl.startsWith("postgres://") || dbUrl.startsWith("postgresql://")) {
  console.log("PostgreSQL DATABASE_URL detected — pushing schema & seeding if empty...");
  run("npx prisma db push --skip-generate", {
    ...process.env,
    DATABASE_URL: directDbUrl,
  });
  run("npx tsx prisma/seed.ts --if-empty", {
    ...process.env,
    DATABASE_URL: directDbUrl,
  });
} else {
  console.log("Skipping automatic prisma db push/seed (no PostgreSQL DATABASE_URL set at build time).");
}

// 3. Build Next.js production bundle
run("npx next build");
