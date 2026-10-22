import { ResetPasswordForm } from "@/components/PasswordReset";

export const metadata = { title: "New password – DaxLab Surveys" };

// The email link goes to /api/auth/reset-password/<token>, which checks the token
// and redirects here with ?token=… (or ?error=INVALID_TOKEN).
export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string; error?: string }> }) {
  const { token, error } = await searchParams;
  return <ResetPasswordForm token={token} invalid={!!error} />;
}
