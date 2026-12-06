import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware, getSessionFromCtx } from "better-auth/api";
import { magicLink, phoneNumber } from "better-auth/plugins";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { sendPasswordResetEmail, sendSignInLinkEmail, sendVerificationEmail } from "./email";
import { isAllowedPhone, phoneMatchesCountry, toE164 } from "./phone";
import { sendSms } from "./sms";
import { isDisposableEmail, normalizeEmail } from "./fraud";
import { safeAssess } from "./security";

const db = getDb();

export const PHONE_BONUS_PTS = 10; // $0.10 at 100 points = $1

export const auth = betterAuth({
  appName: "DaxLab Surveys",
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: { user: schema.user, session: schema.session, account: schema.account, verification: schema.verification, rateLimit: schema.rateLimit },
  }),

  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    requireEmailVerification: true, // no session until the email is confirmed
    // Forgot password: emails a one-hour link to /reset-password; logs out every device after a reset.
    sendResetPassword: async ({ user, url }) => {
      await sendPasswordResetEmail(user.email, url);
    },
    resetPasswordTokenExpiresIn: 60 * 60,
    revokeSessionsOnPasswordReset: true,
  },

  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      // In development, also print the link in the terminal so testing never blocks on email.
      if (process.env.NODE_ENV !== "production") {
        console.log(`\n[dev] Verification link for ${user.email}:\n${url}\n`);
      }
      try {
        await sendVerificationEmail(user.email, url);
      } catch (e) {
        console.error(`[email] Could not send verification email to ${user.email}:`, e instanceof Error ? e.message : e);
        if (process.env.NODE_ENV === "production") throw e;
      }
    },
  },

  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
    },
  },

  // Keep a signed copy of the session in a cookie for 5 minutes, so most page loads
  // don't need a database round-trip (Neon is far from Kenya, and wakes up after idling).
  session: {
    cookieCache: { enabled: true, maxAge: 5 * 60 },
  },

  // Same email via Google and via password = the same person. Google has already
  // verified the email, so it's safe to link the two sign-in methods automatically.
  account: {
    accountLinking: { enabled: true, trustedProviders: ["google"] },
  },

  // Use the IP our host reports, not one a visitor could fake (used for rate limits and sessions).
  advanced: {
    ipAddress: {
      ipAddressHeaders: process.env.TRUST_CLOUDFLARE === "1"
        ? ["cf-connecting-ip", "x-vercel-forwarded-for", "x-real-ip", "x-forwarded-for"]
        : ["x-vercel-forwarded-for", "x-real-ip", "x-forwarded-for"],
    },
  },

  // Send auth errors (e.g. a cancelled Google sign-in) to our own log-in page.
  onAPIError: { errorURL: "/login" },

  user: {
    additionalFields: {
      country: { type: "string", required: false, input: true },
      adultConfirmed: { type: "boolean", required: false, defaultValue: false, input: true },
      // Set by the server only (input: false) – users can never change these themselves.
      emailNormalized: { type: "string", required: false, input: false },
      status: { type: "string", required: false, defaultValue: "active", input: false },
      role: { type: "string", required: false, defaultValue: "user", input: false },
      riskScore: { type: "number", required: false, defaultValue: 0, input: false },
      trustLevel: { type: "string", required: false, defaultValue: "bronze", input: false },
      referredById: { type: "string", required: false, input: false },
    },
  },

  // Slow down password guessing and sign-up floods (also on in development).
  rateLimit: {
    enabled: true,
    storage: "database", // shared across Vercel's servers (memory limits would reset constantly)
    modelName: "rateLimit",
    window: 60,
    max: 100,
    customRules: {
      "/sign-up/email": { window: 3600, max: 5 },
      "/sign-in/email": { window: 60, max: 10 },
      "/send-verification-email": { window: 300, max: 3 },
      "/request-password-reset": { window: 900, max: 3 },
      "/sign-in/magic-link": { window: 900, max: 3 },
      "/magic-link/verify": { window: 60, max: 10 },
      "/reset-password": { window: 60, max: 5 },
      "/phone-number/send-otp": { window: 3600, max: 3 }, // SMS costs money – keep it tight
      "/phone-number/verify": { window: 60, max: 5 },
    },
  },

  databaseHooks: {
    user: {
      create: {
        // One account per person: block Gmail dot/+tag variations of an existing email.
        before: async (user, ctx) => {
          if (isDisposableEmail(user.email)) {
            throw new APIError("BAD_REQUEST", { message: "Please use a permanent email address, not a temporary one." });
          }
          const emailNormalized = normalizeEmail(user.email);
          const [existing] = await db
            .select({ id: schema.user.id })
            .from(schema.user)
            .where(eq(schema.user.emailNormalized, emailNormalized))
            .limit(1);
          if (existing) {
            throw new APIError("BAD_REQUEST", { message: "An account with this email already exists." });
          }
          // Referral: /signup?ref=<referrer id> sets the dax_ref cookie (see RefCookie).
          const cookie = ctx?.request?.headers.get("cookie") ?? ctx?.headers?.get("cookie") ?? "";
          const ref = /(?:^|;\s*)dax_ref=([A-Za-z0-9_-]{6,64})/.exec(cookie)?.[1];
          let referredById: string | undefined;
          if (ref) {
            const [referrer] = await db.select({ id: schema.user.id }).from(schema.user).where(eq(schema.user.id, ref)).limit(1);
            referredById = referrer?.id;
          }
          return { data: { ...user, emailNormalized, ...(referredById ? { referredById } : {}) } };
        },
        // Where the account was created from: IP, country, VPN check (flags risk, see security.ts).
        after: async (user, ctx) => {
          await safeAssess({
            userId: user.id,
            accountCountry: (user as { country?: string | null }).country,
            headers: ctx?.request?.headers ?? ctx?.headers,
            context: "signup",
          });
        },
      },
    },
    session: {
      create: {
        // Block frozen/banned accounts from logging in, and record the device.
        before: async (session) => {
          const [u] = await db
            .select({ status: schema.user.status })
            .from(schema.user)
            .where(eq(schema.user.id, session.userId))
            .limit(1);
          if (u && u.status !== "active") {
            throw new APIError("FORBIDDEN", { message: "This account is not active. Contact support." });
          }
        },
        // Every log-in: IP, country, VPN check.
        after: async (session, ctx) => {
          const [u] = await db.select({ country: schema.user.country }).from(schema.user).where(eq(schema.user.id, session.userId)).limit(1);
          await safeAssess({
            userId: session.userId,
            accountCountry: u?.country,
            headers: ctx?.request?.headers ?? ctx?.headers,
            context: "login",
            userAgent: session.userAgent,
          });
        },
      },
    },
  },

  // Phone verification is only for logged-in users adding a number to their account.
  // The plugin's other features (phone log-in, phone password reset) are switched off here.
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      const path = ctx.path;
      if (path === "/sign-in/phone-number" || path === "/phone-number/request-password-reset" || path === "/phone-number/reset-password") {
        throw new APIError("NOT_FOUND", { message: "Not available." });
      }
      if (path !== "/phone-number/send-otp" && path !== "/phone-number/verify") return;

      const session = await getSessionFromCtx(ctx);
      if (!session) throw new APIError("UNAUTHORIZED", { message: "Log in first." });
      const body = (ctx.body ?? {}) as { phoneNumber?: string; updatePhoneNumber?: boolean };
      if (path === "/phone-number/verify" && body.updatePhoneNumber !== true) {
        throw new APIError("BAD_REQUEST", { message: "Invalid request." });
      }
      const [me] = await db
        .select({ country: schema.user.country, verified: schema.user.phoneNumberVerified })
        .from(schema.user)
        .where(eq(schema.user.id, session.user.id))
        .limit(1);
      if (me?.verified) throw new APIError("BAD_REQUEST", { message: "Your phone number is already verified." });

      const e164 = toE164(body.phoneNumber ?? "");
      if (!e164 || e164 !== body.phoneNumber) throw new APIError("BAD_REQUEST", { message: "Enter a valid phone number." });
      if (!phoneMatchesCountry(e164, me?.country)) {
        throw new APIError("BAD_REQUEST", { message: `Use a phone number from your account country (${me?.country ?? "not set"}).` });
      }
      if (path === "/phone-number/send-otp") {
        const [taken] = await db.select({ id: schema.user.id }).from(schema.user).where(eq(schema.user.phoneNumber, e164)).limit(1);
        if (taken) throw new APIError("BAD_REQUEST", { message: "This number is already used by another account." });
      }
    }),
  },

  plugins: [
    // "Email me a sign-in link": log in without a password. Only for existing accounts –
    // new people still sign up normally (country + 18+ confirmation).
    magicLink({
      disableSignUp: true,
      expiresIn: 15 * 60,
      sendMagicLink: async ({ email, url }) => {
        const [u] = await db
          .select({ status: schema.user.status })
          .from(schema.user)
          .where(eq(schema.user.email, email.trim().toLowerCase()))
          .limit(1);
        // Same reply either way, so nobody can test which emails have accounts.
        if (!u || u.status !== "active") return;
        await sendSignInLinkEmail(email, url);
      },
    }),
    phoneNumber({
      sendOTP: async ({ phoneNumber, code }) => {
        await sendSms(phoneNumber, `Your DaxLab Surveys code is ${code}. It expires in 10 minutes. Never share it.`);
      },
      phoneNumberValidator: (p) => {
        const e164 = toE164(p);
        return !!e164 && isAllowedPhone(e164);
      },
      expiresIn: 600,
      allowedAttempts: 5,
      // One-time +100 pts bonus for verifying a phone.
      callbackOnVerification: async ({ user }) => {
        const refId = `phone_bonus:${user.id}`;
        const [already] = await db
          .select({ id: schema.ledgerEntry.id })
          .from(schema.ledgerEntry)
          .where(and(eq(schema.ledgerEntry.userId, user.id), eq(schema.ledgerEntry.refId, refId)))
          .limit(1);
        if (already) return;
        await db.insert(schema.ledgerEntry).values({
          userId: user.id, amountPts: PHONE_BONUS_PTS, type: "bonus", status: "available", refId, note: "Phone verified bonus",
        });
      },
    }),
    nextCookies(), // lets server actions set the login cookie (keep last)
  ],
});

export type Session = typeof auth.$Infer.Session;
