import Link from "next/link";
import { IconArrowRight } from "@/components/Icons";
import { enabledOfferwalls } from "@/lib/offerwalls";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Offers – DaxLab Surveys" };

export default async function OffersPage() {
  await requireUser();
  const walls = enabledOfferwalls();
  return (
    <div className="mx-auto flex w-full max-w-[1000px] flex-col gap-4 px-4 pb-8 pt-6 sm:px-6 lg:pt-10">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-extrabold tracking-tight">Offers</h1>
        <p className="text-sm leading-snug text-muted">
          More ways to earn: try apps and games, finish tasks and take extra surveys from our partners. Points land in your balance when the partner confirms you finished.
        </p>
      </header>
      {walls.length === 0 ? (
        <section className="rounded-card border border-line bg-white p-5">
          <p className="font-semibold">Offer walls are coming soon</p>
          <p className="mt-1 text-sm leading-snug text-muted">We are switching them on one by one. Surveys on the Earn tab are live right now.</p>
          <Link href="/earn" className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-brand-strong">
            Go to surveys <IconArrowRight size={16} />
          </Link>
        </section>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {walls.map((w) => (
            <Link key={w.id} href={`/offers/${w.id}`} className="flex items-center justify-between gap-3 rounded-card border border-line bg-white p-5 transition-colors hover:border-brand">
              <span className="flex flex-col gap-0.5">
                <span className="font-bold">{w.name}</span>
                <span className="text-sm text-muted">{w.blurb}</span>
              </span>
              <IconArrowRight />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
