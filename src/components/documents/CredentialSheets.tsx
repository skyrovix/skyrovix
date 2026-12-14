import React from "react";
import { QRCodeSVG } from "qrcode.react";
import { EMAIL_ASSETS } from "@/lib/email-assets";
import { COMPANY } from "@/lib/constants";
import type { AdvancedDocMetadata } from "@/components/advanced-pdf-docs";

export interface CredentialSheetProps {
  fullName: string;
  internId: string;
  documentId?: string;
  domainName: string;
  durationMonths?: number;
  issuedAt: string;
  verifyUrl: string;
  planType?: "standard" | "premium";
  grade?: string;
  metadata?: AdvancedDocMetadata;
  id?: string;
}

const logoImg = EMAIL_ASSETS?.logo || "";
const skyrovixLogoImg = EMAIL_ASSETS?.skyrovixLogo || "";
const sealImg = EMAIL_ASSETS?.seal || "";
const msmeImg = EMAIL_ASSETS?.msme || "";
const msmeLogo2Img = EMAIL_ASSETS?.msmeLogo2 || "";
const yrTechImg = EMAIL_ASSETS?.yrTech || "";
const vinixImg = EMAIL_ASSETS?.vinix || "";
const sigFounderImg = EMAIL_ASSETS?.sigFounder || "";
const sigCofounderImg = EMAIL_ASSETS?.sigCofounder || "";

// ─────────────────────────────────────────────────────────────────────────────
// 1. COMPLETION CERTIFICATE SHEET (A4 Landscape)
// ─────────────────────────────────────────────────────────────────────────────
export function CompletionCertificateSheet({
  fullName,
  internId,
  documentId = "SKX-CERT-2026-15713",
  domainName,
  issuedAt,
  verifyUrl,
  grade,
  id = "completion-cert-sheet",
}: CredentialSheetProps) {
  const displayDate = new Date(issuedAt || Date.now()).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  return (
    <div
      id={id}
      className="relative w-full rounded-2xl overflow-hidden shadow-xl border bg-white text-[#181619] border-[#f95c4b]/25 select-none flex flex-col"
      style={{ aspectRatio: "1.414 / 1" }}
    >
      {/* Skyrovix Top Gradient Accent & Bottom Obsidian Strip */}
      <div className="h-1.5 w-full shrink-0 bg-gradient-to-r from-[#f95c4b] via-[#ee9590] to-[#181619]" />
      <div className="absolute bottom-0 inset-x-0 h-1 bg-[#181619]/80 pointer-events-none" />

      {/* Crisp Dual Theme Border Frame */}
      <div className="absolute inset-3 top-4 rounded-xl pointer-events-none border-2 border-[#f95c4b]/25" />
      <div className="absolute inset-5 top-6 rounded-lg pointer-events-none border border-[#181619]/10" />

      {/* Tilted Skyrovix Watermark */}
      {skyrovixLogoImg && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
          <img
            src={skyrovixLogoImg}
            alt=""
            className="w-[46%] max-w-[360px] object-contain opacity-[0.11] -rotate-18"
          />
        </div>
      )}

      <div className="relative flex-1 flex flex-col justify-between p-5 sm:p-7 md:p-8">
        {/* Header with Govt & Partner Logos */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            {logoImg && <img src={logoImg} alt="Skyrovix" className="h-9 sm:h-10 w-auto object-contain" />}
            {vinixImg && <img src={vinixImg} alt="Vinix" className="h-6 sm:h-7 w-auto object-contain" />}
          </div>
          <div className="flex flex-col items-center text-center px-2">
            {skyrovixLogoImg ? (
              <img src={skyrovixLogoImg} alt="SKYROVIX" className="h-8 sm:h-9 md:h-10 w-auto object-contain" />
            ) : (
              <h1 className="text-base sm:text-lg md:text-xl font-extrabold tracking-[0.25em] text-[#181619] uppercase">
                SKYROVIX
              </h1>
            )}
            <p className="text-[7.5px] sm:text-[8.5px] font-bold tracking-wider text-slate-700 mt-0.5">
              Skill Development & Future Tech Innovations • MSME Certified
            </p>
            <p className="text-[6.5px] sm:text-[7px] text-[#f95c4b] font-semibold tracking-wide mt-0.5">
              Registered under MSME, Ministry of MSME, Govt. of India (UDYAM-TN-17-0076606)
            </p>
          </div>
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {yrTechImg && <img src={yrTechImg} alt="YR Tech" className="h-10 sm:h-12 w-auto object-contain" />}
            {msmeLogo2Img && <img src={msmeLogo2Img} alt="MSME India" className="h-7 sm:h-8 w-auto object-contain rounded-xs" />}
          </div>
        </div>

        {/* Certificate Body Title & Awardee */}
        <div className="text-center my-auto py-1">
          <h2 className="text-base sm:text-lg md:text-xl font-black tracking-[0.2em] uppercase text-[#181619]">
            CERTIFICATE OF EXCELLENCE
          </h2>
          <p className="text-[7.5px] sm:text-[8.5px] font-bold tracking-[0.25em] text-[#f95c4b] uppercase mt-0.5">
            VIRTUAL INTERNSHIP & SKILL DEVELOPMENT
          </p>
          <div className="mx-auto w-20 h-0.5 bg-gradient-to-r from-[#f95c4b] to-[#181619] mt-1.5 mb-2 rounded-full" />

          <p className="text-[8.5px] sm:text-[9.5px] italic text-slate-600">
            This certificate is proudly awarded to
          </p>
          <h3 className="text-lg sm:text-xl md:text-2xl font-black tracking-wide uppercase font-display text-[#181619] mt-0.5">
            {(fullName || "STUDENT INTERN").toUpperCase()}
          </h3>
          <div className="mx-auto w-28 sm:w-36 h-0.5 bg-[#f95c4b] my-1.5 rounded-full" />
          <p className="text-[7.5px] sm:text-[8.5px] md:text-[9px] max-w-lg mx-auto leading-relaxed text-slate-700">
            In recognition of outstanding performance and successful completion of the industry-oriented virtual internship program in{" "}
            <span className="font-bold text-[#f95c4b]">{domainName}</span>, demonstrating technical proficiency, professional dedication, and successful completion of the assigned capstone project.
          </p>

          {/* Metadata Badges */}
          <div className="inline-flex flex-wrap items-center justify-center gap-2 px-3 py-1 rounded-full mt-2.5 text-[7px] sm:text-[8px] font-mono border bg-[#faf8f2]/85 border-[#f95c4b]/25 text-[#181619] shadow-2xs">
            <span>CERT ID: <strong className="text-[#181619] font-bold">{documentId}</strong></span>
            <span className="text-slate-300">|</span>
            <span>INTERN ID: <strong className="text-[#f95c4b] font-bold">{internId}</strong></span>
            <span className="text-slate-300">|</span>
            {grade ? (
              <span>GRADE: <strong className="text-emerald-700 font-bold">{grade}</strong></span>
            ) : (
              <span>STATUS: <strong className="text-emerald-700 font-bold">Verified & Completed</strong></span>
            )}
            <span className="text-slate-300">|</span>
            <span>ISSUED: <strong className="text-[#181619] font-bold">{displayDate}</strong></span>
          </div>
        </div>

        {/* 4-Column Bottom: Signatures + Seal + QR */}
        <div className="grid grid-cols-4 items-end pt-1">
          <div className="text-center">
            {sigFounderImg && <img src={sigFounderImg} alt="Sign" className="h-6 sm:h-7 mx-auto object-contain" />}
            <div className="w-16 sm:w-20 h-px mx-auto my-0.5 bg-[#f95c4b]/60" />
            <p className="font-bold text-[8px] sm:text-[9px] text-[#181619] leading-tight">{COMPANY.founder.name}</p>
            <p className="text-[6.5px] sm:text-[7px] text-[#f95c4b] font-bold leading-tight mt-0.5">{COMPANY.founder.title}</p>
          </div>

          <div className="text-center">
            {sealImg && <img src={sealImg} alt="Seal" className="size-7 sm:size-8 mx-auto object-contain" />}
            <div className="w-16 sm:w-20 h-px mx-auto my-0.5 opacity-0" />
            <p className="font-bold text-[7px] sm:text-[8px] text-slate-600 leading-tight">Official Verified Seal</p>
            <p className="text-[6.5px] sm:text-[7px] text-[#f95c4b] font-semibold leading-tight mt-0.5">SKYROVIX • MSME</p>
          </div>

          <div className="text-center">
            <div className="p-0.5 inline-block rounded bg-white border border-slate-200">
              <QRCodeSVG value={verifyUrl} size={28} />
            </div>
            <div className="w-16 sm:w-20 h-px mx-auto my-0.5 opacity-0" />
            <p className="font-bold text-[7px] sm:text-[8px] text-slate-600 leading-tight">Digitally Verified</p>
            <p className="text-[6.5px] sm:text-[7px] text-slate-500 font-mono leading-tight mt-0.5">Scan to verify</p>
          </div>

          <div className="text-center">
            {sigCofounderImg && <img src={sigCofounderImg} alt="Sign" className="h-6 sm:h-7 mx-auto object-contain" />}
            <div className="w-16 sm:w-20 h-px mx-auto my-0.5 bg-[#f95c4b]/60" />
            <p className="font-bold text-[8px] sm:text-[9px] text-[#181619] leading-tight">{COMPANY.cofounder.name}</p>
            <p className="text-[6.5px] sm:text-[7px] text-[#f95c4b] font-bold leading-tight mt-0.5">{COMPANY.cofounder.title}</p>
          </div>
        </div>

        {/* Security Footer */}
        <div className="flex items-center justify-between text-[6px] sm:text-[7px] text-slate-500 pt-1.5 border-t border-slate-200 mt-1">
          <span>A digitally verifiable credential issued by SKYROVIX IT Solutions (Udyam Registered – Ministry of MSME, Govt. of India).</span>
          <span>Official verification portal: <span className="text-[#f95c4b] font-bold">https://skyrovix.in/verify-certificate</span></span>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. OFFICIAL OFFER LETTER SHEET (A4 Portrait Formal Letterhead)
// ─────────────────────────────────────────────────────────────────────────────
export function OfferLetterSheet({
  fullName,
  internId,
  domainName,
  durationMonths = 3,
  issuedAt,
  id = "offer-letter-sheet",
}: CredentialSheetProps) {
  const displayDate = new Date(issuedAt || Date.now()).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const endDate = new Date(issuedAt || Date.now());
  endDate.setMonth(endDate.getMonth() + (durationMonths || 1));
  const displayEndDate = endDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  return (
    <div
      id={id}
      className="relative w-full max-w-[794px] mx-auto bg-white text-[#181619] rounded-2xl shadow-xl border border-[#f95c4b]/30 px-7 sm:px-11 py-8 sm:py-10 font-sans text-xs sm:text-[13.5px] leading-relaxed select-text overflow-hidden flex flex-col justify-between lg:aspect-[210/297]"
    >
      {/* Top & Bottom Skyrovix Website Theme Accent Bands */}
      <div className="pointer-events-none absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#f95c4b] via-[#ee9590] to-[#181619]" />
      <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-1 bg-[#181619]/80" />
      <div className="pointer-events-none absolute inset-3 rounded-xl border border-[#181619]/10" />

      {/* Skyrovix logo watermark */}
      <div className="pointer-events-none select-none absolute inset-0 flex items-center justify-center opacity-[0.13]">
        {skyrovixLogoImg && (
          <img src={skyrovixLogoImg} alt="" aria-hidden="true" className="w-80 sm:w-[420px] -rotate-18 object-contain" />
        )}
      </div>

      <div className="relative z-10 flex-1 flex flex-col justify-between">
        <div>
          {/* Clean Corporate Letterhead */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b-2 border-[#f95c4b]/35">
            <div>
              <div className="flex items-center gap-2.5">
                {logoImg && <img src={logoImg} alt="SK Logo" className="size-9 sm:size-10 object-contain" />}
                {skyrovixLogoImg && (
                  <img src={skyrovixLogoImg} alt="Skyrovix" className="h-7 sm:h-8 w-auto object-contain" />
                )}
              </div>
              <p className="text-[9px] font-extrabold tracking-[0.14em] uppercase text-[#f95c4b] mt-1.5">
                SKILL DEVELOPMENT & FUTURE TECH
              </p>
            </div>
            <div className="sm:text-right">
              <div className="text-xs sm:text-sm font-extrabold text-[#181619]">Skyrovix</div>
              <div className="text-[11px] text-slate-600 font-medium mt-0.5">MSME Registration: UDYAM-TN-17-0076606</div>
              <div className="text-[11px] text-[#f95c4b] font-semibold mt-0.5">www.skyrovix.in | skyrovix@gmail.com</div>
            </div>
          </div>

          {/* Date */}
          <div className="mt-6 flex justify-end">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-[#f95c4b]/30 text-xs sm:text-sm font-bold text-[#181619] shadow-2xs">
              <span className="text-[#f95c4b]">Date:</span> {displayDate}
            </span>
          </div>

          {/* Recipient Block */}
          <div className="mt-3 mb-6">
            <div className="text-[11px] sm:text-xs font-extrabold uppercase tracking-widest text-[#f95c4b]">TO,</div>
            <div className="text-lg sm:text-xl font-extrabold text-[#181619] mt-0.5">{fullName}</div>
            <div className="text-xs sm:text-sm font-mono font-semibold text-slate-600 mt-0.5">
              Intern ID: <span className="text-[#181619] font-bold">{internId}</span>
            </div>
          </div>

          {/* Subject Bar */}
          <div className="bg-[#faf8f2] border border-[#f95c4b]/20 border-l-4 border-l-[#f95c4b] rounded-r-xl px-5 py-3 mb-6 shadow-2xs">
            <p className="text-sm sm:text-base font-bold text-[#181619]">
              Subject: <span className="text-[#f95c4b]">Offer Letter</span> for Internship in {domainName}
            </p>
          </div>

          {/* Greeting & Intro */}
          <div className="space-y-4 text-sm sm:text-[15.5px] leading-relaxed text-slate-700 mb-7">
            <p>Dear <strong className="font-bold text-[#181619]">{fullName}</strong>,</p>
            <p>
              Following our selection process, we are pleased to offer you an internship position at{" "}
              <strong className="font-bold text-[#f95c4b]">Skyrovix</strong>. We believe your skills and enthusiasm will be a great addition to our team.
            </p>
          </div>

          {/* Clean 4-Row Details Table */}
          <div className="rounded-xl border border-[#181619]/15 divide-y divide-slate-200 mb-7 bg-white/80 overflow-hidden shadow-2xs text-sm sm:text-[15px]">
            <div className="grid grid-cols-12 px-5 py-3.5">
              <span className="col-span-5 sm:col-span-4 text-slate-500 font-semibold">Internship Role</span>
              <span className="col-span-7 sm:col-span-8 font-bold text-[#181619]">Intern - {domainName}</span>
            </div>
            <div className="grid grid-cols-12 px-5 py-3.5 bg-[#faf8f2]/70">
              <span className="col-span-5 sm:col-span-4 text-slate-500 font-semibold">Commencement Date</span>
              <span className="col-span-7 sm:col-span-8 font-bold text-[#181619]">{displayDate}</span>
            </div>
            <div className="grid grid-cols-12 px-5 py-3.5">
              <span className="col-span-5 sm:col-span-4 text-slate-500 font-semibold">Completion Date</span>
              <span className="col-span-7 sm:col-span-8 font-bold text-[#181619]">{displayEndDate}</span>
            </div>
            <div className="grid grid-cols-12 px-5 py-3.5 bg-[#faf8f2]/70">
              <span className="col-span-5 sm:col-span-4 text-slate-500 font-semibold">Work Mode</span>
              <span className="col-span-7 sm:col-span-8 font-bold text-[#f95c4b]">Remote / Project-Based</span>
            </div>
          </div>

          {/* Two Short Closing Paragraphs */}
          <div className="space-y-4 text-sm sm:text-[15.5px] leading-relaxed text-slate-700 mb-8">
            <p>
              During this tenure, you will work on practical projects under industry mentorship. Your progress will be reviewed periodically, and your performance will determine the successful completion of the internship.
            </p>
            <p>
              We look forward to a mutually beneficial learning journey. Please confirm your acceptance by starting your onboarding tasks.
            </p>
          </div>
        </div>

        <div>
          {/* Bottom Authentication Row: Founder & CEO | Official Seal | Co-Founder */}
          <div className="grid grid-cols-3 items-end gap-4 mb-6">
            <div className="flex flex-col items-start text-left">
              {sigFounderImg && (
                <img src={sigFounderImg} alt="Founder & CEO Signature" className="h-11 sm:h-13 object-contain mb-1" />
              )}
              <div className="w-36 sm:w-40 border-t-2 border-[#f95c4b] mb-1.5" />
              <p className="font-extrabold text-xs sm:text-sm text-[#181619] leading-tight">{COMPANY.founder.name}</p>
              <p className="text-[10.5px] sm:text-xs font-bold text-[#f95c4b] leading-tight mt-0.5">{COMPANY.founder.title}</p>
              <p className="text-[10.5px] sm:text-xs font-bold text-slate-700 leading-tight mt-0.5">Skyrovix</p>
            </div>

            <div className="flex flex-col items-center justify-end text-center">
              {sealImg && <img src={sealImg} alt="Official Seal" className="size-15 sm:size-18 object-contain" />}
            </div>

            <div className="flex flex-col items-end text-right">
              {sigCofounderImg && (
                <img src={sigCofounderImg} alt="Co-Founder Signature" className="h-11 sm:h-13 object-contain mb-1" />
              )}
              <div className="w-36 sm:w-40 border-t-2 border-[#f95c4b] mb-1.5" />
              <p className="font-extrabold text-xs sm:text-sm text-[#181619] leading-tight">{COMPANY.cofounder.name}</p>
              <p className="text-[10.5px] sm:text-xs font-bold text-[#f95c4b] leading-tight mt-0.5">{COMPANY.cofounder.title}</p>
              <p className="text-[10.5px] sm:text-xs font-bold text-slate-700 leading-tight mt-0.5">Skyrovix</p>
            </div>
          </div>

          {/* Footer with MSME, Vinix, YR Nova Tech & MSME Logo 2 */}
          <div className="pt-4 border-t border-[#f95c4b]/25 flex flex-wrap sm:flex-nowrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 shrink-0">
              {msmeImg && (
                <img
                  src={msmeImg}
                  alt="MSME Logo"
                  className="h-9 sm:h-11 w-auto object-contain"
                  title="MSME Registered: UDYAM-TN-17-0076606"
                />
              )}
              {vinixImg && <img src={vinixImg} alt="Vinix" className="h-8 sm:h-9 w-auto object-contain" />}
            </div>

            <div className="flex-1 text-center min-w-[200px]">
              <p className="text-[11px] sm:text-xs text-slate-500">
                This is an officially electronically generated document.
              </p>
              <p className="text-xs sm:text-[13px] font-bold text-[#181619]/85 mt-1">
                Skyrovix <span className="text-[#f95c4b]">•</span> UDYAM-TN-17-0076606 <span className="text-[#f95c4b]">•</span> www.skyrovix.in
              </p>
            </div>

            <div className="flex items-center gap-3.5 shrink-0">
              {yrTechImg && <img src={yrTechImg} alt="YR Nova Tech" className="h-8 sm:h-9 w-auto object-contain" />}
              {msmeLogo2Img && (
                <img
                  src={msmeLogo2Img}
                  alt="Ministry of MSME, Govt. of India"
                  className="h-10 sm:h-12 w-auto object-contain"
                  title="Ministry of MSME, Govt. of India"
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. LETTER OF RECOMMENDATION (LOR) SHEET (Clean Corporate Executive Layout)
// ─────────────────────────────────────────────────────────────────────────────
export function LorSheet({
  fullName,
  internId,
  documentId = "SKX-LOR-2026-44182",
  domainName,
  durationMonths = 1,
  issuedAt,
  metadata,
  id = "lor-sheet",
}: CredentialSheetProps) {
  const issueDateObj = new Date(issuedAt || Date.now());
  const displayDate = issueDateObj.toLocaleDateString("en-IN", {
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
    <div
      id={id}
      className="relative w-full max-w-[794px] mx-auto bg-white text-[#181619] rounded-2xl shadow-xl border border-[#f95c4b]/30 px-7 sm:px-11 py-8 sm:py-10 font-sans text-xs sm:text-[13.5px] leading-relaxed select-text overflow-hidden flex flex-col justify-between lg:aspect-[210/297]"
    >
      {/* Top & Bottom Skyrovix Website Theme Accent Bands */}
      <div className="pointer-events-none absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#f95c4b] via-[#ee9590] to-[#181619]" />
      <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-1 bg-[#181619]/80" />
      <div className="pointer-events-none absolute inset-3 rounded-xl border border-[#181619]/10" />

      {/* Skyrovix logo watermark */}
      <div className="pointer-events-none select-none absolute inset-0 flex items-center justify-center opacity-[0.13]">
        {skyrovixLogoImg && (
          <img src={skyrovixLogoImg} alt="" aria-hidden="true" className="w-80 sm:w-[420px] -rotate-18 object-contain" />
        )}
      </div>

      <div className="relative z-10 flex-1 flex flex-col justify-between">
        <div>
          {/* Clean Corporate Header */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b-2 border-[#f95c4b]/35 mb-5">
            <div>
              <div className="flex items-center gap-2.5">
                {logoImg && <img src={logoImg} alt="SK Logo" className="size-9 sm:size-10 object-contain" />}
                {skyrovixLogoImg && (
                  <img src={skyrovixLogoImg} alt="Skyrovix" className="h-7 sm:h-8 w-auto object-contain" />
                )}
              </div>
              <p className="text-[9px] font-extrabold tracking-[0.14em] uppercase text-[#f95c4b] mt-1.5">
                SKILL DEVELOPMENT & FUTURE TECH
              </p>
            </div>
            <div className="sm:text-right">
              <div className="text-xs sm:text-sm font-extrabold uppercase tracking-wide text-[#181619]">
                SKYROVIX
              </div>
              <div className="text-[11px] text-slate-600 font-medium mt-0.5">Govt. of India Recognized MSME Entity</div>
              <div className="text-[11px] text-[#f95c4b] font-semibold mt-0.5">UDYAM Reg: UDYAM-TN-17-0076606</div>
            </div>
          </div>

          {/* REF & DATE Row */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-[13px] font-bold text-[#181619] mb-5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#faf8f2] border border-[#f95c4b]/25">
              <span className="text-[#f95c4b]">REF:</span> {documentId}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#f95c4b]/30">
              <span className="text-[#f95c4b]">DATE:</span> {displayDate}
            </span>
          </div>

          {/* Salutation Strip */}
          <div className="bg-[#faf8f2]/85 border border-[#f95c4b]/20 border-l-4 border-l-[#f95c4b] rounded-r-xl px-5 py-3 mb-5 shadow-2xs">
            <p className="font-extrabold text-sm sm:text-base uppercase tracking-wide text-[#181619]">
              TO WHOMSOEVER IT MAY CONCERN
            </p>
          </div>

          {/* Subject Line */}
          <p className="text-sm sm:text-base font-bold text-[#181619] mb-5">
            Subject: <span className="text-[#f95c4b]">Official Letter of Recommendation</span> for {fullName} ({internId})
          </p>

          {/* 4 Concise Executive Paragraphs */}
          <div className="space-y-4 text-sm sm:text-[15px] leading-relaxed text-slate-700 mb-7">
            <p>
              It is with great pleasure and distinct confidence that I write this official Letter of Recommendation on behalf of{" "}
              <strong className="font-bold text-[#181619]">{fullName}</strong> (Internship ID:{" "}
              <strong className="font-bold text-[#f95c4b]">{internId}</strong>), who has successfully completed a rigorous virtual internship program in the domain of{" "}
              <strong className="font-bold text-[#f95c4b]">{domainName}</strong> at Skyrovix from{" "}
              <strong className="font-bold text-[#181619]">{startDateStr}</strong> to{" "}
              <strong className="font-bold text-[#181619]">{completionDateStr}</strong> ({batchLabel}). During this tenure, their technical execution, problem-solving skills, and professional dedication have been exceptional.
            </p>
            <p>
              Throughout the curriculum, {fullName} was entrusted with comprehensive, milestone-driven technical projects reflecting current industry standards and real-world engineering challenges. They consistently demonstrated sound architectural understanding, clean implementation principles, and a disciplined approach to software quality. Each assigned task was executed with precision and delivered punctually within scheduled project deadlines.
            </p>
            <p>
              Beyond technical capabilities, {fullName} demonstrated exemplary analytical problem-solving skills, intellectual curiosity, and self-direction. They embraced feedback constructively and exhibited agility in adapting to modern development workflows and collaborative engineering environments. Their high level of professional integrity, dedication, and positive demeanor reflect a mature, industry-ready mindset.
            </p>
            <p>
              In recognition of their dedicated efforts and successful project deliverables, we firmly believe that {fullName} possesses the foundational competence, technical aptitude, and drive required to excel in engineering roles and future professional endeavors. We recommend them with full confidence and without reservation, and wish them continued success in all their career aspirations.
            </p>
          </div>
        </div>

        <div>
          {/* Bottom Authentication Row: Founder & CEO | Official Seal | Co-Founder */}
          <div className="grid grid-cols-3 items-end gap-4 pt-3 mb-5">
            <div className="flex flex-col items-start text-left">
              <span className="text-[11px] text-slate-500 mb-0.5">Sincerely,</span>
              {sigFounderImg && (
                <img src={sigFounderImg} alt="Founder & CEO Signature" className="h-11 sm:h-12 object-contain mb-1" />
              )}
              <div className="w-36 sm:w-40 border-t-2 border-[#f95c4b] mb-1.5" />
              <p className="font-extrabold text-xs sm:text-sm text-[#181619] leading-tight">{COMPANY.founder.name}</p>
              <p className="text-[10.5px] sm:text-xs font-bold text-[#f95c4b] leading-tight mt-0.5">{COMPANY.founder.title}</p>
              <p className="text-[10.5px] sm:text-xs font-bold text-slate-700 leading-tight mt-0.5">Skyrovix</p>
            </div>

            <div className="flex flex-col items-center justify-end text-center">
              {sealImg && <img src={sealImg} alt="Official Seal" className="size-15 sm:size-17 object-contain mb-1" />}
              <p className="text-[8.5px] font-extrabold uppercase tracking-wide text-emerald-700">OFFICIAL VERIFIED</p>
              <p className="text-[8.5px] font-bold text-[#181619]">{internId}</p>
            </div>

            <div className="flex flex-col items-end text-right">
              <span className="text-[11px] text-slate-500 mb-0.5">Approved By,</span>
              {sigCofounderImg && (
                <img src={sigCofounderImg} alt="Co-Founder Signature" className="h-11 sm:h-12 object-contain mb-1" />
              )}
              <div className="w-36 sm:w-40 border-t-2 border-[#f95c4b] mb-1.5" />
              <p className="font-extrabold text-xs sm:text-sm text-[#181619] leading-tight">{COMPANY.cofounder.name}</p>
              <p className="text-[10.5px] sm:text-xs font-bold text-[#f95c4b] leading-tight mt-0.5">{COMPANY.cofounder.title}</p>
              <p className="text-[10.5px] sm:text-xs font-bold text-slate-700 leading-tight mt-0.5">Skyrovix</p>
            </div>
          </div>

          {/* Footer with MSME, Vinix, YR Nova Tech & MSME Logo 2 */}
          <div className="pt-4 border-t border-[#f95c4b]/25 flex flex-wrap sm:flex-nowrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 shrink-0">
              {msmeImg && (
                <img
                  src={msmeImg}
                  alt="MSME Logo"
                  className="h-9 sm:h-11 w-auto object-contain"
                  title="MSME Registered: UDYAM-TN-17-0076606"
                />
              )}
              {vinixImg && <img src={vinixImg} alt="Vinix" className="h-8 sm:h-9 w-auto object-contain" />}
            </div>

            <div className="flex-1 text-center min-w-[200px]">
              <p className="text-[11px] sm:text-xs text-slate-500">Officially electronically generated by Skyrovix.</p>
              <p className="text-xs sm:text-[13px] font-bold text-[#181619]/85 mt-1">
                Skyrovix <span className="text-[#f95c4b]">•</span> UDYAM-TN-17-0076606 <span className="text-[#f95c4b]">•</span> www.skyrovix.in
              </p>
            </div>

            <div className="flex items-center gap-3.5 shrink-0">
              {yrTechImg && <img src={yrTechImg} alt="YR Nova Tech" className="h-8 sm:h-9 w-auto object-contain" />}
              {msmeLogo2Img && (
                <img
                  src={msmeLogo2Img}
                  alt="Ministry of MSME, Govt. of India"
                  className="h-10 sm:h-12 w-auto object-contain"
                  title="Ministry of MSME, Govt. of India"
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. EXPERIENCE & RELIEVING LETTER SHEET (A4 Portrait Relieving Certificate)
// ─────────────────────────────────────────────────────────────────────────────
export function ExperienceLetterSheet({
  fullName,
  internId,
  documentId = "SKX-EXP-2026-61928",
  domainName,
  durationMonths = 3,
  issuedAt,
  verifyUrl,
  id = "experience-letter-sheet",
}: CredentialSheetProps) {
  const displayDate = new Date(issuedAt || Date.now()).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  return (
    <div
      id={id}
      className="relative w-full max-w-[794px] mx-auto bg-white text-[#181619] rounded-2xl shadow-xl border border-[#f95c4b]/30 px-7 sm:px-10 py-7 sm:py-9 font-sans text-xs sm:text-[13px] leading-relaxed select-text overflow-hidden flex flex-col justify-between lg:aspect-[210/297]"
    >
      {/* Top & Bottom Skyrovix Website Theme Accent Bands */}
      <div className="pointer-events-none absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#f95c4b] via-[#ee9590] to-[#181619]" />
      <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-1 bg-[#181619]/80" />
      <div className="pointer-events-none absolute inset-3 rounded-xl border border-[#181619]/10" />

      {/* Skyrovix logo watermark */}
      <div className="pointer-events-none select-none absolute inset-0 flex items-center justify-center opacity-[0.13]">
        {skyrovixLogoImg && (
          <img src={skyrovixLogoImg} alt="" aria-hidden="true" className="w-80 sm:w-[420px] -rotate-18 object-contain" />
        )}
      </div>

      <div className="relative z-10 flex-1 flex flex-col justify-between">
        <div>
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-3.5 border-b-2 border-[#f95c4b]/35 mb-4">
            <div>
              <div className="flex items-center gap-2.5">
                {logoImg && <img src={logoImg} alt="SK Logo" className="size-9 sm:size-10 object-contain" />}
                {skyrovixLogoImg && (
                  <img src={skyrovixLogoImg} alt="Skyrovix" className="h-7 sm:h-8 w-auto object-contain" />
                )}
              </div>
              <p className="text-[9px] font-extrabold tracking-[0.14em] uppercase text-[#f95c4b] mt-1.5">
                SKILL DEVELOPMENT & FUTURE TECH
              </p>
            </div>
            <div className="sm:text-right">
              <span className="text-[8px] font-bold text-[#f95c4b] block uppercase tracking-wider">EXPERIENCE CERT REF</span>
              <span className="text-xs font-mono font-bold text-[#181619] block">{documentId}</span>
              <span className="text-[8px] font-bold text-[#f95c4b] block uppercase tracking-wider mt-1">ISSUANCE DATE</span>
              <span className="text-xs font-bold text-[#181619] block">{displayDate}</span>
            </div>
          </div>

          {/* Title */}
          <div className="bg-[#faf8f2]/85 border border-[#f95c4b]/20 border-l-4 border-l-[#f95c4b] rounded-r-xl px-5 py-2.5 mb-5 shadow-2xs">
            <h1 className="text-base sm:text-lg font-extrabold tracking-wide uppercase text-[#181619]">
              INTERNSHIP <span className="text-[#f95c4b]">EXPERIENCE & RELIEVING LETTER</span>
            </h1>
          </div>

          {/* Candidate Details Box */}
          <div className="p-4 rounded-xl bg-[#faf8f2]/80 border border-[#f95c4b]/25 flex items-center justify-between mb-5 text-xs sm:text-sm shadow-2xs">
            <div>
              <span className="text-[10px] text-[#f95c4b] uppercase font-extrabold block">Intern Details</span>
              <span className="font-extrabold text-base sm:text-lg text-[#181619]">{fullName}</span>
              <span className="text-xs sm:text-[13px] text-slate-600 block mt-0.5">
                Designation: <strong className="text-[#181619]">Software Development Intern ({domainName})</strong>
              </span>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-[#f95c4b] uppercase font-extrabold block">Intern ID</span>
              <span className="font-mono font-bold text-xs sm:text-sm text-[#181619]">{internId}</span>
              <span className="text-[11px] sm:text-xs font-semibold text-slate-600 block mt-0.5">Tenure: {durationMonths} Months</span>
            </div>
          </div>

          {/* Body Text */}
          <div className="space-y-3.5 text-xs sm:text-[14px] text-slate-700 leading-relaxed text-justify mb-5">
            <p>
              This is to certify that <strong className="text-[#181619] font-bold">{fullName}</strong> (Intern ID: <strong className="font-mono text-[#f95c4b]">{internId}</strong>) has successfully served as a <strong className="text-[#181619] font-bold">{domainName} Intern</strong> at Skyrovix IT Solutions for the period of <strong className="text-[#181619]">{durationMonths} Months</strong>.
            </p>
            <p>
              During this tenure, {fullName} actively contributed to the full lifecycle of software development sprints, demonstrating hands-on proficiency in the following core engineering responsibilities:
            </p>

            <div className="p-4 rounded-xl bg-white/80 border border-[#181619]/15 space-y-2 text-xs sm:text-[13px] shadow-2xs">
              <div className="flex items-start gap-2">
                <span className="text-[#f95c4b] font-bold shrink-0">•</span>
                <p><strong className="text-[#181619]">Architecture & Design:</strong> Engineered responsive web application components, component state pipelines, and scalable database schemas.</p>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-[#f95c4b] font-bold shrink-0">•</span>
                <p><strong className="text-[#181619]">API Integration & Microservices:</strong> Built, debugged, and documented secure RESTful endpoints, data validation layers, and third-party API handlers.</p>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-[#f95c4b] font-bold shrink-0">•</span>
                <p><strong className="text-[#181619]">Quality Assurance & Delivery:</strong> Maintained high code quality through unit testing, Git version control, branch merging workflows, and automated deployment checks.</p>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-[#f95c4b] font-bold shrink-0">•</span>
                <p><strong className="text-[#181619]">Collaborative Problem Solving:</strong> Participated in peer code reviews, sprint task retrospectives, and technical mentoring feedback loops.</p>
              </div>
            </div>

            <p>
              {fullName} has demonstrated commendable discipline, technical curiosity, and an admirable work ethic throughout the internship. The candidate's contributions have adhered strictly to industry-standard software engineering best practices.
            </p>
            <p>
              {fullName} stands relieved of their internship duties effective <strong className="text-[#181619]">{displayDate}</strong> following full verification and approval of all assigned deliverables. We wish them every success in all future professional and academic pursuits.
            </p>
          </div>
        </div>

        <div>
          {/* 4-Column Bottom */}
          <div className="grid grid-cols-4 items-end gap-2 pt-3 mb-4">
            <div className="text-center">
              {sigFounderImg && <img src={sigFounderImg} alt="Sign" className="h-9 mx-auto object-contain" />}
              <div className="w-24 h-0.5 mx-auto my-1 bg-[#f95c4b]" />
              <p className="font-extrabold text-[9.5px] text-[#181619] leading-tight">{COMPANY.founder.name}</p>
              <p className="text-[7.5px] text-[#f95c4b] font-bold leading-tight mt-0.5">{COMPANY.founder.title}</p>
            </div>

            <div className="text-center">
              {sealImg && <img src={sealImg} alt="Seal" className="size-10 mx-auto object-contain" />}
              <div className="w-20 h-px mx-auto my-1 opacity-0" />
              <p className="font-bold text-[8px] text-slate-600 leading-tight">Official Verified Seal</p>
              <p className="text-[7.5px] text-transparent leading-tight mt-0.5 select-none">Seal</p>
            </div>

            <div className="text-center">
              <div className="p-0.5 inline-block rounded bg-white border border-[#f95c4b]/25">
                <QRCodeSVG value={verifyUrl} size={32} />
              </div>
              <div className="w-20 h-px mx-auto my-1 opacity-0" />
              <p className="font-bold text-[8px] text-slate-600 leading-tight">Scan to Verify</p>
              <p className="text-[7.5px] text-transparent leading-tight mt-0.5 select-none">Verify</p>
            </div>

            <div className="text-center">
              {sigCofounderImg && <img src={sigCofounderImg} alt="Sign" className="h-9 mx-auto object-contain" />}
              <div className="w-24 h-0.5 mx-auto my-1 bg-[#f95c4b]" />
              <p className="font-extrabold text-[9.5px] text-[#181619] leading-tight">{COMPANY.cofounder.name}</p>
              <p className="text-[7.5px] text-[#f95c4b] font-bold leading-tight mt-0.5">{COMPANY.cofounder.title}</p>
            </div>
          </div>

          {/* Footer with MSME, Vinix, YR Nova Tech & MSME Logo 2 */}
          <div className="pt-4 border-t border-[#f95c4b]/25 flex flex-wrap sm:flex-nowrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 shrink-0">
              {msmeImg && <img src={msmeImg} alt="MSME Logo" className="h-9 sm:h-11 w-auto object-contain" />}
              {vinixImg && <img src={vinixImg} alt="Vinix" className="h-8 sm:h-9 w-auto object-contain" />}
            </div>

            <div className="flex-1 text-center min-w-[200px]">
              <p className="text-[11px] sm:text-xs text-slate-500">Official Skyrovix IT Solutions Experience Record.</p>
              <p className="text-xs sm:text-[13px] font-bold text-[#181619]/85 mt-1">
                Skyrovix <span className="text-[#f95c4b]">•</span> UDYAM-TN-17-0076606 <span className="text-[#f95c4b]">•</span> www.skyrovix.in
              </p>
            </div>

            <div className="flex items-center gap-3.5 shrink-0">
              {yrTechImg && <img src={yrTechImg} alt="YR Nova Tech" className="h-8 sm:h-9 w-auto object-contain" />}
              {msmeLogo2Img && <img src={msmeLogo2Img} alt="Ministry of MSME, Govt. of India" className="h-10 sm:h-12 w-auto object-contain" />}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. PROJECT COMPLETION CERTIFICATE SHEET (A4 Landscape Regal Certificate)
// ─────────────────────────────────────────────────────────────────────────────
export function ProjectCertificateSheet({
  fullName,
  internId,
  documentId = "SKX-PRJ-2026-83021",
  domainName,
  issuedAt,
  verifyUrl,
  grade,
  metadata,
  id = "project-cert-sheet",
}: CredentialSheetProps) {
  const displayDate = new Date(issuedAt || Date.now()).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  const projectTitle = metadata?.projectTitle || "Enterprise Cloud Platform with Scalable Microservices";
  const technologies = metadata?.technologies || ["React", "Node.js", "Express", "MongoDB", "REST APIs", "Tailwind CSS"];

  return (
    <div
      id={id}
      className="relative w-full rounded-2xl overflow-hidden shadow-xl border bg-white text-[#181619] border-[#f95c4b]/25 select-none flex flex-col"
      style={{ aspectRatio: "1.414 / 1" }}
    >
      <div className="h-1.5 w-full shrink-0 bg-gradient-to-r from-[#f95c4b] via-[#ee9590] to-[#181619]" />
      <div className="absolute bottom-0 inset-x-0 h-1 bg-[#181619]/80 pointer-events-none" />

      <div className="absolute inset-3 top-4 rounded-xl pointer-events-none border-2 border-[#f95c4b]/25" />
      <div className="absolute inset-5 top-6 rounded-lg pointer-events-none border border-[#181619]/10" />

      {skyrovixLogoImg && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
          <img
            src={skyrovixLogoImg}
            alt=""
            className="w-[46%] max-w-[360px] object-contain opacity-[0.11] -rotate-18"
          />
        </div>
      )}

      <div className="relative flex-1 flex flex-col justify-between p-5 sm:p-7 md:p-8">
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            {logoImg && <img src={logoImg} alt="Skyrovix" className="h-9 sm:h-10 w-auto object-contain" />}
            {vinixImg && <img src={vinixImg} alt="Vinix" className="h-6 sm:h-7 w-auto object-contain" />}
          </div>
          <div className="flex flex-col items-center text-center px-2">
            {skyrovixLogoImg ? (
              <img src={skyrovixLogoImg} alt="SKYROVIX" className="h-8 sm:h-9 md:h-10 w-auto object-contain" />
            ) : (
              <h1 className="text-base sm:text-lg md:text-xl font-extrabold tracking-[0.25em] text-[#181619] uppercase">
                SKYROVIX
              </h1>
            )}
            <p className="text-[7.5px] sm:text-[8.5px] font-bold tracking-wider text-slate-700 mt-0.5">
              Skill Development & Future Tech Innovations • MSME Certified
            </p>
            <p className="text-[6.5px] sm:text-[7px] text-[#f95c4b] font-semibold tracking-wide mt-0.5">
              UDYAM-TN-17-0076606 • Ministry of MSME, Govt. of India
            </p>
          </div>
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {yrTechImg && <img src={yrTechImg} alt="YR Tech" className="h-10 sm:h-12 w-auto object-contain" />}
            {msmeLogo2Img && <img src={msmeLogo2Img} alt="MSME India" className="h-7 sm:h-8 w-auto object-contain rounded-xs" />}
          </div>
        </div>

        {/* Certificate Title */}
        <div className="text-center my-auto py-1">
          <h2 className="text-base sm:text-lg md:text-xl font-black tracking-[0.2em] uppercase text-[#181619]">
            PROJECT COMPLETION CERTIFICATE
          </h2>
          <p className="text-[7.5px] sm:text-[8.5px] font-bold tracking-[0.25em] text-[#f95c4b] uppercase mt-0.5">
            CAPSTONE ENGINEERING & PRODUCTION DEPLOYMENT
          </p>

          <p className="text-[8px] sm:text-[9px] italic text-slate-600 mt-1">This is proudly presented to</p>
          <h3 className="text-lg sm:text-xl md:text-2xl font-black tracking-wide uppercase font-display text-[#181619] mt-0.5">
            {(fullName || "STUDENT INTERN").toUpperCase()}
          </h3>
          <div className="mx-auto w-28 sm:w-36 h-0.5 bg-[#f95c4b] my-1 rounded-full" />
          <p className="text-[7.5px] sm:text-[8.5px] max-w-lg mx-auto leading-relaxed text-slate-700">
            for outstanding execution, technical rigor, and successful live deployment of the capstone project in the domain of{" "}
            <span className="font-bold text-[#f95c4b]">{domainName}</span>.
          </p>

          {/* Project Box */}
          <div className="mt-2 mx-auto max-w-xl p-2.5 rounded-xl bg-[#faf8f2]/85 border border-[#f95c4b]/25 text-left flex items-center justify-between shadow-2xs">
            <div className="flex-1 pr-3">
              <span className="text-[7px] uppercase font-bold text-slate-500 block">Capstone Project Title</span>
              <span className="font-bold text-xs sm:text-sm text-[#f95c4b] line-clamp-1">{projectTitle}</span>
              <span className="text-[7.5px] text-slate-600 block mt-0.5 line-clamp-1">
                Tech Stack: {technologies.join(" • ")}
              </span>
            </div>
            <div className="border-l border-slate-200 pl-3 text-right shrink-0">
              <span className="text-[7px] uppercase font-bold text-slate-500 block">Evaluation Status</span>
              <span className="font-bold text-[8.5px] text-emerald-700 block">Verified & Approved</span>
              {(metadata?.finalRating || grade) ? (
                <span className="text-[7.5px] font-semibold text-[#181619] block">Grade: {metadata?.finalRating || grade}</span>
              ) : (
                <span className="text-[7.5px] font-semibold text-[#181619] block">Capstone Track</span>
              )}
            </div>
          </div>

          {/* Badges */}
          <div className="inline-flex flex-wrap items-center justify-center gap-2 px-3 py-1 rounded-full mt-2 text-[7px] sm:text-[8px] font-mono border bg-[#faf8f2]/85 border-[#f95c4b]/25 text-[#181619] shadow-2xs">
            <span>DOC ID: <strong className="text-[#f95c4b] font-bold">{documentId}</strong></span>
            <span className="text-slate-300">|</span>
            <span>INTERN ID: <strong className="text-[#181619] font-bold">{internId}</strong></span>
            <span className="text-slate-300">|</span>
            <span>DATE ISSUED: <strong className="text-[#181619] font-bold">{displayDate}</strong></span>
          </div>
        </div>

        {/* 4-Column Bottom */}
        <div className="grid grid-cols-4 items-end pt-1">
          <div className="text-center">
            {sigFounderImg && <img src={sigFounderImg} alt="Sign" className="h-6 sm:h-7 mx-auto object-contain" />}
            <div className="w-16 sm:w-20 h-px mx-auto my-0.5 bg-[#f95c4b]/60" />
            <p className="font-bold text-[8px] sm:text-[9px] text-[#181619] leading-tight">{COMPANY.founder.name}</p>
            <p className="text-[6.5px] sm:text-[7px] text-[#f95c4b] font-bold leading-tight mt-0.5">{COMPANY.founder.title}</p>
          </div>

          <div className="text-center">
            {sealImg && <img src={sealImg} alt="Seal" className="size-7 sm:size-8 mx-auto object-contain" />}
            <div className="w-16 sm:w-20 h-px mx-auto my-0.5 opacity-0" />
            <p className="font-bold text-[7px] sm:text-[8px] text-slate-600 leading-tight">Official Verified Seal</p>
            <p className="text-[6.5px] sm:text-[7px] text-[#f95c4b] font-semibold leading-tight mt-0.5">SKYROVIX • MSME</p>
          </div>

          <div className="text-center">
            <div className="p-0.5 inline-block rounded bg-white border border-slate-200">
              <QRCodeSVG value={verifyUrl} size={28} />
            </div>
            <div className="w-16 sm:w-20 h-px mx-auto my-0.5 opacity-0" />
            <p className="font-bold text-[7px] sm:text-[8px] text-slate-600 leading-tight">Scan to verify</p>
            <p className="text-[6.5px] sm:text-[7px] text-slate-500 font-mono leading-tight mt-0.5">Online check</p>
          </div>

          <div className="text-center">
            {sigCofounderImg && <img src={sigCofounderImg} alt="Sign" className="h-6 sm:h-7 mx-auto object-contain" />}
            <div className="w-16 sm:w-20 h-px mx-auto my-0.5 bg-[#f95c4b]/60" />
            <p className="font-bold text-[8px] sm:text-[9px] text-[#181619] leading-tight">{COMPANY.cofounder.name}</p>
            <p className="text-[6.5px] sm:text-[7px] text-[#f95c4b] font-bold leading-tight mt-0.5">{COMPANY.cofounder.title}</p>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center text-[6px] sm:text-[7px] text-slate-500 pt-1.5 border-t border-slate-200 mt-1">
          Official verification portal: <span className="text-[#f95c4b] font-bold">{verifyUrl}</span> • Skyrovix IT Solutions
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 6. PERFORMANCE EVALUATION REPORT SHEET (A4 Portrait Executive Audit Scorecard)
// ─────────────────────────────────────────────────────────────────────────────
export function PerformanceReportSheet({
  fullName,
  internId,
  documentId = "SKX-PERF-2026-72819",
  domainName,
  durationMonths = 3,
  issuedAt,
  verifyUrl,
  planType = "premium",
  grade = "A+ (Outstanding)",
  metadata,
  id = "performance-report-sheet",
}: CredentialSheetProps) {
  const displayDate = new Date(issuedAt || Date.now()).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  const codeQuality = metadata?.codeQuality ?? 9.7;
  const technicalSkills = metadata?.technicalSkills ?? 9.8;
  const problemSolving = metadata?.problemSolving ?? 9.6;
  const teamwork = metadata?.teamwork ?? 9.5;
  const projectPerformance = metadata?.projectPerformance ?? 9.8;
  const mentorRemarks =
    metadata?.mentorRemarks ||
    "The student exhibited exceptional technical problem-solving capabilities, adherence to clean architectural principles, and timely submission of all structured milestones.";

  return (
    <div
      id={id}
      className="relative w-full max-w-[794px] mx-auto bg-white text-[#181619] rounded-2xl shadow-xl border border-[#f95c4b]/30 px-7 sm:px-10 py-7 sm:py-9 font-sans text-xs sm:text-[13px] leading-relaxed select-text overflow-hidden flex flex-col justify-between lg:aspect-[210/297]"
    >
      {/* Top & Bottom Skyrovix Website Theme Accent Bands */}
      <div className="pointer-events-none absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#f95c4b] via-[#ee9590] to-[#181619]" />
      <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-1 bg-[#181619]/80" />
      <div className="pointer-events-none absolute inset-3 rounded-xl border border-[#181619]/10" />

      {/* Skyrovix logo watermark */}
      <div className="pointer-events-none select-none absolute inset-0 flex items-center justify-center opacity-[0.13]">
        {skyrovixLogoImg && (
          <img src={skyrovixLogoImg} alt="" aria-hidden="true" className="w-80 sm:w-[420px] -rotate-18 object-contain" />
        )}
      </div>

      <div className="relative z-10 flex-1 flex flex-col justify-between">
        <div>
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-3.5 border-b-2 border-[#f95c4b]/35 mb-4">
            <div>
              <div className="flex items-center gap-2.5">
                {logoImg && <img src={logoImg} alt="SK Logo" className="size-9 sm:size-10 object-contain" />}
                {skyrovixLogoImg && (
                  <img src={skyrovixLogoImg} alt="Skyrovix" className="h-7 sm:h-8 w-auto object-contain" />
                )}
              </div>
              <p className="text-[9px] font-extrabold tracking-[0.14em] uppercase text-[#f95c4b] mt-1.5">
                ENGINEERING & ACADEMIC ASSESSMENT DIVISION
              </p>
            </div>
            <div className="sm:text-right">
              <span className="text-[8px] font-bold text-[#f95c4b] block uppercase tracking-wider">REPORT REF</span>
              <span className="text-xs font-mono font-bold text-[#181619] block">{documentId}</span>
              <span className="text-[8px] font-bold text-[#f95c4b] block uppercase tracking-wider mt-1">EVALUATION DATE</span>
              <span className="text-xs font-bold text-[#181619] block">{displayDate}</span>
            </div>
          </div>

          {/* Title */}
          <div className="bg-[#faf8f2]/85 border border-[#f95c4b]/20 border-l-4 border-l-[#f95c4b] rounded-r-xl px-4 py-2 mb-4 shadow-2xs">
            <h1 className="text-sm sm:text-base font-extrabold tracking-wide uppercase text-[#181619]">
              PERFORMANCE <span className="text-[#f95c4b]">EVALUATION REPORT</span>
            </h1>
          </div>

          {/* Candidate Info Box */}
          <div className="p-3 rounded-xl bg-[#faf8f2]/80 border border-[#f95c4b]/25 flex items-center justify-between mb-4 text-xs shadow-2xs">
            <div>
              <span className="text-[9px] text-[#f95c4b] uppercase font-extrabold block">Candidate Information</span>
              <span className="font-extrabold text-sm text-[#181619]">{fullName}</span>
              <span className="text-[11px] text-slate-600 block mt-0.5">
                Domain: <strong className="text-[#181619]">{domainName}</strong> | Duration: {durationMonths} Months
              </span>
            </div>
            <div className="text-right">
              <span className="text-[9px] text-[#f95c4b] uppercase font-extrabold block">Internship Reference</span>
              <span className="font-mono font-bold text-xs text-[#f95c4b]">{internId}</span>
              <span className="text-[10px] font-semibold text-emerald-600 block mt-0.5">
                Task Completion: 100% (All Tasks Approved)
              </span>
            </div>
          </div>

          {/* Section 1: Quantitative Metrics Table */}
          <div className="mb-4">
            <h3 className="font-extrabold text-xs uppercase tracking-wider text-[#181619] mb-2">
              1. Quantitative Competency Metrics
            </h3>
            <div className="rounded-xl border border-[#181619]/15 overflow-hidden text-xs bg-white/80 shadow-2xs">
              <div className="bg-[#181619] text-white px-3 py-1.5 flex justify-between font-bold text-[10px] uppercase tracking-wider">
                <span className="w-48">Evaluation Category</span>
                <span className="flex-1">Performance Indicators</span>
                <span className="w-20 text-right">Score (10)</span>
              </div>
              <div className="divide-y divide-slate-200">
                <div className="flex justify-between items-center px-3 py-1.5 bg-white/80">
                  <span className="w-48 font-bold text-[#181619]">Code Quality & Architecture</span>
                  <span className="flex-1 text-slate-600 text-[11px]">Clean modular structure, DRY & SOLID adherence</span>
                  <span className="w-20 text-right font-bold text-[#f95c4b]">{codeQuality} / 10</span>
                </div>
                <div className="flex justify-between items-center px-3 py-1.5 bg-[#faf8f2]/75">
                  <span className="w-48 font-bold text-[#181619]">Technical Skill Mastery</span>
                  <span className="flex-1 text-slate-600 text-[11px]">RESTful APIs, state pipelines, database schema modeling</span>
                  <span className="w-20 text-right font-bold text-[#f95c4b]">{technicalSkills} / 10</span>
                </div>
                <div className="flex justify-between items-center px-3 py-1.5 bg-white/80">
                  <span className="w-48 font-bold text-[#181619]">Problem-Solving & Debugging</span>
                  <span className="flex-1 text-slate-600 text-[11px]">Algorithm efficiency, error handling, proactive troubleshooting</span>
                  <span className="w-20 text-right font-bold text-[#f95c4b]">{problemSolving} / 10</span>
                </div>
                <div className="flex justify-between items-center px-3 py-1.5 bg-[#faf8f2]/75">
                  <span className="w-48 font-bold text-[#181619]">Project Execution & Capstone</span>
                  <span className="flex-1 text-slate-600 text-[11px]">Full stack features, deployment readiness, UI/UX polish</span>
                  <span className="w-20 text-right font-bold text-[#f95c4b]">{projectPerformance} / 10</span>
                </div>
                <div className="flex justify-between items-center px-3 py-1.5 bg-white/80">
                  <span className="w-48 font-bold text-[#181619]">Communication & Teamwork</span>
                  <span className="flex-1 text-slate-600 text-[11px]">Sprint progress reporting, peer collaboration, mentor responsiveness</span>
                  <span className="w-20 text-right font-bold text-[#f95c4b]">{teamwork} / 10</span>
                </div>
              </div>
            </div>
          </div>

          {/* Final Cumulative Rating Callout */}
          <div className="p-3 rounded-xl bg-[#faf8f2]/85 border-2 border-[#f95c4b] flex items-center justify-between mb-4 shadow-2xs">
            <div>
              <span className="text-[9px] uppercase font-bold text-slate-500 block">FINAL CUMULATIVE RATING</span>
              <span className="text-base font-extrabold text-[#f95c4b]">{grade}</span>
            </div>
            <div className="text-right">
              <span className="text-[9px] uppercase font-bold text-slate-500 block">CLASSIFICATION</span>
              <span className="text-xs font-bold text-[#181619]">High-Performance Scholar</span>
            </div>
          </div>

          {/* Section 2: Qualitative Feedback */}
          <div className="mb-3">
            <h3 className="font-extrabold text-xs uppercase tracking-wider text-[#181619] mb-1.5">
              2. Mentor & Technical Supervisor Feedback
            </h3>
            <div className="p-2.5 rounded-xl bg-white/80 border border-[#f95c4b]/20 text-xs text-slate-700 italic leading-relaxed shadow-2xs">
              "{mentorRemarks}"
            </div>
          </div>

          <p className="text-[11px] text-slate-600 leading-relaxed mb-3">
            This Performance Evaluation Report has been compiled by the Skyrovix Technical Assessment Board following exhaustive automated code verification and manual mentor sign-off on all task submissions.
          </p>
        </div>

        <div>
          {/* 4-Column Bottom */}
          <div className="grid grid-cols-4 items-end gap-2 pt-3 mb-4">
            <div className="text-center">
              {sigFounderImg && <img src={sigFounderImg} alt="Sign" className="h-9 mx-auto object-contain" />}
              <div className="w-24 h-0.5 mx-auto my-1 bg-[#f95c4b]" />
              <p className="font-extrabold text-[9.5px] text-[#181619] leading-tight">{COMPANY.founder.name}</p>
              <p className="text-[7.5px] text-[#f95c4b] font-bold leading-tight mt-0.5">{COMPANY.founder.title}</p>
            </div>

            <div className="text-center">
              {sealImg && <img src={sealImg} alt="Seal" className="size-10 mx-auto object-contain" />}
              <div className="w-20 h-px mx-auto my-1 opacity-0" />
              <p className="font-bold text-[8px] text-slate-600 leading-tight">Official Assessment Seal</p>
              <p className="text-[7.5px] text-transparent leading-tight mt-0.5 select-none">Seal</p>
            </div>

            <div className="text-center">
              <div className="p-0.5 inline-block rounded bg-white border border-[#f95c4b]/25">
                <QRCodeSVG value={verifyUrl} size={32} />
              </div>
              <div className="w-20 h-px mx-auto my-1 opacity-0" />
              <p className="font-bold text-[8px] text-slate-600 leading-tight">Scan to Verify</p>
              <p className="text-[7.5px] text-transparent leading-tight mt-0.5 select-none">Verify</p>
            </div>

            <div className="text-center">
              {sigCofounderImg && <img src={sigCofounderImg} alt="Sign" className="h-9 mx-auto object-contain" />}
              <div className="w-24 h-0.5 mx-auto my-1 bg-[#f95c4b]" />
              <p className="font-extrabold text-[9.5px] text-[#181619] leading-tight">{COMPANY.cofounder.name}</p>
              <p className="text-[7.5px] text-[#f95c4b] font-bold leading-tight mt-0.5">{COMPANY.cofounder.title}</p>
            </div>
          </div>

          {/* Footer with MSME, Vinix, YR Nova Tech & MSME Logo 2 */}
          <div className="pt-2.5 border-t border-[#f95c4b]/25 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 shrink-0">
              {msmeImg && <img src={msmeImg} alt="MSME Logo" className="h-6 sm:h-7 w-auto object-contain" />}
              {vinixImg && <img src={vinixImg} alt="Vinix" className="h-5 sm:h-6 w-auto object-contain" />}
            </div>

            <div className="flex-1 text-center min-w-[180px]">
              <p className="text-[9.5px] text-slate-500">Confidential Academic & Performance Record.</p>
              <p className="text-[10.5px] font-semibold text-[#181619]/80 mt-0.5">
                Skyrovix <span className="text-[#f95c4b]">•</span> UDYAM-TN-17-0076606 <span className="text-[#f95c4b]">•</span> www.skyrovix.in
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {yrTechImg && <img src={yrTechImg} alt="YR Nova Tech" className="h-5 sm:h-6 w-auto object-contain" />}
              {msmeLogo2Img && <img src={msmeLogo2Img} alt="Ministry of MSME, Govt. of India" className="h-7 sm:h-8 w-auto object-contain" />}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 7. CERTIFICATE OF APPRECIATION SHEET (A4 Landscape Regal Certificate)
// ─────────────────────────────────────────────────────────────────────────────
export function AppreciationCertificateSheet({
  fullName,
  internId,
  documentId = "SKX-APR-2026-53810",
  domainName,
  issuedAt,
  verifyUrl,
  metadata,
  id = "appreciation-cert-sheet",
}: CredentialSheetProps) {
  const displayDate = new Date(issuedAt || Date.now()).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  const reason =
    metadata?.appreciationReason ||
    "demonstrating remarkable technical innovation, outstanding problem-solving capability, and exemplary commitment during the virtual internship program.";

  return (
    <div
      id={id}
      className="relative w-full rounded-2xl overflow-hidden shadow-xl border bg-white text-[#181619] border-[#f95c4b]/25 select-none flex flex-col"
      style={{ aspectRatio: "1.414 / 1" }}
    >
      <div className="h-1.5 w-full shrink-0 bg-gradient-to-r from-[#f95c4b] via-[#ee9590] to-[#181619]" />
      <div className="absolute bottom-0 inset-x-0 h-1 bg-[#181619]/80 pointer-events-none" />

      <div className="absolute inset-3 top-4 rounded-xl pointer-events-none border-2 border-[#f95c4b]/25" />
      <div className="absolute inset-5 top-6 rounded-lg pointer-events-none border border-[#181619]/10" />

      {skyrovixLogoImg && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
          <img
            src={skyrovixLogoImg}
            alt=""
            className="w-[46%] max-w-[360px] object-contain opacity-[0.11] -rotate-18"
          />
        </div>
      )}

      <div className="relative flex-1 flex flex-col justify-between p-5 sm:p-7 md:p-8">
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            {logoImg && <img src={logoImg} alt="Skyrovix" className="h-9 sm:h-10 w-auto object-contain" />}
            {vinixImg && <img src={vinixImg} alt="Vinix" className="h-6 sm:h-7 w-auto object-contain" />}
          </div>
          <div className="flex flex-col items-center text-center px-2">
            {skyrovixLogoImg ? (
              <img src={skyrovixLogoImg} alt="SKYROVIX" className="h-8 sm:h-9 md:h-10 w-auto object-contain" />
            ) : (
              <h1 className="text-base sm:text-lg md:text-xl font-extrabold tracking-[0.25em] text-[#181619] uppercase">
                SKYROVIX
              </h1>
            )}
            <p className="text-[7.5px] sm:text-[8.5px] font-bold tracking-wider text-slate-700 mt-0.5">
              Skill Development & Future Tech Innovations • MSME Certified
            </p>
            <p className="text-[6.5px] sm:text-[7px] text-[#f95c4b] font-semibold tracking-wide mt-0.5">
              Registered under MSME, Ministry of MSME, Govt. of India (UDYAM-TN-17-0076606)
            </p>
          </div>
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {yrTechImg && <img src={yrTechImg} alt="YR Tech" className="h-10 sm:h-12 w-auto object-contain" />}
            {msmeLogo2Img && <img src={msmeLogo2Img} alt="MSME India" className="h-7 sm:h-8 w-auto object-contain rounded-xs" />}
          </div>
        </div>

        {/* Certificate Title */}
        <div className="text-center my-auto py-1">
          <h2 className="text-base sm:text-lg md:text-xl font-black tracking-[0.2em] uppercase text-[#181619]">
            CERTIFICATE OF APPRECIATION
          </h2>
          <p className="text-[7.5px] sm:text-[8.5px] font-bold tracking-[0.25em] text-[#f95c4b] uppercase mt-0.5">
            HONORING OUTSTANDING ENGINEERING MERIT
          </p>

          <p className="text-[8px] sm:text-[9px] italic text-slate-600 mt-1">This certificate is gratefully presented to</p>
          <h3 className="text-lg sm:text-xl md:text-2xl font-black tracking-wide uppercase font-display text-[#181619] mt-0.5">
            {(fullName || "STUDENT INTERN").toUpperCase()}
          </h3>
          <div className="mx-auto w-28 sm:w-36 h-0.5 bg-[#f95c4b] my-1.5 rounded-full" />
          <p className="text-[7.5px] sm:text-[8.5px] md:text-[9px] max-w-lg mx-auto leading-relaxed text-slate-700">
            in recognition of outstanding and invaluable performance in the{" "}
            <span className="font-bold text-[#f95c4b]">{domainName}</span> internship track, specifically for {reason}
          </p>

          {/* Badges */}
          <div className="inline-flex flex-wrap items-center justify-center gap-2.5 px-3 py-1 rounded-full mt-2.5 text-[7px] sm:text-[8px] font-mono border bg-[#faf8f2]/85 border-[#f95c4b]/25 text-[#181619] shadow-2xs">
            <span>CERT ID: <strong className="text-[#f95c4b] font-bold">{documentId}</strong></span>
            <span className="text-slate-300">|</span>
            <span>INTERN ID: <strong className="text-[#181619] font-bold">{internId}</strong></span>
            <span className="text-slate-300">|</span>
            <span>AWARD DATE: <strong className="text-[#181619] font-bold">{displayDate}</strong></span>
            <span className="text-slate-300">|</span>
            <span>HONOR: <strong className="text-emerald-700 font-bold">Exemplary High-Performer</strong></span>
          </div>
        </div>

        {/* 4-Column Bottom */}
        <div className="grid grid-cols-4 items-end pt-1">
          <div className="text-center">
            {sigFounderImg && <img src={sigFounderImg} alt="Sign" className="h-6 sm:h-7 mx-auto object-contain" />}
            <div className="w-16 sm:w-20 h-px mx-auto my-0.5 bg-[#f95c4b]/60" />
            <p className="font-bold text-[8px] sm:text-[9px] text-[#181619] leading-tight">{COMPANY.founder.name}</p>
            <p className="text-[6.5px] sm:text-[7px] text-[#f95c4b] font-bold leading-tight mt-0.5">{COMPANY.founder.title}</p>
          </div>

          <div className="text-center">
            {sealImg && <img src={sealImg} alt="Seal" className="size-7 sm:size-8 mx-auto object-contain" />}
            <div className="w-16 sm:w-20 h-px mx-auto my-0.5 opacity-0" />
            <p className="font-bold text-[7px] sm:text-[8px] text-slate-600 leading-tight">Official Verified Seal</p>
            <p className="text-[6.5px] sm:text-[7px] text-[#f95c4b] font-semibold leading-tight mt-0.5">SKYROVIX • MSME</p>
          </div>

          <div className="text-center">
            <div className="p-0.5 inline-block rounded bg-white border border-slate-200">
              <QRCodeSVG value={verifyUrl} size={28} />
            </div>
            <div className="w-16 sm:w-20 h-px mx-auto my-0.5 opacity-0" />
            <p className="font-bold text-[7px] sm:text-[8px] text-slate-600 leading-tight">Scan to verify</p>
            <p className="text-[6.5px] sm:text-[7px] text-slate-500 font-mono leading-tight mt-0.5">Online check</p>
          </div>

          <div className="text-center">
            {sigCofounderImg && <img src={sigCofounderImg} alt="Sign" className="h-6 sm:h-7 mx-auto object-contain" />}
            <div className="w-16 sm:w-20 h-px mx-auto my-0.5 bg-[#f95c4b]/60" />
            <p className="font-bold text-[8px] sm:text-[9px] text-[#181619] leading-tight">{COMPANY.cofounder.name}</p>
            <p className="text-[6.5px] sm:text-[7px] text-[#f95c4b] font-bold leading-tight mt-0.5">{COMPANY.cofounder.title}</p>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center text-[6px] sm:text-[7px] text-slate-500 pt-1.5 border-t border-slate-200 mt-1">
          Official verification portal: <span className="text-[#f95c4b] font-bold">{verifyUrl}</span> • Skyrovix IT Solutions
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 8. SKILL ACHIEVEMENT CERTIFICATE SHEET (A4 Landscape Regal Certificate)
// ─────────────────────────────────────────────────────────────────────────────
export function SkillCertificateSheet({
  fullName,
  internId,
  documentId = "SKX-SKL-2026-92147",
  domainName,
  issuedAt,
  verifyUrl,
  metadata,
  id = "skill-cert-sheet",
}: CredentialSheetProps) {
  const displayDate = new Date(issuedAt || Date.now()).toLocaleDateString("en-IN", {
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
    <div
      id={id}
      className="relative w-full rounded-2xl overflow-hidden shadow-xl border bg-white text-[#181619] border-[#f95c4b]/25 select-none flex flex-col"
      style={{ aspectRatio: "1.414 / 1" }}
    >
      <div className="h-1.5 w-full shrink-0 bg-gradient-to-r from-[#f95c4b] via-[#ee9590] to-[#181619]" />
      <div className="absolute bottom-0 inset-x-0 h-1 bg-[#181619]/80 pointer-events-none" />

      <div className="absolute inset-3 top-4 rounded-xl pointer-events-none border-2 border-[#f95c4b]/25" />
      <div className="absolute inset-5 top-6 rounded-lg pointer-events-none border border-[#181619]/10" />

      {skyrovixLogoImg && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
          <img
            src={skyrovixLogoImg}
            alt=""
            className="w-[46%] max-w-[360px] object-contain opacity-[0.11] -rotate-18"
          />
        </div>
      )}

      <div className="relative flex-1 flex flex-col justify-between p-5 sm:p-7 md:p-8">
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            {logoImg && <img src={logoImg} alt="Skyrovix" className="h-9 sm:h-10 w-auto object-contain" />}
            {vinixImg && <img src={vinixImg} alt="Vinix" className="h-6 sm:h-7 w-auto object-contain" />}
          </div>
          <div className="flex flex-col items-center text-center px-2">
            {skyrovixLogoImg ? (
              <img src={skyrovixLogoImg} alt="SKYROVIX" className="h-8 sm:h-9 md:h-10 w-auto object-contain" />
            ) : (
              <h1 className="text-base sm:text-lg md:text-xl font-extrabold tracking-[0.25em] text-[#181619] uppercase">
                SKYROVIX
              </h1>
            )}
            <p className="text-[7.5px] sm:text-[8.5px] font-bold tracking-wider text-slate-700 mt-0.5">
              Skill Development & Future Tech Innovations • MSME Certified
            </p>
            <p className="text-[6.5px] sm:text-[7px] text-[#f95c4b] font-semibold tracking-wide mt-0.5">
              UDYAM-TN-17-0076606 • Ministry of MSME, Govt. of India
            </p>
          </div>
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {yrTechImg && <img src={yrTechImg} alt="YR Tech" className="h-10 sm:h-12 w-auto object-contain" />}
            {msmeLogo2Img && <img src={msmeLogo2Img} alt="MSME India" className="h-7 sm:h-8 w-auto object-contain rounded-xs" />}
          </div>
        </div>

        {/* Certificate Title */}
        <div className="text-center my-auto py-1">
          <h2 className="text-base sm:text-lg md:text-xl font-black tracking-[0.2em] uppercase text-[#181619]">
            SKILL ACHIEVEMENT CERTIFICATE
          </h2>
          <p className="text-[7.5px] sm:text-[8.5px] font-bold tracking-[0.25em] text-[#f95c4b] uppercase mt-0.5">
            PRACTICAL COMPETENCY ASSESSMENT & MASTERY
          </p>

          <p className="text-[8px] sm:text-[9px] italic text-slate-600 mt-1">This validates that</p>
          <h3 className="text-lg sm:text-xl md:text-2xl font-black tracking-wide uppercase font-display text-[#181619] mt-0.5">
            {(fullName || "STUDENT INTERN").toUpperCase()}
          </h3>
          <div className="mx-auto w-28 sm:w-36 h-0.5 bg-[#f95c4b] my-1 rounded-full" />
          <p className="text-[7.5px] sm:text-[8.5px] text-slate-700">
            has demonstrated exceptional practical competence and technical proficiency in:
          </p>
          <p className="text-[9.5px] sm:text-[11px] font-bold text-[#f95c4b] mt-0.5">
            {skillName}
          </p>

          {/* Skill Matrix Box */}
          <div className="mt-2 mx-auto max-w-xl p-2.5 rounded-xl bg-[#faf8f2]/85 border border-[#f95c4b]/25 text-left shadow-2xs">
            <span className="text-[7px] uppercase font-bold text-slate-500 block mb-1">
              Verified Core Technical Competencies
            </span>
            <div className="grid grid-cols-2 gap-1.5 text-[7.5px] sm:text-[8.5px] text-slate-700">
              {skillsDemonstrated.map((sk, idx) => (
                <div key={idx} className="flex items-center gap-1.5">
                  <span className="text-[#f95c4b] font-bold">✓</span>
                  <span className="line-clamp-1">{sk}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Badges */}
          <div className="inline-flex flex-wrap items-center justify-center gap-2.5 px-3 py-1 rounded-full mt-2 text-[7px] sm:text-[8px] font-mono border bg-[#faf8f2]/85 border-[#f95c4b]/25 text-[#181619] shadow-2xs">
            <span>DOC ID: <strong className="text-[#f95c4b] font-bold">{documentId}</strong></span>
            <span className="text-slate-300">|</span>
            <span>ASSESSMENT RESULT: <strong className="text-emerald-700 font-bold">{assessmentScore}</strong></span>
            <span className="text-slate-300">|</span>
            <span>DATE: <strong className="text-[#181619] font-bold">{displayDate}</strong></span>
          </div>
        </div>

        {/* 4-Column Bottom */}
        <div className="grid grid-cols-4 items-end pt-1">
          <div className="text-center">
            {sigFounderImg && <img src={sigFounderImg} alt="Sign" className="h-6 sm:h-7 mx-auto object-contain" />}
            <div className="w-16 sm:w-20 h-px mx-auto my-0.5 bg-[#f95c4b]/60" />
            <p className="font-bold text-[8px] sm:text-[9px] text-[#181619] leading-tight">{COMPANY.founder.name}</p>
            <p className="text-[6.5px] sm:text-[7px] text-[#f95c4b] font-bold leading-tight mt-0.5">{COMPANY.founder.title}</p>
          </div>

          <div className="text-center">
            {sealImg && <img src={sealImg} alt="Seal" className="size-7 sm:size-8 mx-auto object-contain" />}
            <div className="w-16 sm:w-20 h-px mx-auto my-0.5 opacity-0" />
            <p className="font-bold text-[7px] sm:text-[8px] text-slate-600 leading-tight">Official Verified Seal</p>
            <p className="text-[6.5px] sm:text-[7px] text-[#f95c4b] font-semibold leading-tight mt-0.5">SKYROVIX • MSME</p>
          </div>

          <div className="text-center">
            <div className="p-0.5 inline-block rounded bg-white border border-slate-200">
              <QRCodeSVG value={verifyUrl} size={28} />
            </div>
            <div className="w-16 sm:w-20 h-px mx-auto my-0.5 opacity-0" />
            <p className="font-bold text-[7px] sm:text-[8px] text-slate-600 leading-tight">Scan to verify</p>
            <p className="text-[6.5px] sm:text-[7px] text-slate-500 font-mono leading-tight mt-0.5">Online check</p>
          </div>

          <div className="text-center">
            {sigCofounderImg && <img src={sigCofounderImg} alt="Sign" className="h-6 sm:h-7 mx-auto object-contain" />}
            <div className="w-16 sm:w-20 h-px mx-auto my-0.5 bg-[#f95c4b]/60" />
            <p className="font-bold text-[8px] sm:text-[9px] text-[#181619] leading-tight">{COMPANY.cofounder.name}</p>
            <p className="text-[6.5px] sm:text-[7px] text-[#f95c4b] font-bold leading-tight mt-0.5">{COMPANY.cofounder.title}</p>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center text-[6px] sm:text-[7px] text-slate-500 pt-1.5 border-t border-slate-200 mt-1">
          Official verification portal: <span className="text-[#f95c4b] font-bold">{verifyUrl}</span> • Skyrovix IT Solutions
        </div>
      </div>
    </div>
  );
}

