import sgMail from "@sendgrid/mail";

// Transactional email via SendGrid.
// EMAIL_FROM must be a sender you've verified in SendGrid
// (Settings → Sender Authentication: "Single Sender" for testing, "Domain Authentication" for launch).
const FROM = process.env.EMAIL_FROM ?? "";

let ready = false;
async function send(msg: { to: string; subject: string; text: string; html: string }) {
  if (!process.env.SENDGRID_API_KEY) throw new Error("SENDGRID_API_KEY is not set (.env.local)");
  if (!FROM) throw new Error("EMAIL_FROM is not set (.env.local) – use a sender verified in SendGrid");
  if (!ready) {
    sgMail.setApiKey(process.env.SENDGRID_API_KEY);
    ready = true;
  }
  try {
    await sgMail.send({ from: FROM, ...msg });
  } catch (e) {
    // SendGrid puts the useful reason in response.body.errors
    const detail = (e as { response?: { body?: { errors?: { message: string }[] } } }).response?.body?.errors?.map((x) => x.message).join("; ");
    throw new Error(`SendGrid error: ${detail ?? (e instanceof Error ? e.message : String(e))}`);
  }
}

export async function sendVerificationEmail(to: string, url: string) {
  await send({
    to,
    subject: "Verify your email – DaxLab Surveys",
    text: `Welcome to DaxLab Surveys!\n\nConfirm your email to start earning:\n${url}\n\nIf you didn't create an account, you can ignore this email.`,
    html: `<div style="font-family:-apple-system,Segoe UI,Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#111111">
  <h1 style="font-size:22px;margin:0 0 12px">Confirm your email</h1>
  <p style="font-size:16px;line-height:1.5;margin:0 0 20px">Welcome to DaxLab Surveys. Tap the button below to verify your email and start earning.</p>
  <a href="${url}" style="display:inline-block;background:#F97316;color:#111111;font-weight:700;text-decoration:none;padding:14px 24px;border-radius:12px">Verify email</a>
  <p style="font-size:13px;color:#666666;margin:20px 0 0">If you didn't create an account, you can ignore this email.</p>
</div>`,
  });
}

export async function sendWithdrawalCode(to: string, code: string, summary: string) {
  if (process.env.NODE_ENV !== "production") console.log(`\n[dev] Cash-out code for ${to}: ${code}  (${summary})\n`);
  try {
    await send({
      to,
      subject: `Your cash-out code: ${code}`,
      text: `Your DaxLab Surveys cash-out code is ${code}\n\nRequest: ${summary}\nThe code expires in 15 minutes. If you didn't request this, change your password and contact support.`,
      html: `<div style="font-family:-apple-system,Segoe UI,Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#111111">
  <h1 style="font-size:20px;margin:0 0 12px">Confirm your cash-out</h1>
  <p style="font-size:15px;margin:0 0 16px">Request: <strong>${summary}</strong></p>
  <p style="font-size:34px;font-weight:700;letter-spacing:6px;margin:0 0 16px">${code}</p>
  <p style="font-size:13px;color:#666666;margin:0">The code expires in 15 minutes. If you didn't request this, change your password and contact support.</p>
</div>`,
    });
  } catch (e) {
    console.error(`[email] Could not send cash-out code to ${to}:`, e instanceof Error ? e.message : e);
    if (process.env.NODE_ENV === "production") throw e;
  }
}

export async function sendPasswordResetEmail(to: string, url: string) {
  if (process.env.NODE_ENV !== "production") console.log(`\n[dev] Password reset link for ${to}:\n${url}\n`);
  try {
    await send({
      to,
      subject: "Reset your password – DaxLab Surveys",
      text: `Someone asked to reset the password for your DaxLab Surveys account.\n\nChoose a new password here (link valid for 1 hour):\n${url}\n\nIf this wasn't you, ignore this email – your password stays the same.`,
      html: `<div style="font-family:-apple-system,Segoe UI,Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#111111">
  <h1 style="font-size:22px;margin:0 0 12px">Reset your password</h1>
  <p style="font-size:16px;line-height:1.5;margin:0 0 20px">Tap the button to choose a new password. The link is valid for 1 hour.</p>
  <a href="${url}" style="display:inline-block;background:#F97316;color:#111111;font-weight:700;text-decoration:none;padding:14px 24px;border-radius:12px">Choose a new password</a>
  <p style="font-size:13px;color:#666666;margin:20px 0 0">If this wasn't you, ignore this email – your password stays the same.</p>
</div>`,
    });
  } catch (e) {
    console.error(`[email] Could not send reset email to ${to}:`, e instanceof Error ? e.message : e);
    if (process.env.NODE_ENV === "production") throw e;
  }
}

export async function sendSignInLinkEmail(to: string, url: string) {
  if (process.env.NODE_ENV !== "production") console.log(`\n[dev] Sign-in link for ${to}:\n${url}\n`);
  try {
    await send({
      to,
      subject: "Your sign-in link – DaxLab Surveys",
      text: `Tap this link to log in to DaxLab Surveys (valid for 15 minutes, works once):\n${url}\n\nIf you didn't ask for this, ignore this email – nobody can log in without the link.`,
      html: `<div style="font-family:-apple-system,Segoe UI,Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#111111">
  <h1 style="font-size:22px;margin:0 0 12px">Log in to DaxLab Surveys</h1>
  <p style="font-size:16px;line-height:1.5;margin:0 0 20px">Tap the button to log in. The link works once and expires in 15 minutes.</p>
  <a href="${url}" style="display:inline-block;background:#F97316;color:#111111;font-weight:700;text-decoration:none;padding:14px 24px;border-radius:12px">Log in</a>
  <p style="font-size:13px;color:#666666;margin:20px 0 0">If you didn't ask for this, ignore this email – nobody can log in without the link.</p>
</div>`,
    });
  } catch (e) {
    console.error(`[email] Could not send sign-in link to ${to}:`, e instanceof Error ? e.message : e);
    if (process.env.NODE_ENV === "production") throw e;
  }
}
