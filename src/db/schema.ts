import { sql } from "drizzle-orm";
import { bigint, boolean, index, integer, pgEnum, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

// DaxLab database schema (Drizzle ORM + Neon Postgres).
// `user`, `session`, `account` and `verification` are Better Auth's tables
// (core fields + DaxLab fields on `user`). The rest are DaxLab's own tables.

export const userStatus = pgEnum("user_status", ["active", "frozen", "banned"]);
export const userRole = pgEnum("user_role", ["user", "admin"]);
export const ledgerType = pgEnum("ledger_type", [
  "survey_credit",
  "reversal",
  "bonus",
  "withdrawal",
  "withdrawal_refund",
  "adjustment",
]);
export const ledgerStatus = pgEnum("ledger_status", ["pending", "available"]);
export const withdrawalStatus = pgEnum("withdrawal_status", ["unconfirmed", "pending", "approved", "paid", "rejected", "cancelled"]);

const now = () => timestamp({ withTimezone: true }).notNull().defaultNow();

export const user = pgTable("user", {
  id: text().primaryKey(),
  name: text().notNull(),
  email: text().notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text(),
  createdAt: now(),
  updatedAt: now(),
  // DaxLab fields
  emailNormalized: text("email_normalized").unique(),
  country: text(),
  birthYear: integer("birth_year"),
  status: userStatus().notNull().default("active"),
  role: userRole().notNull().default("user"),
  riskScore: integer("risk_score").notNull().default(0),
  trustLevel: text("trust_level").notNull().default("bronze"),
  referredById: text("referred_by_id"),
  adultConfirmed: boolean("adult_confirmed").notNull().default(false),
  // Phone verification (Better Auth phone-number plugin)
  phoneNumber: text("phone_number").unique(),
  phoneNumberVerified: boolean("phone_number_verified").notNull().default(false),
});

export const session = pgTable(
  "session",
  {
    id: text().primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text().notNull().unique(),
    createdAt: now(),
    updatedAt: now(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [index("session_user_idx").on(t.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text().primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text(),
    password: text(), // hashed by Better Auth
    createdAt: now(),
    updatedAt: now(),
  },
  (t) => [index("account_user_idx").on(t.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: text().primaryKey(),
    identifier: text().notNull(),
    value: text().notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: now(),
    updatedAt: now(),
  },
  (t) => [index("verification_identifier_idx").on(t.identifier)],
);

export const deviceSeen = pgTable(
  "device_seen",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    ip: text().notNull(),
    userAgent: text("user_agent").notNull(),
    fingerprint: text(),
    country: text(), // ISO code from the IP (e.g. "US"), via Vercel
    ipType: text("ip_type"), // e.g. "VPN", "Hosting", "Residential" (proxycheck.io)
    isProxy: boolean("is_proxy"),
    context: text(), // signup | login | survey | cashout
    seenAt: now(),
  },
  (t) => [index("device_seen_ip_idx").on(t.ip), index("device_seen_fp_idx").on(t.fingerprint)],
);

// Balance = SUM(amount_pts). Never store or edit a balance column directly.
export const ledgerEntry = pgTable(
  "ledger_entry",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    userId: text("user_id").notNull().references(() => user.id),
    amountPts: integer("amount_pts").notNull(),
    type: ledgerType().notNull(),
    status: ledgerStatus().notNull().default("pending"),
    refId: text("ref_id"),
    note: text(),
    createdAt: now(),
  },
  (t) => [index("ledger_user_idx").on(t.userId)],
);

export const surveyAttempt = pgTable("survey_attempt", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  userId: text("user_id").notNull().references(() => user.id),
  provider: text().notNull(),
  surveyId: text("survey_id").notNull(),
  startedAt: now(),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
  outcome: text(),
});

// Raw log of every provider callback. The unique index makes duplicate postbacks impossible.
export const postback = pgTable(
  "postback",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    provider: text().notNull(),
    txId: text("tx_id").notNull(),
    rawPayload: text("raw_payload").notNull(),
    signatureOk: boolean("signature_ok").notNull(),
    processedAt: now(),
  },
  (t) => [uniqueIndex("postback_provider_tx_uq").on(t.provider, t.txId)],
);

export const withdrawal = pgTable(
  "withdrawal",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    userId: text("user_id").notNull().references(() => user.id),
    method: text().notNull(),
    destination: text().notNull(),
    amountPts: integer("amount_pts").notNull(),
    status: withdrawalStatus().notNull().default("pending"), // always set explicitly in code
    holdUntil: timestamp("hold_until", { withTimezone: true }).notNull(),
    createdAt: now(),
    // Email confirmation code (only a hash is stored)
    codeHash: text("code_hash"),
    codeExpiresAt: timestamp("code_expires_at", { withTimezone: true }),
    codeAttempts: integer("code_attempts").notNull().default(0),
    confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
    // Review
    flags: text(), // comma-separated fraud flags shown to the admin
    reviewedBy: text("reviewed_by"),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    adminNote: text("admin_note"),
    payoutRef: text("payout_ref"),
    paidAt: timestamp("paid_at", { withTimezone: true }),
  },
  (t) => [index("withdrawal_destination_idx").on(t.destination), index("withdrawal_user_idx").on(t.userId), index("withdrawal_status_idx").on(t.status)],
);

// Every admin action is recorded here (who did what, when).
export const adminAudit = pgTable("admin_audit", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  adminId: text("admin_id").notNull(),
  action: text().notNull(),
  targetType: text("target_type").notNull(),
  targetId: text("target_id").notNull(),
  details: text(),
  createdAt: now(),
});

export const riskEvent = pgTable("risk_event", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  userId: text("user_id").notNull().references(() => user.id),
  signal: text().notNull(),
  points: integer().notNull(),
  detail: text(), // e.g. "IP DE, account Egypt · login"
  ip: text(),
  createdAt: now(),
});

// Cached VPN/proxy lookups (one per IP, refreshed after 24 h) so we stay inside the free quota.
export const ipCheck = pgTable("ip_check", {
  ip: text().primaryKey(),
  isProxy: boolean("is_proxy").notNull(),
  type: text(),
  isoCode: text("iso_code"),
  risk: integer(),
  provider: text().notNull(),
  checkedAt: timestamp("checked_at", { withTimezone: true }).notNull().defaultNow(),
});

// Better Auth rate-limit counters. Stored in the database because Vercel runs many
// short-lived servers – limits kept in memory would reset on every request.
export const rateLimit = pgTable("rate_limit", {
  id: text().primaryKey(),
  key: text().notNull().unique(),
  count: integer().notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

// Used only by /api/health/db to prove reads and writes work.
export const healthCheck = pgTable("health_check", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  note: text().notNull().default(sql`'ping'`),
  createdAt: now(),
});

// Answers to the profile questions (one row per user per question).
// Survey providers use these to match users to surveys.
export const profileAnswer = pgTable(
  "profile_answer",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    questionKey: text("question_key").notNull(),
    answer: text().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("profile_answer_user_question_uq").on(t.userId, t.questionKey)],
);
