import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DOMAINS, DURATIONS, durationConfig, generateInternId, getDomain, getAvailableDurations, isPremiumSupportedDomain } from "@/lib/constants";
import { validateCoupon } from "@/lib/coupons";
import { getPublicFeeSettings, submitApplicationServer, type PublicFeeSettings } from "@/lib/fee-service";
import { getStoredReferralAttribution } from "@/lib/earn-learn";
import { ManualUpiPaymentDialog } from "@/components/ManualUpiPaymentDialog";
import { PaymentSummaryDialog } from "@/components/payment/PaymentSummaryDialog";
import { supabase } from "@/lib/db-client";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import {
  ArrowRight,
  ShieldCheck,
  Clock,
  Users,
  Eye,
  EyeOff,
  Sparkles,
  CheckCircle2,
  Loader2,
  Upload,
  Lock,
  ChevronRight,
  Crown,
  Check,
  IndianRupee,
  Briefcase,
  LayoutGrid,
  Phone,
  User,
  Mail,
  GraduationCap,
  Calendar,
  MapPin,
  Building2,
  Star,
  Tag,
  Send,
  BookOpen,
  Award,
} from "lucide-react";
import { AuroraBackground } from "@/components/AuroraBackground";
import { FadeUp, SlideRight } from "@/components/motion";
import { motion } from "framer-motion";
import { transitions } from "@/lib/symboolic.com-motion.framer";
import { BreadcrumbJsonLd, WebPageJsonLd } from "@/components/JsonLd";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { INDIA_STATES, STATE_DISTRICTS } from "@/lib/india-locations";

export const Route = createFileRoute("/internship/")({
  head: () => ({
    meta: [
      { title: "Apply for Virtual Internship | Full Stack, AI, Python, Data Science & More | Skyrovix" },
      { name: "description", content: "Apply for a virtual internship at Skyrovix and gain hands-on experience through real-world projects. Choose from Full Stack, Data Science, AI/ML, UI/UX, Cyber Security, Python, Java, Cloud Computing and more. Get an instant offer letter, digital ID card, and QR-verified certificate. 100% online, work from home, summer internship 2026." },
      { name: "keywords", content: "apply internship online, internship application form, virtual internship India, full stack internship apply, AI ML internship apply, Python internship apply, data science internship apply, internship with offer letter, internship with certificate, project based internship online, work from home internship, summer internship 2026, internship for CSE students, internship for IT students, internship for engineering students, internship for final year students, MERN stack internship apply, Skyrovix internship registration" },
      { name: "robots", content: "index, follow" },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "Skyrovix" },
      { property: "og:title", content: "Apply for Virtual Internship — Skyrovix" },
      { property: "og:description", content: "Apply for a virtual internship in 25+ domains. Get an instant offer letter, digital ID card, complete tasks, earn a QR-verified certificate. Nominal certification fee." },
      { property: "og:url", content: "https://skyrovix.in/internship" },
      { property: "og:image", content: "https://skyrovix.in/og-default.png" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "Apply for Virtual Internship — Skyrovix" },
      { property: "og:image:type", content: "image/png" },
      { property: "og:locale", content: "en_IN" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: "@skyrovix" },
      { name: "twitter:title", content: "Apply for Virtual Internship — Skyrovix" },
      { name: "twitter:description", content: "Apply for a virtual internship in Full Stack, AI/ML, Data Science, UI/UX and more. Get instant offer letter and verified certificate." },
      { name: "twitter:image", content: "https://skyrovix.in/og-default.png" },
      { name: "twitter:image:alt", content: "Apply for Virtual Internship — Skyrovix" },
      { rel: "canonical", href: "https://skyrovix.in/internship" },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): { apply?: string } => ({
    apply: typeof search.apply === "string" ? search.apply : undefined,
  }),
  component: DomainsPage,
});

function DomainsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const search = Route.useSearch();
  const [applyDomain, setApplyDomain] = useState(search.apply ?? "");
  const [applyDuration, setApplyDuration] = useState(1);
  const [applying, setApplying] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [couponCode, setCouponCode] = useState("");
  const [couponApplied, setCouponApplied] = useState<{ code: string; discount: string } | null>(null);
  const [validatingCoupon, setValidatingCoupon] = useState(false);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [college, setCollege] = useState("");
  const [course, setCourse] = useState("");
  const [year, setYear] = useState("");

  // Location and Hear about us fields
  const [country, setCountry] = useState("India");
  const [state, setState] = useState("");
  const [district, setDistrict] = useState("");
  const [city, setCity] = useState("");
  const [pincode, setPincode] = useState("");
  const [hearAbout, setHearAbout] = useState("");
  const [referralName, setReferralName] = useState("");
  const [showGuestPassword, setShowGuestPassword] = useState(false);

  // Sync referral attribution on mount
  useEffect(() => {
    const attr = getStoredReferralAttribution();
    if (attr?.referralCode && !couponCode) {
      setCouponCode(attr.referralCode);
    }
  }, []);

  // Fetch profile if user is logged in
  const { data: profile } = useQuery({
    queryKey: ["user-profile-domains", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from("profiles").select("*").eq("id", user!.id).maybeSingle();
      return data ?? null;
    }
  });

  // Fetch existing applications
  const { data: myApps } = useQuery({
    queryKey: ["user-enrolled-apps", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from("applications").select("domain").eq("user_id", user!.id);
      return data ?? [];
    }
  });

  const enrolledSlugs = new Set(myApps?.map((a: any) => a.domain) ?? []);

  const YEAR_OPTIONS = [
    "1st Year",
    "2nd Year",
    "3rd Year",
    "4th Year / Final Year",
    "Graduate / Passed Out",
    "Postgraduate",
  ];

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name ?? "");
      setPhone(profile.phone ?? "");
      setCollege(profile.college ?? "");
      setCourse(profile.course ?? "");
      const rawYear = String(profile.year ?? "").trim();
      const yearMap: Record<string, string> = {
        "1": "1st Year",
        "1st": "1st Year",
        "2": "2nd Year",
        "2nd": "2nd Year",
        "3": "3rd Year",
        "3rd": "3rd Year",
        "4": "4th Year / Final Year",
        "4th": "4th Year / Final Year",
        "final": "4th Year / Final Year",
        "final year": "4th Year / Final Year",
      };
      setYear(yearMap[rawYear.toLowerCase()] || rawYear);
    }
  }, [profile]);

  const { data: feeSettings } = useQuery<PublicFeeSettings>({
    queryKey: ["public-fee-settings"],
    queryFn: () => getPublicFeeSettings(),
    staleTime: 5_000,
    refetchInterval: 10_000,
  });

  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [createdAppId, setCreatedAppId] = useState<string | null>(null);
  const [createdUserId, setCreatedUserId] = useState<string | null>(null);

  const [planType, setPlanType] = useState<"standard" | "premium">("standard");
  const [pendingPayment, setPendingPayment] = useState<{
    open: boolean;
    productType?: "application" | "premium_plan";
    applicationId: string;
    productService: string;
    amount: number;
    discountAmount: number;
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    couponCode?: string | null;
    userId?: string | null;
  } | null>(null);

  useEffect(() => {
    if (search.apply && DOMAINS.some((d) => d.slug === search.apply)) {
      setApplyDomain(search.apply);
    }
  }, [search.apply]);

  const availableDurations = getAvailableDurations(applyDomain);

  const isPremiumPlanGlobalEnabled = Boolean(
    feeSettings?.premiumPlan?.isEnabled ?? feeSettings?.premiumPlan?.enabled
  );

  const handleDurationChange = (val: number) => {
    setApplyDuration(val);
    if (isPremiumPlanGlobalEnabled && isPremiumSupportedDomain(applyDomain) && (val === 3 || val === 6)) {
      setPlanType("premium");
    } else {
      setPlanType("standard");
    }
  };

  const isPremiumEligible = isPremiumPlanGlobalEnabled && isPremiumSupportedDomain(applyDomain) && (applyDuration === 3 || applyDuration === 6);
  const isPremiumTrack = isPremiumEligible && planType === "premium";
  const standardFee = feeSettings?.applicationFee?.isEnabled && feeSettings.applicationFee.amount > 0 
    ? feeSettings.applicationFee.amount 
    : (feeSettings?.certificateFee?.amount ?? 100);
  const premiumFee = feeSettings?.premiumPlan?.amount ?? 200;
  const baseFee = isPremiumTrack ? premiumFee : standardFee;
  const dur = durationConfig(applyDuration, applyDomain, isPremiumTrack ? "premium" : "standard");

  let couponDiscount = 0;
  if (couponApplied) {
    const dType = (couponApplied as any).discountType;
    const dVal = Number((couponApplied as any).discountValue || 0);
    if (dType === "free" || (dType === "percentage" && dVal >= 100)) {
      couponDiscount = baseFee;
    } else if (dType === "percentage") {
      couponDiscount = Math.round((baseFee * dVal) / 100);
    } else {
      couponDiscount = Math.min(baseFee, dVal);
    }
  }

  const finalPayable = Math.max(0, baseFee - couponDiscount);

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    setValidatingCoupon(true);
    try {
      const result = await validateCoupon(couponCode.trim(), applyDomain || undefined, baseFee, user?.id);
      if (result.valid) {
        setCouponApplied({
          code: result.code!,
          discountType: result.discountType as any,
          discountValue: Number(result.discountValue || 0),
          discount: result.discountType === "percentage" ? `${result.discountValue}% OFF` : `₹${result.discountValue} OFF`,
        } as any);
        toast.success(`${result.label || "Code"} applied! Save ₹${result.discountAmount} (${result.discountType === "percentage" ? `${result.discountValue}%` : `₹${result.discountValue}`})`);
      } else {
        setCouponApplied(null);
        toast.error(result.error || "Invalid coupon or referral code");
      }
    } catch {
      toast.error("Failed to validate coupon");
      setCouponApplied(null);
    } finally {
      setValidatingCoupon(false);
    }
  };

  const handleRemoveCoupon = () => {
    setCouponCode("");
    setCouponApplied(null);
  };

  const submitApplication = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!applyDomain) return toast.error("Please select a domain");
    
    // Front-end Validation for Profile Photo, Academic, Location, and Hear About fields
    if (!photoFile && !profile?.photo_url) {
      return toast.error("Profile Photo is required for your Digital ID Card");
    }
    if (!year.trim()) return toast.error("Please select your Year of Study");
    if (!state) return toast.error("State / Union Territory is required");
    if (!district) return toast.error("District is required");
    if (!city.trim()) return toast.error("City / Town is required");
    if (!/^\d{6}$/.test(pincode)) {
      return toast.error("PIN Code must be exactly 6 digits");
    }
    if (!hearAbout) return toast.error("Please select how you heard about us");
    if ((hearAbout === "Friend / Classmate" || hearAbout === "Existing Skyrovix Intern") && !referralName.trim()) {
      return toast.error("Referral Name is required for selected referral source");
    }
    const effectivePlan =
      isPremiumPlanGlobalEnabled &&
      isPremiumSupportedDomain(applyDomain) &&
      (applyDuration === 3 || applyDuration === 6)
        ? "premium"
        : "standard";

    const fd = new FormData(e.currentTarget);
    setApplying(true);
    try {
      let currentUser = user;
      if (!currentUser) {
        const email = String(fd.get("email"));
        const password = String(fd.get("password"));
        const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: String(fd.get("full_name")) } },
        });
        if (signUpError) {
          if (signUpError.message.toLowerCase().includes("already registered") || 
              signUpError.message.toLowerCase().includes("already exists") ||
              signUpError.message.toLowerCase().includes("user_already_exists")) {
            // Try to sign in instead
            const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
              email,
              password,
            });
            if (signInError) {
              throw new Error("This email is already registered. Please check your password or use a different email.");
            }
            currentUser = signInData.user;
          } else {
            throw signUpError;
          }
        } else {
          currentUser = signUpData.user;
        }
        if (!currentUser) throw new Error("Account creation failed");
      }

      let photo_url: string | null = profile?.photo_url ?? null;
      if (photoFile && currentUser) {
        const ext = (photoFile.name.split(".").pop() || "png").replace(/[^a-zA-Z0-9]/g, "") || "png";
        const path = `${currentUser.id}/${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage.from("profile-photos").upload(path, photoFile, { upsert: true });
        if (upErr) {
          throw new Error(`Failed to upload Profile Photo: ${upErr.message}`);
        }
        const { data: signed } = await supabase.storage.from("profile-photos").createSignedUrl(path, 60 * 60 * 24 * 365);
        photo_url = signed?.signedUrl ?? photo_url;
      }

      const intern_id = generateInternId();
      const dur = durationConfig(applyDuration, applyDomain, effectivePlan);
      const studentFullName = String(fd.get("full_name"));
      const studentPhone = String(fd.get("phone"));
      const studentCollege = String(fd.get("college"));
      const studentCourse = String(fd.get("course"));
      const studentYear = String(fd.get("year"));

      const attr = getStoredReferralAttribution();
      const appResult = await submitApplicationServer({
        data: {
          userId: currentUser.id,
          domain: applyDomain,
          duration: applyDuration,
          totalTasks: dur?.tasks ?? 5,
          internId: intern_id,
          fullName: studentFullName,
          email: currentUser.email ?? "",
          phone: studentPhone,
          college: studentCollege,
          course: studentCourse,
          year: studentYear,
          photoUrl: photo_url,
          couponCode: couponApplied?.code ?? null,
          referralCode: attr?.referralCode ?? null,
          campaignSlug: attr?.campaignSlug ?? null,
          sourcePlatform: attr?.sourcePlatform ?? null,
          attributionToken: attr?.attributionToken ?? null,
          landingUrl: attr?.landingUrl ?? null,
          country,
          state,
          district,
          city,
          pincode,
          hearAbout,
          referralName: (hearAbout === "Friend / Classmate" || hearAbout === "Existing Skyrovix Intern") ? referralName : null,
          planType: effectivePlan,
        },
      });

      if (!appResult.success) {
        throw new Error("Application creation failed on server.");
      }

      const appId = appResult.application.id;
      const requiresAppFee = appResult.requiresAppFee;

      if (appResult.isOfferEligible) {
        toast.success("🎉 You qualified for the Certificate Free Offer! Your certificate is ₹0 upon task completion.");
      }

      // Note: Upfront payment is not required. Completion fee is paid only after task completion & admin approval.
      const assignedInternId = appResult.application?.intern_id || intern_id;

      const studentEmail = (currentUser.email || "").trim();
      const domainObj = getDomain(applyDomain);
      const domainName = domainObj?.name ?? applyDomain;

      if (studentEmail) {
        toast.loading(`Sending your Offer Letter to ${studentEmail}...`, { id: "offer-letter-delivery" });
        try {
          const { sendOfferLetterEmail } = await import("@/lib/email-helpers");
          const result = await sendOfferLetterEmail({
            to: studentEmail,
            studentName: studentFullName,
            studentId: currentUser.id,
            internId: assignedInternId,
            domainName,
            duration: applyDuration,
          });
          if (result.success) {
            await (supabase.from("applications") as any).update({
              email_status: "sent",
              email_sent_at: new Date().toISOString(),
              email_error: null,
              offer_issued_at: new Date().toISOString(),
            }).eq("intern_id", assignedInternId);
            toast.success("Application submitted successfully! Your Offer Letter has been sent to your registered email address.", { id: "offer-letter-delivery", duration: 8000 });
          } else {
            console.warn("[Email] Delivery warning:", result.error);
            await (supabase.from("applications") as any).update({
              email_status: "failed",
              email_error: result.error || "Email delivery failed",
            }).eq("intern_id", assignedInternId);
            toast.success("Application submitted successfully! You can view and download your Offer Letter from your Dashboard.", { id: "offer-letter-delivery", duration: 8000 });
          }
        } catch (e: any) {
          console.warn("[Email] Failed to send offer letter:", e);
          await (supabase.from("applications") as any).update({
            email_status: "failed",
            email_error: e?.message || "Email delivery failed",
          }).eq("intern_id", intern_id);
          toast.success("Application submitted successfully! You can view and download your Offer Letter from your Dashboard.", { id: "offer-letter-delivery", duration: 8000 });
        }
      } else {
        toast.success("Application submitted successfully! Your Offer Letter has been sent to your registered email address.", { duration: 8000 });
      }

      if (effectivePlan === "premium" && finalPayable > 0) {
        setPendingPayment({
          open: true,
          productType: "premium_plan",
          applicationId: appId,
          productService: `Skyrovix Full Stack Premium Internship Plan (${applyDuration} Months)`,
          amount: premiumFee,
          discountAmount: couponDiscount,
          customerName: studentFullName,
          customerEmail: studentEmail,
          customerPhone: studentPhone,
          couponCode: couponApplied?.code ?? null,
          userId: currentUser.id,
        });
        return;
      }

      navigate({ to: "/dashboard", search: { tab: "overview" } as any });

    } catch (err) {
      const msg = (err as any)?.message || (err as any)?.error_description || "Something went wrong.";
      toast.error(msg);
    } finally {
      setApplying(false);
    }
  };

  const selectedDomainObj = DOMAINS.find(d => d.slug === applyDomain);

  return (
    <div className="w-full">
      <BreadcrumbJsonLd
        items={[
          { name: "Home", url: "https://skyrovix.in/" },
          { name: "Apply for Internship", url: "https://skyrovix.in/internship" },
        ]}
      />
      <WebPageJsonLd
        title="Apply for Virtual Internship — Select Domain & Start Today | Skyrovix"
        description="Apply for a virtual internship at Skyrovix. Select your domain and duration, fill the form, and get an instant offer letter."
        url="https://skyrovix.in/internship"
      />
      <Navbar />
      <AuroraBackground className="overflow-x-clip overflow-y-visible">
        <div className="mx-auto max-w-7xl px-3.5 sm:px-6 lg:px-8 pt-20 sm:pt-24 lg:pt-28 pb-14 sm:pb-20 w-full max-w-full min-w-0">
          <div className="grid lg:grid-cols-12 gap-6 lg:gap-8 w-full max-w-full min-w-0 items-start">

            {/* Left Column: Platform info & Live preview (Hidden on mobile, stays sticky on desktop scroll) */}
            <div className="hidden lg:block lg:col-span-4 w-full max-w-full min-w-0 lg:sticky lg:top-24">
              <div className="space-y-5">
                <div className="w-full min-w-0">
                  <Badge variant="outline" className="mb-3 border-[#f95c4b]/20 bg-[#f95c4b]/10 text-[#f95c4b] dark:text-[#ee9590] px-3 py-1 font-semibold shadow-sm backdrop-blur text-xs">
                    <ShieldCheck className="mr-1.5 size-3.5 shrink-0" /> MSME Registered Platform
                  </Badge>
                  <h1 className="font-display text-3xl xl:text-4xl font-extrabold tracking-tight text-[#181619] dark:text-white leading-[1.15] break-words">
                    Start Your <span className="brand-text">Virtual Internship</span>
                  </h1>
                  <p className="mt-2.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-medium break-words">
                    Task-based remote internships built for real portfolio skills. Receive instant offer letters, digital ID cards, and QR-verified certificates.
                  </p>
                </div>

                {/* Dynamic preview card */}
                {selectedDomainObj ? (
                  <div className={`rounded-3xl bg-gradient-to-br ${selectedDomainObj.color ?? "from-[#f95c4b] to-[#ee9590]"} p-5 text-white shadow-xl space-y-3.5 w-full max-w-full min-w-0 overflow-hidden`}>
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="grid size-12 place-items-center rounded-2xl bg-white/20 text-white text-2xl shadow-inner font-black shrink-0">
                        {selectedDomainObj.icon ?? "🎓"}
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-bold text-base leading-snug break-words">{selectedDomainObj.name}</h4>
                        <p className="text-[10px] text-white/80 uppercase font-bold tracking-widest truncate">Selected Domain Stream</p>
                      </div>
                    </div>
                    <p className="text-xs text-white/90 leading-relaxed break-words">
                      {selectedDomainObj.description || "Learn industry-grade tools and complete real-world tasks in this internship domain."}
                    </p>
                    <div className="pt-3 border-t border-white/15 grid grid-cols-2 gap-2 text-center text-xs">
                      <div className="bg-white/15 rounded-2xl p-2 min-w-0">
                        <span className="text-[9px] text-white/80 block uppercase font-bold tracking-widest truncate">Curriculum</span>
                        <span className="font-extrabold text-xs mt-0.5 block truncate">{dur?.tasks ?? 5} Projects</span>
                      </div>
                      <div className="bg-white/15 rounded-2xl p-2 min-w-0">
                        <span className="text-[9px] text-white/80 block uppercase font-bold tracking-widest truncate">Credential</span>
                        <span className="font-extrabold text-xs mt-0.5 block truncate">QR Verified</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-3xl border border-slate-200 dark:border-border/40 p-6 flex flex-col items-center justify-center text-center bg-white/75 dark:bg-slate-900/20 shadow-sm backdrop-blur-sm min-h-[170px] w-full max-w-full min-w-0">
                    <Sparkles className="size-8 text-[#f95c4b] mb-2.5 shrink-0" />
                    <h4 className="font-bold text-sm text-[#181619] dark:text-white">Select an Internship Domain</h4>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 max-w-xs leading-relaxed font-medium break-words">
                      Pick your specialization stream on the right to preview project count and credentials.
                    </p>
                  </div>
                )}

                {/* Core Features */}
                <div className="space-y-2.5 pt-1 w-full max-w-full min-w-0 rounded-2xl border border-slate-200/70 dark:border-white/10 bg-white/70 dark:bg-white/5 p-4 backdrop-blur-sm">
                  <h4 className="font-bold text-[11px] uppercase text-[#181619] dark:text-slate-300 tracking-wider">Internship Inclusions</h4>
                  <div className="grid gap-2 text-xs w-full max-w-full min-w-0">
                    <div className="flex items-start gap-2 min-w-0">
                      <CheckCircle2 className="size-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span className="text-slate-600 dark:text-slate-300 leading-snug"><strong className="text-slate-900 dark:text-white font-semibold">Offer Letter:</strong> Sent to your email immediately after submission.</span>
                    </div>
                    <div className="flex items-start gap-2 min-w-0">
                      <CheckCircle2 className="size-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span className="text-slate-600 dark:text-slate-300 leading-snug"><strong className="text-slate-900 dark:text-white font-semibold">Student ID Card:</strong> Instant digital ID inside your dashboard.</span>
                    </div>
                    <div className="flex items-start gap-2 min-w-0">
                      <CheckCircle2 className="size-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span className="text-slate-600 dark:text-slate-300 leading-snug"><strong className="text-slate-900 dark:text-white font-semibold">Verified Certificate &amp; LOR:</strong> QR-verified portal credentials.</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Clean Compact Selection Form */}
            <SlideRight delay={0.08} className="lg:col-span-8 w-full max-w-full min-w-0 mx-auto max-w-3xl lg:max-w-none">
              <form
                onSubmit={submitApplication}
                className="relative rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white/95 dark:bg-[#201d22]/95 shadow-xl backdrop-blur-xl overflow-hidden w-full max-w-full min-w-0"
              >
                {/* Skyrovix Brand Top Bar */}
                <div className="h-1.5 w-full bg-gradient-to-r from-[#f95c4b] via-[#ee9590] to-[#f95c4b]" />

                <div className="p-4 sm:p-7 md:p-8 space-y-6 w-full min-w-0">
                  {/* Form Header */}
                  <div className="flex items-start gap-3.5 sm:gap-4 pb-5 border-b border-slate-100 dark:border-white/10">
                    <div className="grid size-11 sm:size-12 shrink-0 place-items-center rounded-2xl bg-[#f95c4b]/10 border border-[#f95c4b]/20 text-[#f95c4b]">
                      <Briefcase className="size-5 sm:size-6" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#181619] dark:text-white tracking-tight leading-tight">
                        Virtual Internship Application
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                        Fill the form below to apply for our virtual internship program.
                      </p>
                    </div>
                  </div>

                  {/* Row 1: Domain & Phone */}
                  <div className="grid gap-4 sm:grid-cols-2 w-full min-w-0">
                    <div className="space-y-1.5 min-w-0 w-full">
                      <Label className="text-xs font-bold text-foreground">
                        Select Internship Domain <span className="text-[#f95c4b]">*</span>
                      </Label>
                      <Select
                        value={applyDomain}
                        onValueChange={(val) => {
                          setApplyDomain(val);
                          if (isPremiumPlanGlobalEnabled && isPremiumSupportedDomain(val) && (applyDuration === 3 || applyDuration === 6)) {
                            setPlanType("premium");
                          } else {
                            setPlanType("standard");
                          }
                        }}
                        required
                      >
                        <SelectTrigger className="w-full min-w-0 max-w-full overflow-hidden rounded-xl h-11 bg-background/60 border-border/70 focus:ring-[#f95c4b]/30 focus:border-[#f95c4b]">
                          <div className="flex items-center gap-2 min-w-0 flex-1 overflow-hidden text-left [&_span]:truncate [&_span]:block">
                            <LayoutGrid className="size-4 text-[#f95c4b] shrink-0" />
                            <SelectValue placeholder="Choose a domain" />
                          </div>
                        </SelectTrigger>
                        <SelectContent>
                          {DOMAINS.map((d) => (
                            <SelectItem key={d.slug} value={d.slug}>
                              {d.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold text-foreground">
                        Phone / WhatsApp Number <span className="text-[#f95c4b]">*</span>
                      </Label>
                      <div className="relative">
                        <Phone className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                        <Input
                          name="phone"
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          required
                          placeholder="Enter your phone number"
                          className="h-11 pl-10 rounded-xl bg-background/60 border-border/70 focus-visible:ring-[#f95c4b]/30 focus-visible:border-[#f95c4b]"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Section: Personal Details */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 pb-1.5 border-b border-slate-100 dark:border-white/10">
                      <User className="size-4 text-[#f95c4b] shrink-0" />
                      <h3 className="text-xs sm:text-sm font-extrabold text-[#181619] dark:text-white tracking-wide">
                        Personal Details
                      </h3>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold text-foreground">
                          Full Name <span className="text-[#f95c4b]">*</span>
                        </Label>
                        <div className="relative">
                          <User className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                          <Input
                            name="full_name"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            required
                            placeholder="Enter your full name"
                            className="h-11 pl-10 rounded-xl bg-background/60 border-border/70 focus-visible:ring-[#f95c4b]/30 focus-visible:border-[#f95c4b]"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold text-foreground">
                          Email Address <span className="text-[#f95c4b]">*</span>
                        </Label>
                        <div className="relative">
                          <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                          {user ? (
                            <Input
                              type="email"
                              value={user.email ?? ""}
                              readOnly
                              className="h-11 pl-10 rounded-xl bg-muted/40 border-border/60 text-muted-foreground cursor-not-allowed"
                            />
                          ) : (
                            <Input
                              name="email"
                              type="email"
                              required
                              placeholder="Enter your email address"
                              className="h-11 pl-10 rounded-xl bg-background/60 border-border/70 focus-visible:ring-[#f95c4b]/30 focus-visible:border-[#f95c4b]"
                            />
                          )}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold text-foreground">
                          College / Institution <span className="text-[#f95c4b]">*</span>
                        </Label>
                        <div className="relative">
                          <GraduationCap className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                          <Input
                            name="college"
                            value={college}
                            onChange={(e) => setCollege(e.target.value)}
                            required
                            placeholder="Enter your college name"
                            className="h-11 pl-10 rounded-xl bg-background/60 border-border/70 focus-visible:ring-[#f95c4b]/30 focus-visible:border-[#f95c4b]"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5 min-w-0 w-full">
                        <Label className="text-xs font-bold text-foreground">
                          Year of Study <span className="text-[#f95c4b]">*</span>
                        </Label>
                        <input type="hidden" name="year" value={year} />
                        <Select value={year} onValueChange={setYear} required>
                          <SelectTrigger className="w-full min-w-0 max-w-full overflow-hidden rounded-xl h-11 bg-background/60 border-border/70 focus:ring-[#f95c4b]/30 focus:border-[#f95c4b]">
                            <div className="flex items-center gap-2 min-w-0 flex-1 overflow-hidden text-left [&_span]:truncate [&_span]:block">
                              <Calendar className="size-4 text-slate-400 shrink-0" />
                              <SelectValue placeholder="Select Year" />
                            </div>
                          </SelectTrigger>
                          <SelectContent>
                            {YEAR_OPTIONS.map((opt) => (
                              <SelectItem key={opt} value={opt}>
                                {opt}
                              </SelectItem>
                            ))}
                            {year && !YEAR_OPTIONS.includes(year) && (
                              <SelectItem value={year}>{year}</SelectItem>
                            )}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold text-foreground">
                          Course / Branch <span className="text-[#f95c4b]">*</span>
                        </Label>
                        <div className="relative">
                          <BookOpen className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                          <Input
                            name="course"
                            value={course}
                            onChange={(e) => setCourse(e.target.value)}
                            required
                            placeholder="e.g. B.Tech CSE / BCA / MCA"
                            className="h-11 pl-10 rounded-xl bg-background/60 border-border/70 focus-visible:ring-[#f95c4b]/30 focus-visible:border-[#f95c4b]"
                          />
                        </div>
                      </div>

                      {!user ? (
                        <div className="space-y-1.5">
                          <Label className="text-xs font-bold text-foreground">
                            Account Password <span className="text-[#f95c4b]">*</span>
                          </Label>
                          <div className="relative">
                            <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                            <Input
                              name="password"
                              type={showGuestPassword ? "text" : "password"}
                              required
                              placeholder="Choose password (min 6 chars)"
                              className="h-11 pl-10 pr-10 rounded-xl bg-background/60 border-border/70 focus-visible:ring-[#f95c4b]/30 focus-visible:border-[#f95c4b]"
                            />
                            <button
                              type="button"
                              aria-label={showGuestPassword ? "Hide password" : "Show password"}
                              onClick={() => setShowGuestPassword(!showGuestPassword)}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors p-0.5"
                            >
                              {showGuestPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-1.5">
                          <Label className="text-xs font-bold text-foreground">
                            Profile Photo <span className="text-[#f95c4b]">*</span>
                          </Label>
                          <Input
                            type="file"
                            accept="image/*"
                            required={!profile?.photo_url}
                            onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)}
                            className="h-11 file:text-xs rounded-xl bg-background/60 border-border/70 file:mr-3 file:py-1 file:px-3 file:rounded-lg file:border-0 file:bg-[#181619] file:text-white hover:file:bg-[#f95c4b] file:cursor-pointer"
                          />
                          {profile?.photo_url && !photoFile && (
                            <p className="text-[11px] text-emerald-600 font-medium">
                              Existing profile photo on file (or upload a new one).
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    {!user && (
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold text-foreground">
                          Profile Photo <span className="text-[#f95c4b]">*</span>{" "}
                          <span className="font-normal text-muted-foreground">(Required for Digital ID Card)</span>
                        </Label>
                        <Input
                          type="file"
                          accept="image/*"
                          required
                          onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)}
                          className="h-11 file:text-xs rounded-xl bg-background/60 border-border/70 file:mr-3 file:py-1 file:px-3 file:rounded-lg file:border-0 file:bg-[#181619] file:text-white hover:file:bg-[#f95c4b] file:cursor-pointer"
                        />
                      </div>
                    )}
                  </div>

                  {/* Section: Location Details */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 pb-1.5 border-b border-slate-100 dark:border-white/10">
                      <MapPin className="size-4 text-[#f95c4b] shrink-0" />
                      <h3 className="text-xs sm:text-sm font-extrabold text-[#181619] dark:text-white tracking-wide">
                        Location Details
                      </h3>
                    </div>

                    <div className="grid gap-3.5 sm:grid-cols-3">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold text-foreground">
                          Country <span className="text-[#f95c4b]">*</span>
                        </Label>
                        <Select value={country} onValueChange={setCountry} required>
                          <SelectTrigger className="rounded-xl h-11 bg-background/60 border-border/70 focus:ring-[#f95c4b]/30 focus:border-[#f95c4b]">
                            <SelectValue placeholder="Select Country" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="India">🇮🇳 India</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold text-foreground">
                          State / Union Territory <span className="text-[#f95c4b]">*</span>
                        </Label>
                        <SearchableSelect
                          options={INDIA_STATES}
                          value={state}
                          onChange={(val) => {
                            setState(val);
                            setDistrict("");
                          }}
                          placeholder="Select State / UT"
                          searchPlaceholder="Search State..."
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold text-foreground">
                          Pincode <span className="text-[#f95c4b]">*</span>
                        </Label>
                        <div className="relative">
                          <MapPin className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                          <Input
                            name="pincode"
                            type="number"
                            value={pincode}
                            onChange={(e) => setPincode(e.target.value)}
                            required
                            placeholder="Enter Pincode"
                            className="h-11 pl-10 rounded-xl bg-background/60 border-border/70 focus-visible:ring-[#f95c4b]/30 focus-visible:border-[#f95c4b]"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid gap-3.5 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold text-foreground">
                          District <span className="text-[#f95c4b]">*</span>
                        </Label>
                        <SearchableSelect
                          options={state ? STATE_DISTRICTS[state] || [] : []}
                          value={district}
                          onChange={setDistrict}
                          placeholder="Select District"
                          searchPlaceholder="Search District..."
                          disabled={!state}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold text-foreground">
                          City / Town <span className="text-[#f95c4b]">*</span>
                        </Label>
                        <div className="relative">
                          <Building2 className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                          <Input
                            name="city"
                            value={city}
                            onChange={(e) => setCity(e.target.value)}
                            required
                            placeholder="Enter your City / Town"
                            className="h-11 pl-10 rounded-xl bg-background/60 border-border/70 focus-visible:ring-[#f95c4b]/30 focus-visible:border-[#f95c4b]"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Discovery Source */}
                  <div className="space-y-3">
                    <div className={`grid gap-3.5 ${(hearAbout === "Friend / Classmate" || hearAbout === "Existing Skyrovix Intern") ? "sm:grid-cols-2" : "sm:grid-cols-2"}`}>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                          <Users className="size-3.5 text-[#f95c4b]" />
                          How did you hear about Skyrovix? <span className="text-[#f95c4b]">*</span>
                        </Label>
                        <SearchableSelect
                          options={[
                            "Google Search",
                            "Instagram",
                            "LinkedIn",
                            "YouTube",
                            "Facebook",
                            "WhatsApp",
                            "Telegram",
                            "Friend / Classmate",
                            "Existing Skyrovix Intern",
                            "Other",
                          ]}
                          value={hearAbout}
                          onChange={setHearAbout}
                          placeholder="Select Source"
                          searchPlaceholder="Search options..."
                        />
                      </div>

                      {(hearAbout === "Friend / Classmate" || hearAbout === "Existing Skyrovix Intern") && (
                        <div className="space-y-1.5">
                          <Label className="text-xs font-bold text-foreground">
                            Referral Name <span className="text-[#f95c4b]">*</span>
                          </Label>
                          <Input
                            name="referral_name"
                            value={referralName}
                            onChange={(e) => setReferralName(e.target.value)}
                            required
                            placeholder="Enter friend/intern's full name"
                            className="h-11 rounded-xl bg-background/60 border-border/70 focus-visible:ring-[#f95c4b]/30 focus-visible:border-[#f95c4b]"
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Section: Internship Plan & Duration (Dropdown Selects) */}
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 pb-1.5 border-b border-slate-100 dark:border-white/10">
                      <Star className="size-4 text-[#f95c4b] fill-[#f95c4b]/20 shrink-0" />
                      <h3 className="text-xs sm:text-sm font-extrabold text-[#181619] dark:text-white tracking-wide">
                        Internship Plan &amp; Duration <span className="text-[#f95c4b]">*</span>
                      </h3>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2 w-full min-w-0">
                      {/* Internship Plan Select */}
                      <div className="space-y-1.5 min-w-0 w-full">
                        <Label className="text-xs font-bold text-foreground">
                          Internship Plan <span className="text-[#f95c4b]">*</span>
                        </Label>
                        <Select
                          value={isPremiumTrack ? "premium" : "standard"}
                          onValueChange={(val) => {
                            if (val === "premium") {
                              setPlanType("premium");
                              if (applyDuration < 3) {
                                setApplyDuration(3);
                              }
                            } else {
                              setPlanType("standard");
                              if (isPremiumPlanGlobalEnabled && isPremiumSupportedDomain(applyDomain) && applyDuration >= 3) {
                                setApplyDuration(1);
                              }
                            }
                          }}
                          required
                        >
                          <SelectTrigger className="w-full min-w-0 max-w-full overflow-hidden rounded-xl h-11 bg-background/60 border-border/70 focus:ring-[#f95c4b]/30 focus:border-[#f95c4b]">
                            <div className="flex items-center gap-2 min-w-0 flex-1 overflow-hidden text-left [&_span]:truncate [&_span]:block">
                              {isPremiumTrack ? (
                                <Crown className="size-4 text-amber-500 shrink-0" />
                              ) : (
                                <Sparkles className="size-4 text-[#f95c4b] shrink-0" />
                              )}
                              <SelectValue placeholder="Select Internship Plan" />
                            </div>
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="standard">
                              {isPremiumPlanGlobalEnabled && isPremiumSupportedDomain(applyDomain)
                                ? `Standard Plan (1–2M · ₹${standardFee})`
                                : `Standard Plan (1–6M · ₹${standardFee})`}
                            </SelectItem>
                            {isPremiumPlanGlobalEnabled && isPremiumSupportedDomain(applyDomain) && (
                              <SelectItem value="premium">
                                Premium Plan (3–6M · 15/20 Tasks · ₹{premiumFee})
                              </SelectItem>
                            )}
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Internship Duration Select */}
                      <div className="space-y-1.5 min-w-0 w-full">
                        <Label className="text-xs font-bold text-foreground">
                          Internship Duration <span className="text-[#f95c4b]">*</span>
                        </Label>
                        <Select
                          value={String(applyDuration)}
                          onValueChange={(val) => handleDurationChange(Number(val))}
                          required
                        >
                          <SelectTrigger className="w-full min-w-0 max-w-full overflow-hidden rounded-xl h-11 bg-background/60 border-border/70 focus:ring-[#f95c4b]/30 focus:border-[#f95c4b]">
                            <div className="flex items-center gap-2 min-w-0 flex-1 overflow-hidden text-left [&_span]:truncate [&_span]:block">
                              <Clock className="size-4 text-[#f95c4b] shrink-0" />
                              <SelectValue placeholder="Select Duration" />
                            </div>
                          </SelectTrigger>
                          <SelectContent>
                            {availableDurations.map((d) => {
                              const supportsPremium = isPremiumPlanGlobalEnabled && isPremiumSupportedDomain(applyDomain);
                              const isDurPremium = supportsPremium && (d.value === 3 || d.value === 6);
                              const count = durationConfig(d.value, applyDomain, isDurPremium ? "premium" : "standard").tasks;
                              return (
                                <SelectItem key={d.value} value={String(d.value)}>
                                  {d.label} — {count} Tasks
                                  {supportsPremium ? (isDurPremium ? " (Premium + LOR)" : " (Standard)") : ""}
                                </SelectItem>
                              );
                            })}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    {/* Compact selected plan summary strip */}
                    <div className={`rounded-xl border px-3.5 py-2.5 text-[11px] flex flex-wrap items-center justify-between gap-2 ${
                      isPremiumTrack
                        ? "border-amber-500/35 bg-amber-50/50 dark:bg-amber-950/20 text-foreground"
                        : "border-[#f95c4b]/25 bg-[#f95c4b]/[0.04] dark:bg-[#f95c4b]/10 text-foreground"
                    }`}>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span className="inline-flex items-center gap-1 font-semibold">
                          <Check className={`size-3.5 shrink-0 ${isPremiumTrack ? "text-amber-600" : "text-emerald-600"}`} />
                          {dur.tasks} {isPremiumTrack ? "Live Deployed Projects" : "Structured Projects"}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Check className={`size-3.5 shrink-0 ${isPremiumTrack ? "text-amber-600" : "text-emerald-600"}`} />
                          Offer Letter &amp; ID Card
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Check className={`size-3.5 shrink-0 ${isPremiumTrack ? "text-amber-600" : "text-emerald-600"}`} />
                          {isPremiumTrack ? "QR Certificate + Official LOR" : "QR-Verified Certificate"}
                        </span>
                      </div>
                      <span className={`shrink-0 rounded-md px-2 py-0.5 text-[10.5px] font-bold text-white ${isPremiumTrack ? "bg-amber-500" : "bg-emerald-500"}`}>
                        {isPremiumTrack ? `Premium · ₹${premiumFee}` : `Standard · ₹${standardFee}`}
                      </span>
                    </div>
                  </div>

                  {/* Promo Coupon / Referral Code (Optional) */}
                  <div className="space-y-2">
                    <Label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                      <Tag className="size-3.5 text-[#f95c4b]" />
                      Promo Coupon or Referral Code (Optional)
                    </Label>
                    <div className="flex gap-2.5 w-full min-w-0">
                      <Input
                        placeholder="Enter promo coupon or referral code (e.g. SKY2026...)"
                        value={couponCode}
                        onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                        disabled={!!couponApplied}
                        className="rounded-xl h-11 bg-background/60 border-border/70 focus-visible:ring-[#f95c4b]/30 focus-visible:border-[#f95c4b] min-w-0 flex-1 font-mono text-xs sm:text-sm uppercase"
                      />
                      {couponApplied ? (
                        <Button
                          type="button"
                          variant="outline"
                          className="rounded-xl h-11 px-4 text-red-500 border-red-200 hover:bg-red-50 shrink-0 text-xs sm:text-sm font-bold"
                          onClick={handleRemoveCoupon}
                        >
                          Remove
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          variant="outline"
                          className="rounded-xl h-11 px-5 shrink-0 text-xs sm:text-sm font-bold border-[#f95c4b]/40 text-[#f95c4b] hover:bg-[#f95c4b] hover:text-white transition"
                          onClick={handleApplyCoupon}
                          disabled={validatingCoupon || !couponCode.trim()}
                        >
                          {validatingCoupon ? <Loader2 className="size-4 animate-spin" /> : "Apply"}
                        </Button>
                      )}
                    </div>
                    {couponApplied && (
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs space-y-1">
                        <div className="flex items-center justify-between text-emerald-800 font-semibold">
                          <span>Original Fee</span>
                          <span>₹{baseFee}</span>
                        </div>
                        <div className="flex items-center justify-between text-emerald-700 font-bold">
                          <span>Discount ({couponApplied.code} · {couponApplied.discount})</span>
                          <span>-₹{couponDiscount}</span>
                        </div>
                        <div className="flex items-center justify-between border-t border-emerald-200 pt-1 text-emerald-950 font-black">
                          <span>Final Price (Post-Task Completion)</span>
                          <span>₹{finalPayable}</span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Submit Application CTA */}
                  <div className="pt-1 space-y-2.5">
                    <motion.div
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.99 }}
                      transition={transitions.fast}
                      className="w-full"
                    >
                      <Button
                        type="submit"
                        className="w-full brand-gradient text-white border-0 rounded-xl h-12 px-4 text-sm font-extrabold shadow-lg shadow-[#f95c4b]/25 hover:shadow-xl hover:shadow-[#f95c4b]/35 transition-all cursor-pointer flex items-center justify-center gap-2"
                        disabled={applying}
                      >
                        {applying ? (
                          <>
                            <Loader2 className="size-4 animate-spin shrink-0" />
                            <span>Submitting &amp; Sending Offer Letter...</span>
                          </>
                        ) : (
                          <>
                            <Send className="size-4 shrink-0" />
                            <span>Submit Application</span>
                          </>
                        )}
                      </Button>
                    </motion.div>
                    <p className="text-[11px] text-center text-muted-foreground flex items-center justify-center gap-1.5 leading-relaxed">
                      <ShieldCheck className="size-3.5 text-[#f95c4b] shrink-0" />
                      <span>
                        Your information is safe with us. Post-completion certificate fee (₹{finalPayable}) unlocks only after all tasks are approved.
                      </span>
                    </p>
                  </div>
                </div>
              </form>
            </SlideRight>

          </div>
        </div>
      </AuroraBackground>

      {/* Cashfree Payment Summary Dialog */}
      {pendingPayment && (
        <PaymentSummaryDialog
          open={pendingPayment.open}
          onOpenChange={(o) => {
            setPendingPayment((p) => (p ? { ...p, open: o } : null));
            if (!o) navigate({ to: "/dashboard", search: { tab: "overview" } as any });
          }}
          productType={pendingPayment.productType || "premium_plan"}
          productService={pendingPayment.productService}
          amount={pendingPayment.amount}
          discountAmount={pendingPayment.discountAmount}
          applicationId={pendingPayment.applicationId}
          userId={pendingPayment.userId || user?.id}
          couponCode={pendingPayment.couponCode}
          customerName={pendingPayment.customerName}
          customerEmail={pendingPayment.customerEmail}
          customerPhone={pendingPayment.customerPhone}
          onSuccess={() => {
            toast.success("Payment verified! Welcome to Skyrovix Virtual Internship.");
            navigate({ to: "/dashboard", search: { tab: "overview" } as any });
          }}
        />
      )}

      {paymentDialogOpen && createdAppId && createdUserId && feeSettings && (
        <ManualUpiPaymentDialog
          open={paymentDialogOpen}
          onOpenChange={(o) => {
            setPaymentDialogOpen(o);
            if (!o) navigate({ to: "/dashboard", search: { tab: "overview" } as any });
          }}
          title="Application Fee Payment"
          description={`Please complete the ₹${feeSettings.applicationFee.amount} application fee payment to proceed with admin verification.`}
          paymentType="application"
          amount={feeSettings.applicationFee.amount}
          upiId={feeSettings.upi.upiId}
          payeeName={feeSettings.upi.payeeName}
          qrCodeUrl={feeSettings.upi.qrCodeUrl}
          applicationId={createdAppId}
          userId={createdUserId}
          customerName={fullName}
          customerEmail={user?.email || ""}
          customerPhone={phone}
          onSuccess={() => {
            navigate({ to: "/dashboard", search: { tab: "overview" } as any });
          }}
        />
      )}

      <Footer />
    </div>
  );
}
