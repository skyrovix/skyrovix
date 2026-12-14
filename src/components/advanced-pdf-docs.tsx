import { Document, Page, Text, View, StyleSheet, Image, Svg, Defs, LinearGradient, Stop, Rect, pdf, type DocumentProps } from "@react-pdf/renderer";
import type { ReactElement } from "react";
import QRCode from "qrcode";
import { COMPANY } from "@/lib/constants";
import { EMAIL_ASSETS } from "@/lib/email-assets";

const logoImg = EMAIL_ASSETS?.logo || "";
const skyrovixLogoImg = EMAIL_ASSETS?.skyrovixLogo || "";
const sealImg = EMAIL_ASSETS?.seal || "";
const msmeImg = EMAIL_ASSETS?.msme || "";
const msmeLogo2Img = EMAIL_ASSETS?.msmeLogo2 || "";
const sigFounderImg = EMAIL_ASSETS?.sigFounder || "";
const sigCofounderImg = EMAIL_ASSETS?.sigCofounder || "";
const yrTechImg = EMAIL_ASSETS?.yrTech || "";
const vinixImg = EMAIL_ASSETS?.vinix || "";

const BRAND = {
  black: "#181619",
  coral: "#f95c4b",
  coralDark: "#d94b3b",
  gold: "#b45309",
  goldLight: "#d97706",
  ink: "#0f172a",
  slate: "#334155",
  muted: "#64748b",
  border: "#e2e8f0",
  bgCream: "#faf8f2",
  white: "#ffffff",
};

export type AdvancedDocType =
  | "lor"
  | "experience_letter"
  | "project_certificate"
  | "evaluation_report"
  | "appreciation_certificate"
  | "skill_certificate";

export interface AdvancedDocMetadata {
  projectTitle?: string;
  projectDescription?: string;
  technologies?: string[];
  skillsDemonstrated?: string[];
  mentorRemarks?: string;
  finalRating?: string;
  codeQuality?: number;
  technicalSkills?: number;
  problemSolving?: number;
  teamwork?: number;
  projectPerformance?: number;
  appreciationReason?: string;
  skillName?: string;
  assessmentScore?: number | string;
  startDate?: string;
  completionDate?: string;
}

export interface AdvancedDocData {
  documentId: string;
  documentType: AdvancedDocType;
  fullName: string;
  internId: string;
  domain: string;
  domainName: string;
  planType: "standard" | "premium";
  durationMonths: number;
  issuedAt: string;
  verifyUrl: string;
  qrCodeDataUri?: string;
  metadata?: AdvancedDocMetadata;
  imageAssets?: {
    logo?: string;
    skyrovixLogo?: string;
    seal?: string;
    msme?: string;
    msmeLogo2?: string;
    sigFounder?: string;
    sigCofounder?: string;
    vinix?: string;
    yrTech?: string;
  };
}

// --------------------------------------------------------------------------
// SHARED STYLES
// --------------------------------------------------------------------------
const pStyles = StyleSheet.create({
  pagePortrait: {
    paddingTop: 24,
    paddingBottom: 36,
    paddingHorizontal: 28,
    fontSize: 8.5,
    color: BRAND.ink,
    fontFamily: "Helvetica",
    position: "relative",
    backgroundColor: BRAND.white,
  },
  pageLandscape: {
    padding: 14,
    fontSize: 9,
    color: "#181619",
    fontFamily: "Helvetica",
    position: "relative",
    backgroundColor: BRAND.white,
  },
  frameOuter: {
    position: "absolute",
    top: 10,
    left: 10,
    right: 10,
    bottom: 10,
    borderWidth: 1.2,
    borderColor: BRAND.black,
    borderRadius: 4,
  },
  frameInner: {
    position: "absolute",
    top: 14,
    left: 14,
    right: 14,
    bottom: 14,
    borderWidth: 0.5,
    borderColor: BRAND.coral,
    opacity: 0.35,
    borderRadius: 3,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingBottom: 8,
    borderBottomWidth: 1.5,
    borderBottomColor: BRAND.coral,
    marginBottom: 10,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  brandLogo: {
    width: 44,
    height: 44,
    objectFit: "contain",
  },
  headerDivider: {
    width: 1,
    height: 38,
    backgroundColor: BRAND.border,
    marginHorizontal: 8,
  },
  brandName: {
    fontSize: 15,
    fontWeight: 700,
    color: BRAND.black,
    letterSpacing: 1.2,
  },
  brandTagline: {
    fontSize: 6.8,
    color: BRAND.coral,
    fontWeight: 700,
    marginTop: 1,
  },
  brandMeta: {
    fontSize: 6.2,
    color: BRAND.muted,
    marginTop: 1.5,
  },
  headerRight: {
    alignItems: "flex-end",
  },
  refLabel: {
    fontSize: 6,
    color: BRAND.muted,
    textTransform: "uppercase",
    letterSpacing: 1.2,
    marginBottom: 1,
  },
  refValue: {
    fontSize: 8.5,
    fontWeight: 700,
    color: BRAND.coral,
    fontFamily: "Helvetica-Bold",
  },
  dateLabel: {
    fontSize: 6,
    color: BRAND.muted,
    textTransform: "uppercase",
    letterSpacing: 1.2,
    marginTop: 4,
    marginBottom: 1,
  },
  dateValue: {
    fontSize: 8,
    color: BRAND.slate,
    fontWeight: 700,
  },
  title: {
    fontSize: 15,
    fontWeight: 700,
    color: BRAND.black,
    textAlign: "center",
    letterSpacing: 2,
    textTransform: "uppercase",
    marginTop: 6,
    marginBottom: 4,
  },
  titleUnderline: {
    width: 140,
    height: 1.5,
    backgroundColor: BRAND.coral,
    alignSelf: "center",
    marginBottom: 12,
  },
  recipientBox: {
    backgroundColor: BRAND.bgCream,
    borderWidth: 0.5,
    borderColor: BRAND.border,
    borderRadius: 4,
    padding: 8,
    marginBottom: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  recipientLabel: {
    fontSize: 6.5,
    color: BRAND.muted,
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginBottom: 2,
  },
  recipientName: {
    fontSize: 10,
    fontWeight: 700,
    color: BRAND.black,
  },
  recipientDetail: {
    fontSize: 7.5,
    color: BRAND.slate,
    marginTop: 1.5,
  },
  paragraph: {
    fontSize: 8.2,
    color: BRAND.slate,
    lineHeight: 1.5,
    marginBottom: 7,
    textAlign: "justify",
  },
  sigRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    marginTop: 12,
    paddingTop: 8,
    borderTopWidth: 0.5,
    borderTopColor: BRAND.border,
  },
  sigBlock: {
    width: "25%",
    alignItems: "center",
    justifyContent: "flex-end",
  },
  sigImg: {
    height: 28,
    maxHeight: 28,
    objectFit: "contain",
    marginBottom: 2,
  },
  sigLine: {
    borderTopWidth: 0.8,
    borderTopColor: "#94a3b8",
    width: 80,
    alignSelf: "center",
    marginBottom: 3,
    marginTop: 2,
  },
  sigName: {
    fontSize: 8,
    fontWeight: 700,
    color: BRAND.black,
    textAlign: "center",
  },
  sigTitle: {
    fontSize: 6.5,
    color: BRAND.coral,
    fontWeight: 700,
    textAlign: "center",
    marginTop: 1,
  },
  sealBlock: {
    width: "25%",
    alignItems: "center",
    justifyContent: "flex-end",
  },
  sealImg: {
    width: 36,
    height: 36,
    objectFit: "contain",
  },
  qrBlock: {
    width: "25%",
    alignItems: "center",
    justifyContent: "flex-end",
  },
  qrImg: {
    width: 34,
    height: 34,
    objectFit: "contain",
  },
  footer: {
    position: "absolute",
    bottom: 22,
    left: 28,
    right: 28,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 0.5,
    borderTopColor: BRAND.border,
    paddingTop: 4,
  },
  sigRowPortrait: {
    position: "absolute",
    bottom: 38,
    left: 28,
    right: 28,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    paddingTop: 8,
    borderTopWidth: 0.5,
    borderTopColor: BRAND.border,
  },
  footerPortrait: {
    position: "absolute",
    bottom: 18,
    left: 28,
    right: 28,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 0.5,
    borderTopColor: BRAND.border,
    paddingTop: 3.5,
  },
  footerText: {
    fontSize: 6.2,
    color: BRAND.muted,
  },
});

// --------------------------------------------------------------------------
// 1. LETTER OF RECOMMENDATION (LOR) — Unified Skyrovix Executive Letter Theme
// --------------------------------------------------------------------------
const lorStyles = StyleSheet.create({
  page: {
    paddingTop: 30,
    paddingBottom: 130,
    paddingHorizontal: 40,
    fontSize: 9.6,
    color: "#334155",
    fontFamily: "Helvetica",
    position: "relative",
    backgroundColor: "#ffffff",
  },
  topBandSvg: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 5,
  },
  bottomBand: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 3.5,
    backgroundColor: "#464547",
  },
  outerBorder: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderWidth: 1,
    borderColor: "#fdceca",
  },
  frameBorder: {
    position: "absolute",
    top: 9,
    left: 9,
    right: 9,
    bottom: 9,
    borderWidth: 0.75,
    borderColor: "#e8e7e8",
    borderRadius: 6,
  },
  watermark: {
    position: "absolute",
    top: 345,
    left: 0,
    right: 0,
    alignItems: "center",
    opacity: 0.13,
  },
  watermarkImg: {
    width: 315,
    height: 92,
    objectFit: "contain",
    transform: "rotate(-18deg)",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingBottom: 11,
    borderBottomWidth: 1.5,
    borderBottomColor: "#fdc6c0",
    marginBottom: 12,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  brandLogo: {
    width: 30,
    height: 30,
    objectFit: "contain",
  },
  brandWordmarkImg: {
    width: 96,
    height: 28,
    objectFit: "contain",
  },
  brandTagline: {
    fontSize: 6.8,
    fontFamily: "Helvetica-Bold",
    color: "#f95c4b",
    letterSpacing: 1.1,
    textTransform: "uppercase",
    marginTop: 4,
  },
  headerRight: {
    alignItems: "flex-end",
  },
  orgTitle: {
    fontSize: 10.5,
    fontFamily: "Helvetica-Bold",
    color: "#181619",
    textTransform: "uppercase",
  },
  orgMeta: {
    fontSize: 8,
    color: "#475569",
    marginTop: 2.2,
  },
  orgMetaCoral: {
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
    color: "#f95c4b",
    marginTop: 2.2,
  },
  refDateRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  refPill: {
    backgroundColor: "#faf8f2",
    borderWidth: 0.75,
    borderColor: "#fedbd7",
    borderRadius: 12,
    paddingVertical: 3,
    paddingHorizontal: 9,
  },
  datePill: {
    backgroundColor: "#ffffff",
    borderWidth: 0.75,
    borderColor: "#fdc6c0",
    borderRadius: 14,
    paddingVertical: 4,
    paddingHorizontal: 11,
  },
  refDateText: {
    fontSize: 9.5,
    fontFamily: "Helvetica-Bold",
    color: "#181619",
  },
  refDateLabel: {
    fontFamily: "Helvetica-Bold",
    color: "#f95c4b",
  },
  salutationBanner: {
    backgroundColor: "#faf8f2",
    borderWidth: 0.6,
    borderColor: "#fedbd7",
    borderLeftWidth: 4,
    borderLeftColor: "#f95c4b",
    borderTopRightRadius: 6,
    borderBottomRightRadius: 6,
    paddingVertical: 9,
    paddingHorizontal: 16,
    marginBottom: 14,
  },
  salutationText: {
    fontSize: 11.2,
    fontFamily: "Helvetica-Bold",
    color: "#181619",
    letterSpacing: 0.3,
  },
  subjectText: {
    fontSize: 11,
    fontFamily: "Helvetica-Bold",
    color: "#181619",
    marginBottom: 12,
  },
  paragraph: {
    fontSize: 10.4,
    lineHeight: 1.56,
    color: "#334155",
    marginBottom: 11,
  },
  boldCoral: {
    fontFamily: "Helvetica-Bold",
    color: "#f95c4b",
  },
  boldInk: {
    fontFamily: "Helvetica-Bold",
    color: "#181619",
  },
  authRow: {
    position: "absolute",
    bottom: 88,
    left: 40,
    right: 40,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  signLeft: {
    alignItems: "flex-start",
    width: 175,
  },
  signRight: {
    alignItems: "flex-end",
    width: 175,
  },
  sealCenterBlock: {
    alignItems: "center",
    justifyContent: "flex-end",
    width: 120,
  },
  sealImg: {
    width: 56,
    height: 56,
    objectFit: "contain",
    marginBottom: 3,
  },
  credHeading: {
    fontSize: 6.8,
    fontFamily: "Helvetica-Bold",
    color: "#15803d",
    letterSpacing: 0.4,
    textTransform: "uppercase",
    textAlign: "center",
  },
  credId: {
    fontSize: 7.2,
    fontFamily: "Helvetica-Bold",
    color: "#181619",
    marginTop: 1.5,
    textAlign: "center",
  },
  sincerely: {
    fontSize: 8.5,
    color: "#64748b",
    marginBottom: 2,
  },
  sigImg: {
    height: 34,
    width: 108,
    objectFit: "contain",
    marginBottom: 2,
  },
  sigLine: {
    width: 155,
    borderTopWidth: 1.5,
    borderTopColor: "#f95c4b",
    marginBottom: 3.5,
  },
  sigName: {
    fontSize: 9.6,
    fontFamily: "Helvetica-Bold",
    color: "#181619",
  },
  sigTitle: {
    fontSize: 7.6,
    fontFamily: "Helvetica-Bold",
    color: "#f95c4b",
    marginTop: 1.2,
  },
  sigOrg: {
    fontSize: 7.6,
    fontFamily: "Helvetica-Bold",
    color: "#334155",
    marginTop: 1.2,
  },
  footer: {
    position: "absolute",
    bottom: 20,
    left: 40,
    right: 40,
    borderTopWidth: 0.85,
    borderTopColor: "#fdd6d2",
    paddingTop: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  footerLogosLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    width: 140,
  },
  footerMsme: {
    height: 36,
    width: 36,
    objectFit: "contain",
  },
  footerVinix: {
    height: 30,
    width: 72,
    objectFit: "contain",
  },
  footerCenter: {
    flex: 1,
    alignItems: "center",
  },
  footerText: {
    fontSize: 8.6,
    color: "#64748b",
    lineHeight: 1.35,
    textAlign: "center",
  },
  footerLegal: {
    fontSize: 9.2,
    fontFamily: "Helvetica-Bold",
    color: "#464547",
    textAlign: "center",
    marginTop: 2,
  },
  footerLogosRight: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 10,
    width: 140,
  },
  footerYrTech: {
    height: 30,
    width: 46,
    objectFit: "contain",
  },
  footerMsme2: {
    height: 38,
    width: 76,
    objectFit: "contain",
  },
});

export function LorDoc(props: AdvancedDocData) {
  const {
    documentId,
    fullName,
    internId,
    domainName,
    durationMonths,
    issuedAt,
    metadata,
    imageAssets,
  } = props;

  const issueDateObj = new Date(issuedAt || Date.now());
  const dateStr = issueDateObj.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  const completionDateObj = metadata?.completionDate ? new Date(metadata.completionDate) : issueDateObj;
  const startDateObj = metadata?.startDate
    ? new Date(metadata.startDate)
    : (() => {
        const d = new Date(completionDateObj);
        d.setMonth(d.getMonth() - (durationMonths || 1));
        return d;
      })();

  const startDateStr = startDateObj.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const completionDateStr = completionDateObj.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const batchLabel = `${startDateObj.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  })} Batch`;

  return (
    <Document>
      <Page size="A4" style={lorStyles.page}>
        {/* Skyrovix Theme Accent Gradient Top Band, Coral Outer Border & Bottom Ink Band */}
        <Svg style={lorStyles.topBandSvg} width={595.28} height={5} viewBox="0 0 595.28 5">
          <Defs>
            <LinearGradient id="lorTopGrad" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0%" stopColor="#f95c4b" />
              <Stop offset="50%" stopColor="#ee9590" />
              <Stop offset="100%" stopColor="#181619" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="595.28" height="5" fill="url(#lorTopGrad)" />
        </Svg>
        <View style={lorStyles.outerBorder} />
        <View style={lorStyles.bottomBand} />
        <View style={lorStyles.frameBorder} />

        {/* Skyrovix logo watermark */}
        <View style={lorStyles.watermark}>
          <Image src={imageAssets?.skyrovixLogo ?? skyrovixLogoImg} style={lorStyles.watermarkImg} />
        </View>

        {/* Corporate Header */}
        <View style={lorStyles.header}>
          <View>
            <View style={lorStyles.brandRow}>
              <Image src={imageAssets?.logo ?? logoImg} style={lorStyles.brandLogo} />
              <Image src={imageAssets?.skyrovixLogo ?? skyrovixLogoImg} style={lorStyles.brandWordmarkImg} />
            </View>
            <Text style={lorStyles.brandTagline}>SKILL DEVELOPMENT & FUTURE TECH</Text>
          </View>
          <View style={lorStyles.headerRight}>
            <Text style={lorStyles.orgTitle}>SKYROVIX</Text>
            <Text style={lorStyles.orgMeta}>Govt. of India Recognized MSME Entity</Text>
            <Text style={lorStyles.orgMetaCoral}>UDYAM Reg: UDYAM-TN-17-0076606</Text>
          </View>
        </View>

        {/* REF & DATE Pills Row */}
        <View style={lorStyles.refDateRow}>
          <View style={lorStyles.refPill}>
            <Text style={lorStyles.refDateText}>
              <Text style={lorStyles.refDateLabel}>REF: </Text>
              {documentId}
            </Text>
          </View>
          <View style={lorStyles.datePill}>
            <Text style={lorStyles.refDateText}>
              <Text style={lorStyles.refDateLabel}>DATE: </Text>
              {dateStr}
            </Text>
          </View>
        </View>

        {/* Addressed To Banner */}
        <View style={lorStyles.salutationBanner}>
          <Text style={lorStyles.salutationText}>TO WHOMSOEVER IT MAY CONCERN</Text>
        </View>

        {/* Subject */}
        <Text style={lorStyles.subjectText}>
          Subject: <Text style={lorStyles.boldCoral}>Official Letter of Recommendation</Text> for {fullName} ({internId})
        </Text>

        {/* 4 Clean Executive Paragraphs */}
        <Text style={lorStyles.paragraph}>
          It is with great pleasure and distinct confidence that I write this official Letter of Recommendation on behalf of{" "}
          <Text style={lorStyles.boldInk}>{fullName}</Text> (Internship ID:{" "}
          <Text style={lorStyles.boldCoral}>{internId}</Text>), who has successfully completed a rigorous virtual internship program in the domain of{" "}
          <Text style={lorStyles.boldCoral}>{domainName}</Text> at Skyrovix from{" "}
          <Text style={lorStyles.boldInk}>{startDateStr}</Text> to{" "}
          <Text style={lorStyles.boldInk}>{completionDateStr}</Text> ({batchLabel}). During this tenure, their technical execution, problem-solving skills, and professional dedication have been exceptional.
        </Text>

        <Text style={lorStyles.paragraph}>
          Throughout the curriculum, {fullName} was entrusted with comprehensive, milestone-driven technical projects reflecting current industry standards and real-world engineering challenges. They consistently demonstrated sound architectural understanding, clean implementation principles, and a disciplined approach to software quality. Each assigned task was executed with precision and delivered punctually within scheduled project deadlines.
        </Text>

        <Text style={lorStyles.paragraph}>
          Beyond technical capabilities, {fullName} demonstrated exemplary analytical problem-solving skills, intellectual curiosity, and self-direction. They embraced feedback constructively and exhibited agility in adapting to modern development workflows and collaborative engineering environments. Their high level of professional integrity, dedication, and positive demeanor reflect a mature, industry-ready mindset.
        </Text>

        <Text style={lorStyles.paragraph}>
          In recognition of their dedicated efforts and successful project deliverables, we firmly believe that {fullName} possesses the foundational competence, technical aptitude, and drive required to excel in engineering roles and future professional endeavors. We recommend them with full confidence and without reservation, and wish them continued success in all their career aspirations.
        </Text>

        {/* Bottom Authentication Row: Founder & CEO | Seal | Co-Founder */}
        <View style={lorStyles.authRow}>
          <View style={lorStyles.signLeft}>
            <Text style={lorStyles.sincerely}>Sincerely,</Text>
            <Image src={imageAssets?.sigFounder ?? sigFounderImg} style={lorStyles.sigImg} />
            <View style={lorStyles.sigLine} />
            <Text style={lorStyles.sigName}>{COMPANY.founder.name}</Text>
            <Text style={lorStyles.sigTitle}>{COMPANY.founder.title}</Text>
            <Text style={lorStyles.sigOrg}>Skyrovix</Text>
          </View>

          <View style={lorStyles.sealCenterBlock}>
            <Image src={imageAssets?.seal ?? sealImg} style={lorStyles.sealImg} />
            <Text style={lorStyles.credHeading}>OFFICIAL VERIFIED</Text>
            <Text style={lorStyles.credId}>{internId}</Text>
          </View>

          <View style={lorStyles.signRight}>
            <Text style={lorStyles.sincerely}>Approved By,</Text>
            <Image src={imageAssets?.sigCofounder ?? sigCofounderImg} style={lorStyles.sigImg} />
            <View style={lorStyles.sigLine} />
            <Text style={lorStyles.sigName}>{COMPANY.cofounder.name}</Text>
            <Text style={lorStyles.sigTitle}>{COMPANY.cofounder.title}</Text>
            <Text style={lorStyles.sigOrg}>Skyrovix</Text>
          </View>
        </View>

        {/* Footer with MSME, Vinix, YR Nova Tech & MSME Logo 2 */}
        <View style={lorStyles.footer}>
          <View style={lorStyles.footerLogosLeft}>
            <Image src={imageAssets?.msme ?? msmeImg} style={lorStyles.footerMsme} />
            <Image src={imageAssets?.vinix ?? vinixImg} style={lorStyles.footerVinix} />
          </View>
          <View style={lorStyles.footerCenter}>
            <Text style={lorStyles.footerText}>
              Officially electronically generated by Skyrovix.
            </Text>
            <Text style={lorStyles.footerLegal}>
              Skyrovix <Text style={lorStyles.boldCoral}>•</Text> UDYAM-TN-17-0076606 <Text style={lorStyles.boldCoral}>•</Text> www.skyrovix.in
            </Text>
          </View>
          <View style={lorStyles.footerLogosRight}>
            <Image src={imageAssets?.yrTech ?? yrTechImg} style={lorStyles.footerYrTech} />
            <Image src={imageAssets?.msmeLogo2 ?? msmeLogo2Img} style={lorStyles.footerMsme2} />
          </View>
        </View>
      </Page>
    </Document>
  );
}

// --------------------------------------------------------------------------
// 2. EXPERIENCE LETTER
// --------------------------------------------------------------------------
export function ExperienceLetterDoc(props: AdvancedDocData) {
  const {
    documentId,
    fullName,
    internId,
    domainName,
    durationMonths,
    issuedAt,
    qrCodeDataUri,
    imageAssets,
  } = props;

  const dateStr = new Date(issuedAt || Date.now()).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  return (
    <Document>
      <Page size="A4" style={lorStyles.page}>
        {/* Skyrovix Theme Accent Gradient Top Band, Coral Outer Border & Bottom Ink Band */}
        <Svg style={lorStyles.topBandSvg} width={595.28} height={5} viewBox="0 0 595.28 5">
          <Defs>
            <LinearGradient id="expTopGrad" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0%" stopColor="#f95c4b" />
              <Stop offset="50%" stopColor="#ee9590" />
              <Stop offset="100%" stopColor="#181619" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="595.28" height="5" fill="url(#expTopGrad)" />
        </Svg>
        <View style={lorStyles.outerBorder} />
        <View style={lorStyles.bottomBand} />
        <View style={lorStyles.frameBorder} />

        {/* Skyrovix logo watermark */}
        <View style={lorStyles.watermark}>
          <Image src={imageAssets?.skyrovixLogo ?? skyrovixLogoImg} style={lorStyles.watermarkImg} />
        </View>

        {/* Header */}
        <View style={lorStyles.header}>
          <View>
            <View style={lorStyles.brandRow}>
              <Image src={imageAssets?.logo ?? logoImg} style={lorStyles.brandLogo} />
              <Image src={imageAssets?.skyrovixLogo ?? skyrovixLogoImg} style={lorStyles.brandWordmarkImg} />
            </View>
            <Text style={lorStyles.brandTagline}>SKILL DEVELOPMENT & FUTURE TECH</Text>
          </View>
          <View style={lorStyles.headerRight}>
            <Text style={pStyles.refLabel}>EXPERIENCE CERT REF</Text>
            <Text style={{ fontSize: 8.5, fontFamily: "Helvetica-Bold", color: "#181619" }}>{documentId}</Text>
            <Text style={{ ...pStyles.dateLabel, color: "#f95c4b", fontFamily: "Helvetica-Bold" }}>ISSUANCE DATE</Text>
            <Text style={{ fontSize: 8, fontFamily: "Helvetica-Bold", color: "#181619" }}>{dateStr}</Text>
          </View>
        </View>

        {/* Title Banner */}
        <View style={lorStyles.salutationBanner}>
          <Text style={lorStyles.salutationText}>
            INTERNSHIP <Text style={lorStyles.boldCoral}>EXPERIENCE & RELIEVING LETTER</Text>
          </Text>
        </View>

        {/* Candidate Info Box */}
        <View style={{ position: "relative", borderWidth: 0.75, borderColor: "#fdd6d2", borderRadius: 8, padding: 12, marginBottom: 12, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "#faf8f2", opacity: 0.75, borderRadius: 8 }} />
          <View>
            <Text style={{ fontSize: 7.5, fontFamily: "Helvetica-Bold", color: "#f95c4b", textTransform: "uppercase", marginBottom: 2.5 }}>Intern Details</Text>
            <Text style={{ fontSize: 12, fontFamily: "Helvetica-Bold", color: "#181619" }}>{fullName}</Text>
            <Text style={{ fontSize: 9, color: "#475569", marginTop: 2 }}>
              Designation: <Text style={{ fontFamily: "Helvetica-Bold", color: "#181619" }}>Software Development Intern ({domainName})</Text>
            </Text>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={{ fontSize: 7.5, fontFamily: "Helvetica-Bold", color: "#f95c4b", textTransform: "uppercase", marginBottom: 2.5 }}>Intern ID</Text>
            <Text style={{ fontSize: 10, fontFamily: "Helvetica-Bold", color: "#181619" }}>
              {internId}
            </Text>
            <Text style={{ fontSize: 8.5, color: "#475569", marginTop: 2 }}>Tenure: {durationMonths} Months</Text>
          </View>
        </View>

        {/* Body */}
        <Text style={{ ...lorStyles.paragraph, fontSize: 9.8, lineHeight: 1.52, marginBottom: 10 }}>
          This is to certify that <Text style={lorStyles.boldInk}>{fullName}</Text> (Intern ID: <Text style={lorStyles.boldCoral}>{internId}</Text>) has successfully served as a <Text style={lorStyles.boldInk}>{domainName} Intern</Text> at Skyrovix IT Solutions for the period of <Text style={lorStyles.boldInk}>{durationMonths} Months</Text>.
        </Text>

        <Text style={{ ...lorStyles.paragraph, fontSize: 9.8, lineHeight: 1.52, marginBottom: 10 }}>
          During this tenure, {fullName} actively contributed to the full lifecycle of software development sprints, demonstrating hands-on proficiency in the following core engineering responsibilities:
        </Text>

        {/* Responsibilities list card (transparent/light over watermark) */}
        <View style={{ position: "relative", borderWidth: 0.75, borderColor: "#dcdcdc", borderRadius: 8, paddingVertical: 10, paddingHorizontal: 12, marginBottom: 11 }}>
          <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "#ffffff", opacity: 0.78, borderRadius: 8 }} />
          <View style={{ flexDirection: "row", marginBottom: 5 }}>
            <Text style={{ width: 12, color: "#f95c4b", fontFamily: "Helvetica-Bold", fontSize: 9 }}>•</Text>
            <Text style={{ flex: 1, fontSize: 9.1, color: "#334155", lineHeight: 1.48 }}>
              <Text style={lorStyles.boldInk}>Architecture & Design:</Text> Engineered responsive web application components, component state pipelines, and scalable database schemas.
            </Text>
          </View>
          <View style={{ flexDirection: "row", marginBottom: 5 }}>
            <Text style={{ width: 12, color: "#f95c4b", fontFamily: "Helvetica-Bold", fontSize: 9 }}>•</Text>
            <Text style={{ flex: 1, fontSize: 9.1, color: "#334155", lineHeight: 1.48 }}>
              <Text style={lorStyles.boldInk}>API Integration & Microservices:</Text> Built, debugged, and documented secure RESTful endpoints, data validation layers, and third-party API handlers.
            </Text>
          </View>
          <View style={{ flexDirection: "row", marginBottom: 5 }}>
            <Text style={{ width: 12, color: "#f95c4b", fontFamily: "Helvetica-Bold", fontSize: 9 }}>•</Text>
            <Text style={{ flex: 1, fontSize: 9.1, color: "#334155", lineHeight: 1.48 }}>
              <Text style={lorStyles.boldInk}>Quality Assurance & Delivery:</Text> Maintained high code quality through unit testing, Git version control, branch merging workflows, and automated deployment checks.
            </Text>
          </View>
          <View style={{ flexDirection: "row" }}>
            <Text style={{ width: 12, color: "#f95c4b", fontFamily: "Helvetica-Bold", fontSize: 9 }}>•</Text>
            <Text style={{ flex: 1, fontSize: 9.1, color: "#334155", lineHeight: 1.48 }}>
              <Text style={lorStyles.boldInk}>Collaborative Problem Solving:</Text> Participated in peer code reviews, sprint task retrospectives, and technical mentoring feedback loops.
            </Text>
          </View>
        </View>

        <Text style={{ ...lorStyles.paragraph, fontSize: 9.8, lineHeight: 1.52, marginBottom: 10 }}>
          {fullName} has demonstrated commendable discipline, technical curiosity, and an admirable work ethic throughout the internship. The candidate's contributions have adhered strictly to industry-standard software engineering best practices.
        </Text>

        <Text style={{ ...lorStyles.paragraph, fontSize: 9.8, lineHeight: 1.52, marginBottom: 0 }}>
          {fullName} stands relieved of their internship duties effective <Text style={lorStyles.boldInk}>{dateStr}</Text> following full verification and approval of all assigned deliverables. We wish them every success in all future professional and academic pursuits.
        </Text>

        {/* 4-Column Bottom Authentication Row: Founder | Seal | QR | Co-Founder */}
        <View style={{ position: "absolute", bottom: 84, left: 40, right: 40, flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" }}>
          <View style={{ width: "26%", alignItems: "center" }}>
            <Image src={imageAssets?.sigFounder ?? sigFounderImg} style={{ height: 30, width: 96, objectFit: "contain", marginBottom: 2 }} />
            <View style={{ width: 95, borderTopWidth: 1.2, borderTopColor: "#f95c4b", marginBottom: 3 }} />
            <Text style={{ fontSize: 8.2, fontFamily: "Helvetica-Bold", color: "#181619", textAlign: "center" }}>{COMPANY.founder.name}</Text>
            <Text style={{ fontSize: 6.5, fontFamily: "Helvetica-Bold", color: "#f95c4b", textAlign: "center", marginTop: 1 }}>{COMPANY.founder.title}</Text>
          </View>

          <View style={{ width: "22%", alignItems: "center" }}>
            <Image src={imageAssets?.seal ?? sealImg} style={{ width: 42, height: 42, objectFit: "contain", marginBottom: 2 }} />
            <Text style={{ fontSize: 6.5, fontFamily: "Helvetica-Bold", color: "#64748b", textAlign: "center" }}>Official Verified Seal</Text>
          </View>

          {qrCodeDataUri ? (
            <View style={{ width: "22%", alignItems: "center" }}>
              <View style={{ padding: 2, backgroundColor: "#ffffff", borderWidth: 0.6, borderColor: "#fdd6d2", borderRadius: 3, marginBottom: 2 }}>
                <Image src={qrCodeDataUri} style={{ width: 34, height: 34, objectFit: "contain" }} />
              </View>
              <Text style={{ fontSize: 6.5, fontFamily: "Helvetica-Bold", color: "#64748b", textAlign: "center" }}>Scan to Verify</Text>
            </View>
          ) : (
            <View style={{ width: "22%" }} />
          )}

          <View style={{ width: "26%", alignItems: "center" }}>
            <Image src={imageAssets?.sigCofounder ?? sigCofounderImg} style={{ height: 30, width: 96, objectFit: "contain", marginBottom: 2 }} />
            <View style={{ width: 95, borderTopWidth: 1.2, borderTopColor: "#f95c4b", marginBottom: 3 }} />
            <Text style={{ fontSize: 8.2, fontFamily: "Helvetica-Bold", color: "#181619", textAlign: "center" }}>{COMPANY.cofounder.name}</Text>
            <Text style={{ fontSize: 6.5, fontFamily: "Helvetica-Bold", color: "#f95c4b", textAlign: "center", marginTop: 1 }}>{COMPANY.cofounder.title}</Text>
          </View>
        </View>

        {/* Footer with MSME, Vinix, YR Nova Tech & MSME Logo 2 */}
        <View style={lorStyles.footer}>
          <View style={lorStyles.footerLogosLeft}>
            <Image src={imageAssets?.msme ?? msmeImg} style={lorStyles.footerMsme} />
            <Image src={imageAssets?.vinix ?? vinixImg} style={lorStyles.footerVinix} />
          </View>
          <View style={lorStyles.footerCenter}>
            <Text style={lorStyles.footerText}>
              Official Skyrovix IT Solutions Experience Record.
            </Text>
            <Text style={lorStyles.footerLegal}>
              Skyrovix <Text style={lorStyles.boldCoral}>•</Text> UDYAM-TN-17-0076606 <Text style={lorStyles.boldCoral}>•</Text> www.skyrovix.in
            </Text>
          </View>
          <View style={lorStyles.footerLogosRight}>
            <Image src={imageAssets?.yrTech ?? yrTechImg} style={lorStyles.footerYrTech} />
            <Image src={imageAssets?.msmeLogo2 ?? msmeLogo2Img} style={lorStyles.footerMsme2} />
          </View>
        </View>
      </Page>
    </Document>
  );
}

// --------------------------------------------------------------------------
// 3. PROJECT COMPLETION CERTIFICATE
// --------------------------------------------------------------------------
export function ProjectCertificateDoc(props: AdvancedDocData) {
  const {
    documentId,
    fullName,
    internId,
    domainName,
    issuedAt,
    qrCodeDataUri,
    metadata,
    imageAssets,
  } = props;

  const dateStr = new Date(issuedAt || Date.now()).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  const projectTitle = metadata?.projectTitle || "Enterprise Cloud Platform with Scalable Microservices";
  const technologies = metadata?.technologies || ["React", "Node.js", "Express", "MongoDB", "REST APIs", "Tailwind CSS"];
  const grade = metadata?.finalRating?.trim() || undefined;

  return (
    <Document>
      <Page size="A4" orientation="landscape" style={pStyles.pageLandscape}>
        {/* Skyrovix Top Gradient Accent & Bottom Obsidian Bar */}
        <Svg fixed width={841.89} height={5} viewBox="0 0 841.89 5" style={{ position: "absolute", top: 0, left: 0 }}>
          <Defs>
            <LinearGradient id="projCertGrad" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0%" stopColor="#f95c4b" />
              <Stop offset="55%" stopColor="#ee9590" />
              <Stop offset="100%" stopColor="#181619" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="841.89" height="5" fill="url(#projCertGrad)" />
        </Svg>
        <View fixed style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 3, backgroundColor: "#464547" }} />

        {/* Tilted Skyrovix Watermark */}
        <View fixed style={{ position: "absolute", top: 251, left: 261, width: 320, height: 94, justifyContent: "center", alignItems: "center" }}>
          <Image src={imageAssets?.skyrovixLogo ?? skyrovixLogoImg} style={{ width: 320, height: 94, opacity: 0.11, transform: "rotate(-18deg)", objectFit: "contain" }} />
        </View>

        {/* Crisp Dual Skyrovix Border Framing */}
        <View style={{ borderWidth: 2, borderColor: "#fdceca", padding: 6, height: "100%", borderRadius: 10 }}>
          <View style={{ borderWidth: 1, borderColor: "#e8e7e8", paddingHorizontal: 20, paddingVertical: 14, height: "100%", borderRadius: 8, justifyContent: "space-between", position: "relative" }}>
            
            {/* Header: Partner & Govt Logos */}
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <View style={{ width: 155, flexDirection: "row", alignItems: "center", justifyContent: "flex-start", gap: 10 }}>
                <Image src={imageAssets?.logo ?? logoImg} style={{ width: 38, height: 38, objectFit: "contain" }} />
                <Image src={imageAssets?.vinix ?? vinixImg} style={{ height: 26, width: 64, objectFit: "contain" }} />
              </View>
              <View style={{ flex: 1, alignItems: "center" }}>
                <Image src={imageAssets?.skyrovixLogo ?? skyrovixLogoImg} style={{ height: 34, width: 116, objectFit: "contain" }} />
                <Text style={{ fontSize: 7.2, fontFamily: "Helvetica-Bold", color: "#334155", letterSpacing: 1.1, marginTop: 2 }}>
                  Skill Development & Future Tech Innovations • MSME Certified
                </Text>
                <Text style={{ fontSize: 6.8, fontFamily: "Helvetica-Bold", color: "#f95c4b", letterSpacing: 0.6, marginTop: 1 }}>
                  UDYAM-TN-17-0076606 • Ministry of MSME, Govt. of India
                </Text>
              </View>
              <View style={{ width: 155, flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 10 }}>
                <Image src={imageAssets?.yrTech ?? yrTechImg} style={{ height: 42, width: 63, objectFit: "contain" }} />
                <Image src={imageAssets?.msmeLogo2 ?? msmeLogo2Img} style={{ height: 28, width: 58, objectFit: "contain" }} />
              </View>
            </View>

            {/* Certificate Title */}
            <View style={{ alignItems: "center", marginTop: 4 }}>
              <Text style={{ fontSize: 20, fontFamily: "Helvetica-Bold", color: "#181619", letterSpacing: 3 }}>
                PROJECT COMPLETION CERTIFICATE
              </Text>
              <Text style={{ fontSize: 8.8, fontFamily: "Helvetica-Bold", color: "#f95c4b", letterSpacing: 3, marginTop: 2 }}>
                CAPSTONE ENGINEERING & PRODUCTION DEPLOYMENT
              </Text>
            </View>

            {/* Award Line */}
            <View style={{ alignItems: "center", marginTop: 4 }}>
              <Text style={{ fontSize: 8.8, fontFamily: "Helvetica-Oblique", color: "#475569" }}>This is proudly presented to</Text>
              <Text style={{ fontSize: 22, fontFamily: "Helvetica-Bold", color: "#181619", letterSpacing: 1, marginTop: 3 }}>
                {(fullName || "STUDENT INTERN").toUpperCase()}
              </Text>
              <View style={{ width: 130, height: 1.8, backgroundColor: "#f95c4b", marginTop: 3, marginBottom: 5, borderRadius: 1 }} />
              <Text style={{ fontSize: 8.5, color: "#334155", textAlign: "center", maxWidth: 560, lineHeight: 1.45 }}>
                for outstanding execution, technical rigor, and successful live deployment of the capstone project in the domain of{" "}
                <Text style={{ fontFamily: "Helvetica-Bold", color: "#f95c4b" }}>{domainName}</Text>.
              </Text>
            </View>

            {/* Project Box */}
            <View style={{ borderWidth: 0.85, borderColor: "#fdceca", borderRadius: 8, paddingVertical: 8, paddingHorizontal: 14, marginHorizontal: 24, flexDirection: "row", justifyContent: "space-between", alignItems: "center", position: "relative" }}>
              <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "#faf8f2", opacity: 0.82, borderRadius: 8 }} />
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={{ fontSize: 6.8, fontFamily: "Helvetica-Bold", color: "#64748b", textTransform: "uppercase" }}>Capstone Project Title</Text>
                <Text style={{ fontSize: 10, fontFamily: "Helvetica-Bold", color: "#f95c4b", marginTop: 1.5 }}>{projectTitle}</Text>
                <Text style={{ fontSize: 7.2, color: "#334155", marginTop: 2 }}>
                  Tech Stack: {technologies.join(" • ")}
                </Text>
              </View>
              <View style={{ borderLeftWidth: 0.75, borderLeftColor: "#e2e8f0", paddingLeft: 12, alignItems: "flex-end" }}>
                <Text style={{ fontSize: 6.8, fontFamily: "Helvetica-Bold", color: "#64748b" }}>Evaluation Status</Text>
                <Text style={{ fontSize: 8.8, fontFamily: "Helvetica-Bold", color: "#047857", marginTop: 1.5 }}>Verified & Approved</Text>
                <Text style={{ fontSize: 7.2, fontFamily: "Helvetica-Bold", color: "#181619", marginTop: 1 }}>{grade ? `Grade: ${grade}` : "Capstone Track"}</Text>
              </View>
            </View>

            {/* Metadata Pill Badge */}
            <View style={{ flexDirection: "row", justifyContent: "center", alignItems: "center", alignSelf: "center", borderWidth: 0.85, borderColor: "#fdceca", borderRadius: 20, paddingVertical: 4.5, paddingHorizontal: 16, gap: 10, position: "relative" }}>
              <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "#faf8f2", opacity: 0.82, borderRadius: 20 }} />
              <Text style={{ fontSize: 7.4, color: "#64748b" }}>
                DOC ID: <Text style={{ fontFamily: "Helvetica-Bold", color: "#f95c4b" }}>{documentId}</Text>
              </Text>
              <View style={{ width: 1, height: 8, backgroundColor: "#cbd5e1" }} />
              <Text style={{ fontSize: 7.4, color: "#64748b" }}>
                INTERN ID: <Text style={{ fontFamily: "Helvetica-Bold", color: "#181619" }}>{internId}</Text>
              </Text>
              <View style={{ width: 1, height: 8, backgroundColor: "#cbd5e1" }} />
              <Text style={{ fontSize: 7.4, color: "#64748b" }}>
                DATE ISSUED: <Text style={{ fontFamily: "Helvetica-Bold", color: "#181619" }}>{dateStr}</Text>
              </Text>
            </View>

            {/* Bottom Row: Signatures + Seals */}
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", paddingHorizontal: 16 }}>
              <View style={{ alignItems: "center", width: 140 }}>
                <View style={{ height: 42, justifyContent: "flex-end", alignItems: "center" }}>
                  <Image src={imageAssets?.sigFounder ?? sigFounderImg} style={{ height: 34, width: 88, objectFit: "contain" }} />
                </View>
                <View style={{ width: 112, height: 1, backgroundColor: "#f39b92", marginTop: 3, marginBottom: 3 }} />
                <Text style={{ fontSize: 8.8, fontFamily: "Helvetica-Bold", color: "#181619", textAlign: "center" }}>{COMPANY.founder.name}</Text>
                <Text style={{ fontSize: 6.8, fontFamily: "Helvetica-Bold", color: "#f95c4b", textAlign: "center", marginTop: 1 }}>{COMPANY.founder.title}</Text>
              </View>

              <View style={{ alignItems: "center", width: 110 }}>
                <View style={{ height: 42, justifyContent: "center", alignItems: "center" }}>
                  <Image src={imageAssets?.seal ?? sealImg} style={{ width: 46, height: 46, objectFit: "contain" }} />
                </View>
                <View style={{ width: 70, height: 1, backgroundColor: "#ffffff", marginTop: 3, marginBottom: 3 }} />
                <Text style={{ fontSize: 7, fontFamily: "Helvetica-Bold", color: "#475569", textAlign: "center" }}>Official Verified Seal</Text>
                <Text style={{ fontSize: 6.3, fontFamily: "Helvetica-Bold", color: "#f95c4b", textAlign: "center", marginTop: 1 }}>SKYROVIX • MSME</Text>
              </View>

              <View style={{ alignItems: "center", width: 110 }}>
                <View style={{ height: 42, justifyContent: "center", alignItems: "center" }}>
                  {qrCodeDataUri ? (
                    <Image src={qrCodeDataUri} style={{ width: 40, height: 40, objectFit: "contain" }} />
                  ) : (
                    <View style={{ width: 40, height: 40, backgroundColor: "#ffffff", borderWidth: 0.5, borderColor: "#cbd5e1" }} />
                  )}
                </View>
                <View style={{ width: 70, height: 1, backgroundColor: "#ffffff", marginTop: 3, marginBottom: 3 }} />
                <Text style={{ fontSize: 7, fontFamily: "Helvetica-Bold", color: "#475569", textAlign: "center" }}>Scan to verify</Text>
                <Text style={{ fontSize: 6.3, color: "#64748b", textAlign: "center", marginTop: 1 }}>Online check</Text>
              </View>

              <View style={{ alignItems: "center", width: 140 }}>
                <View style={{ height: 42, justifyContent: "flex-end", alignItems: "center" }}>
                  <Image src={imageAssets?.sigCofounder ?? sigCofounderImg} style={{ height: 30, width: 108, objectFit: "contain" }} />
                </View>
                <View style={{ width: 112, height: 1, backgroundColor: "#f39b92", marginTop: 3, marginBottom: 3 }} />
                <Text style={{ fontSize: 8.8, fontFamily: "Helvetica-Bold", color: "#181619", textAlign: "center" }}>{COMPANY.cofounder.name}</Text>
                <Text style={{ fontSize: 6.8, fontFamily: "Helvetica-Bold", color: "#f95c4b", textAlign: "center", marginTop: 1 }}>{COMPANY.cofounder.title}</Text>
              </View>
            </View>

            {/* Bottom URL */}
            <Text style={{ fontSize: 6.5, color: "#64748b", textAlign: "center", borderTopWidth: 0.75, borderTopColor: "#e2e8f0", paddingTop: 4 }}>
              Official verification portal: <Text style={{ fontFamily: "Helvetica-Bold", color: "#f95c4b" }}>{props.verifyUrl}</Text> • Skyrovix IT Solutions
            </Text>

          </View>
        </View>
      </Page>
    </Document>
  );
}

// --------------------------------------------------------------------------
// 4. PERFORMANCE EVALUATION REPORT
// --------------------------------------------------------------------------
export function PerformanceReportDoc(props: AdvancedDocData) {
  const {
    documentId,
    fullName,
    internId,
    domainName,
    durationMonths,
    issuedAt,
    qrCodeDataUri,
    metadata,
    imageAssets,
  } = props;

  const dateStr = new Date(issuedAt || Date.now()).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  const codeQuality = metadata?.codeQuality ?? 9.7;
  const technicalSkills = metadata?.technicalSkills ?? 9.8;
  const problemSolving = metadata?.problemSolving ?? 9.6;
  const teamwork = metadata?.teamwork ?? 9.5;
  const projectPerformance = metadata?.projectPerformance ?? 9.8;
  const finalRating = metadata?.finalRating || "A+ (Outstanding)";
  const mentorRemarks = metadata?.mentorRemarks || "The student exhibited exceptional technical problem-solving capabilities, adherence to clean architectural principles, and timely submission of all structured milestones.";

  return (
    <Document>
      <Page size="A4" style={lorStyles.page}>
        {/* Skyrovix Theme Accent Gradient Top Band, Coral Outer Border & Bottom Ink Band */}
        <Svg style={lorStyles.topBandSvg} width={595.28} height={5} viewBox="0 0 595.28 5">
          <Defs>
            <LinearGradient id="perfTopGrad" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0%" stopColor="#f95c4b" />
              <Stop offset="50%" stopColor="#ee9590" />
              <Stop offset="100%" stopColor="#181619" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="595.28" height="5" fill="url(#perfTopGrad)" />
        </Svg>
        <View style={lorStyles.outerBorder} />
        <View style={lorStyles.bottomBand} />
        <View style={lorStyles.frameBorder} />

        {/* Skyrovix logo watermark */}
        <View style={lorStyles.watermark}>
          <Image src={imageAssets?.skyrovixLogo ?? skyrovixLogoImg} style={lorStyles.watermarkImg} />
        </View>

        {/* Header */}
        <View style={lorStyles.header}>
          <View>
            <View style={lorStyles.brandRow}>
              <Image src={imageAssets?.logo ?? logoImg} style={lorStyles.brandLogo} />
              <Image src={imageAssets?.skyrovixLogo ?? skyrovixLogoImg} style={lorStyles.brandWordmarkImg} />
            </View>
            <Text style={lorStyles.brandTagline}>ENGINEERING & ACADEMIC ASSESSMENT DIVISION</Text>
          </View>
          <View style={lorStyles.headerRight}>
            <Text style={pStyles.refLabel}>REPORT REF</Text>
            <Text style={{ fontSize: 8.5, fontFamily: "Helvetica-Bold", color: "#181619" }}>{documentId}</Text>
            <Text style={{ ...pStyles.dateLabel, color: "#f95c4b", fontFamily: "Helvetica-Bold" }}>EVALUATION DATE</Text>
            <Text style={{ fontSize: 8, fontFamily: "Helvetica-Bold", color: "#181619" }}>{dateStr}</Text>
          </View>
        </View>

        {/* Title Banner */}
        <View style={lorStyles.salutationBanner}>
          <Text style={lorStyles.salutationText}>
            PERFORMANCE <Text style={lorStyles.boldCoral}>EVALUATION REPORT</Text>
          </Text>
        </View>

        {/* Student Metadata Card */}
        <View style={{ position: "relative", borderWidth: 0.75, borderColor: "#fdd6d2", borderRadius: 8, padding: 10, marginBottom: 10, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "#faf8f2", opacity: 0.75, borderRadius: 8 }} />
          <View>
            <Text style={{ fontSize: 6.5, fontFamily: "Helvetica-Bold", color: "#f95c4b", textTransform: "uppercase", marginBottom: 2 }}>Candidate Information</Text>
            <Text style={{ fontSize: 10.5, fontFamily: "Helvetica-Bold", color: "#181619" }}>{fullName}</Text>
            <Text style={{ fontSize: 8, color: "#475569", marginTop: 1.5 }}>
              Domain: <Text style={{ fontFamily: "Helvetica-Bold", color: "#181619" }}>{domainName}</Text> | Duration: {durationMonths} Months
            </Text>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={{ fontSize: 6.5, fontFamily: "Helvetica-Bold", color: "#f95c4b", textTransform: "uppercase", marginBottom: 2 }}>Internship Reference</Text>
            <Text style={{ fontSize: 9, fontFamily: "Helvetica-Bold", color: "#f95c4b" }}>
              {internId}
            </Text>
            <Text style={{ fontSize: 7.5, fontFamily: "Helvetica-Bold", color: "#059669", marginTop: 2 }}>
              Task Completion: 100% (All Tasks Approved)
            </Text>
          </View>
        </View>

        {/* Performance Metrics Table */}
        <Text style={{ fontSize: 9.2, fontFamily: "Helvetica-Bold", color: "#181619", marginBottom: 4.5 }}>
          1. Quantitative Competency Metrics
        </Text>

        <View style={{ borderWidth: 0.75, borderColor: "#dcdcdc", borderRadius: 6, overflow: "hidden", marginBottom: 10 }}>
          {/* Table Header */}
          <View style={{ flexDirection: "row", backgroundColor: "#181619", paddingVertical: 4.5, paddingHorizontal: 8 }}>
            <Text style={{ width: 140, fontSize: 7.5, fontFamily: "Helvetica-Bold", color: "#ffffff" }}>Evaluation Category</Text>
            <Text style={{ flex: 1, fontSize: 7.5, fontFamily: "Helvetica-Bold", color: "#ffffff" }}>Performance Indicators</Text>
            <Text style={{ width: 70, fontSize: 7.5, fontFamily: "Helvetica-Bold", color: "#ffffff", textAlign: "right" }}>Score (10)</Text>
          </View>

          {/* Table Rows (transparent/translucent over watermark) */}
          <View style={{ position: "relative", flexDirection: "row", borderBottomWidth: 0.5, borderBottomColor: "#e2e8f0", paddingVertical: 4.5, paddingHorizontal: 8 }}>
            <Text style={{ width: 140, fontSize: 7.5, fontFamily: "Helvetica-Bold", color: "#181619" }}>Code Quality & Architecture</Text>
            <Text style={{ flex: 1, fontSize: 7.5, color: "#475569" }}>Clean modular structure, DRY & SOLID adherence</Text>
            <Text style={{ width: 70, fontSize: 8, fontFamily: "Helvetica-Bold", color: "#f95c4b", textAlign: "right" }}>{codeQuality} / 10</Text>
          </View>

          <View style={{ position: "relative", flexDirection: "row", borderBottomWidth: 0.5, borderBottomColor: "#e2e8f0", paddingVertical: 4.5, paddingHorizontal: 8 }}>
            <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "#faf8f2", opacity: 0.72 }} />
            <Text style={{ width: 140, fontSize: 7.5, fontFamily: "Helvetica-Bold", color: "#181619" }}>Technical Skill Mastery</Text>
            <Text style={{ flex: 1, fontSize: 7.5, color: "#475569" }}>RESTful APIs, state pipelines, database schema modeling</Text>
            <Text style={{ width: 70, fontSize: 8, fontFamily: "Helvetica-Bold", color: "#f95c4b", textAlign: "right" }}>{technicalSkills} / 10</Text>
          </View>

          <View style={{ position: "relative", flexDirection: "row", borderBottomWidth: 0.5, borderBottomColor: "#e2e8f0", paddingVertical: 4.5, paddingHorizontal: 8 }}>
            <Text style={{ width: 140, fontSize: 7.5, fontFamily: "Helvetica-Bold", color: "#181619" }}>Problem-Solving & Debugging</Text>
            <Text style={{ flex: 1, fontSize: 7.5, color: "#475569" }}>Algorithm efficiency, error handling, proactive troubleshooting</Text>
            <Text style={{ width: 70, fontSize: 8, fontFamily: "Helvetica-Bold", color: "#f95c4b", textAlign: "right" }}>{problemSolving} / 10</Text>
          </View>

          <View style={{ position: "relative", flexDirection: "row", borderBottomWidth: 0.5, borderBottomColor: "#e2e8f0", paddingVertical: 4.5, paddingHorizontal: 8 }}>
            <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "#faf8f2", opacity: 0.72 }} />
            <Text style={{ width: 140, fontSize: 7.5, fontFamily: "Helvetica-Bold", color: "#181619" }}>Project Execution & Capstone</Text>
            <Text style={{ flex: 1, fontSize: 7.5, color: "#475569" }}>Full stack features, deployment readiness, UI/UX polish</Text>
            <Text style={{ width: 70, fontSize: 8, fontFamily: "Helvetica-Bold", color: "#f95c4b", textAlign: "right" }}>{projectPerformance} / 10</Text>
          </View>

          <View style={{ position: "relative", flexDirection: "row", paddingVertical: 4.5, paddingHorizontal: 8 }}>
            <Text style={{ width: 140, fontSize: 7.5, fontFamily: "Helvetica-Bold", color: "#181619" }}>Communication & Teamwork</Text>
            <Text style={{ flex: 1, fontSize: 7.5, color: "#475569" }}>Sprint progress reporting, peer collaboration, mentor responsiveness</Text>
            <Text style={{ width: 70, fontSize: 8, fontFamily: "Helvetica-Bold", color: "#f95c4b", textAlign: "right" }}>{teamwork} / 10</Text>
          </View>
        </View>

        {/* Final Cumulative Rating Callout */}
        <View style={{ position: "relative", flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderWidth: 1.5, borderColor: "#f95c4b", borderRadius: 8, padding: 9, marginBottom: 10 }}>
          <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "#faf8f2", opacity: 0.8, borderRadius: 6 }} />
          <View>
            <Text style={{ fontSize: 6.8, fontFamily: "Helvetica-Bold", color: "#64748b", textTransform: "uppercase" }}>FINAL CUMULATIVE RATING</Text>
            <Text style={{ fontSize: 12.5, fontFamily: "Helvetica-Bold", color: "#f95c4b", marginTop: 1 }}>{finalRating}</Text>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={{ fontSize: 6.8, fontFamily: "Helvetica-Bold", color: "#64748b" }}>CLASSIFICATION</Text>
            <Text style={{ fontSize: 9.5, fontFamily: "Helvetica-Bold", color: "#181619" }}>High-Performance Scholar</Text>
          </View>
        </View>

        {/* Qualitative Feedback */}
        <Text style={{ fontSize: 9.2, fontFamily: "Helvetica-Bold", color: "#181619", marginBottom: 4 }}>
          2. Mentor & Technical Supervisor Feedback
        </Text>
        <View style={{ position: "relative", borderWidth: 0.6, borderColor: "#fedbd7", borderRadius: 6, padding: 8, marginBottom: 9 }}>
          <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "#ffffff", opacity: 0.78, borderRadius: 6 }} />
          <Text style={{ fontSize: 8, color: "#334155", lineHeight: 1.45, fontFamily: "Helvetica-Oblique" }}>
            "{mentorRemarks}"
          </Text>
        </View>

        {/* Verification Note */}
        <Text style={{ fontSize: 7.8, color: "#475569", lineHeight: 1.45, marginBottom: 0 }}>
          This Performance Evaluation Report has been compiled by the Skyrovix Technical Assessment Board following exhaustive automated code verification and manual mentor sign-off on all task submissions.
        </Text>

        {/* 4-Column Bottom Authentication Row: Founder | Seal | QR | Co-Founder */}
        <View style={{ position: "absolute", bottom: 68, left: 40, right: 40, flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" }}>
          <View style={{ width: "26%", alignItems: "center" }}>
            <Image src={imageAssets?.sigFounder ?? sigFounderImg} style={{ height: 30, width: 96, objectFit: "contain", marginBottom: 2 }} />
            <View style={{ width: 95, borderTopWidth: 1.2, borderTopColor: "#f95c4b", marginBottom: 3 }} />
            <Text style={{ fontSize: 8.2, fontFamily: "Helvetica-Bold", color: "#181619", textAlign: "center" }}>{COMPANY.founder.name}</Text>
            <Text style={{ fontSize: 6.5, fontFamily: "Helvetica-Bold", color: "#f95c4b", textAlign: "center", marginTop: 1 }}>{COMPANY.founder.title}</Text>
          </View>

          <View style={{ width: "22%", alignItems: "center" }}>
            <Image src={imageAssets?.seal ?? sealImg} style={{ width: 42, height: 42, objectFit: "contain", marginBottom: 2 }} />
            <Text style={{ fontSize: 6.5, fontFamily: "Helvetica-Bold", color: "#64748b", textAlign: "center" }}>Official Assessment Seal</Text>
          </View>

          {qrCodeDataUri ? (
            <View style={{ width: "22%", alignItems: "center" }}>
              <View style={{ padding: 2, backgroundColor: "#ffffff", borderWidth: 0.6, borderColor: "#fdd6d2", borderRadius: 3, marginBottom: 2 }}>
                <Image src={qrCodeDataUri} style={{ width: 34, height: 34, objectFit: "contain" }} />
              </View>
              <Text style={{ fontSize: 6.5, fontFamily: "Helvetica-Bold", color: "#64748b", textAlign: "center" }}>Scan to Verify</Text>
            </View>
          ) : (
            <View style={{ width: "22%" }} />
          )}

          <View style={{ width: "26%", alignItems: "center" }}>
            <Image src={imageAssets?.sigCofounder ?? sigCofounderImg} style={{ height: 30, width: 96, objectFit: "contain", marginBottom: 2 }} />
            <View style={{ width: 95, borderTopWidth: 1.2, borderTopColor: "#f95c4b", marginBottom: 3 }} />
            <Text style={{ fontSize: 8.2, fontFamily: "Helvetica-Bold", color: "#181619", textAlign: "center" }}>{COMPANY.cofounder.name}</Text>
            <Text style={{ fontSize: 6.5, fontFamily: "Helvetica-Bold", color: "#f95c4b", textAlign: "center", marginTop: 1 }}>{COMPANY.cofounder.title}</Text>
          </View>
        </View>

        {/* Footer with MSME, Vinix, YR Nova Tech & MSME Logo 2 */}
        <View style={lorStyles.footer}>
          <View style={lorStyles.footerLogosLeft}>
            <Image src={imageAssets?.msme ?? msmeImg} style={lorStyles.footerMsme} />
            <Image src={imageAssets?.vinix ?? vinixImg} style={lorStyles.footerVinix} />
          </View>
          <View style={lorStyles.footerCenter}>
            <Text style={lorStyles.footerText}>
              Confidential Academic & Performance Record.
            </Text>
            <Text style={lorStyles.footerLegal}>
              Skyrovix <Text style={lorStyles.boldCoral}>•</Text> UDYAM-TN-17-0076606 <Text style={lorStyles.boldCoral}>•</Text> www.skyrovix.in
            </Text>
          </View>
          <View style={lorStyles.footerLogosRight}>
            <Image src={imageAssets?.yrTech ?? yrTechImg} style={lorStyles.footerYrTech} />
            <Image src={imageAssets?.msmeLogo2 ?? msmeLogo2Img} style={lorStyles.footerMsme2} />
          </View>
        </View>
      </Page>
    </Document>
  );
}

// --------------------------------------------------------------------------
// 5. APPRECIATION CERTIFICATE
// --------------------------------------------------------------------------
export function AppreciationCertificateDoc(props: AdvancedDocData) {
  const {
    documentId,
    fullName,
    internId,
    domainName,
    issuedAt,
    qrCodeDataUri,
    metadata,
    imageAssets,
  } = props;

  const dateStr = new Date(issuedAt || Date.now()).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  const reason = metadata?.appreciationReason || "demonstrating remarkable technical innovation, outstanding problem-solving capability, and exemplary commitment during the virtual internship program.";

  return (
    <Document>
      <Page size="A4" orientation="landscape" style={pStyles.pageLandscape}>
        {/* Skyrovix Top Gradient Accent & Bottom Obsidian Bar */}
        <Svg fixed width={841.89} height={5} viewBox="0 0 841.89 5" style={{ position: "absolute", top: 0, left: 0 }}>
          <Defs>
            <LinearGradient id="appCertGrad" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0%" stopColor="#f95c4b" />
              <Stop offset="55%" stopColor="#ee9590" />
              <Stop offset="100%" stopColor="#181619" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="841.89" height="5" fill="url(#appCertGrad)" />
        </Svg>
        <View fixed style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 3, backgroundColor: "#464547" }} />

        {/* Tilted Skyrovix Watermark */}
        <View fixed style={{ position: "absolute", top: 251, left: 261, width: 320, height: 94, justifyContent: "center", alignItems: "center" }}>
          <Image src={imageAssets?.skyrovixLogo ?? skyrovixLogoImg} style={{ width: 320, height: 94, opacity: 0.11, transform: "rotate(-18deg)", objectFit: "contain" }} />
        </View>

        <View style={{ borderWidth: 2, borderColor: "#fdceca", padding: 6, height: "100%", borderRadius: 10 }}>
          <View style={{ borderWidth: 1, borderColor: "#e8e7e8", paddingHorizontal: 20, paddingVertical: 15, height: "100%", borderRadius: 8, justifyContent: "space-between", position: "relative" }}>
            
            {/* Header */}
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <View style={{ width: 155, flexDirection: "row", alignItems: "center", justifyContent: "flex-start", gap: 10 }}>
                <Image src={imageAssets?.logo ?? logoImg} style={{ width: 38, height: 38, objectFit: "contain" }} />
                <Image src={imageAssets?.vinix ?? vinixImg} style={{ height: 26, width: 64, objectFit: "contain" }} />
              </View>
              <View style={{ flex: 1, alignItems: "center" }}>
                <Image src={imageAssets?.skyrovixLogo ?? skyrovixLogoImg} style={{ height: 34, width: 116, objectFit: "contain" }} />
                <Text style={{ fontSize: 7.2, fontFamily: "Helvetica-Bold", color: "#334155", letterSpacing: 1.1, marginTop: 2 }}>
                  Skill Development & Future Tech Innovations • MSME Certified
                </Text>
                <Text style={{ fontSize: 6.8, fontFamily: "Helvetica-Bold", color: "#f95c4b", letterSpacing: 0.6, marginTop: 1 }}>
                  Registered under MSME, Ministry of MSME, Govt. of India (UDYAM-TN-17-0076606)
                </Text>
              </View>
              <View style={{ width: 155, flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 10 }}>
                <Image src={imageAssets?.yrTech ?? yrTechImg} style={{ height: 42, width: 63, objectFit: "contain" }} />
                <Image src={imageAssets?.msmeLogo2 ?? msmeLogo2Img} style={{ height: 28, width: 58, objectFit: "contain" }} />
              </View>
            </View>

            {/* Title */}
            <View style={{ alignItems: "center", marginTop: 4 }}>
              <Text style={{ fontSize: 22, fontFamily: "Helvetica-Bold", color: "#181619", letterSpacing: 3 }}>
                CERTIFICATE OF APPRECIATION
              </Text>
              <Text style={{ fontSize: 9, fontFamily: "Helvetica-Bold", color: "#f95c4b", letterSpacing: 3.5, marginTop: 2 }}>
                HONORING OUTSTANDING ENGINEERING MERIT
              </Text>
            </View>

            {/* Awardee */}
            <View style={{ alignItems: "center", marginTop: 6 }}>
              <Text style={{ fontSize: 9, fontFamily: "Helvetica-Oblique", color: "#475569" }}>This certificate is gratefully presented to</Text>
              <Text style={{ fontSize: 24, fontFamily: "Helvetica-Bold", color: "#181619", letterSpacing: 1, marginTop: 4 }}>
                {(fullName || "STUDENT INTERN").toUpperCase()}
              </Text>
              <View style={{ width: 140, height: 1.8, backgroundColor: "#f95c4b", marginTop: 4, marginBottom: 6, borderRadius: 1 }} />
              <Text style={{ fontSize: 9, color: "#334155", marginTop: 2, textAlign: "center", maxWidth: 580, lineHeight: 1.5 }}>
                in recognition of outstanding and invaluable performance in the{" "}
                <Text style={{ fontFamily: "Helvetica-Bold", color: "#f95c4b" }}>{domainName}</Text> internship track, specifically for{" "}
                {reason}
              </Text>
            </View>

            {/* Metadata Pill Bar (matching AppreciationCertificateSheet) */}
            <View style={{ flexDirection: "row", justifyContent: "center", alignItems: "center", alignSelf: "center", borderWidth: 0.85, borderColor: "#fdceca", borderRadius: 20, paddingVertical: 5, paddingHorizontal: 16, gap: 10, position: "relative" }}>
              <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "#faf8f2", opacity: 0.82, borderRadius: 20 }} />
              <Text style={{ fontSize: 7.5, color: "#64748b" }}>
                CERT ID: <Text style={{ fontFamily: "Helvetica-Bold", color: "#f95c4b" }}>{documentId}</Text>
              </Text>
              <View style={{ width: 1, height: 8, backgroundColor: "#cbd5e1" }} />
              <Text style={{ fontSize: 7.5, color: "#64748b" }}>
                INTERN ID: <Text style={{ fontFamily: "Helvetica-Bold", color: "#181619" }}>{internId}</Text>
              </Text>
              <View style={{ width: 1, height: 8, backgroundColor: "#cbd5e1" }} />
              <Text style={{ fontSize: 7.5, color: "#64748b" }}>
                AWARD DATE: <Text style={{ fontFamily: "Helvetica-Bold", color: "#181619" }}>{dateStr}</Text>
              </Text>
              <View style={{ width: 1, height: 8, backgroundColor: "#cbd5e1" }} />
              <Text style={{ fontSize: 7.5, color: "#64748b" }}>
                HONOR: <Text style={{ fontFamily: "Helvetica-Bold", color: "#047857" }}>Exemplary High-Performer</Text>
              </Text>
            </View>

            {/* Bottom Row */}
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", paddingHorizontal: 18 }}>
              <View style={{ alignItems: "center", width: 140 }}>
                <View style={{ height: 42, justifyContent: "flex-end", alignItems: "center" }}>
                  <Image src={imageAssets?.sigFounder ?? sigFounderImg} style={{ height: 34, width: 88, objectFit: "contain" }} />
                </View>
                <View style={{ width: 112, height: 1, backgroundColor: "#f39b92", marginTop: 3, marginBottom: 3 }} />
                <Text style={{ fontSize: 8.8, fontFamily: "Helvetica-Bold", color: "#181619", textAlign: "center" }}>{COMPANY.founder.name}</Text>
                <Text style={{ fontSize: 6.8, fontFamily: "Helvetica-Bold", color: "#f95c4b", textAlign: "center", marginTop: 1 }}>{COMPANY.founder.title}</Text>
              </View>

              <View style={{ alignItems: "center", width: 110 }}>
                <View style={{ height: 42, justifyContent: "center", alignItems: "center" }}>
                  <Image src={imageAssets?.seal ?? sealImg} style={{ width: 46, height: 46, objectFit: "contain" }} />
                </View>
                <View style={{ width: 70, height: 1, backgroundColor: "#ffffff", marginTop: 3, marginBottom: 3 }} />
                <Text style={{ fontSize: 7, fontFamily: "Helvetica-Bold", color: "#475569", textAlign: "center" }}>Official Verified Seal</Text>
                <Text style={{ fontSize: 6.3, fontFamily: "Helvetica-Bold", color: "#f95c4b", textAlign: "center", marginTop: 1 }}>SKYROVIX • MSME</Text>
              </View>

              <View style={{ alignItems: "center", width: 110 }}>
                <View style={{ height: 42, justifyContent: "center", alignItems: "center" }}>
                  {qrCodeDataUri ? (
                    <Image src={qrCodeDataUri} style={{ width: 40, height: 40, objectFit: "contain" }} />
                  ) : (
                    <View style={{ width: 40, height: 40, backgroundColor: "#ffffff", borderWidth: 0.5, borderColor: "#cbd5e1" }} />
                  )}
                </View>
                <View style={{ width: 70, height: 1, backgroundColor: "#ffffff", marginTop: 3, marginBottom: 3 }} />
                <Text style={{ fontSize: 7, fontFamily: "Helvetica-Bold", color: "#475569", textAlign: "center" }}>Scan to verify</Text>
                <Text style={{ fontSize: 6.3, color: "#64748b", textAlign: "center", marginTop: 1 }}>Online check</Text>
              </View>

              <View style={{ alignItems: "center", width: 140 }}>
                <View style={{ height: 42, justifyContent: "flex-end", alignItems: "center" }}>
                  <Image src={imageAssets?.sigCofounder ?? sigCofounderImg} style={{ height: 30, width: 108, objectFit: "contain" }} />
                </View>
                <View style={{ width: 112, height: 1, backgroundColor: "#f39b92", marginTop: 3, marginBottom: 3 }} />
                <Text style={{ fontSize: 8.8, fontFamily: "Helvetica-Bold", color: "#181619", textAlign: "center" }}>{COMPANY.cofounder.name}</Text>
                <Text style={{ fontSize: 6.8, fontFamily: "Helvetica-Bold", color: "#f95c4b", textAlign: "center", marginTop: 1 }}>{COMPANY.cofounder.title}</Text>
              </View>
            </View>

            {/* Bottom URL */}
            <Text style={{ fontSize: 6.5, color: "#64748b", textAlign: "center", borderTopWidth: 0.75, borderTopColor: "#e2e8f0", paddingTop: 4 }}>
              Official verification portal: <Text style={{ fontFamily: "Helvetica-Bold", color: "#f95c4b" }}>{props.verifyUrl}</Text> • Skyrovix IT Solutions
            </Text>

          </View>
        </View>
      </Page>
    </Document>
  );
}

// --------------------------------------------------------------------------
// 6. SKILL ACHIEVEMENT CERTIFICATE
// --------------------------------------------------------------------------
export function SkillCertificateDoc(props: AdvancedDocData) {
  const {
    documentId,
    fullName,
    domainName,
    issuedAt,
    qrCodeDataUri,
    metadata,
    imageAssets,
  } = props;

  const dateStr = new Date(issuedAt || Date.now()).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  const skillName = metadata?.skillName || `${domainName} — Advanced System Architecture & Engineering`;
  const assessmentScore = metadata?.assessmentScore || "96 / 100 (Grade A+)";
  const skillsDemonstrated = metadata?.skillsDemonstrated || [
    "Full-Stack Web Architecture & Responsive UI Design",
    "RESTful API Engineering & Server-Side Controllers",
    "Database Modeling, Normalization & Query Optimization",
    "Production Deployment, Environment Security & Monitoring",
  ];

  return (
    <Document>
      <Page size="A4" orientation="landscape" style={pStyles.pageLandscape}>
        {/* Skyrovix Top Gradient Accent & Bottom Obsidian Bar */}
        <Svg fixed width={841.89} height={5} viewBox="0 0 841.89 5" style={{ position: "absolute", top: 0, left: 0 }}>
          <Defs>
            <LinearGradient id="skillCertGrad" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0%" stopColor="#f95c4b" />
              <Stop offset="55%" stopColor="#ee9590" />
              <Stop offset="100%" stopColor="#181619" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="841.89" height="5" fill="url(#skillCertGrad)" />
        </Svg>
        <View fixed style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 3, backgroundColor: "#464547" }} />

        {/* Tilted Skyrovix Watermark */}
        <View fixed style={{ position: "absolute", top: 251, left: 261, width: 320, height: 94, justifyContent: "center", alignItems: "center" }}>
          <Image src={imageAssets?.skyrovixLogo ?? skyrovixLogoImg} style={{ width: 320, height: 94, opacity: 0.11, transform: "rotate(-18deg)", objectFit: "contain" }} />
        </View>

        <View style={{ borderWidth: 2, borderColor: "#fdceca", padding: 6, height: "100%", borderRadius: 10 }}>
          <View style={{ borderWidth: 1, borderColor: "#e8e7e8", paddingHorizontal: 20, paddingVertical: 14, height: "100%", borderRadius: 8, justifyContent: "space-between", position: "relative" }}>
            
            {/* Header */}
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <View style={{ width: 155, flexDirection: "row", alignItems: "center", justifyContent: "flex-start", gap: 10 }}>
                <Image src={imageAssets?.logo ?? logoImg} style={{ width: 38, height: 38, objectFit: "contain" }} />
                <Image src={imageAssets?.vinix ?? vinixImg} style={{ height: 26, width: 64, objectFit: "contain" }} />
              </View>
              <View style={{ flex: 1, alignItems: "center" }}>
                <Image src={imageAssets?.skyrovixLogo ?? skyrovixLogoImg} style={{ height: 34, width: 116, objectFit: "contain" }} />
                <Text style={{ fontSize: 7.2, fontFamily: "Helvetica-Bold", color: "#334155", letterSpacing: 1.1, marginTop: 2 }}>
                  Skill Development & Future Tech Innovations • MSME Certified
                </Text>
                <Text style={{ fontSize: 6.8, fontFamily: "Helvetica-Bold", color: "#f95c4b", letterSpacing: 0.6, marginTop: 1 }}>
                  UDYAM-TN-17-0076606 • Ministry of MSME, Govt. of India
                </Text>
              </View>
              <View style={{ width: 155, flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 10 }}>
                <Image src={imageAssets?.yrTech ?? yrTechImg} style={{ height: 42, width: 63, objectFit: "contain" }} />
                <Image src={imageAssets?.msmeLogo2 ?? msmeLogo2Img} style={{ height: 28, width: 58, objectFit: "contain" }} />
              </View>
            </View>

            {/* Title */}
            <View style={{ alignItems: "center", marginTop: 4 }}>
              <Text style={{ fontSize: 20, fontFamily: "Helvetica-Bold", color: "#181619", letterSpacing: 3 }}>
                SKILL ACHIEVEMENT CERTIFICATE
              </Text>
              <Text style={{ fontSize: 8.8, fontFamily: "Helvetica-Bold", color: "#f95c4b", letterSpacing: 3, marginTop: 2 }}>
                PRACTICAL COMPETENCY ASSESSMENT & MASTERY
              </Text>
            </View>

            {/* Candidate */}
            <View style={{ alignItems: "center", marginTop: 2 }}>
              <Text style={{ fontSize: 8.5, fontFamily: "Helvetica-Oblique", color: "#475569" }}>This validates that</Text>
              <Text style={{ fontSize: 21, fontFamily: "Helvetica-Bold", color: "#181619", letterSpacing: 1, marginTop: 2 }}>
                {(fullName || "STUDENT INTERN").toUpperCase()}
              </Text>
              <View style={{ width: 130, height: 1.8, backgroundColor: "#f95c4b", marginTop: 3, marginBottom: 4, borderRadius: 1 }} />
              <Text style={{ fontSize: 8.2, color: "#334155", textAlign: "center", maxWidth: 560 }}>
                has demonstrated exceptional practical competence and technical proficiency in:
              </Text>
              <Text style={{ fontSize: 10.5, fontFamily: "Helvetica-Bold", color: "#f95c4b", marginTop: 2 }}>
                {skillName}
              </Text>
            </View>

            {/* Skill Matrix Box */}
            <View style={{ borderWidth: 0.85, borderColor: "#fdceca", borderRadius: 8, paddingVertical: 8, paddingHorizontal: 14, marginHorizontal: 24, position: "relative" }}>
              <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "#faf8f2", opacity: 0.82, borderRadius: 8 }} />
              <Text style={{ fontSize: 6.8, fontFamily: "Helvetica-Bold", color: "#64748b", textTransform: "uppercase", marginBottom: 4 }}>
                Verified Core Technical Competencies
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" }}>
                {skillsDemonstrated.map((sk, idx) => (
                  <View key={idx} style={{ width: "48%", flexDirection: "row", alignItems: "center", marginBottom: 2.5 }}>
                    <Text style={{ width: 10, fontSize: 7.5, color: "#f95c4b", fontFamily: "Helvetica-Bold" }}>✓</Text>
                    <Text style={{ fontSize: 7.5, color: "#334155" }}>{sk}</Text>
                  </View>
                ))}
              </View>
            </View>

            {/* Metadata Pill Bar */}
            <View style={{ flexDirection: "row", justifyContent: "center", alignItems: "center", alignSelf: "center", borderWidth: 0.85, borderColor: "#fdceca", borderRadius: 20, paddingVertical: 4.5, paddingHorizontal: 16, gap: 10, position: "relative" }}>
              <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "#faf8f2", opacity: 0.82, borderRadius: 20 }} />
              <Text style={{ fontSize: 7.4, color: "#64748b" }}>
                DOC ID: <Text style={{ fontFamily: "Helvetica-Bold", color: "#f95c4b" }}>{documentId}</Text>
              </Text>
              <View style={{ width: 1, height: 8, backgroundColor: "#cbd5e1" }} />
              <Text style={{ fontSize: 7.4, color: "#64748b" }}>
                ASSESSMENT RESULT: <Text style={{ fontFamily: "Helvetica-Bold", color: "#047857" }}>{assessmentScore}</Text>
              </Text>
              <View style={{ width: 1, height: 8, backgroundColor: "#cbd5e1" }} />
              <Text style={{ fontSize: 7.4, color: "#64748b" }}>
                DATE: <Text style={{ fontFamily: "Helvetica-Bold", color: "#181619" }}>{dateStr}</Text>
              </Text>
            </View>

            {/* Bottom Row */}
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", paddingHorizontal: 16 }}>
              <View style={{ alignItems: "center", width: 140 }}>
                <View style={{ height: 42, justifyContent: "flex-end", alignItems: "center" }}>
                  <Image src={imageAssets?.sigFounder ?? sigFounderImg} style={{ height: 34, width: 88, objectFit: "contain" }} />
                </View>
                <View style={{ width: 112, height: 1, backgroundColor: "#f39b92", marginTop: 3, marginBottom: 3 }} />
                <Text style={{ fontSize: 8.8, fontFamily: "Helvetica-Bold", color: "#181619", textAlign: "center" }}>{COMPANY.founder.name}</Text>
                <Text style={{ fontSize: 6.8, fontFamily: "Helvetica-Bold", color: "#f95c4b", textAlign: "center", marginTop: 1 }}>{COMPANY.founder.title}</Text>
              </View>

              <View style={{ alignItems: "center", width: 110 }}>
                <View style={{ height: 42, justifyContent: "center", alignItems: "center" }}>
                  <Image src={imageAssets?.seal ?? sealImg} style={{ width: 46, height: 46, objectFit: "contain" }} />
                </View>
                <View style={{ width: 70, height: 1, backgroundColor: "#ffffff", marginTop: 3, marginBottom: 3 }} />
                <Text style={{ fontSize: 7, fontFamily: "Helvetica-Bold", color: "#475569", textAlign: "center" }}>Official Verified Seal</Text>
                <Text style={{ fontSize: 6.3, fontFamily: "Helvetica-Bold", color: "#f95c4b", textAlign: "center", marginTop: 1 }}>SKYROVIX • MSME</Text>
              </View>

              <View style={{ alignItems: "center", width: 110 }}>
                <View style={{ height: 42, justifyContent: "center", alignItems: "center" }}>
                  {qrCodeDataUri ? (
                    <Image src={qrCodeDataUri} style={{ width: 40, height: 40, objectFit: "contain" }} />
                  ) : (
                    <View style={{ width: 40, height: 40, backgroundColor: "#ffffff", borderWidth: 0.5, borderColor: "#cbd5e1" }} />
                  )}
                </View>
                <View style={{ width: 70, height: 1, backgroundColor: "#ffffff", marginTop: 3, marginBottom: 3 }} />
                <Text style={{ fontSize: 7, fontFamily: "Helvetica-Bold", color: "#475569", textAlign: "center" }}>Scan to verify</Text>
                <Text style={{ fontSize: 6.3, color: "#64748b", textAlign: "center", marginTop: 1 }}>Online check</Text>
              </View>

              <View style={{ alignItems: "center", width: 140 }}>
                <View style={{ height: 42, justifyContent: "flex-end", alignItems: "center" }}>
                  <Image src={imageAssets?.sigCofounder ?? sigCofounderImg} style={{ height: 30, width: 108, objectFit: "contain" }} />
                </View>
                <View style={{ width: 112, height: 1, backgroundColor: "#f39b92", marginTop: 3, marginBottom: 3 }} />
                <Text style={{ fontSize: 8.8, fontFamily: "Helvetica-Bold", color: "#181619", textAlign: "center" }}>{COMPANY.cofounder.name}</Text>
                <Text style={{ fontSize: 6.8, fontFamily: "Helvetica-Bold", color: "#f95c4b", textAlign: "center", marginTop: 1 }}>{COMPANY.cofounder.title}</Text>
              </View>
            </View>

            {/* Bottom URL */}
            <Text style={{ fontSize: 6.5, color: "#64748b", textAlign: "center", borderTopWidth: 0.75, borderTopColor: "#e2e8f0", paddingTop: 4 }}>
              Official verification portal: <Text style={{ fontFamily: "Helvetica-Bold", color: "#f95c4b" }}>{props.verifyUrl}</Text> • Skyrovix IT Solutions
            </Text>

          </View>
        </View>
      </Page>
    </Document>
  );
}

// --------------------------------------------------------------------------
// DISPATCHER & DOWNLOAD UTILITIES
// --------------------------------------------------------------------------
export function getAdvancedDocComponent(data: AdvancedDocData): ReactElement<DocumentProps> {
  switch (data.documentType) {
    case "lor":
      return <LorDoc {...data} />;
    case "experience_letter":
      return <ExperienceLetterDoc {...data} />;
    case "project_certificate":
      return <ProjectCertificateDoc {...data} />;
    case "evaluation_report":
      return <PerformanceReportDoc {...data} />;
    case "appreciation_certificate":
      return <AppreciationCertificateDoc {...data} />;
    case "skill_certificate":
      return <SkillCertificateDoc {...data} />;
    default:
      return <LorDoc {...data} />;
  }
}

export async function downloadAdvancedDocPdf(data: AdvancedDocData, filename?: string) {
  try {
    let qrUri = data.qrCodeDataUri;
    if (!qrUri && data.verifyUrl) {
      try {
        qrUri = await QRCode.toDataURL(data.verifyUrl, {
          margin: 1,
          width: 120,
          color: { dark: "#181619", light: "#ffffff" },
        });
      } catch {
        // Continue without QR code if generator fails
      }
    }

    const docComponent = getAdvancedDocComponent({
      ...data,
      qrCodeDataUri: qrUri,
    });

    const blob = await pdf(docComponent).toBlob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename || `${data.documentType.toUpperCase()}_${data.documentId}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch (err) {
    console.error("[downloadAdvancedDocPdf] Generation failed:", err);
    if (typeof window !== "undefined") {
      alert("Could not generate the PDF. Please check your browser download settings.");
    }
  }
}

export async function renderAdvancedDocBuffer(data: AdvancedDocData): Promise<Buffer> {
  let qrUri = data.qrCodeDataUri;
  if (!qrUri && data.verifyUrl) {
    try {
      qrUri = await QRCode.toDataURL(data.verifyUrl, {
        margin: 1,
        width: 120,
        color: { dark: "#181619", light: "#ffffff" },
      });
    } catch {
      // Proceed without QR
    }
  }

  const doc = getAdvancedDocComponent({
    ...data,
    qrCodeDataUri: qrUri,
  });

  const blob = await pdf(doc).toBlob();
  const arrayBuffer = await blob.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

