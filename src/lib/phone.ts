// Phone rules for DaxLab. Only countries we accept can receive SMS codes
// (this also blocks "SMS pumping" fraud to premium-rate numbers elsewhere).
export const DIAL_CODES: Record<string, string> = {
  "United States": "+1",
  Canada: "+1",
  "United Kingdom": "+44",
  Australia: "+61",
  Germany: "+49",
  France: "+33",
  Netherlands: "+31",
  Brazil: "+55",
  Mexico: "+52",
  Argentina: "+54",
  Colombia: "+57",
  Chile: "+56",
  "South Africa": "+27",
  Egypt: "+20",
};

/** Normalises "+1 (555) 123-4567" → "+15551234567". Returns null if it can't be a valid number. */
export function toE164(raw: string) {
  const digits = raw.replace(/[^\d+]/g, "");
  const e164 = digits.startsWith("+") ? "+" + digits.slice(1).replace(/\+/g, "") : null;
  return e164 && /^\+[1-9]\d{7,14}$/.test(e164) ? e164 : null;
}

export function isAllowedPhone(e164: string) {
  return Object.values(DIAL_CODES).some((code) => e164.startsWith(code));
}

/** The phone's country code must match the account's country. */
export function phoneMatchesCountry(e164: string, country: string | null | undefined) {
  const code = country ? DIAL_CODES[country] : undefined;
  return !!code && e164.startsWith(code);
}
