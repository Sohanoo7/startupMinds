export const demoStartups = [
  {
    id: "gridleaf",
    name: "Gridleaf Energy",
    initials: "GE",
    sector: "CleanTech",
    stage: "Seed",
    status: "In review",
    city: "Bengaluru",
    tagline: "Predictive monitoring for commercial solar assets.",
    traction: "24 sites monitored · ₹18L annual recurring revenue",
    ask: "₹2.4Cr",
    pitch: "Commercial solar operators often discover equipment failures after energy production drops. Gridleaf monitors inverter and meter data to flag underperforming assets and help operators plan maintenance.",
    milestone: "Share the results of the 90-day solar monitoring pilot.",
  },
  {
    id: "ledgerlane",
    name: "LedgerLane",
    initials: "LL",
    sector: "FinTech",
    stage: "Pre-seed",
    status: "Investor interest",
    city: "Mumbai",
    tagline: "Automated reconciliation for small exporters.",
    traction: "8 pilot customers · 3 paid deployments",
    ask: "₹85L",
    pitch: "Small exporters reconcile invoices and international payments across spreadsheets and bank portals. LedgerLane matches incoming payments to invoices and highlights cases that need an accountant.",
    milestone: "Walk through the payment matching demo and pricing model.",
  },
  {
    id: "caremesh",
    name: "Caremesh",
    initials: "CM",
    sector: "HealthTech",
    stage: "Seed",
    status: "Due diligence",
    city: "Hyderabad",
    tagline: "Referral coordination for independent clinics.",
    traction: "12 partner clinics · 420 referrals coordinated",
    ask: "₹1.8Cr",
    pitch: "Independent clinics lose track of referrals when patients move between providers. Caremesh gives staff a shared queue for booking handoffs and tracking whether referrals were completed.",
    milestone: "Review the sample clinic rollout plan and retention figures.",
  },
] as const;

export const demoProfiles = {
  founder: { name: "Anika Rao", label: "Founder", organization: "Gridleaf Energy" },
  investor: { name: "Dev Mehta", label: "Investor", organization: "Harbor Seed Partners" },
  reviewer: { name: "Mira Sen", label: "Reviewer", organization: "StartupMinds Review Team" },
} as const;

export const founderChecklist = [
  "Complete the company profile",
  "Add traction and fundraising targets",
  "Attach the sample pitch outline",
  "Prepare the investor diligence checklist",
] as const;
