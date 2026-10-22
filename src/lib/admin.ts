import { redirect } from "next/navigation";
import { getDb, schema } from "@/db";
import { getSession } from "./session";

/** Emails listed in ADMIN_EMAILS (comma-separated, in .env.local) are admins, as is anyone with role = admin. */
export function isAdminEmail(email: string) {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
    .includes(email.toLowerCase());
}

/** True for accounts that may open /admin. */
export function isAdmin(u: { email: string; role?: string | null }) {
  return u.role === "admin" || isAdminEmail(u.email);
}

export async function requireAdmin() {
  const session = await getSession();
  if (!session) redirect("/login");
  const u = session.user;
  if (!isAdmin(u)) redirect("/earn");
  return u;
}

export async function audit(adminId: string, action: string, targetType: string, targetId: string | number, details?: string) {
  await getDb().insert(schema.adminAudit).values({ adminId, action, targetType, targetId: String(targetId), details });
}
