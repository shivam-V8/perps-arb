import { Document, Font, Page, renderToBuffer, StyleSheet, Text, View } from "@react-pdf/renderer";
import type { TailoredResume } from "@/db/schema";

// never break words across lines (skills like "Kubernetes" must stay searchable)
Font.registerHyphenationCallback((word) => [word]);

/**
 * A plain one-column résumé PDF: built-in Helvetica, real text (no images), simple
 * headings, so applicant-tracking systems can read every line.
 */
const styles = StyleSheet.create({
  page: { paddingTop: 40, paddingBottom: 40, paddingHorizontal: 46, fontFamily: "Helvetica", fontSize: 10, lineHeight: 1.35, color: "#111" },
  name: { fontFamily: "Helvetica-Bold", fontSize: 20, lineHeight: 1.2 },
  headline: { fontSize: 11.5, marginTop: 4, color: "#333" },
  contact: { fontSize: 9.5, marginTop: 4, color: "#444" },
  section: { marginTop: 14 },
  heading: { fontFamily: "Helvetica-Bold", fontSize: 10.5, letterSpacing: 0.8, borderBottomWidth: 0.75, borderBottomColor: "#999", paddingBottom: 2, marginBottom: 6 },
  role: { marginBottom: 8 },
  roleTop: { flexDirection: "row", justifyContent: "space-between" },
  roleTitle: { fontFamily: "Helvetica-Bold", fontSize: 10.5 },
  dates: { fontSize: 9.5, color: "#444" },
  company: { fontSize: 10, color: "#333", marginBottom: 2 },
  bullet: { flexDirection: "row", marginTop: 1.5 },
  dot: { width: 10 },
  bulletText: { flex: 1 },
  skills: { flexDirection: "row", flexWrap: "wrap" },
  skill: { marginRight: 6 },
});

export interface ResumeContact {
  name: string;
  email?: string;
  location?: string;
  linkedin?: string | null;
}

function ResumeDoc({ resume, contact }: { resume: TailoredResume; contact: ResumeContact }) {
  const contactLine = [contact.email, contact.location, contact.linkedin].filter(Boolean).join("  ·  ");
  return (
    <Document title={`${contact.name} - Résumé`} author={contact.name}>
      <Page size="A4" style={styles.page}>
        <Text style={styles.name}>{contact.name}</Text>
        {resume.headline ? <Text style={styles.headline}>{resume.headline}</Text> : null}
        {contactLine ? <Text style={styles.contact}>{contactLine}</Text> : null}

        {resume.summary ? (
          <View style={styles.section}>
            <Text style={styles.heading}>SUMMARY</Text>
            <Text>{resume.summary}</Text>
          </View>
        ) : null}

        {resume.experience.length ? (
          <View style={styles.section}>
            <Text style={styles.heading}>EXPERIENCE</Text>
            {resume.experience.map((e, i) => (
              <View key={i} style={styles.role} wrap={false}>
                <View style={styles.roleTop}>
                  <Text style={styles.roleTitle}>{e.title}</Text>
                  <Text style={styles.dates}>{[e.start, e.end].filter(Boolean).join(" – ")}</Text>
                </View>
                <Text style={styles.company}>{e.company}</Text>
                {e.highlights.map((h, j) => (
                  <View key={j} style={styles.bullet}>
                    <Text style={styles.dot}>•</Text>
                    <Text style={styles.bulletText}>{h}</Text>
                  </View>
                ))}
              </View>
            ))}
          </View>
        ) : null}

        {resume.skills.length ? (
          <View style={styles.section}>
            <Text style={styles.heading}>SKILLS</Text>
            <View style={styles.skills}>
              {resume.skills.map((sk, i) => (
                <Text key={i} style={styles.skill} wrap={false}>
                  {i ? `·  ${sk}` : sk}
                </Text>
              ))}
            </View>
          </View>
        ) : null}

        {resume.education.length ? (
          <View style={styles.section}>
            <Text style={styles.heading}>EDUCATION</Text>
            {resume.education.map((ed, i) => (
              <Text key={i}>{ed}</Text>
            ))}
          </View>
        ) : null}
      </Page>
    </Document>
  );
}

export function renderResumePdf(resume: TailoredResume, contact: ResumeContact): Promise<Buffer> {
  return renderToBuffer(<ResumeDoc resume={resume} contact={contact} />);
}

/** "Maya Fernandes - Orbit Pay.pdf", safe for a Content-Disposition header. */
export function resumeFileName(name: string, company: string): string {
  const clean = (s: string) => s.replace(/[^\p{L}\p{N} .&-]+/gu, "").replace(/\s+/g, " ").trim().slice(0, 50);
  return `${clean(name) || "Resume"} - ${clean(company) || "Application"}.pdf`;
}
