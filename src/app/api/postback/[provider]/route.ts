import { NextResponse } from "next/server";
import { handlePostback } from "@/lib/postback";

export async function POST(req: Request, ctx: { params: Promise<{ provider: string }> }) {
  const { provider } = await ctx.params;
  const { status, body } = await handlePostback(provider, await req.text(), req.headers.get("x-signature"));
  return NextResponse.json(body, { status });
}
