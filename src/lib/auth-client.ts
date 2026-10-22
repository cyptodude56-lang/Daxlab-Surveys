import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields, magicLinkClient, phoneNumberClient } from "better-auth/client/plugins";
import type { auth } from "./auth";

// Browser-side helpers: authClient.signUp.email, signIn.email, signIn.social, signOut…
export const authClient = createAuthClient({
  plugins: [inferAdditionalFields<typeof auth>(), phoneNumberClient(), magicLinkClient()],
});
