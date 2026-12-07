import Link from "next/link";
import { notFound } from "next/navigation";
import { IconBack } from "@/components/Icons";
import { getOfferwall, offerwallUrl } from "@/lib/offerwalls";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Offer wall – DaxLab Surveys" };

export default async function OfferwallPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await requireUser();
  const wall = getOfferwall(id);
  if (!wall) notFound(); // unknown wall, or its embed URL is not configured
  const src = offerwallUrl(wall, me.id);
  if (!src) notFound();
  return (
    <div className="mx-auto flex w-full max-w-[1000px] flex-col gap-3 px-4 pb-8 pt-6 sm:px-6 lg:pt-10">
      <Link href="/offers" className="inline-flex items-center gap-1 text-sm font-bold text-brand-strong">
        <IconBack size={16} /> All offers
      </Link>
      <h1 className="text-2xl font-extrabold tracking-tight">{wall.name}</h1>
      <p className="-mt-1 text-sm leading-snug text-muted">{wall.blurb}. Points are added to your balance once {wall.name} confirms a finished offer - some offers take a few days to confirm.</p>
      <iframe
        src={src}
        title={`${wall.name} offer wall`}
        className="h-[75dvh] w-full rounded-card border border-line bg-white"
        sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
        referrerPolicy="no-referrer"
      />
    </div>
  );
}
