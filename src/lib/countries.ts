// Countries DaxLab accepts at sign-up (tier 1 first). Edit to open or close markets.
export const COUNTRIES = [
  "United States", "Canada", "United Kingdom", "Australia", "Germany", "France",
  "Netherlands", "Brazil", "Mexico", "Argentina", "Colombia", "Chile", "South Africa", "Egypt",
];

// ISO codes – Vercel tells us the visitor's country as a 2-letter code.
export const COUNTRY_ISO: Record<string, string> = {
  "United States": "US", Canada: "CA", "United Kingdom": "GB", Australia: "AU", Germany: "DE", France: "FR",
  Netherlands: "NL", Brazil: "BR", Mexico: "MX", Argentina: "AR", Colombia: "CO", Chile: "CL", "South Africa": "ZA", Egypt: "EG",
};
export const SUPPORTED_ISO = new Set(Object.values(COUNTRY_ISO));

/** "Egypt" → "EG" (also accepts a code that's already ISO). */
export function toIso(country: string | null | undefined) {
  if (!country) return null;
  return COUNTRY_ISO[country] ?? (/^[A-Z]{2}$/.test(country) ? country : null);
}
