import { NextResponse } from "next/server";
import { getSurvey, signMock } from "@/lib/providers/mock";
import { handlePostback, USER_SHARE } from "@/lib/postback";
import { getSession } from "@/lib/session";

// DEV ONLY: pretends to be the survey provider. It sends a signed postback
// through our real postback handler, exactly like CPX/BitLabs would.
export async function POST(req: Request) {
  if (process.env.NODE_ENV === "production" && process.env.ENABLE_MOCK !== "1") {
    return NextResponse.json({ ok: false }, { status: 404 });
  }
  const session = await getSession();
  if (!session) return NextResponse.json({ ok: false, error: "not logged in" }, { status: 401 });
  const { surveyId } = await req.json();
  const survey = getSurvey(String(surveyId));
  if (!survey) return NextResponse.json({ ok: false, error: "unknown survey" }, { status: 400 });

  const body = JSON.stringify({
    txId: `mock_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    userId: session.user.id,
    surveyId: survey.id,
    payoutUsd: survey.points / 1000 / USER_SHARE, // provider pays you; the user gets USER_SHARE of it
    status: "complete",
  });

  const { status, body: out } = await handlePostback("mock", body, signMock(body));
  return NextResponse.json(out, { status });
}
