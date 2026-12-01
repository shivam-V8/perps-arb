import { describe, expect, it } from "vitest";
import { renderResumePdf, resumeFileName } from "./resume-pdf";

describe("résumé PDF", () => {
  it("renders a PDF", async () => {
    const pdf = await renderResumePdf(
      {
        headline: "Senior Product Designer",
        summary: "Designer with 8 years in fintech.",
        skills: ["Figma", "Design systems"],
        experience: [{ title: "Senior Product Designer", company: "Fieldwork", start: "2022", end: "Present", highlights: ["Led the design system"] }],
        education: ["BA Communication Design"],
      },
      { name: "Maya Fernandes", email: "maya@example.com", location: "Lisbon" },
    );
    expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
    expect(pdf.length).toBeGreaterThan(1000);
  });

  it("makes a safe file name", () => {
    expect(resumeFileName('Maya "Fern" Fernandes', "Orbit/Pay\r\n")).toBe("Maya Fern Fernandes - OrbitPay.pdf");
    expect(resumeFileName("", "")).toBe("Resume - Application.pdf");
  });
});
