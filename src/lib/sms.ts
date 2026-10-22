// Sends SMS. Uses Twilio's Messaging API when TWILIO_* keys are in .env.local.
// Without keys: in development the code is printed in the terminal; in production sending fails.
export async function sendSms(to: string, body: string) {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM; // a Twilio phone number or Messaging Service SID (MG…)

  if (process.env.NODE_ENV !== "production") console.log(`\n[dev] SMS to ${to}: ${body}\n`);
  if (!sid || !token || !from) {
    if (process.env.NODE_ENV === "production") throw new Error("SMS is not configured (TWILIO_* in env)");
    return;
  }

  const params = new URLSearchParams({ To: to, Body: body });
  params.set(from.startsWith("MG") ? "MessagingServiceSid" : "From", from);
  const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
    method: "POST",
    headers: {
      Authorization: "Basic " + Buffer.from(`${sid}:${token}`).toString("base64"),
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params,
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { message?: string };
    console.error(`[sms] Twilio error for ${to}:`, err.message ?? res.status);
    if (process.env.NODE_ENV === "production") throw new Error("Could not send the SMS. Please try again.");
  }
}
