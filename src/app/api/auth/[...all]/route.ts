import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth";

// All Better Auth endpoints live under /api/auth/* (sign-up, sign-in, Google callback, verify-email…)
export const { GET, POST } = toNextJsHandler(auth);
