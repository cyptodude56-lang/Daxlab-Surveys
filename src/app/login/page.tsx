import { AuthForm } from "@/components/AuthForm";

export const metadata = { title: "Log in – DaxLab Surveys" };

const MESSAGES: Record<string, string> = {
  account_not_linked: "This email is already registered. Log in with your password, then try Google again.",
  access_denied: "Google sign-in was cancelled.",
  INVALID_TOKEN: "That sign-in link has expired or was already used. Request a new one.",
  EXPIRED_TOKEN: "That sign-in link has expired. Request a new one.",
  new_user_signup_disabled: "There's no account for that email yet. Create one to get started.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const message = error ? (MESSAGES[error] ?? "Something went wrong signing you in. Please try again.") : undefined;
  return <AuthForm mode="login" initialError={message} />;
}
