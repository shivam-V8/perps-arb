import { describe, expect, it } from "vitest";
import type { CandidateProfile } from "@/lib/types";
import { COMMON_QUESTIONS, sanitizeTailored, tidyAnswers } from "./apply-kit";

const cand: CandidateProfile = {
  full_name: "Maya Fernandes",
  email: "maya@example.com",
  headline: "Senior Product Designer",
  summary: "Designer with 8 years in fintech.",
  fields: ["design"],
  skills: ["Figma", "Design systems", "User research"],
  experience: [
    { title: "Senior Product Designer", company: "Fieldwork", start: "2022", end: "Present", highlights: ["Led the design system"] },
    { title: "Product Designer", company: "Lumen Pay", start: "2019", end: "2022", highlights: ["Designed card flows"] },
  ],
  education: ["BA Communication Design"],
  location: "Lisbon",
  remote_pref: "remote",
  seniority: "senior",
  salary_min: null,
  salary_currency: "EUR",
  visible_to_recruiters: false,
};

describe("sanitizeTailored", () => {
  it("drops invented employers and skills, keeps profile dates, titles and education", () => {
    const out = sanitizeTailored(
      {
        headline: "Product Designer for payments",
        summary: "Tailored summary.",
        skills: ["Design systems", "Figma", "Kubernetes", "User Research"],
        experience: [
          { title: "Product Designer", company: "Lumen Pay", highlights: ["Designed card management flows for 2M users"] },
          { title: "Head of Design", company: "Google", highlights: ["Invented"] },
          { title: "senior product designer", company: "fieldwork", highlights: ["Led a 60-component design system"] },
        ],
      },
      cand,
    );
    expect(out.experience.map((e) => [e.title, e.company, e.start, e.end])).toEqual([
      ["Senior Product Designer", "Fieldwork", "2022", "Present"],
      ["Product Designer", "Lumen Pay", "2019", "2022"],
    ]);
    expect(out.experience[0].highlights).toEqual(["Led a 60-component design system"]);
    expect(out.skills).toEqual(["Design systems", "Figma", "User Research"]);
    expect(out.education).toEqual(cand.education);
    expect(out.headline).toBe("Product Designer for payments");
  });

  it("keeps roles the model left out, with their original bullets", () => {
    const out = sanitizeTailored({ headline: "", summary: "", skills: [], experience: [{ title: "Product Designer", company: "Lumen Pay", highlights: [] }] }, cand);
    expect(out.experience.map((e) => e.company)).toEqual(["Fieldwork", "Lumen Pay"]);
    expect(out.experience[1].highlights).toEqual(["Designed card flows"]);
    expect(out.headline).toBe(cand.headline);
    expect(out.skills).toEqual(cand.skills);
  });

  it("never writes bullets for a role that has none in the profile", () => {
    const bare = { ...cand, experience: [...cand.experience, { title: "Engineer", company: "Amazon", start: "2017", end: "2019", highlights: [] }] };
    const out = sanitizeTailored(
      { headline: "", summary: "", skills: [], experience: [{ title: "Engineer", company: "Amazon", highlights: ["Built engineering experience at large scale"] }] },
      bare,
    );
    expect(out.experience.find((e) => e.company === "Amazon")?.highlights).toEqual([]);
  });
});

describe("tidyAnswers", () => {
  it("returns every common question in order and blanks the ones only the user can answer", () => {
    const out = tidyAnswers(COMMON_QUESTIONS.map((q) => ({ question: q, answer: `model answer to ${q}` })));
    expect(out.map((a) => a.question)).toEqual(COMMON_QUESTIONS);
    expect(out.slice(0, 3).every((a) => a.answer.startsWith("model answer"))).toBe(true);
    expect(out.slice(3).every((a) => a.answer === "")).toBe(true);
  });
});
