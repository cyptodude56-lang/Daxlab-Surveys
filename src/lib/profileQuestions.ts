// Profile questions shown on Profile → Profile questions.
// Keys are stored in the profile_answer table; keep them stable once live.
export type ProfileQuestion = { key: string; label: string; options: string[] };

const years = Array.from({ length: 2008 - 1940 + 1 }, (_, i) => String(2008 - i)); // 18+ only

export const PROFILE_QUESTIONS: ProfileQuestion[] = [
  { key: "birth_year", label: "What year were you born?", options: years },
  { key: "gender", label: "What is your gender?", options: ["Female", "Male", "Non-binary", "Prefer not to say"] },
  {
    key: "education",
    label: "What is the highest level of education you've completed?",
    options: ["Primary school", "High school", "Some college / diploma", "Bachelor's degree", "Master's degree", "Doctorate", "Prefer not to say"],
  },
  {
    key: "employment",
    label: "What is your employment status?",
    options: ["Employed full-time", "Employed part-time", "Self-employed", "Student", "Unemployed", "Retired", "Homemaker", "Prefer not to say"],
  },
  {
    key: "income",
    label: "What is your yearly household income (USD)?",
    options: ["Under $15,000", "$15,000 – $29,999", "$30,000 – $49,999", "$50,000 – $74,999", "$75,000 – $99,999", "$100,000 – $149,999", "$150,000 or more", "Prefer not to say"],
  },
  { key: "household_size", label: "How many people live in your household?", options: ["1", "2", "3", "4", "5", "6 or more"] },
  { key: "children", label: "Do you have children under 18 living with you?", options: ["Yes", "No", "Prefer not to say"] },
  { key: "home", label: "Do you own or rent your home?", options: ["Own", "Rent", "Live with family", "Other"] },
  {
    key: "industry",
    label: "Which industry do you work in?",
    options: ["Technology", "Healthcare", "Education", "Finance / Banking", "Retail", "Manufacturing", "Government", "Hospitality", "Transport / Logistics", "Other", "Not working"],
  },
  {
    key: "devices",
    label: "Which device do you mostly use to go online?",
    options: ["Android phone", "iPhone", "Windows computer", "Mac", "Tablet"],
  },
];
