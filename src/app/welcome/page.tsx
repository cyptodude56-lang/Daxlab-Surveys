import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { LogoMark } from "@/components/Logo";
import { auth } from "@/lib/auth";
import { getSession } from "@/lib/session";
import { COUNTRIES } from "@/lib/countries";

export const metadata = { title: "Finish setting up – DaxLab Surveys" };

// Shown once after Google sign-in: Google doesn't tell us country or age confirmation.
async function finish(formData: FormData) {
  "use server";
  const country = String(formData.get("country") ?? "");
  if (!COUNTRIES.includes(country) || formData.get("adult") !== "on") redirect("/welcome?error=1");
  await auth.api.updateUser({ body: { country, adultConfirmed: true }, headers: await headers() });
  redirect("/earn");
}

export default async function WelcomePage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.user.country && session.user.adultConfirmed) redirect("/earn");
  const { error } = await searchParams;

  return (
    <main className="mx-auto flex min-h-screen max-w-[440px] flex-col gap-5 px-6 py-7">
      <div className="flex items-center gap-2.5">
        <LogoMark size={34} />
        <span className="text-lg font-extrabold tracking-tight">DaxLab <span className="text-brand-strong">Surveys</span></span>
      </div>
      <div className="mt-2 flex flex-col gap-1.5">
        <h1 className="text-[30px] font-extrabold tracking-tight">One last step</h1>
        <p className="text-[15px] text-muted">Tell us where you live so we can show you the right surveys.</p>
      </div>
      <form action={finish} className="flex flex-col gap-3.5">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="country" className="text-sm font-semibold">Country</label>
          <select id="country" name="country" defaultValue="United States"
            className="h-[50px] rounded-xl border-[1.5px] border-line bg-white px-3.5 text-base focus:border-brand">
            {COUNTRIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
        <label className="flex items-start gap-2.5 text-sm leading-snug text-muted">
          <input name="adult" type="checkbox" required className="mt-0.5 h-5 w-5 flex-none accent-brand" />
          <span>I&apos;m 18 or older and agree to the Terms and Privacy Policy.</span>
        </label>
        {error && <p role="alert" className="text-sm font-semibold">Please choose your country and confirm you&apos;re 18 or older.</p>}
        <button type="submit" className="h-[54px] rounded-btn bg-cta text-[17px] font-extrabold text-on-cta transition-colors hover:bg-cta-hover">
          Start earning
        </button>
      </form>
    </main>
  );
}
