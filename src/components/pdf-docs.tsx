import { Document, Page, Text, View, StyleSheet, Image, Svg, Defs, LinearGradient, Stop, Rect, pdf, type DocumentProps } from "@react-pdf/renderer";
import type { ReactElement } from "react";
import QRCode from "qrcode";
import { COMPANY, getDomain, getPublicSiteUrl } from "@/lib/constants";
import { EMAIL_ASSETS } from "@/lib/email-assets";

const logoImg = EMAIL_ASSETS?.logo || "";
const skyrovixLogoImg = EMAIL_ASSETS?.skyrovixLogo || "";
const logoWhiteImg = EMAIL_ASSETS?.logoWhite || "";
const topNavLogoImg = EMAIL_ASSETS?.topNavLogo || "";
const sealImg = EMAIL_ASSETS?.seal || "";
const msmeImg = EMAIL_ASSETS?.msme || "";
const msmeLogo2Img = EMAIL_ASSETS?.msmeLogo2 || "";
const sigFounderImg = EMAIL_ASSETS?.sigFounder || "";
const sigCofounderImg = EMAIL_ASSETS?.sigCofounder || "";
const yrTechImg = EMAIL_ASSETS?.yrTech || "";
const vinixImg = EMAIL_ASSETS?.vinix || "";

const C = {
  brand: "#181619",
  primary: "#f95c4b",
  coral: "#f95c4b",
  coralSoft: "#ee9590",
  gold: "#d97706",
  ink: "#181619",
  muted: "#64748b",
  border: "#e2e8f0",
  light: "#faf8f2",
};

export type ImageAssets = {
  logo?: string;
  skyrovixLogo?: string;
  logoWhite?: string;
  seal?: string;
  msme?: string;
  msmeLogo2?: string;
  sigFounder?: string;
  sigCofounder?: string;
  yrTech?: string;
  vinix?: string;
};

const s = StyleSheet.create({
  page: { padding: 24, fontSize: 9, color: C.ink, fontFamily: "Helvetica", position: "relative" },

  frameOuter: { position: "absolute", top: 6, left: 6, right: 6, bottom: 6, borderWidth: 1.5, borderColor: C.brand, borderRadius: 4 },
  frameInner: { position: "absolute", top: 10, left: 10, right: 10, bottom: 10, borderWidth: 0.5, borderColor: C.primary, opacity: 0.25 },

  watermark: { position: "absolute", top: 120, left: 0, right: 0, alignItems: "center", opacity: 0.015 },

  topBand: { position: "absolute", top: 0, left: 0, right: 0, height: 4, backgroundColor: C.primary },
  bottomBand: { position: "absolute", bottom: 0, left: 0, right: 0, height: 2, backgroundColor: C.brand, opacity: 0.6 },

  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 12, marginBottom: 8, paddingBottom: 6, borderBottomWidth: 1.5, borderBottomColor: C.primary },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 8 },
  brand: { fontSize: 15, fontWeight: 700, color: C.brand, letterSpacing: 0.8 },
  headerSmall: { fontSize: 6.5, color: C.muted, marginTop: 1 },
  small: { fontSize: 6.5, color: C.muted },
  refBox: { alignItems: "flex-end" },
  refLabel: { fontSize: 6, color: C.muted, marginBottom: 1, letterSpacing: 1.2, textTransform: "uppercase" },
  refValue: { fontSize: 8.5, fontWeight: 700, color: C.primary },

  dateLine: { fontSize: 8.5, color: C.ink, marginBottom: 6 },

  title: { fontSize: 20, fontWeight: 700, color: C.brand, marginBottom: 4, letterSpacing: 2 },
  titleAccent: { width: 40, height: 2.5, backgroundColor: C.primary, marginBottom: 10, borderRadius: 2 },

  greeting: { fontSize: 9.5, marginBottom: 6, color: C.ink },
  p: { lineHeight: 1.5, marginBottom: 6, color: "#334155", fontSize: 8.5 },
  bold: { fontWeight: 700 },

  sectionHeading: { fontSize: 10.5, fontWeight: 700, color: C.primary, marginBottom: 5, marginTop: 8, letterSpacing: 0.4 },

  table: { marginBottom: 5, borderWidth: 0.5, borderColor: C.border, borderRadius: 3, overflow: "hidden" },
  tableHeader: { flexDirection: "row", backgroundColor: C.brand },
  th: { fontSize: 7.5, fontWeight: 700, color: "#ffffff", paddingVertical: 3, paddingHorizontal: 8 },
  thKey: { width: 100, paddingHorizontal: 8 },
  thVal: { flex: 1, paddingHorizontal: 8 },
  row: { flexDirection: "row", borderBottomWidth: 0.5, borderBottomColor: C.border, backgroundColor: "#ffffff" },
  rowAlt: { flexDirection: "row", borderBottomWidth: 0.5, borderBottomColor: C.border, backgroundColor: "#f8fafc" },
  rowLast: { flexDirection: "row", backgroundColor: "#f8fafc" },
  key: { width: 100, fontSize: 7.5, color: C.muted, paddingVertical: 3, paddingHorizontal: 8, borderRightWidth: 0.5, borderRightColor: C.border, backgroundColor: "#faf8f2" },
  val: { flex: 1, fontSize: 8, fontWeight: 700, paddingVertical: 3, paddingHorizontal: 8 },

  overviewBullet: { flexDirection: "row", marginBottom: 2 },
  overviewDot: { width: 14, fontSize: 8, color: C.primary, fontFamily: "Helvetica-Bold", lineHeight: 1.5 },
  overviewText: { flex: 1, fontSize: 8, color: "#334155", lineHeight: 1.5 },

  termsBullet: { flexDirection: "row", marginBottom: 2 },
  termsDot: { width: 14, fontSize: 8, color: C.primary, fontFamily: "Helvetica-Bold" },
  termsText: { flex: 1, fontSize: 8, color: "#475569", lineHeight: 1.45 },

  sigRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 16 },
  sigBlock: { alignItems: "center", width: 130 },
  sigImg: { height: 24, marginBottom: 2 },
  sigLine: { borderTopWidth: 0.5, borderTopColor: C.ink, width: "100%", marginBottom: 2 },

  footer: { position: "absolute", bottom: 10, left: 24, right: 24, flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderTopWidth: 0.5, borderTopColor: C.border, paddingTop: 5 },
  footerLeft: { flexDirection: "row", alignItems: "center", gap: 5 },
  footerText: { fontSize: 6.5, color: C.muted },
  footerRight: { alignItems: "flex-end", gap: 1 },
});

// Clean corporate executive Offer Letter styles (White page + Skyrovix #f95c4b & #181619 theme, 1 A4 page)
const offerStyles = StyleSheet.create({
  page: {
    paddingTop: 30,
    paddingBottom: 78,
    paddingHorizontal: 40,
    fontSize: 9.8,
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

  // Header
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingBottom: 12,
    borderBottomWidth: 1.5,
    borderBottomColor: "#fdc6c0",
    marginBottom: 14,
  },
  headerLeft: {
    flexDirection: "column",
    alignItems: "flex-start",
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
  companyNameRight: {
    fontSize: 10.5,
    fontFamily: "Helvetica-Bold",
    color: "#181619",
  },
  companyMetaRight: {
    fontSize: 8.2,
    color: "#475569",
    marginTop: 2.5,
  },
  companyContactRight: {
    fontSize: 8.2,
    fontFamily: "Helvetica-Bold",
    color: "#f95c4b",
    marginTop: 2.5,
  },

  // Date & Recipient
  dateRow: {
    alignItems: "flex-end",
    marginBottom: 10,
  },
  dateBadge: {
    backgroundColor: "#ffffff",
    borderWidth: 0.75,
    borderColor: "#fdc6c0",
    borderRadius: 14,
    paddingVertical: 4.5,
    paddingHorizontal: 12,
  },
  dateText: {
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
    color: "#181619",
  },
  dateLabelCoral: {
    color: "#f95c4b",
    fontFamily: "Helvetica-Bold",
  },
  recipientBlock: {
    marginBottom: 18,
  },
  toLabel: {
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    color: "#f95c4b",
    letterSpacing: 1,
    textTransform: "uppercase",
    marginBottom: 3,
  },
  recipientName: {
    fontSize: 16,
    fontFamily: "Helvetica-Bold",
    color: "#181619",
    marginBottom: 3,
  },
  recipientId: {
    fontSize: 10.5,
    color: "#475569",
  },

  // Subject Bar
  subjectBanner: {
    backgroundColor: "#faf8f2",
    borderWidth: 0.6,
    borderColor: "#fedbd7",
    borderLeftWidth: 4,
    borderLeftColor: "#f95c4b",
    borderTopRightRadius: 6,
    borderBottomRightRadius: 6,
    paddingVertical: 10,
    paddingHorizontal: 16,
    marginBottom: 18,
  },
  subjectText: {
    fontSize: 11.5,
    fontFamily: "Helvetica-Bold",
    color: "#181619",
  },

  // Body
  greeting: {
    fontSize: 11.2,
    color: "#334155",
    marginBottom: 11,
  },
  bold: {
    fontFamily: "Helvetica-Bold",
    color: "#f95c4b",
  },
  boldInk: {
    fontFamily: "Helvetica-Bold",
    color: "#181619",
  },
  bodyP: {
    fontSize: 11,
    lineHeight: 1.62,
    color: "#334155",
    marginBottom: 15,
  },

  // Clean 4-row Particulars Table (transparent background so watermark stays clearly visible behind table)
  table: {
    borderWidth: 0.75,
    borderColor: "#dcdcdc",
    borderRadius: 8,
    overflow: "hidden",
    backgroundColor: "transparent",
    marginBottom: 20,
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 0.75,
    borderBottomColor: "#e2e8f0",
    backgroundColor: "transparent",
  },
  tableRowAlt: {
    position: "relative",
    flexDirection: "row",
    borderBottomWidth: 0.75,
    borderBottomColor: "#e2e8f0",
    backgroundColor: "transparent",
  },
  tableRowLast: {
    position: "relative",
    flexDirection: "row",
    backgroundColor: "transparent",
  },
  tableRowAltFill: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "#faf8f2",
    opacity: 0.68,
  },
  colKey: {
    width: 185,
    fontSize: 10.5,
    fontFamily: "Helvetica-Bold",
    color: "#64748b",
    paddingVertical: 10.5,
    paddingHorizontal: 16,
  },
  colVal: {
    flex: 1,
    fontSize: 10.8,
    fontFamily: "Helvetica-Bold",
    color: "#181619",
    paddingVertical: 10.5,
    paddingHorizontal: 16,
  },
  colValCoral: {
    flex: 1,
    fontSize: 10.8,
    fontFamily: "Helvetica-Bold",
    color: "#f95c4b",
    paddingVertical: 10.5,
    paddingHorizontal: 16,
  },

  // Signatures & Official Seal Row (3 balanced columns: Founder | Seal | Co-Founder)
  authRow: {
    position: "absolute",
    bottom: 94,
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
  sealBlock: {
    alignItems: "center",
    justifyContent: "flex-end",
    width: 100,
  },
  sealImage: {
    width: 60,
    height: 60,
    objectFit: "contain",
  },
  signRight: {
    alignItems: "flex-end",
    width: 175,
  },
  sigImg: {
    height: 36,
    width: 112,
    objectFit: "contain",
    marginBottom: 2,
  },
  sigLine: {
    width: 155,
    borderTopWidth: 1.5,
    borderTopColor: "#f95c4b",
    marginBottom: 4,
  },
  sigName: {
    fontSize: 9.8,
    fontFamily: "Helvetica-Bold",
    color: "#181619",
  },
  sigTitle: {
    fontSize: 7.8,
    fontFamily: "Helvetica-Bold",
    color: "#f95c4b",
    marginTop: 1.5,
  },
  sigOrg: {
    fontSize: 7.8,
    fontFamily: "Helvetica-Bold",
    color: "#334155",
    marginTop: 1.5,
  },

  // Footer with MSME, Vinix, YR Nova Tech, MSME-Logo2
  footer: {
    position: "absolute",
    bottom: 22,
    left: 40,
    right: 40,
    borderTopWidth: 0.85,
    borderTopColor: "#fdd6d2",
    paddingTop: 11,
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
  footerNotice: {
    fontSize: 8.6,
    color: "#64748b",
    marginBottom: 3,
    textAlign: "center",
  },
  footerLegal: {
    fontSize: 9.2,
    fontFamily: "Helvetica-Bold",
    color: "#464547",
    textAlign: "center",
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

export function OfferLetterDoc({ fullName, internId, domain, issuedAt, duration = 1, imageAssets }: {
  fullName: string; internId: string; domain: string; issuedAt: string; duration?: number;
  verifyUrl?: string; qrCodeDataUri?: string; imageAssets?: ImageAssets;
}) {
  const date = new Date(issuedAt || Date.now());
  const dateStr = date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  const domainRaw = domain ? domain.trim() : "Full Stack Development";
  const domainName = getDomain(domainRaw)?.name ?? (domainRaw.charAt(0).toUpperCase() + domainRaw.slice(1));

  const endDate = new Date(date);
  endDate.setMonth(endDate.getMonth() + (duration || 1));
  const endDateStr = endDate.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });

  return (
    <Document>
      <Page size="A4" style={offerStyles.page}>
        {/* Skyrovix Theme Accent Gradient Top Band, Coral Outer Border & Bottom Ink Band */}
        <Svg style={offerStyles.topBandSvg} width={595.28} height={5} viewBox="0 0 595.28 5">
          <Defs>
            <LinearGradient id="offerTopGrad" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0%" stopColor="#f95c4b" />
              <Stop offset="50%" stopColor="#ee9590" />
              <Stop offset="100%" stopColor="#181619" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="595.28" height="5" fill="url(#offerTopGrad)" />
        </Svg>
        <View style={offerStyles.outerBorder} />
        <View style={offerStyles.bottomBand} />
        <View style={offerStyles.frameBorder} />

        {/* Skyrovix logo watermark */}
        <View style={offerStyles.watermark}>
          <Image src={imageAssets?.skyrovixLogo ?? skyrovixLogoImg} style={offerStyles.watermarkImg} />
        </View>

        {/* Clean Header */}
        <View style={offerStyles.header}>
          <View style={offerStyles.headerLeft}>
            <View style={offerStyles.brandRow}>
              <Image src={imageAssets?.logo ?? logoImg} style={offerStyles.brandLogo} />
              <Image src={imageAssets?.skyrovixLogo ?? skyrovixLogoImg} style={offerStyles.brandWordmarkImg} />
            </View>
            <Text style={offerStyles.brandTagline}>SKILL DEVELOPMENT & FUTURE TECH</Text>
          </View>
          <View style={offerStyles.headerRight}>
            <Text style={offerStyles.companyNameRight}>Skyrovix</Text>
            <Text style={offerStyles.companyMetaRight}>MSME Registration: UDYAM-TN-17-0076606</Text>
            <Text style={offerStyles.companyContactRight}>www.skyrovix.in | skyrovix@gmail.com</Text>
          </View>
        </View>

        {/* Right-Aligned Date Pill */}
        <View style={offerStyles.dateRow}>
          <View style={offerStyles.dateBadge}>
            <Text style={offerStyles.dateText}>
              <Text style={offerStyles.dateLabelCoral}>Date: </Text>
              {dateStr}
            </Text>
          </View>
        </View>

        {/* Recipient Block */}
        <View style={offerStyles.recipientBlock}>
          <Text style={offerStyles.toLabel}>TO,</Text>
          <Text style={offerStyles.recipientName}>{fullName}</Text>
          <Text style={offerStyles.recipientId}>
            Intern ID: <Text style={offerStyles.boldInk}>{internId}</Text>
          </Text>
        </View>

        {/* Subject Bar */}
        <View style={offerStyles.subjectBanner}>
          <Text style={offerStyles.subjectText}>
            Subject: <Text style={offerStyles.bold}>Offer Letter</Text> for Internship in {domainName}
          </Text>
        </View>

        {/* Salutation & Intro */}
        <Text style={offerStyles.greeting}>
          Dear <Text style={offerStyles.boldInk}>{fullName}</Text>,
        </Text>

        <Text style={offerStyles.bodyP}>
          Following our selection process, we are pleased to offer you an internship position at{" "}
          <Text style={offerStyles.bold}>Skyrovix</Text>. We believe your skills and enthusiasm will be a great addition to our team.
        </Text>

        {/* Clean 4-Row Details Table */}
        <View style={offerStyles.table}>
          <View style={offerStyles.tableRow}>
            <Text style={offerStyles.colKey}>Internship Role</Text>
            <Text style={offerStyles.colVal}>Intern - {domainName}</Text>
          </View>
          <View style={offerStyles.tableRowAlt}>
            <View style={offerStyles.tableRowAltFill} />
            <Text style={offerStyles.colKey}>Commencement Date</Text>
            <Text style={offerStyles.colVal}>{dateStr}</Text>
          </View>
          <View style={offerStyles.tableRow}>
            <Text style={offerStyles.colKey}>Completion Date</Text>
            <Text style={offerStyles.colVal}>{endDateStr}</Text>
          </View>
          <View style={offerStyles.tableRowLast}>
            <View style={offerStyles.tableRowAltFill} />
            <Text style={offerStyles.colKey}>Work Mode</Text>
            <Text style={offerStyles.colValCoral}>Remote / Project-Based</Text>
          </View>
        </View>

        {/* Closing Paragraphs */}
        <Text style={offerStyles.bodyP}>
          During this tenure, you will work on practical projects under industry mentorship. Your progress will be reviewed periodically, and your performance will determine the successful completion of the internship.
        </Text>
        <Text style={offerStyles.bodyP}>
          We look forward to a mutually beneficial learning journey. Please confirm your acceptance by starting your onboarding tasks.
        </Text>

        {/* Bottom Authentication Row: Founder & CEO | Official Seal | Co-Founder */}
        <View style={offerStyles.authRow}>
          <View style={offerStyles.signLeft}>
            <Image src={imageAssets?.sigFounder ?? sigFounderImg} style={offerStyles.sigImg} />
            <View style={offerStyles.sigLine} />
            <Text style={offerStyles.sigName}>{COMPANY.founder.name}</Text>
            <Text style={offerStyles.sigTitle}>{COMPANY.founder.title}</Text>
            <Text style={offerStyles.sigOrg}>Skyrovix</Text>
          </View>

          <View style={offerStyles.sealBlock}>
            <Image src={imageAssets?.seal ?? sealImg} style={offerStyles.sealImage} />
          </View>

          <View style={offerStyles.signRight}>
            <Image src={imageAssets?.sigCofounder ?? sigCofounderImg} style={offerStyles.sigImg} />
            <View style={offerStyles.sigLine} />
            <Text style={offerStyles.sigName}>{COMPANY.cofounder.name}</Text>
            <Text style={offerStyles.sigTitle}>{COMPANY.cofounder.title}</Text>
            <Text style={offerStyles.sigOrg}>Skyrovix</Text>
          </View>
        </View>

        {/* Footer with MSME, Vinix, YR Nova Tech & MSME Logo 2 */}
        <View style={offerStyles.footer}>
          <View style={offerStyles.footerLogosLeft}>
            <Image src={imageAssets?.msme ?? msmeImg} style={offerStyles.footerMsme} />
            <Image src={imageAssets?.vinix ?? vinixImg} style={offerStyles.footerVinix} />
          </View>
          <View style={offerStyles.footerCenter}>
            <Text style={offerStyles.footerNotice}>
              This is an officially electronically generated document.
            </Text>
            <Text style={offerStyles.footerLegal}>
              Skyrovix <Text style={offerStyles.bold}>•</Text> UDYAM-TN-17-0076606 <Text style={offerStyles.bold}>•</Text> www.skyrovix.in
            </Text>
          </View>
          <View style={offerStyles.footerLogosRight}>
            <Image src={imageAssets?.yrTech ?? yrTechImg} style={offerStyles.footerYrTech} />
            <Image src={imageAssets?.msmeLogo2 ?? msmeLogo2Img} style={offerStyles.footerMsme2} />
          </View>
        </View>
      </Page>
    </Document>
  );
}

export async function downloadOfferLetter(params: {
  fullName: string;
  internId: string;
  domain: string;
  issuedAt: string;
  duration?: number;
  imageAssets?: ImageAssets;
  verifyUrl?: string;
  qrCodeDataUri?: string;
}) {
  const verifyUrl = params.verifyUrl || `${getPublicSiteUrl()}/verify?id=${encodeURIComponent(params.internId.trim())}`;
  let qrCodeDataUri = params.qrCodeDataUri;
  if (!qrCodeDataUri) {
    try {
      qrCodeDataUri = await QRCode.toDataURL(verifyUrl, { width: 140, margin: 1 });
    } catch { /* proceed */ }
  }

  await downloadPdf(
    <OfferLetterDoc {...params} verifyUrl={verifyUrl} qrCodeDataUri={qrCodeDataUri} />,
    `OfferLetter_${params.internId}.pdf`
  );
}




export function CertificateDoc({ fullName, internId, domain, certId, issuedAt, verifyUrl, qrCodeDataUri, imageAssets, grade }: {
  fullName: string; internId: string; domain: string; certId: string; issuedAt: string; verifyUrl: string;
  qrCodeDataUri?: string; imageAssets?: ImageAssets; grade?: string;
}) {
  const date = new Date(issuedAt || Date.now());
  const formattedDate = !isNaN(date.getTime())
    ? date.toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" })
    : new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" });

  return (
    <Document>
      <Page size="A4" orientation="landscape" style={{ backgroundColor: "#ffffff", fontFamily: "Helvetica", padding: 14, position: "relative" }}>
        {/* Skyrovix Top Gradient Accent & Bottom Obsidian Bar */}
        <Svg fixed width={841.89} height={5} viewBox="0 0 841.89 5" style={{ position: "absolute", top: 0, left: 0 }}>
          <Defs>
            <LinearGradient id="certTopGrad" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0%" stopColor="#f95c4b" />
              <Stop offset="55%" stopColor="#ee9590" />
              <Stop offset="100%" stopColor="#181619" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="841.89" height="5" fill="url(#certTopGrad)" />
        </Svg>
        <View fixed style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 3, backgroundColor: "#464547" }} />

        {/* Tilted Skyrovix Watermark */}
        <View fixed style={{ position: "absolute", top: 251, left: 261, width: 320, height: 94, justifyContent: "center", alignItems: "center" }}>
          <Image src={imageAssets?.skyrovixLogo ?? skyrovixLogoImg} style={{ width: 320, height: 94, opacity: 0.11, transform: "rotate(-18deg)", objectFit: "contain" }} />
        </View>

        {/* Crisp Dual Skyrovix Theme Border Framing */}
        <View style={{ borderWidth: 2, borderColor: "#fdceca", padding: 6, height: "100%", borderRadius: 10 }}>
          <View style={{ borderWidth: 1, borderColor: "#e8e7e8", paddingHorizontal: 20, paddingVertical: 15, height: "100%", borderRadius: 8, position: "relative", justifyContent: "space-between" }}>
            
            {/* Header: Corporate & Govt Recognition Logos */}
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <View style={{ width: 155, flexDirection: "row", alignItems: "center", justifyContent: "flex-start", gap: 10 }}>
                <Image src={imageAssets?.logo ?? logoImg} style={{ width: 38, height: 38, objectFit: "contain" }} />
                <Image src={imageAssets?.vinix ?? vinixImg} style={{ height: 26, width: 64, objectFit: "contain" }} />
              </View>
              <View style={{ flex: 1, alignItems: "center" }}>
                <Image src={imageAssets?.skyrovixLogo ?? skyrovixLogoImg} style={{ height: 34, width: 116, objectFit: "contain" }} />
                <Text style={{ fontSize: 7.5, fontFamily: "Helvetica-Bold", color: "#334155", letterSpacing: 1.1, marginTop: 2 }}>
                  Skill Development & Future Tech Innovations • MSME Certified
                </Text>
                <Text style={{ fontSize: 7, fontFamily: "Helvetica-Bold", color: "#f95c4b", letterSpacing: 0.6, marginTop: 1.5 }}>
                  Registered under MSME, Ministry of MSME, Govt. of India (UDYAM-TN-17-0076606)
                </Text>
              </View>
              <View style={{ width: 155, flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 10 }}>
                <Image src={imageAssets?.yrTech ?? yrTechImg} style={{ height: 42, width: 63, objectFit: "contain" }} />
                <Image src={imageAssets?.msmeLogo2 ?? msmeLogo2Img} style={{ height: 28, width: 58, objectFit: "contain" }} />
              </View>
            </View>

            {/* Title Block */}
            <View style={{ alignItems: "center", marginTop: 6 }}>
              <Text style={{ fontSize: 22, fontFamily: "Helvetica-Bold", color: "#181619", letterSpacing: 3.5 }}>CERTIFICATE OF EXCELLENCE</Text>
              <Text style={{ fontSize: 9.2, fontFamily: "Helvetica-Bold", color: "#f95c4b", letterSpacing: 3.2, marginTop: 2 }}>
                VIRTUAL INTERNSHIP & SKILL DEVELOPMENT
              </Text>
              <View style={{ width: 84, height: 2, backgroundColor: "#f95c4b", marginTop: 6, borderRadius: 2 }} />
            </View>

            {/* Presentation Citation */}
            <View style={{ alignItems: "center", marginTop: 8 }}>
              <Text style={{ fontSize: 9.5, fontFamily: "Helvetica-Oblique", color: "#475569", letterSpacing: 0.4 }}>This certificate is proudly awarded to</Text>
              <Text style={{ fontSize: 25, fontFamily: "Helvetica-Bold", marginTop: 6, marginBottom: 4, color: "#181619", letterSpacing: 1 }}>
                {(fullName || "Intern").toUpperCase()}
              </Text>
              <View style={{ width: 140, height: 2, backgroundColor: "#f95c4b", marginBottom: 8, borderRadius: 1 }} />
              <Text style={{ fontSize: 9.5, color: "#334155", textAlign: "center", maxWidth: 640, lineHeight: 1.5 }}>
                In recognition of outstanding performance and successful completion of the industry-oriented virtual internship program in{" "}
                <Text style={{ fontFamily: "Helvetica-Bold", color: "#f95c4b" }}>{domain}</Text>, demonstrating technical proficiency, professional dedication, and successful completion of the assigned capstone project.
              </Text>
            </View>

            {/* Metadata Pill Box (Translucent tint so watermark shows through) */}
            <View style={{
              flexDirection: "row",
              justifyContent: "center",
              alignItems: "center",
              alignSelf: "center",
              marginTop: 8,
              paddingVertical: 5,
              paddingHorizontal: 18,
              position: "relative",
              borderRadius: 20,
              borderWidth: 0.85,
              borderColor: "#fdceca",
            }}>
              <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "#faf8f2", opacity: 0.82, borderRadius: 20 }} />
              <Text style={{ fontSize: 7.8, color: "#64748b" }}>
                CERT ID: <Text style={{ fontFamily: "Helvetica-Bold", color: "#181619" }}>{certId}</Text>
              </Text>
              <View style={{ width: 1, height: 8, backgroundColor: "#cbd5e1", marginHorizontal: 10 }} />
              <Text style={{ fontSize: 7.8, color: "#64748b" }}>
                INTERN ID: <Text style={{ fontFamily: "Helvetica-Bold", color: "#f95c4b" }}>{internId}</Text>
              </Text>
              <View style={{ width: 1, height: 8, backgroundColor: "#cbd5e1", marginHorizontal: 10 }} />
              {grade ? (
                <Text style={{ fontSize: 7.8, color: "#64748b" }}>
                  GRADE: <Text style={{ fontFamily: "Helvetica-Bold", color: "#047857" }}>{grade}</Text>
                </Text>
              ) : (
                <Text style={{ fontSize: 7.8, color: "#64748b" }}>
                  STATUS: <Text style={{ fontFamily: "Helvetica-Bold", color: "#047857" }}>Verified & Completed</Text>
                </Text>
              )}
              <View style={{ width: 1, height: 8, backgroundColor: "#cbd5e1", marginHorizontal: 10 }} />
              <Text style={{ fontSize: 7.8, color: "#64748b" }}>
                ISSUED: <Text style={{ fontFamily: "Helvetica-Bold", color: "#181619" }}>{formattedDate}</Text>
              </Text>
            </View>

            {/* Signatures & Seal Section: Symmetrical 4-Column Balanced Grid */}
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", marginTop: 10, paddingHorizontal: 14 }}>
              {/* Col 1: Founder */}
              <View style={{ alignItems: "center", width: 145 }}>
                <View style={{ height: 48, justifyContent: "flex-end", alignItems: "center" }}>
                  <Image src={imageAssets?.sigFounder ?? sigFounderImg} style={{ height: 40, width: 92, objectFit: "contain" }} />
                </View>
                <View style={{ width: 118, height: 1, backgroundColor: "#f39b92", marginTop: 4, marginBottom: 4 }} />
                <Text style={{ fontSize: 9.5, fontFamily: "Helvetica-Bold", color: "#181619", textAlign: "center" }}>{COMPANY.founder.name}</Text>
                <Text style={{ fontSize: 7.2, fontFamily: "Helvetica-Bold", color: "#f95c4b", textAlign: "center", marginTop: 1 }}>{COMPANY.founder.title}</Text>
              </View>

              {/* Col 2: Official Seal */}
              <View style={{ alignItems: "center", width: 110 }}>
                <View style={{ height: 48, justifyContent: "center", alignItems: "center" }}>
                  <Image src={imageAssets?.seal ?? sealImg} style={{ width: 52, height: 52, objectFit: "contain" }} />
                </View>
                <View style={{ width: 70, height: 1, backgroundColor: "#ffffff", marginTop: 4, marginBottom: 4 }} />
                <Text style={{ fontSize: 7.2, fontFamily: "Helvetica-Bold", color: "#475569", textAlign: "center" }}>Official Verified Seal</Text>
                <Text style={{ fontSize: 6.5, fontFamily: "Helvetica-Bold", color: "#f95c4b", textAlign: "center", marginTop: 1 }}>SKYROVIX • MSME</Text>
              </View>

              {/* Col 3: QR Code Verification Badge */}
              <View style={{ alignItems: "center", width: 120 }}>
                <View style={{ height: 48, justifyContent: "center", alignItems: "center" }}>
                  {qrCodeDataUri ? (
                    <Image src={qrCodeDataUri} style={{ width: 44, height: 44, objectFit: "contain", borderRadius: 2 }} />
                  ) : (
                    <View style={{ width: 44, height: 44, backgroundColor: "#ffffff", borderWidth: 0.5, borderColor: "#cbd5e1" }} />
                  )}
                </View>
                <View style={{ width: 70, height: 1, backgroundColor: "#ffffff", marginTop: 4, marginBottom: 4 }} />
                <Text style={{ fontSize: 7.2, fontFamily: "Helvetica-Bold", color: "#475569", textAlign: "center" }}>Digitally Verified</Text>
                <Text style={{ fontSize: 6.5, color: "#64748b", textAlign: "center", marginTop: 1 }}>Scan to verify</Text>
              </View>

              {/* Col 4: Co-Founder */}
              <View style={{ alignItems: "center", width: 145 }}>
                <View style={{ height: 48, justifyContent: "flex-end", alignItems: "center" }}>
                  <Image src={imageAssets?.sigCofounder ?? sigCofounderImg} style={{ height: 34, width: 112, objectFit: "contain" }} />
                </View>
                <View style={{ width: 118, height: 1, backgroundColor: "#f39b92", marginTop: 4, marginBottom: 4 }} />
                <Text style={{ fontSize: 9.5, fontFamily: "Helvetica-Bold", color: "#181619", textAlign: "center" }}>{COMPANY.cofounder.name}</Text>
                <Text style={{ fontSize: 7.2, fontFamily: "Helvetica-Bold", color: "#f95c4b", textAlign: "center", marginTop: 1 }}>{COMPANY.cofounder.title}</Text>
              </View>
            </View>

            {/* Bottom Security Footer */}
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 6, paddingTop: 5, borderTopWidth: 0.75, borderTopColor: "#e2e8f0" }}>
              <Text style={{ fontSize: 6.8, color: "#64748b" }}>
                A digitally verifiable credential issued by SKYROVIX IT Solutions (Udyam Registered – Ministry of MSME, Govt. of India).
              </Text>
              <Text style={{ fontSize: 6.8, color: "#64748b" }}>
                Official verification portal: <Text style={{ fontFamily: "Helvetica-Bold", color: "#f95c4b" }}>https://skyrovix.in/verify-certificate</Text>
              </Text>
            </View>

          </View>
        </View>
      </Page>
    </Document>
  );
}

export async function downloadCertificate(params: {
  fullName: string;
  internId: string;
  domain: string;
  certId: string;
  issuedAt: string;
  verifyUrl?: string;
  grade?: string;
}) {
  const verifyUrl = params.verifyUrl || `${getPublicSiteUrl()}/verify?id=${encodeURIComponent(params.certId.trim())}`;
  let qrDataUri: string | undefined;
  try {
    qrDataUri = await QRCode.toDataURL(verifyUrl, { width: 180, margin: 1 });
  } catch {
    /* proceed without qr */
  }
  await downloadPdf(
    <CertificateDoc {...params} verifyUrl={verifyUrl} qrCodeDataUri={qrDataUri} />,
    `Certificate_${params.certId}.pdf`
  );
}

/**
 * Server-safe renderer that compiles CertificateDoc to a Node.js PDF Buffer
 * using the exact same template and styling as the client-side download.
 */
export async function renderCertificateBuffer(params: {
  fullName: string;
  internId: string;
  domain: string;
  certId: string;
  issuedAt: string;
  verifyUrl?: string;
  grade?: string;
  imageAssets?: ImageAssets;
}): Promise<Buffer> {
  const { renderToBuffer } = await import("@react-pdf/renderer");
  const verifyUrl = params.verifyUrl || `${getPublicSiteUrl()}/verify?id=${encodeURIComponent(params.certId.trim())}`;
  let qrCodeDataUri: string | undefined;
  try {
    qrCodeDataUri = await QRCode.toDataURL(verifyUrl, { width: 180, margin: 1 });
  } catch {
    /* proceed without qr */
  }

  const doc = (
    <CertificateDoc
      {...params}
      verifyUrl={verifyUrl}
      qrCodeDataUri={qrCodeDataUri}
      imageAssets={params.imageAssets}
    />
  );
  return renderToBuffer(doc) as Promise<Buffer>;
}

export async function renderOfferLetterBuffer(params: {
  fullName: string;
  internId: string;
  domain: string;
  issuedAt: string;
  duration?: number;
  imageAssets?: ImageAssets;
  verifyUrl?: string;
  qrCodeDataUri?: string;
}): Promise<Buffer> {
  const { renderToBuffer } = await import("@react-pdf/renderer");
  const verifyUrl = params.verifyUrl || `${getPublicSiteUrl()}/verify?id=${encodeURIComponent(params.internId.trim())}`;
  let qrCodeDataUri = params.qrCodeDataUri;
  if (!qrCodeDataUri) {
    try {
      qrCodeDataUri = await QRCode.toDataURL(verifyUrl, { width: 140, margin: 1 });
    } catch {
      /* proceed */
    }
  }

  const doc = (
    <OfferLetterDoc
      {...params}
      verifyUrl={verifyUrl}
      qrCodeDataUri={qrCodeDataUri}
    />
  );
  return renderToBuffer(doc) as Promise<Buffer>;
}


export function CourseCertificateDoc({ fullName, courseName, score, total, certId, issuedAt, verifyUrl, qrCodeDataUri, imageAssets }: {
  fullName: string; courseName: string; score: number; total: number;
  certId: string; issuedAt: string; verifyUrl: string;
  qrCodeDataUri?: string; imageAssets?: ImageAssets;
}) {
  const date = new Date(issuedAt);
  const formattedDate = date.toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" });
  return (
    <Document>
      <Page size="A4" orientation="landscape" style={{ ...s.page, padding: 26, backgroundColor: "#ffffff" }}>
        {/* Skyrovix Regal Double Frame */}
        <View style={{ borderWidth: 4, borderColor: "#181619", padding: 8, height: "100%", borderRadius: 4 }}>
          <View style={{ borderWidth: 1.5, borderColor: "#f95c4b", padding: 20, height: "100%", borderRadius: 2 }}>
            
            {/* Header: Logos & Brand */}
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <Image src={imageAssets?.logo ?? logoImg} style={{ width: 46, height: 46, objectFit: "contain" }} />
                <Image src={imageAssets?.vinix ?? vinixImg} style={{ height: 30, width: 73, objectFit: "contain" }} />
              </View>
              <View style={{ alignItems: "center" }}>
                <Image src={imageAssets?.skyrovixLogo ?? skyrovixLogoImg} style={{ height: 36, width: 124, objectFit: "contain" }} />
                <Text style={{ fontSize: 8.5, fontFamily: "Helvetica-Bold", color: "#f95c4b", letterSpacing: 1.5, marginTop: 2 }}>{COMPANY.tagline}</Text>
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <Image src={imageAssets?.yrTech ?? yrTechImg} style={{ height: 44, width: 66, objectFit: "contain" }} />
                <Image src={imageAssets?.msmeLogo2 ?? msmeLogo2Img} style={{ height: 30, width: 62, objectFit: "contain" }} />
              </View>
            </View>

            {/* Title Block */}
            <View style={{ alignItems: "center", marginTop: 16 }}>
              <Text style={{ fontSize: 34, fontWeight: 700, color: "#181619", letterSpacing: 5 }}>COURSE CERTIFICATE</Text>
              <Text style={{ fontSize: 11, color: "#f95c4b", fontWeight: 700, letterSpacing: 7, marginTop: 3 }}>OF COMPLETION</Text>
              <View style={{ width: 56, height: 2.5, backgroundColor: "#f95c4b", marginTop: 7, borderRadius: 2 }} />
            </View>

            {/* Presentation Citation */}
            <View style={{ alignItems: "center", marginTop: 22 }}>
              <Text style={{ fontSize: 10.5, color: "#64748b", letterSpacing: 0.5 }}>This certificate is awarded to</Text>
              <Text style={{ fontSize: 29, fontWeight: 700, marginTop: 10, marginBottom: 10, color: "#181619", letterSpacing: 0.5 }}>{fullName}</Text>
              <Text style={{ fontSize: 10.5, color: "#334155", textAlign: "center", maxWidth: 620, lineHeight: 1.6 }}>
                for successfully completing the {" "}
                <Text style={{ fontWeight: 700, color: "#f95c4b" }}>{courseName}</Text>{" "}
                course with a score of <Text style={{ fontWeight: 700, color: "#181619" }}>{score}/{total}</Text>,
                demonstrating proficiency and commitment to learning.
              </Text>
            </View>

            {/* QR Code Verification Badge */}
            {qrCodeDataUri && (
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, marginTop: 12 }}>
                <Image src={qrCodeDataUri} style={{ width: 44, height: 44 }} />
                <View>
                  <Text style={{ fontSize: 8, fontWeight: 700, color: "#f95c4b" }}>Digitally Verified Credential</Text>
                  <Text style={{ fontSize: 6.8, color: "#64748b" }}>Scan QR or verify at skyrovix.in/verify-certificate</Text>
                </View>
              </View>
            )}

            {/* Signatures & Seal Section */}
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", marginTop: 28 }}>
              <View style={s.sigBlock}>
                <Image src={imageAssets?.sigFounder ?? sigFounderImg} style={s.sigImg} />
                <View style={{ borderTopWidth: 1, borderTopColor: "#181619", width: "100%", marginBottom: 2 }} />
                <Text style={{ ...s.bold, color: "#181619" }}>{COMPANY.founder.name}</Text>
                <Text style={{ ...s.small, color: "#f95c4b", fontWeight: 700 }}>{COMPANY.founder.title}</Text>
              </View>
              <View style={{ alignItems: "center" }}>
                <Image src={imageAssets?.seal ?? sealImg} style={{ width: 84, height: 84, opacity: 0.95 }} />
              </View>
              <View style={s.sigBlock}>
                <Image src={imageAssets?.sigCofounder ?? sigCofounderImg} style={s.sigImg} />
                <View style={{ borderTopWidth: 1, borderTopColor: "#181619", width: "100%", marginBottom: 2 }} />
                <Text style={{ ...s.bold, color: "#181619" }}>{COMPANY.cofounder.name}</Text>
                <Text style={{ ...s.small, color: "#f95c4b", fontWeight: 700 }}>{COMPANY.cofounder.title}</Text>
              </View>
            </View>

            {/* Footer Metadata */}
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", marginTop: 14, fontSize: 8, color: "#64748b" }}>
              <View style={{ flexDirection: "column", gap: 2 }}>
                <Text>Certificate ID: <Text style={{ color: "#181619", fontWeight: 700 }}>{certId}</Text></Text>
                <Text>Score: <Text style={{ color: "#f95c4b", fontWeight: 700 }}>{score}/{total}</Text></Text>
              </View>
              <View style={{ flexDirection: "column", alignItems: "flex-end", gap: 2 }}>
                <Text>Issued: <Text style={{ color: "#181619", fontWeight: 700 }}>{formattedDate}</Text></Text>
                <Text>Verify at: <Text style={{ color: "#f95c4b", fontWeight: 700 }}>www.skyrovix.in/verify-certificate</Text></Text>
              </View>
            </View>

          </View>
        </View>
      </Page>
    </Document>
  );
}

// ─── ID CARD PDF ───

const idCardS = StyleSheet.create({
  page: {
    padding: 0,
    fontSize: 8,
    fontFamily: "Helvetica",
    backgroundColor: "#ffffff",
    color: "#181619",
    position: "relative",
  },
  cardContainer: {
    position: "absolute",
    top: 5,
    left: 5,
    right: 5,
    bottom: 5,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    backgroundColor: "#ffffff",
    overflow: "hidden",
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
  },
  header: {
    backgroundColor: "#181619",
    paddingTop: 8,
    paddingBottom: 22,
    paddingHorizontal: 12,
    alignItems: "center",
  },
  lanyardSlot: {
    width: 28,
    height: 3,
    borderRadius: 2,
    backgroundColor: "#0d0c0e",
    borderWidth: 0.5,
    borderColor: "#2c282e",
    alignSelf: "center",
    marginBottom: 6,
  },
  logoRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
  },
  logoBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  logo: {
    width: 22,
    height: 22,
    objectFit: "contain",
  },
  brandName: {
    fontSize: 10.5,
    fontWeight: 700,
    color: "#ffffff",
    letterSpacing: 0.8,
  },
  brandSubtitle: {
    fontSize: 5,
    color: "#ee9590",
    marginTop: 0.5,
  },
  badge: {
    backgroundColor: "#181619",
    borderWidth: 0.75,
    borderColor: "#f95c4b",
    borderRadius: 8,
    paddingVertical: 1.5,
    paddingHorizontal: 6,
  },
  badgeText: {
    fontSize: 5.5,
    fontWeight: 700,
    color: "#f95c4b",
    letterSpacing: 0.8,
  },
  photoSection: {
    alignItems: "center",
    marginTop: -16,
  },
  photoBox: {
    width: 62,
    height: 70,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#ffffff",
    backgroundColor: "#faf8f2",
    overflow: "hidden",
    justifyContent: "center",
    alignItems: "center",
  },
  photoImg: {
    width: 62,
    height: 70,
    objectFit: "cover",
  },
  photoInitialBox: {
    width: "100%",
    height: "100%",
    backgroundColor: "#181619",
    justifyContent: "center",
    alignItems: "center",
  },
  photoInitial: {
    fontSize: 24,
    fontWeight: 700,
    color: "#f95c4b",
  },
  nameBlock: {
    alignItems: "center",
    paddingHorizontal: 8,
    marginTop: 3,
  },
  name: {
    fontSize: 11,
    fontWeight: 700,
    color: "#181619",
    textAlign: "center",
    textTransform: "uppercase",
  },
  role: {
    fontSize: 6.5,
    fontWeight: 700,
    color: "#f95c4b",
    textAlign: "center",
    letterSpacing: 1.2,
    textTransform: "uppercase",
    marginTop: 1,
  },
  domainBadge: {
    backgroundColor: "#faf8f2",
    borderRadius: 8,
    borderWidth: 0.5,
    borderColor: "#f95c4b",
    paddingVertical: 1.5,
    paddingHorizontal: 6,
    marginTop: 2,
  },
  domainText: {
    fontSize: 6,
    fontWeight: 700,
    color: "#181619",
    textAlign: "center",
  },
  detailsBlock: {
    marginHorizontal: 12,
    marginTop: 4,
    backgroundColor: "#faf8f2",
    borderRadius: 6,
    borderWidth: 0.5,
    borderColor: "#e2e8f0",
    padding: 5,
  },
  detailRow2Col: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 3,
  },
  detailCol: {
    flex: 1,
  },
  detailDivider: {
    borderTopWidth: 0.5,
    borderTopColor: "#e2e8f0",
    paddingTop: 3,
    marginTop: 1,
  },
  label: {
    fontSize: 5.5,
    fontWeight: 700,
    color: "#64748b",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  value: {
    fontSize: 6.8,
    fontWeight: 700,
    color: "#181619",
    marginTop: 0.5,
  },
  barcodeBox: {
    alignItems: "center",
    marginTop: 3,
    marginBottom: 2,
  },
  barcodeImg: {
    width: 135,
    height: 18,
    objectFit: "contain",
  },
  barcodeText: {
    fontSize: 6.5,
    fontWeight: 700,
    color: "#475569",
    letterSpacing: 1.8,
    marginTop: 1,
    fontFamily: "Helvetica-Bold",
  },
  securityNotice: {
    fontSize: 4.6,
    fontWeight: 700,
    color: "#94a3b8",
    letterSpacing: 1.2,
    marginTop: 1.5,
    textTransform: "uppercase",
  },
  qrBox: {
    width: 32,
    height: 32,
    alignSelf: "center",
    marginBottom: 1,
  },
  footer: {
    backgroundColor: "#181619",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 4.5,
    paddingHorizontal: 12,
  },
  footerLink: {
    fontSize: 6,
    fontWeight: 700,
    color: "#f95c4b",
  },
  footerMotto: {
    fontSize: 5.5,
    fontWeight: 700,
    color: "#ee9590",
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
});

const CODE39_PATTERNS_PDF: Record<string, string> = {
  '0': '101001101101', '1': '110100101011', '2': '101100101011', '3': '110110010101',
  '4': '101001101011', '5': '110100110101', '6': '101100110101', '7': '101001011011',
  '8': '110100101101', '9': '101100101101', 'A': '110101001011', 'B': '101101001011',
  'C': '110110100101', 'D': '101011001011', 'E': '110101100101', 'F': '101101100101',
  'G': '101010011011', 'H': '110101001101', 'I': '101101001101', 'J': '101011001101',
  'K': '110101010011', 'L': '101101010011', 'M': '110110101001', 'N': '101011010011',
  'O': '110101101001', 'P': '101101101001', 'Q': '101010110011', 'R': '110101011001',
  'S': '101101011001', 'T': '101011011001', 'U': '110010101011', 'V': '100110101011',
  'W': '110011010101', 'X': '100101101011', 'Y': '110010110101', 'Z': '100110110101',
  '-': '100101011011', '.': '110010101101', ' ': '100110101101', '*': '100101101101',
  '$': '100100100101', '/': '100100101001', '+': '100101001001', '%': '100100100100'
};

function generateBarcodeDataUri(text: string): string | undefined {
  if (typeof document === "undefined") return undefined;
  try {
    const clean = '*' + (text || '').toUpperCase().replace(/[^A-Z0-9\-\.\ \$\/\+\%]/g, '') + '*';
    const bits: boolean[] = [];
    for (const char of clean) {
      const pattern = CODE39_PATTERNS_PDF[char] || CODE39_PATTERNS_PDF['-'];
      for (const bit of pattern) {
        bits.push(bit === '1');
      }
      bits.push(false);
    }
    const canvas = document.createElement("canvas");
    const barWidth = 2;
    const height = 45;
    canvas.width = bits.length * barWidth;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, height);
    ctx.fillStyle = "#061a33";
    bits.forEach((isBar, i) => {
      if (isBar) {
        ctx.fillRect(i * barWidth, 0, barWidth, height);
      }
    });
    return canvas.toDataURL("image/png");
  } catch {
    return undefined;
  }
}

export function IDCardDoc({ fullName, internId, domain, issuedAt, photoUrl, email, validUpto, barcodeDataUri, qrCodeDataUri }: {
  fullName: string; internId: string; domain: string; issuedAt: string; photoUrl?: string | null; email?: string | null; validUpto?: string | null; barcodeDataUri?: string; qrCodeDataUri?: string;
}) {
  const computeValidUpto = () => {
    if (validUpto) return validUpto;
    const issueDate = new Date(issuedAt || Date.now());
    const year = isNaN(issueDate.getFullYear()) ? new Date().getFullYear() : issueDate.getFullYear();
    return `31 Dec ${year}`;
  };

  const validUntilStr = computeValidUpto();

  return (
    <Document>
      <Page size={[230, 360]} style={idCardS.page}>
        <View style={idCardS.cardContainer}>
          
          {/* 1. Executive Dark Navy Header */}
          <View style={idCardS.header}>
            <View style={idCardS.lanyardSlot} />
            <View style={idCardS.logoRow}>
              <View style={idCardS.logoBox}>
                <Image style={idCardS.logo} src={logoWhiteImg || logoImg} />
                <View>
                  <Text style={idCardS.brandName}>SKYROVIX</Text>
                  <Text style={idCardS.brandSubtitle}>Skill Development & Future Tech</Text>
                </View>
              </View>
              <View style={idCardS.badge}>
                <Text style={idCardS.badgeText}>INTERN</Text>
              </View>
            </View>
          </View>

          {/* 2. Photo Section */}
          <View style={idCardS.photoSection}>
            <View style={idCardS.photoBox}>
              {photoUrl ? (
                <Image style={idCardS.photoImg} src={photoUrl} />
              ) : (
                <View style={idCardS.photoInitialBox}>
                  <Text style={idCardS.photoInitial}>{fullName ? fullName.charAt(0).toUpperCase() : "I"}</Text>
                </View>
              )}
            </View>
          </View>

          {/* 3. Name & Role Section */}
          <View style={idCardS.nameBlock}>
            <Text style={idCardS.name}>{fullName}</Text>
            <Text style={idCardS.role}>Virtual Intern</Text>
            <View style={idCardS.domainBadge}>
              <Text style={idCardS.domainText}>{domain}</Text>
            </View>
          </View>

          {/* 4. Details Table Grid */}
          <View style={idCardS.detailsBlock}>
            <View style={idCardS.detailRow2Col}>
              <View style={idCardS.detailCol}>
                <Text style={idCardS.label}>Intern ID</Text>
                <Text style={idCardS.value}>{internId}</Text>
              </View>
              <View style={idCardS.detailCol}>
                <Text style={idCardS.label}>Valid Thru</Text>
                <Text style={idCardS.value}>{validUntilStr}</Text>
              </View>
            </View>
            <View style={idCardS.detailDivider}>
              <Text style={idCardS.label}>Email Address</Text>
              <Text style={idCardS.value}>{email || "N/A"}</Text>
            </View>
          </View>

          {/* 5. Barcode / QR Code Section */}
          <View style={idCardS.barcodeBox}>
            {barcodeDataUri ? (
              <Image style={idCardS.barcodeImg} src={barcodeDataUri} />
            ) : (
              qrCodeDataUri ? <Image style={idCardS.qrBox} src={qrCodeDataUri} /> : null
            )}
            <Text style={idCardS.barcodeText}>{internId}</Text>
            <Text style={idCardS.securityNotice}>OFFICIAL AUTHENTICATED CREDENTIAL</Text>
          </View>

          {/* 6. Corporate Dark Navy Footer */}
          <View style={idCardS.footer}>
            <Text style={idCardS.footerLink}>skyrovix.in</Text>
            <Text style={idCardS.footerMotto}>Empower · Innovate</Text>
          </View>

        </View>
      </Page>
    </Document>
  );
}

export async function downloadIDCard(params: {
  fullName: string; internId: string; domain: string; issuedAt: string; photoUrl?: string | null; email?: string | null; validUpto?: string | null;
}) {
  const verifyUrl = `${getPublicSiteUrl()}/verify?id=${encodeURIComponent(params.internId.trim())}`;
  let qrDataUri: string | undefined;
  let barcodeDataUri: string | undefined;
  try {
    qrDataUri = await QRCode.toDataURL(verifyUrl, { width: 160, margin: 1 });
    barcodeDataUri = generateBarcodeDataUri(params.internId);
  } catch { /* proceed */ }
  await downloadPdf(
    <IDCardDoc {...params} qrCodeDataUri={qrDataUri} barcodeDataUri={barcodeDataUri} />,
    `IDCard_${params.internId}.pdf`
  );
}

export async function downloadPdf(doc: ReactElement<DocumentProps>, filename: string) {
  try {
    const blob = await pdf(doc).toBlob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch (error) {
    console.error("Failed to generate/download PDF:", error);
    if (typeof window !== "undefined") {
      alert("Could not generate the PDF file. Please check if your browser blocks downloads, or try again.");
    }
  }
}

export async function downloadPdfBlob(doc: ReactElement<DocumentProps>): Promise<Blob> {
  return pdf(doc).toBlob();
}
