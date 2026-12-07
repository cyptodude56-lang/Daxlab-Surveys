// Offer walls: third-party walls (surveys, apps, games and tasks) shown to the
// user inside an iframe. A wall is OFF until its embed URL is set in the
// environment, so nothing here can appear in production by accident.
//
// Each network gives you an embed URL when you sign up as a publisher. Put
// {userId} in it where the network expects your user id - that is how their
// postback knows which DaxLab user to credit. Crediting itself still goes
// through /api/postback/<network>, which needs that network's adapter in
// src/lib/providers/ before the wall goes live for real users.

export type Offerwall = {
  id: string;
  name: string;
  blurb: string;
  /** Environment variable holding this wall's embed URL template. */
  envVar: string;
};

export const OFFERWALLS: Offerwall[] = [
  { id: "adgate", name: "AdGate Media", blurb: "Apps, games, surveys and sign-ups", envVar: "OFFERWALL_ADGATE_URL" },
  { id: "torox", name: "Torox", blurb: "Games and app offers, plus surveys", envVar: "OFFERWALL_TOROX_URL" },
  { id: "lootably", name: "Lootably", blurb: "Offers and survey routers in one wall", envVar: "OFFERWALL_LOOTABLY_URL" },
  { id: "wannads", name: "Wannads", blurb: "Surveys, offers and a daily survey router", envVar: "OFFERWALL_WANNADS_URL" },
];

/** Walls whose embed URL is configured - the only ones users can see. */
export function enabledOfferwalls(): Offerwall[] {
  return OFFERWALLS.filter((w) => (process.env[w.envVar] ?? "").trim().length > 0);
}

export function getOfferwall(id: string): Offerwall | undefined {
  return enabledOfferwalls().find((w) => w.id === id);
}

/** The wall URL for one user, with {userId} replaced. Null when not configured. */
export function offerwallUrl(wall: Offerwall, userId: string): string | null {
  const template = (process.env[wall.envVar] ?? "").trim();
  if (!template) return null;
  return template.replaceAll("{userId}", encodeURIComponent(userId));
}
