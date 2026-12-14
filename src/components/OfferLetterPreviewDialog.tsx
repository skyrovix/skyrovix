import { useState } from "react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Download, FileText, Loader2, X, Printer, Copy, Check, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { COMPANY, getDomain } from "@/lib/constants";
import { downloadOfferLetter } from "@/components/pdf-docs";
import logo from "@/assets/sk-logo-transparent.png";
import skyrovixLogo from "@/assets/skyrovix-logo-transparent.png";
import seal from "@/assets/seal-transparent.png";
import sigFounder from "@/assets/sig-hari-transparent.png";
import msme from "@/assets/msme-transparent.png";
import msmeLogo2 from "@/assets/msme-logo2.jpeg";
import vinix from "@/assets/vinix.png";
import yrTech from "@/assets/yr-tech logo.png";
import { EMAIL_ASSETS } from "@/lib/email-assets";

const sigCofounder = EMAIL_ASSETS.sigCofounder;

export interface OfferLetterPreviewApp {
  id: string;
  intern_id: string;
  full_name: string;
  email?: string;
  domain: string;
  duration?: number | null;
  offer_issued_at?: string;
  created_at: string;
  status?: string;
}

interface Props {
  app: OfferLetterPreviewApp | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function OfferLetterPreviewDialog({ app, open, onOpenChange }: Props) {
  const [downloading, setDownloading] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!app) return null;

  const domainObj = getDomain(app.domain);
  const domainName = domainObj?.name ?? app.domain.charAt(0).toUpperCase() + app.domain.slice(1);
  const issuedDate = new Date(app.offer_issued_at || app.created_at);
  const dateStr = issuedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const duration = app.duration ?? 1;

  const endDate = new Date(issuedDate);
  endDate.setMonth(endDate.getMonth() + duration);
  const endDateStr = endDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const handleCopyId = () => {
    navigator.clipboard.writeText(app.intern_id);
    setCopied(true);
    toast.success(`Intern ID ${app.intern_id} copied to clipboard!`);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await downloadOfferLetter({
        fullName: app.full_name,
        internId: app.intern_id,
        domain: domainName,
        issuedAt: app.offer_issued_at || app.created_at,
        duration: duration,
      });
      toast.success("Official Offer Letter PDF downloaded successfully!");
    } catch (err) {
      console.error("Failed to download PDF:", err);
      toast.error("Failed to download Offer Letter. Please try again.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl w-[96vw] sm:w-[92vw] max-h-[94vh] flex flex-col p-0 overflow-hidden bg-slate-100 dark:bg-slate-950 border-border/70 shadow-2xl rounded-2xl sm:rounded-3xl [&>button:last-child]:hidden">
        {/* Print Stylesheet for single-page paper printing */}
        <style>{`
          @media print {
            body * {
              visibility: hidden !important;
            }
            #offer-letter-printable-sheet, #offer-letter-printable-sheet * {
              visibility: visible !important;
            }
            #offer-letter-printable-sheet {
              position: fixed !important;
              left: 0 !important;
              top: 0 !important;
              width: 100% !important;
              max-width: 100% !important;
              margin: 0 !important;
              padding: 24px !important;
              box-shadow: none !important;
              border: 1px solid #94a3b8 !important;
              border-radius: 6px !important;
              background: #ffffff !important;
              color: #181619 !important;
              z-index: 999999 !important;
            }
          }
        `}</style>

        {/* Modal Top Bar */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3 bg-white dark:bg-slate-900 border-b border-border/60 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="grid size-9 sm:size-10 shrink-0 place-items-center rounded-xl bg-[#181619] text-[#f95c4b] shadow-xs ring-2 ring-[#f95c4b]/20">
              <FileText className="size-4 sm:size-5 text-[#f95c4b]" />
            </div>
            <div className="truncate">
              <div className="flex items-center gap-2">
                <DialogTitle className="text-sm sm:text-base font-bold text-foreground truncate">
                  Internship Offer Letter
                </DialogTitle>
                <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#f95c4b]/10 text-[#f95c4b] border border-[#f95c4b]/20">
                  <span className="size-1.5 rounded-full bg-[#f95c4b] animate-pulse" />
                  Official Credential
                </span>
              </div>
              <DialogDescription className="text-[11px] text-muted-foreground truncate flex items-center gap-2 mt-0.5">
                <span>
                  Ref: <strong className="font-mono text-foreground">{app.intern_id}</strong>
                </span>
                <span>•</span>
                <span>Issued: {dateStr}</span>
              </DialogDescription>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <Button
              size="sm"
              variant="outline"
              className="h-8 sm:h-9 text-xs rounded-xl gap-1.5 border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/60 cursor-pointer"
              onClick={handleCopyId}
              title="Copy Intern ID"
            >
              {copied ? (
                <Check className="size-3.5 text-emerald-500" />
              ) : (
                <Copy className="size-3.5" />
              )}
              <span className="hidden md:inline">{copied ? "Copied" : "Copy ID"}</span>
            </Button>

            <Button
              size="sm"
              variant="outline"
              className="h-8 sm:h-9 text-xs rounded-xl gap-1.5 border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/60 cursor-pointer"
              onClick={handlePrint}
              title="Print Offer Letter"
            >
              <Printer className="size-3.5 text-slate-600 dark:text-slate-300" />
              <span className="hidden md:inline">Print</span>
            </Button>

            <Button
              size="sm"
              className="brand-gradient text-white rounded-xl h-8 sm:h-9 text-xs font-bold gap-1.5 shadow-xs hover:shadow-md transition-all cursor-pointer"
              onClick={handleDownload}
              disabled={downloading}
            >
              {downloading ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span className="hidden sm:inline">Generating...</span>
                </>
              ) : (
                <>
                  <Download className="size-3.5" />
                  <span>Download PDF</span>
                </>
              )}
            </Button>

            <Button
              size="sm"
              variant="ghost"
              className="size-8 sm:size-9 p-0 rounded-xl text-muted-foreground hover:text-foreground hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              onClick={() => onOpenChange(false)}
              title="Close Preview"
            >
              <X className="size-4" />
            </Button>
          </div>
        </div>

        {/* Scrollable Document Area */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-6 md:p-8 bg-slate-200/80 dark:bg-slate-950/80">
          <div
            id="offer-letter-printable-sheet"
            className="w-full max-w-[794px] mx-auto bg-white text-[#181619] rounded-xl shadow-2xl border border-[#f95c4b]/30 px-7 sm:px-11 py-8 sm:py-10 font-sans text-xs sm:text-[13.5px] leading-relaxed relative overflow-hidden select-text flex flex-col justify-between lg:aspect-[210/297]"
          >
            {/* Top & Bottom Skyrovix Website Theme Accent Bands */}
            <div className="pointer-events-none absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#f95c4b] via-[#ee9590] to-[#181619]" />
            <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-1 bg-[#181619]/80" />
            <div className="pointer-events-none absolute inset-3 rounded-lg border border-[#181619]/10" />

            {/* Skyrovix logo background watermark */}
            <div className="pointer-events-none select-none absolute inset-0 flex items-center justify-center opacity-[0.13]">
              <img
                src={skyrovixLogo}
                alt=""
                aria-hidden="true"
                className="w-80 sm:w-[420px] -rotate-18 object-contain"
              />
            </div>

            <div className="relative z-10 flex-1 flex flex-col justify-between">
              <div>
                {/* Clean Corporate Letterhead */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b-2 border-[#f95c4b]/35">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <img src={logo} alt="SK Logo" className="size-9 sm:size-10 object-contain" />
                      <img
                        src={skyrovixLogo}
                        alt="Skyrovix"
                        className="h-7 sm:h-8 w-auto object-contain"
                      />
                    </div>
                    <p className="text-[9px] font-extrabold tracking-[0.14em] uppercase text-[#f95c4b] mt-1.5">
                      SKILL DEVELOPMENT & FUTURE TECH
                    </p>
                  </div>

                  <div className="sm:text-right">
                    <div className="text-xs sm:text-sm font-extrabold text-[#181619]">Skyrovix</div>
                    <div className="text-[11px] text-slate-600 font-medium mt-0.5">
                      MSME Registration: UDYAM-TN-17-0076606
                    </div>
                    <div className="text-[11px] text-[#f95c4b] font-semibold mt-0.5">
                      www.skyrovix.in | skyrovix@gmail.com
                    </div>
                  </div>
                </div>

                {/* Right-Aligned Date */}
                <div className="mt-6 flex justify-end">
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-[#f95c4b]/30 text-xs sm:text-sm font-bold text-[#181619] shadow-2xs">
                    <span className="text-[#f95c4b]">Date:</span> {dateStr}
                  </span>
                </div>

                {/* Recipient Block */}
                <div className="mt-3 mb-6">
                  <div className="text-[11px] sm:text-xs font-extrabold uppercase tracking-widest text-[#f95c4b]">
                    TO,
                  </div>
                  <div className="text-lg sm:text-xl font-extrabold text-[#181619] mt-0.5">
                    {app.full_name}
                  </div>
                  <div className="text-xs sm:text-sm font-mono font-semibold text-slate-600 mt-0.5">
                    Intern ID: <span className="text-[#181619] font-bold">{app.intern_id}</span>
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
                  <p>
                    Dear <strong className="font-bold text-[#181619]">{app.full_name}</strong>,
                  </p>
                  <p>
                    Following our selection process, we are pleased to offer you an internship position at{" "}
                    <strong className="font-bold text-[#f95c4b]">Skyrovix</strong>. We believe your
                    skills and enthusiasm will be a great addition to our team.
                  </p>
                </div>

                {/* Clean 4-Row Details Table */}
                <div className="rounded-xl border border-[#181619]/15 divide-y divide-slate-200 mb-7 bg-white/80 overflow-hidden shadow-2xs text-sm sm:text-[15px]">
                  <div className="grid grid-cols-12 px-5 py-3.5">
                    <span className="col-span-5 sm:col-span-4 text-slate-500 font-semibold">
                      Internship Role
                    </span>
                    <span className="col-span-7 sm:col-span-8 font-bold text-[#181619]">
                      Intern - {domainName}
                    </span>
                  </div>
                  <div className="grid grid-cols-12 px-5 py-3.5 bg-[#faf8f2]/70">
                    <span className="col-span-5 sm:col-span-4 text-slate-500 font-semibold">
                      Commencement Date
                    </span>
                    <span className="col-span-7 sm:col-span-8 font-bold text-[#181619]">{dateStr}</span>
                  </div>
                  <div className="grid grid-cols-12 px-5 py-3.5">
                    <span className="col-span-5 sm:col-span-4 text-slate-500 font-semibold">
                      Completion Date
                    </span>
                    <span className="col-span-7 sm:col-span-8 font-bold text-[#181619]">
                      {endDateStr}
                    </span>
                  </div>
                  <div className="grid grid-cols-12 px-5 py-3.5 bg-[#faf8f2]/70">
                    <span className="col-span-5 sm:col-span-4 text-slate-500 font-semibold">
                      Work Mode
                    </span>
                    <span className="col-span-7 sm:col-span-8 font-bold text-[#f95c4b]">
                      Remote / Project-Based
                    </span>
                  </div>
                </div>

                {/* Two Short Closing Paragraphs */}
                <div className="space-y-4 text-sm sm:text-[15.5px] leading-relaxed text-slate-700 mb-8">
                  <p>
                    During this tenure, you will work on practical projects under industry mentorship.
                    Your progress will be reviewed periodically, and your performance will determine the
                    successful completion of the internship.
                  </p>
                  <p>
                    We look forward to a mutually beneficial learning journey. Please confirm your
                    acceptance by starting your onboarding tasks.
                  </p>
                </div>
              </div>

              <div>
                {/* Bottom Authentication Row: Founder & CEO | Official Seal | Co-Founder */}
                <div className="grid grid-cols-3 items-end gap-4 mb-6">
                  <div className="flex flex-col items-start text-left">
                    <img
                      src={sigFounder}
                      alt="Founder & CEO Signature"
                      className="h-11 sm:h-13 object-contain mb-1"
                    />
                    <div className="w-36 sm:w-40 border-t-2 border-[#f95c4b] mb-1.5" />
                    <p className="font-extrabold text-xs sm:text-sm text-[#181619] leading-tight">
                      {COMPANY.founder.name}
                    </p>
                    <p className="text-[10.5px] sm:text-xs font-bold text-[#f95c4b] leading-tight mt-0.5">
                      {COMPANY.founder.title}
                    </p>
                    <p className="text-[10.5px] sm:text-xs font-bold text-slate-700 leading-tight mt-0.5">Skyrovix</p>
                  </div>

                  <div className="flex flex-col items-center justify-end text-center">
                    <img
                      src={seal}
                      alt="Skyrovix Official Seal"
                      className="size-15 sm:size-18 object-contain"
                    />
                  </div>

                  <div className="flex flex-col items-end text-right">
                    <img
                      src={sigCofounder}
                      alt="Co-Founder Signature"
                      className="h-11 sm:h-13 object-contain mb-1"
                    />
                    <div className="w-36 sm:w-40 border-t-2 border-[#f95c4b] mb-1.5" />
                    <p className="font-extrabold text-xs sm:text-sm text-[#181619] leading-tight">
                      {COMPANY.cofounder.name}
                    </p>
                    <p className="text-[10.5px] sm:text-xs font-bold text-[#f95c4b] leading-tight mt-0.5">
                      {COMPANY.cofounder.title}
                    </p>
                    <p className="text-[10.5px] sm:text-xs font-bold text-slate-700 leading-tight mt-0.5">Skyrovix</p>
                  </div>
                </div>

                {/* Footer with MSME, Vinix, YR Nova Tech & MSME Logo 2 */}
                <div className="pt-4 border-t border-[#f95c4b]/25 flex flex-wrap sm:flex-nowrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 shrink-0">
                    <img
                      src={msme}
                      alt="MSME Logo"
                      className="h-9 sm:h-11 w-auto object-contain"
                      title="MSME Registered: UDYAM-TN-17-0076606"
                    />
                    <img
                      src={vinix}
                      alt="Vinix Logo"
                      className="h-8 sm:h-9 w-auto object-contain"
                    />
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
                    <img
                      src={yrTech}
                      alt="YR Nova Tech"
                      className="h-8 sm:h-9 w-auto object-contain"
                    />
                    <img
                      src={msmeLogo2}
                      alt="Ministry of MSME, Govt. of India"
                      className="h-10 sm:h-12 w-auto object-contain"
                      title="Ministry of MSME, Govt. of India"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Bottom Action Bar */}
        <div className="flex items-center justify-between px-5 py-3 bg-white dark:bg-slate-900 border-t border-border/60 shrink-0">
          <div className="text-xs text-muted-foreground hidden sm:flex items-center gap-1.5">
            <CheckCircle2 className="size-4 text-emerald-500" />
            <span>Official Skyrovix Offer Letter</span>
          </div>

          <div className="flex items-center gap-2 ml-auto w-full sm:w-auto justify-end">
            <Button
              size="sm"
              variant="outline"
              className="rounded-xl h-9 text-xs"
              onClick={() => onOpenChange(false)}
            >
              Close
            </Button>
            <Button
              size="sm"
              className="brand-gradient text-white rounded-xl h-9 text-xs font-bold gap-1.5 shadow-xs hover:shadow-md transition-all"
              onClick={handleDownload}
              disabled={downloading}
            >
              {downloading ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" /> Downloading...
                </>
              ) : (
                <>
                  <Download className="size-3.5" /> Download PDF
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
