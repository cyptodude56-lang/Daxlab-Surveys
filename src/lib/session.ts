import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";

// cache(): the layout and the page share one session lookup per request.
export const getSession = cache(async () => auth.api.getSession({ headers: await headers() }));

/** Use in logged-in pages: sends visitors to /login, and new Google users to /welcome. */
export async function requireUser() {
  const session = await getSession();
  if (!session) redirect("/login");
  const u = session.user;
  if (!u.country || !u.adultConfirmed) redirect("/welcome");
  return u;
}
