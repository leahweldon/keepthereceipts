import type { Tag, Win, Size } from "./types";
import { toISO } from "./stats";

const RAW: [number, string, Tag[], Size, (string | undefined)?, (string | undefined)?][] = [
  [3, "Shipped dark mode for the settings page", ["shipped"], 3, "Top requested feature last quarter", "Design team"],
  [8, "Fixed flaky checkout e2e test", ["fixed"], 2, "CI green rate up from 82% to 97%"],
  [12, "Paired with new intern on her first PR", ["mentored", "helped"], 2, undefined, "Aisha"],
  [17, "Gave a lightning talk on React Query", ["spoke", "learned"], 3, "40 people at eng all-hands"],
  [23, "Led the bug bash for v2.4 release", ["led"], 4, "Triaged 31 bugs in one afternoon", "QA + Product"],
  [29, "Learned Playwright and wrote our first visual test", ["learned"], 2],
  [34, "Cut dashboard load time by 1.2s", ["shipped", "fixed"], 5, "p75 LCP 3.1s → 1.9s"],
  [40, "Wrote onboarding doc for local dev setup", ["helped"], 2, "New hires set up in under an hour"],
  [46, "Fixed timezone bug in billing emails", ["fixed"], 3, "Stopped ~200 support tickets/month"],
  [53, "Ran the team retro", ["led"], 2],
  [60, "Shipped CSV export for reports", ["shipped"], 3, "Unblocked two enterprise deals", "Sales"],
  [68, "Reviewed 25 PRs during release week", ["helped"], 2],
  [75, "Completed AWS Cloud Practitioner", ["learned"], 3],
  [83, "Mentored bootcamp students at a weekend hackathon", ["mentored", "spoke"], 3, undefined, "Women Who Code"],
  [91, "Migrated auth service to new SDK", ["shipped"], 4, "Removed 3k lines of legacy code"],
  [99, "Fixed memory leak in websocket client", ["fixed"], 4, "Crash rate down 60%"],
  [110, "Presented the Q2 roadmap demo to leadership", ["spoke"], 4],
  [124, "Led accessibility audit of the signup flow", ["led", "learned"], 4, "Fixed 18 WCAG issues"],
  [140, "Answered questions in #help-frontend all week", ["helped"], 1],
  [165, "Shipped my first feature: saved searches", ["shipped"], 3, "Used by 12% of users in week one"],
];

export function makeSampleWins(now = new Date()): Win[] {
  return RAW.map(([daysAgo, title, tags, size, impact, who], i) => {
    const d = new Date(now);
    d.setDate(d.getDate() - daysAgo);
    return {
      id: `sample-${i + 1}`,
      date: toISO(d),
      title,
      tags,
      size,
      impact,
      who,
      createdAt: d.toISOString(),
    };
  });
}
