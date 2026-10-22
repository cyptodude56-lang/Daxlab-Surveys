import { AuthForm } from "@/components/AuthForm";
import { RefCookie } from "@/components/profile/RefCookie";

export const metadata = { title: "Sign up – DaxLab Surveys" };

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ ref?: string }> }) {
  const { ref } = await searchParams;
  return (
    <>
      <RefCookie code={ref} />
      <AuthForm mode="signup" />
    </>
  );
}
