import type React from "react";
import { Document, Page, Text, View, StyleSheet, Image, pdf } from "@react-pdf/renderer";
import { QRCodeSVG } from "qrcode.react";
import { renderToString } from "react-dom/server";
import { COMPANY } from "@/lib/constants";
import logo from "@/assets/sk-logo-transparent.png";
import seal from "@/assets/seal.jpg";
import msmeLogo2 from "@/assets/msme-logo2.jpeg";
import skyrovixLogo from "@/assets/skyrovix-logo-transparent.png";
import sigFounder from "@/assets/sig-hari-transparent.png";
import yrTech from "@/assets/yr-tech logo.png";
import vinix from "@/assets/vinix.png";
import { EMAIL_ASSETS } from "@/lib/email-assets";

const logoImg = EMAIL_ASSETS?.logo || logo;
const skyrovixLogoImg = EMAIL_ASSETS?.skyrovixLogo || skyrovixLogo;
const sealImg = EMAIL_ASSETS?.seal || seal;
const msmeLogo2Img = EMAIL_ASSETS?.msmeLogo2 || msmeLogo2;
const sigFounderImg = EMAIL_ASSETS?.sigFounder || sigFounder;
const sigCofounderImg = EMAIL_ASSETS?.sigCofounder || sigFounderImg;
const yrTechImg = EMAIL_ASSETS?.yrTech || yrTech;
const vinixImg = EMAIL_ASSETS?.vinix || vinix;

const C = {
  navy: "#0f172a",
  navySoft: "#1e293b",
  purple: "#7c3aed",
  purpleLight: "#f3e8ff",
  coral: "#f95c4b",
  ink: "#0f172a",
  muted: "#475569",
  border: "#cbd5e1",
  white: "#ffffff",
};

const s = StyleSheet.create({
  page: {
    padding: 24,
    fontSize: 9,
    color: C.ink,
    backgroundColor: C.white,
    fontFamily: "Helvetica",
    position: "relative",
  },
  outerBorder: {
    borderWidth: 5,
    borderColor: C.navy,
    padding: 14,
    height: "100%",
    backgroundColor: C.white,
  },
  innerBorder: {
    borderWidth: 1.5,
    borderColor: C.purple,
    padding: 22,
    height: "100%",
    justifyContent: "space-between",
  },
  bold: { fontWeight: 700, color: C.navy },
  small: { fontSize: 7, color: C.muted },
  sigBlock: { alignItems: "center", width: 140 },
  sigImg: { height: 26, marginBottom: 3 },
  sigLine: { borderTopWidth: 0.8, borderTopColor: C.navy, width: "100%", marginBottom: 3 },
});

function formatCertDate(dateStr?: string | null): string {
  const d = dateStr ? new Date(dateStr) : new Date();
  if (Number.isNaN(d.getTime())) return new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" });
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" });
}

// ─── Certificate 1: Project Completion Certificate (Landscape A4) ───
export function ProjectCompletionCert({
  participantName,
  projectId,
  projectTitle,
  industry,
  difficulty = "intermediate",
  technologies,
  finalScore,
  certId,
  completionDate,
  evaluationUrl,
}: {
  participantName: string;
  projectId: string;
  projectTitle: string;
  industry: string;
  difficulty?: string;
  technologies: string[];
  finalScore?: number;
  certId: string;
  completionDate: string;
  evaluationUrl: string;
}) {
  const qrSvg = renderToString(<QRCodeSVG value={evaluationUrl} size={68} />);
  const techText = (technologies || []).slice(0, 6).join(" • ");

  return (
    <Document>
      <Page size="A4" orientation="landscape" style={s.page}>
        <View style={s.outerBorder}>
          <View style={s.innerBorder}>
            {/* Header Logos */}
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <Image src={logoImg} style={{ width: 44, height: 44, objectFit: "contain" }} />
                <Image src={vinixImg} style={{ height: 30, width: 73, objectFit: "contain" }} />
              </View>
              <View style={{ alignItems: "center" }}>
                <Image src={skyrovixLogoImg} style={{ height: 34, width: 116, objectFit: "contain" }} />
                <Text style={{ fontSize: 8.5, color: C.muted, marginTop: 2 }}>{COMPANY.tagline}</Text>
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <Image src={yrTechImg} style={{ height: 44, width: 66, objectFit: "contain" }} />
                <Image src={msmeLogo2Img} style={{ height: 30, width: 62, objectFit: "contain" }} />
              </View>
            </View>

            {/* Title Banner */}
            <View style={{ alignItems: "center", marginTop: 6 }}>
              <View style={{ backgroundColor: C.purpleLight, paddingVertical: 4, paddingHorizontal: 14, borderRadius: 12, marginBottom: 6 }}>
                <Text style={{ fontSize: 8, fontWeight: 700, color: C.purple, letterSpacing: 2 }}>
                  REAL-WORLD PROJECT VALIDATION
                </Text>
              </View>
              <Text style={{ fontSize: 30, fontWeight: 700, color: C.navy, letterSpacing: 3 }}>
                CERTIFICATE OF COMPLETION
              </Text>
              <Text style={{ fontSize: 9.5, color: C.purple, fontWeight: 700, letterSpacing: 5, marginTop: 3 }}>
                ASSIGNED PROJECT CHALLENGE
              </Text>
            </View>

            {/* Recipient Body */}
            <View style={{ alignItems: "center", marginTop: 6 }}>
              <Text style={{ fontSize: 10, color: C.muted }}>This is proudly awarded to</Text>
              <Text style={{ fontSize: 27, fontWeight: 700, marginTop: 6, marginBottom: 6, color: C.navy }}>
                {participantName}
              </Text>
              <Text style={{ fontSize: 10, color: C.muted, textAlign: "center", maxWidth: 640, lineHeight: 1.55 }}>
                for successfully completing the real-world project challenge{" "}
                <Text style={{ fontWeight: 700, color: C.navy }}>{projectTitle}</Text>{" "}
                in the <Text style={{ fontWeight: 700, color: C.purple }}>{industry}</Text> domain (Difficulty:{" "}
                <Text style={{ fontWeight: 700, color: C.navy, textTransform: "capitalize" }}>{difficulty}</Text>, ID: {projectId})
                {typeof finalScore === "number" && !Number.isNaN(finalScore) ? (
                  <Text> with a verified evaluation score of <Text style={{ fontWeight: 700, color: C.navy }}>{finalScore}/100</Text></Text>
                ) : null}
                .
              </Text>
              {techText ? (
                <Text style={{ fontSize: 8.5, color: C.purple, fontWeight: 700, marginTop: 6 }}>
                  Stack: {techText}
                </Text>
              ) : null}
            </View>

            {/* QR + Verification Box */}
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, marginTop: 4 }}>
              <Image src={`data:image/svg+xml;utf8,${encodeURIComponent(qrSvg)}` as any} style={{ width: 46, height: 46 }} />
              <View>
                <Text style={{ fontSize: 8.5, fontWeight: 700, color: C.navy }}>Authenticity Verified by SKYROVIX</Text>
                <Text style={{ fontSize: 7.5, color: C.muted }}>{evaluationUrl}</Text>
              </View>
            </View>

            {/* Signatures & Official Seal */}
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", marginTop: 6 }}>
              <View style={s.sigBlock}>
                <Image src={sigFounderImg} style={s.sigImg} />
                <View style={s.sigLine} />
                <Text style={s.bold}>{COMPANY.founder.name}</Text>
                <Text style={s.small}>{COMPANY.founder.title}</Text>
              </View>
              <View style={{ alignItems: "center" }}>
                <Image src={sealImg} style={{ width: 72, height: 72, opacity: 0.92 }} />
              </View>
              <View style={s.sigBlock}>
                <Image src={sigCofounderImg} style={s.sigImg} />
                <View style={s.sigLine} />
                <Text style={s.bold}>{COMPANY.cofounder.name}</Text>
                <Text style={s.small}>{COMPANY.cofounder.title}</Text>
              </View>
            </View>

            {/* Metadata Footer */}
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", borderTopWidth: 0.75, borderTopColor: C.border, paddingTop: 6, fontSize: 8, color: C.muted }}>
              <View>
                <Text>Certificate ID: <Text style={{ color: C.navy, fontWeight: 700 }}>{certId}</Text></Text>
                <Text>Certificate Type: Project Completion Certificate</Text>
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <Text>Completion Date: <Text style={{ color: C.navy, fontWeight: 700 }}>{formatCertDate(completionDate)}</Text></Text>
                <Text>Verify at: {evaluationUrl}</Text>
              </View>
            </View>
          </View>
        </View>
      </Page>
    </Document>
  );
}

// ─── Certificate 2: Skill Achievement Certificate (Landscape A4) ───
export function ProjectSkillAchievementCert({
  participantName,
  projectTitle,
  domain,
  evaluatedSkills,
  achievementLevel = "Proficient",
  evaluationScore,
  certId,
  issueDate,
  evaluationUrl,
}: {
  participantName: string;
  projectTitle: string;
  domain: string;
  evaluatedSkills: string[];
  achievementLevel?: string;
  evaluationScore: number;
  certId: string;
  issueDate: string;
  evaluationUrl: string;
}) {
  const qrSvg = renderToString(<QRCodeSVG value={evaluationUrl} size={68} />);
  const skillsDisplay = (evaluatedSkills || []).slice(0, 8).join("  •  ");

  return (
    <Document>
      <Page size="A4" orientation="landscape" style={s.page}>
        <View style={{ ...s.outerBorder, borderColor: C.purple }}>
          <View style={{ ...s.innerBorder, borderColor: C.navy }}>
            {/* Header Logos */}
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <Image src={logoImg} style={{ width: 44, height: 44, objectFit: "contain" }} />
                <Image src={vinixImg} style={{ height: 30, width: 73, objectFit: "contain" }} />
              </View>
              <View style={{ alignItems: "center" }}>
                <Image src={skyrovixLogoImg} style={{ height: 34, width: 116, objectFit: "contain" }} />
                <Text style={{ fontSize: 8.5, color: C.muted, marginTop: 2 }}>{COMPANY.tagline}</Text>
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <Image src={yrTechImg} style={{ height: 44, width: 66, objectFit: "contain" }} />
                <Image src={msmeLogo2Img} style={{ height: 30, width: 62, objectFit: "contain" }} />
              </View>
            </View>

            {/* Title Banner */}
            <View style={{ alignItems: "center", marginTop: 6 }}>
              <View style={{ backgroundColor: "#eef2ff", paddingVertical: 4, paddingHorizontal: 14, borderRadius: 12, marginBottom: 6 }}>
                <Text style={{ fontSize: 8, fontWeight: 700, color: C.navy, letterSpacing: 2 }}>
                  TECHNICAL COMPETENCY ASSESSMENT
                </Text>
              </View>
              <Text style={{ fontSize: 29, fontWeight: 700, color: C.purple, letterSpacing: 2.5 }}>
                SKILL ACHIEVEMENT CERTIFICATE
              </Text>
              <Text style={{ fontSize: 9.5, color: C.navy, fontWeight: 700, letterSpacing: 4, marginTop: 3 }}>
                LEVEL: {String(achievementLevel || "PROFICIENT").toUpperCase()}  •  SCORE: {evaluationScore}/100
              </Text>
            </View>

            {/* Body */}
            <View style={{ alignItems: "center", marginTop: 6 }}>
              <Text style={{ fontSize: 10, color: C.muted }}>This certifies that</Text>
              <Text style={{ fontSize: 27, fontWeight: 700, marginTop: 6, marginBottom: 6, color: C.navy }}>
                {participantName}
              </Text>
              <Text style={{ fontSize: 10, color: C.muted, textAlign: "center", maxWidth: 640, lineHeight: 1.55 }}>
                has independently demonstrated verified industry proficiency in{" "}
                <Text style={{ fontWeight: 700, color: C.purple }}>{domain}</Text>{" "}
                through the practical architecture and execution of{" "}
                <Text style={{ fontWeight: 700, color: C.navy }}>{projectTitle}</Text>, passing the technical skill assessment criteria with{" "}
                <Text style={{ fontWeight: 700, color: C.navy }}>{evaluationScore}/100</Text>.
              </Text>
              {skillsDisplay ? (
                <View style={{ marginTop: 8, paddingVertical: 5, paddingHorizontal: 14, backgroundColor: C.purpleLight, borderRadius: 8 }}>
                  <Text style={{ fontSize: 8.5, fontWeight: 700, color: C.navy }}>
                    Evaluated Skills: {skillsDisplay}
                  </Text>
                </View>
              ) : null}
            </View>

            {/* QR */}
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, marginTop: 4 }}>
              <Image src={`data:image/svg+xml;utf8,${encodeURIComponent(qrSvg)}` as any} style={{ width: 46, height: 46 }} />
              <View>
                <Text style={{ fontSize: 8.5, fontWeight: 700, color: C.navy }}>Independent Skill Verification</Text>
                <Text style={{ fontSize: 7.5, color: C.muted }}>{evaluationUrl}</Text>
              </View>
            </View>

            {/* Signatures */}
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", marginTop: 6 }}>
              <View style={s.sigBlock}>
                <Image src={sigFounderImg} style={s.sigImg} />
                <View style={s.sigLine} />
                <Text style={s.bold}>{COMPANY.founder.name}</Text>
                <Text style={s.small}>{COMPANY.founder.title}</Text>
              </View>
              <View style={{ alignItems: "center" }}>
                <Image src={sealImg} style={{ width: 72, height: 72, opacity: 0.92 }} />
              </View>
              <View style={s.sigBlock}>
                <Image src={sigCofounderImg} style={s.sigImg} />
                <View style={s.sigLine} />
                <Text style={s.bold}>{COMPANY.cofounder.name}</Text>
                <Text style={s.small}>{COMPANY.cofounder.title}</Text>
              </View>
            </View>

            {/* Footer */}
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", borderTopWidth: 0.75, borderTopColor: C.border, paddingTop: 6, fontSize: 8, color: C.muted }}>
              <View>
                <Text>Certificate ID: <Text style={{ color: C.navy, fontWeight: 700 }}>{certId}</Text></Text>
                <Text>Certificate Type: Skill Achievement Certificate</Text>
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <Text>Issue Date: <Text style={{ color: C.navy, fontWeight: 700 }}>{formatCertDate(issueDate)}</Text></Text>
                <Text>Verify at: {evaluationUrl}</Text>
              </View>
            </View>
          </View>
        </View>
      </Page>
    </Document>
  );
}

// ─── Best Performer Award (Preserved for compatibility) ───
export function ProjectAwardCert({
  participantName, projectTitle, rank, finalScore, awardCategory, certId, issueDate, evaluationUrl,
}: {
  participantName: string; projectTitle: string; rank: string; finalScore: number;
  awardCategory: string; certId: string; issueDate: string; evaluationUrl: string;
}) {
  const qrSvg = renderToString(<QRCodeSVG value={evaluationUrl} size={64} />);

  return (
    <Document>
      <Page size="A4" orientation="landscape" style={s.page}>
        <View style={s.outerBorder}>
          <View style={s.innerBorder}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <Image src={logoImg} style={{ width: 44, height: 44, objectFit: "contain" }} />
                <Image src={vinixImg} style={{ height: 30, width: 73, objectFit: "contain" }} />
              </View>
              <View style={{ alignItems: "center" }}>
                <Image src={skyrovixLogoImg} style={{ height: 34, width: 116, objectFit: "contain" }} />
                <Text style={{ fontSize: 8.5, color: C.muted, marginTop: 2 }}>{COMPANY.tagline}</Text>
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <Image src={yrTechImg} style={{ height: 44, width: 66, objectFit: "contain" }} />
                <Image src={msmeLogo2Img} style={{ height: 30, width: 62, objectFit: "contain" }} />
              </View>
            </View>

            <View style={{ alignItems: "center", marginTop: 10 }}>
              <Text style={{ fontSize: 30, fontWeight: 700, color: C.navy, letterSpacing: 4 }}>BEST PERFORMER AWARD</Text>
              <Text style={{ fontSize: 10, color: C.coral, letterSpacing: 6, marginTop: 2 }}>REAL-WORLD PROJECT CHALLENGE</Text>
            </View>

            <View style={{ alignItems: "center", marginTop: 10 }}>
              <Text style={{ fontSize: 10, color: C.muted }}>This award is proudly presented to</Text>
              <Text style={{ fontSize: 28, fontWeight: 700, marginTop: 8, marginBottom: 8, color: C.ink }}>{participantName}</Text>
              <Text style={{ fontSize: 10, color: C.muted, textAlign: "center", maxWidth: 620, lineHeight: 1.5 }}>
                for outstanding performance and achieving <Text style={{ fontWeight: 700, color: C.ink }}>{rank}</Text> in the project challenge
                {" "}<Text style={{ fontWeight: 700, color: C.ink }}>{projectTitle}</Text>{" "}
                (Category: {awardCategory}) with an exceptional score of{" "}
                <Text style={{ fontWeight: 700, color: C.ink }}>{finalScore}/100</Text>.
              </Text>
            </View>

            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, marginTop: 8 }}>
              <Image src={`data:image/svg+xml;utf8,${encodeURIComponent(qrSvg)}` as any} style={{ width: 44, height: 44 }} />
              <View>
                <Text style={{ fontSize: 8, fontWeight: 700, color: C.navy }}>Digitally Verified</Text>
                <Text style={{ fontSize: 7, color: C.muted }}>{evaluationUrl}</Text>
              </View>
            </View>

            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", marginTop: 10 }}>
              <View style={s.sigBlock}>
                <Image src={sigFounderImg} style={s.sigImg} />
                <View style={s.sigLine} />
                <Text style={s.bold}>{COMPANY.founder.name}</Text>
                <Text style={s.small}>{COMPANY.founder.title}</Text>
              </View>
              <View style={{ alignItems: "center" }}>
                <Image src={sealImg} style={{ width: 72, height: 72, opacity: 0.9 }} />
              </View>
              <View style={s.sigBlock}>
                <Image src={sigCofounderImg} style={s.sigImg} />
                <View style={s.sigLine} />
                <Text style={s.bold}>{COMPANY.cofounder.name}</Text>
                <Text style={s.small}>{COMPANY.cofounder.title}</Text>
              </View>
            </View>

            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", marginTop: 6, fontSize: 8.5, color: C.muted }}>
              <Text>Award ID: {certId}</Text>
              <Text>Issued: {formatCertDate(issueDate)}</Text>
            </View>
          </View>
        </View>
      </Page>
    </Document>
  );
}

export async function downloadPdfBlob(doc: React.ReactElement) {
  return pdf(doc as any).toBlob();
}

export async function downloadPdf(doc: React.ReactElement, filename: string) {
  const blob = await downloadPdfBlob(doc);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export async function printPdfDocument(doc: React.ReactElement) {
  const blob = await downloadPdfBlob(doc);
  const url = URL.createObjectURL(blob);
  const win = window.open(url, "_blank");
  if (win) {
    win.addEventListener("load", () => {
      try {
        win.focus();
        win.print();
      } catch {}
    });
  }
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
