// FAQ shown on Profile → Help & FAQ. Numbers come from src/lib/payouts.ts.
import { FIRST_REVIEW_HOURS, MIN_PAYOUT_USD, POINTS_PER_USD, REFERRAL_BONUS_PTS, REVIEW_HOURS, STREAK_BONUS_PTS, STREAK_DAYS, TRUST_LIMITS } from "./payouts";

export type Faq = { q: string; a: string };
export type FaqGroup = { title: string; items: Faq[] };

export const TOP_QUESTIONS: Faq[] = [
  {
    q: "Who can join DaxLab Surveys?",
    a: "Anyone 18 or older living in a supported country (United States, Canada, United Kingdom, Australia, Western Europe, Latin America, South Africa, Egypt and more). One account per person.",
  },
  {
    q: "How much can I earn?",
    a: "Each survey shows its points before you start – usually 100 points = $1.00. Earnings depend on how many surveys you qualify for, which depends on your country and profile.",
  },
  {
    q: "Why do companies pay for my opinion?",
    a: "Brands and researchers use survey answers to design products, test ads and understand customers. Our research partners pay us for each completed survey, and we share that with you as points.",
  },
];

export const FAQ_GROUPS: FaqGroup[] = [
  {
    title: "Membership",
    items: [
      { q: "Is it free to join?", a: "Yes. DaxLab Surveys is free. We will never ask you to pay to take surveys or to cash out." },
      { q: "Can I have more than one account?", a: "No. One account per person, device and payout method. Duplicate accounts are closed and their balance may be forfeited." },
      { q: "Can I use a VPN?", a: "No. VPNs and proxies hide your real location, which survey partners don't allow. Completions made through a VPN are usually reversed." },
    ],
  },
  {
    title: "Account settings",
    items: [
      { q: "How do I verify my account?", a: "Confirm your email when you sign up. Then add your mobile number in Profile → Verification: we text you a 6-digit code, and you get a one-time +100 pts bonus once it’s verified. The number must be from your account country." },
      { q: "How do I change my password?", a: "Log out, tap “Forgot password?” on the log-in page and follow the link we email you. The link works for 1 hour, and you’ll be logged out on all devices after the change." },
      { q: "How do I delete my account?", a: "Contact support from the Help page. We'll delete your data in line with our Privacy Policy." },
    ],
  },
  {
    title: "Points",
    items: [
      { q: "What are points worth?", a: "100 points = $1.00 USD." },
      { q: "Why are my points “pending”?", a: "Partners confirm each completion before it's final. Points move from pending to available after 24 hours." },
      { q: "How does the daily streak work?", a: `Complete at least one survey a day (days are counted in UTC). On day ${STREAK_DAYS} in a row you get +${STREAK_BONUS_PTS} pts, then the streak starts over. Miss a day and it resets.` },
      { q: "How do referrals work?", a: `Share your link from Profile → Invite friends. When a friend who joined with it gets their first cash-out paid, you get $${(REFERRAL_BONUS_PTS / POINTS_PER_USD).toFixed(2)} (${REFERRAL_BONUS_PTS.toLocaleString("en-US")} pts). Self-referrals and shared devices or wallets don't count.` },
      { q: "Why were my points reversed?", a: "A partner can reverse a completion if answers were rushed, inconsistent, or taken through a VPN. Read each question carefully and answer honestly." },
    ],
  },
  {
    title: "Surveys",
    items: [
      { q: "Why was I screened out?", a: "Researchers look for specific groups of people. If you don't match, the survey ends early. It's normal – try the next one, and complete your profile questions to get better matches." },
      { q: "How do I get more surveys?", a: "Answer all the profile questions, take surveys regularly, and answer carefully. Accounts with a clean history get matched more often." },
      { q: "A survey didn't credit me. What now?", a: "Points can take a few minutes to appear. If they're still missing after 24 hours, contact support with the Survey ID." },
    ],
  },
  {
    title: "Cash-outs",
    items: [
      { q: "How do I cash out?", a: "Go to Cash out, choose the USDT network (Solana, BEP-20 or TRC-20), paste your wallet address, pick an amount and confirm with the code we email you. Double-check the network – crypto sent to the wrong network can't be recovered." },
      { q: "What is the minimum cash-out?", a: `$${MIN_PAYOUT_USD}. New accounts can cash out up to $${TRUST_LIMITS.bronze} at a time; the limit grows (up to $${TRUST_LIMITS.gold}) as your account builds a clean history.` },
      { q: "How long do payouts take?", a: `Cash-outs are reviewed for security within ${REVIEW_HOURS} hours, then sent. Your first cash-out can take up to ${FIRST_REVIEW_HOURS} hours.` },
    ],
  },
];
