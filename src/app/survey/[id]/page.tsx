import { notFound } from "next/navigation";
import { getDb, schema } from "@/db";
import { getSurvey } from "@/lib/providers/mock";
import { requireUser } from "@/lib/session";
import { MockSurvey } from "./MockSurvey";

export const metadata = { title: "Survey – DaxLab Surveys" };

export default async function SurveyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await requireUser();
  const survey = getSurvey(id);
  if (!survey) notFound();
  // Record that the user started this survey (used for speed checks and missing-credit claims).
  await getDb().insert(schema.surveyAttempt).values({ userId: me.id, provider: survey.provider, surveyId: survey.id });
  return <MockSurvey id={survey.id} points={survey.points} />;
}
