// Temporary demo account until auth + database are wired (Phases 2–3).

export type ActivityStatus = "pending" | "credited" | "withdrawal" | "reversed";

export type Activity = { id: string; label: string; when: string; status: ActivityStatus; points: number };

export const demoUser = {
  name: "Alex K.",
  initials: "AK",
  country: "United States",
  memberSince: "Oct 2026",
  availablePts: 4250,
  pendingPts: 650,
  completed: 12,
  earnedUsd: 6.8,
  trustLevel: "Bronze" as const,
  nextLevel: "Silver",
  nextLevelProgress: 55,
  streakDays: 3,
  profileDone: 2,
  profileTotal: 5,
};

export const demoActivity: Activity[] = [
  { id: "a1", label: "Survey #48213", when: "Today, 09:14", status: "pending", points: 650 },
  { id: "a2", label: "Survey #49250", when: "Yesterday", status: "credited", points: 380 },
  { id: "a3", label: "PayPal withdrawal", when: "Oct 17", status: "withdrawal", points: -2000 },
  { id: "a4", label: "Survey #49618", when: "Oct 15", status: "reversed", points: -1750 },
];

export const fmtPts = (n: number) => n.toLocaleString("en-US");
