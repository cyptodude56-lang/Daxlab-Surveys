import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { getDb, schema } from "@/db";
import { getSurvey, mockEnabled } from "@/lib/providers/mock";
import { safeAssess } from "@/lib/security";
import { requireUser } from "@/lib/session";
import { MockSurvey } from "./MockSurvey";

export const metadata = { title: "Survey – DaxLab Surveys" };

export default async function SurveyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await requireUser();
  if (!mockEnabled()) notFound(); // the mock surveys do not exist in production unless ENABLE_MOCK=1
  const survey = getSurvey(id);
  if (!survey) notFound();
  // Record that the user started this survey (used for speed checks and missing-credit claims).
  const check = await safeAssess({ userId: me.id, accountCountry: me.country, headers: await headers(), context: "survey" });
  if (check?.block) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-[440px] flex-col justify-center gap-3 px-6 text-center">
        <h1 className="text-2xl font-extrabold">Can&apos;t start this survey</h1>
        <p className="text-muted">{check.block}</p>
      </main>
    );
  }
  await getDb().insert(schema.surveyAttempt).values({ userId: me.id, provider: survey.provider, surveyId: survey.id });
  return <MockSurvey id={survey.id} points={survey.points} />;
}
