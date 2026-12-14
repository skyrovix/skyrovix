import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DOMAINS, DURATIONS, durationConfig, getDomainTaskCount, generateInternId, getDomain, getAvailableDurations, isPremiumSupportedDomain } from "@/lib/constants";
import { validateCoupon } from "@/lib/coupons";
import { supabase } from "@/lib/db-client";
import { useAuth } from "@/lib/auth";
import { useQuery } from "@tanstack/react-query";
import { getPublicFeeSettings, submitApplicationServer, type PublicFeeSettings } from "@/lib/fee-service";
import { getStoredReferralAttribution } from "@/lib/earn-learn";
import { toast } from "sonner";
import { Loader2, CheckCircle2, Sparkles, IndianRupee, Crown, Lock, Check, ShieldCheck, Gift } from "lucide-react";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { INDIA_STATES, STATE_DISTRICTS } from "@/lib/india-locations";
import { PaymentSummaryDialog } from "@/components/payment/PaymentSummaryDialog";
import { SocialFollowOnboardingDialog } from "@/components/SocialFollowOnboardingDialog";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultDomain?: string;
  onSuccess?: () => void;
}

export function ApplicationFormDialog({ open, onOpenChange, defaultDomain, onSuccess }: Props) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [applyDomain, setApplyDomain] = useState(defaultDomain ?? "");
  const [applyDuration, setApplyDuration] = useState(1);
  const [planType, setPlanType] = useState<"standard" | "premium">("standard");
  const [applying, setApplying] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [socialOnboarding, setSocialOnboarding] = useState<{
    open: boolean;
    studentName?: string;
    domainName?: string;
    internId?: string;
  } | null>(null);
  const [couponCode, setCouponCode] = useState("");
  const [couponApplied, setCouponApplied] = useState<{
    code: string;
    discountType: "percentage" | "fixed" | "free";
    discountValue: number;
    discount: string;
  } | null>(null);
  const [validatingCoupon, setValidatingCoupon] = useState(false);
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

  // Location and Hear about us fields
  const [country, setCountry] = useState("India");
  const [state, setState] = useState("");
  const [district, setDistrict] = useState("");
  const [city, setCity] = useState("");
  const [pincode, setPincode] = useState("");
  const [hearAbout, setHearAbout] = useState("");
  const [referralName, setReferralName] = useState("");

  const { data: feeSettings } = useQuery<PublicFeeSettings>({
    queryKey: ["public-fee-settings"],
    queryFn: () => getPublicFeeSettings(),
    staleTime: 5000,
    refetchInterval: 10000,
  });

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
        });
        toast.success(`${result.label || "Code"} applied! Save ₹${result.discountAmount}`);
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

  const reset = () => {
    setApplyDomain(defaultDomain ?? "");
    setApplyDuration(1);
    setPlanType("standard");
    setPhotoFile(null);
    setCouponCode("");
    setCouponApplied(null);
    setPendingPayment(null);
    setCountry("India");
    setState("");
    setDistrict("");
    setCity("");
    setPincode("");
    setHearAbout("");
    setReferralName("");
  };

  const currentDomain = defaultDomain || applyDomain;
  const availableDurations = getAvailableDurations(currentDomain);

  const isPremiumPlanGlobalEnabled = Boolean(
    feeSettings?.premiumPlan?.isEnabled ?? feeSettings?.premiumPlan?.enabled ?? false
  );

  const handleDurationChange = (val: number) => {
    setApplyDuration(val);
    if (isPremiumPlanGlobalEnabled && isPremiumSupportedDomain(currentDomain) && (val === 3 || val === 6)) {
      setPlanType("premium");
    } else {
      setPlanType("standard");
    }
  };

  const isPremiumEligible =
    isPremiumPlanGlobalEnabled && isPremiumSupportedDomain(currentDomain) && (applyDuration === 3 || applyDuration === 6);
  const isPremiumTrack = isPremiumEligible && planType === "premium";
  const standardFee = feeSettings?.applicationFee?.isEnabled && feeSettings.applicationFee.amount > 0
    ? feeSettings.applicationFee.amount
    : (feeSettings?.certificateFee?.amount ?? 100);
  const premiumFee = feeSettings?.premiumPlan?.amount ?? 200;
  const baseFee = isPremiumTrack ? premiumFee : standardFee;
  const dur = durationConfig(applyDuration, currentDomain, isPremiumTrack ? "premium" : "standard");

  let couponDiscount = 0;
  if (couponApplied) {
    if (couponApplied.discountType === "free" || (couponApplied.discountType === "percentage" && couponApplied.discountValue >= 100)) {
      couponDiscount = baseFee;
    } else if (couponApplied.discountType === "percentage") {
      couponDiscount = Math.round((baseFee * couponApplied.discountValue) / 100);
    } else {
      couponDiscount = Math.min(baseFee, couponApplied.discountValue);
    }
  }

  const finalPayable = Math.max(0, baseFee - couponDiscount);

  const submitApplication = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const domain = defaultDomain || applyDomain;
    if (!domain) return toast.error("Please select a domain");

    // Front-end Validation for Location and Hear About fields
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

    const currentDomain = defaultDomain || applyDomain;
    const effectivePlan =
      isPremiumPlanGlobalEnabled &&
      isPremiumSupportedDomain(currentDomain) &&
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

      let photo_url: string | null = null;
      if (photoFile && currentUser) {
        const ext = photoFile.name.split(".").pop();
        const path = `${currentUser.id}/${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage.from("profile-photos").upload(path, photoFile, { upsert: true });
        if (!upErr) {
          const { data: signed } = await supabase.storage.from("profile-photos").createSignedUrl(path, 60 * 60 * 24 * 365);
          photo_url = signed?.signedUrl ?? null;
        }
      }

      const intern_id = generateInternId();
      const dur = durationConfig(applyDuration, currentDomain, effectivePlan);
      const studentFullName = String(fd.get("full_name"));
      const studentPhone = String(fd.get("phone"));

      const attr = getStoredReferralAttribution();
      const appResult = await submitApplicationServer({
        data: {
          userId: currentUser.id,
          domain: currentDomain,
          duration: applyDuration,
          totalTasks: dur?.tasks ?? getDomainTaskCount(currentDomain, applyDuration, effectivePlan),
          internId: intern_id,
          fullName: studentFullName,
          email: currentUser.email ?? "",
          phone: studentPhone,
          college: String(fd.get("college")),
          course: String(fd.get("course")),
          year: String(fd.get("year")),
          photoUrl: photo_url,
          couponCode: couponApplied?.code ?? null,
          referralCode: attr?.referralCode ?? null,
          campaignSlug: attr?.campaignSlug ?? null,
          sourcePlatform: attr?.sourcePlatform ?? null,
          country,
          state,
          district,
          city,
          pincode,
          hearAbout,
          referralName:
            hearAbout === "Friend / Classmate" || hearAbout === "Existing Skyrovix Intern"
              ? referralName
              : null,
          planType: effectivePlan,
        },
      });

      const appId = appResult.application.id;
      const requiresAppFee = appResult.requiresAppFee;

      if (appResult.isOfferEligible) {
        toast.success("🎉 You qualified for the Certificate Free Offer! Your certificate is ₹0 upon task completion.");
      }

      const assignedInternId = appResult.application?.intern_id || intern_id;
      const studentEmail = (currentUser.email || appResult.application.email || "").trim();
      const domainObj = getDomain(currentDomain);
      const domainName = domainObj?.name ?? currentDomain;

      if (studentEmail) {
        toast.loading(`Sending your Offer Letter to ${studentEmail}...`, { id: "offer-letter-delivery" });
        try {
          const { sendOfferLetterEmail } = await import("@/lib/email-helpers");
          const result = await sendOfferLetterEmail({
            to: studentEmail,
            studentName: appResult.application.full_name,
            studentId: currentUser.id,
            internId: assignedInternId,
            domainName,
            duration: applyDuration,
          });
          if (result.success) {
            await (supabase.from("applications" as any) as any).update({
              email_status: "sent",
              email_sent_at: new Date().toISOString(),
              email_error: null,
              offer_issued_at: new Date().toISOString(),
            }).eq("intern_id", assignedInternId);
            toast.success("Application submitted successfully! Your Offer Letter has been sent to your registered email address.", { id: "offer-letter-delivery", duration: 8000 });
          } else {
            console.warn("[Email] Delivery warning:", result.error);
            await (supabase.from("applications" as any) as any).update({
              email_status: "failed",
              email_error: result.error || "Email delivery failed",
              offer_issued_at: new Date().toISOString(),
            }).eq("intern_id", assignedInternId);
            toast.success("Application submitted successfully! You can view and download your Offer Letter from your Dashboard.", { id: "offer-letter-delivery", duration: 8000 });
          }
        } catch (e: any) {
          console.warn("[Email] Failed to send offer letter:", e);
          await (supabase.from("applications" as any) as any).update({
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

      setSocialOnboarding({
        open: true,
        studentName: appResult.application.full_name,
        domainName,
        internId: assignedInternId,
      });
    } catch (err) {
      const msg = (err as any)?.message || (err as any)?.error_description || "Something went wrong.";
      toast.error(msg);
    } finally {
      setApplying(false);
    }
  };

  const domainName = defaultDomain
    ? DOMAINS.find((d) => d.slug === defaultDomain)?.name ?? defaultDomain
    : applyDomain
      ? DOMAINS.find((d) => d.slug === applyDomain)?.name ?? applyDomain
      : null;

  return (
    <>
    <Dialog open={open && !socialOnboarding?.open && !pendingPayment?.open} onOpenChange={(o) => { if (!o) { onOpenChange(false); reset(); } }}>
      <DialogContent className="sm:max-w-lg max-h-[90dvh] sm:max-h-[85dvh] overflow-y-auto p-4 sm:p-6">
        <DialogHeader className="mb-1 sm:mb-0">
          <DialogTitle className="text-base sm:text-xl font-bold">
            Apply for {domainName || "Internship"}
          </DialogTitle>
          <DialogDescription className="text-xs sm:text-sm">Fill in your details. You'll get your offer letter and ID card instantly.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submitApplication} className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2">
          {feeSettings?.certificateOffer?.isActive && (
            <div className="col-span-2 rounded-2xl border border-emerald-300/80 bg-gradient-to-r from-emerald-50 via-teal-50/50 to-white dark:from-emerald-950/30 dark:to-slate-900/40 p-3 flex items-start gap-2.5">
              <Sparkles className="size-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div className="text-xs">
                <p className="font-bold text-emerald-900 dark:text-emerald-300">
                  🎉 Certificate Free Offer Active
                </p>
                <p className="text-emerald-800/80 dark:text-emerald-400/80 text-[11px] mt-0.5 leading-relaxed">
                  Applications submitted now qualify for a <strong>₹0 Free Certificate</strong> upon successful admin verification of required tasks.
                </p>
              </div>
            </div>
          )}
          <div className="col-span-2">
            <Label className="text-xs sm:text-sm">Full Name</Label>
            <Input name="full_name" defaultValue={user?.user_metadata?.full_name ?? ""} required className="mt-1 rounded-xl h-9 sm:h-10 text-sm" />
          </div>
          <div>
            <Label className="text-xs sm:text-sm">Email</Label>
            <Input name="email" type="email" defaultValue={user?.email ?? ""} required={!user} disabled={!!user} className="mt-1 rounded-xl h-9 sm:h-10 text-sm" />
          </div>
          {!user && (
            <div>
              <Label className="text-xs sm:text-sm">Password</Label>
              <Input name="password" type="password" minLength={6} required={!user} className="mt-1 rounded-xl h-9 sm:h-10 text-sm" />
            </div>
          )}
          <div>
            <Label className="text-xs sm:text-sm">Phone</Label>
            <Input name="phone" type="tel" required className="mt-1 rounded-xl h-9 sm:h-10 text-sm" />
          </div>
          <div>
            <Label className="text-xs sm:text-sm">College / University</Label>
            <Input name="college" required className="mt-1 rounded-xl h-9 sm:h-10 text-sm" />
          </div>
          <div>
            <Label className="text-xs sm:text-sm">Course / Branch</Label>
            <Input name="course" required className="mt-1 rounded-xl h-9 sm:h-10 text-sm" />
          </div>
          <div>
            <Label className="text-xs sm:text-sm font-semibold text-foreground">Year *</Label>
            <Input name="year" placeholder="e.g. 3rd year" required className="mt-1 rounded-xl h-9 sm:h-10 text-sm" />
          </div>

          {/* Location details */}
          <div className="col-span-2 border-t border-border/40 pt-3 mt-1">
            <h4 className="text-xs font-bold text-foreground mb-2 flex items-center gap-1.5">📍 Location Details</h4>
            <div className="grid gap-3 grid-cols-1 sm:grid-cols-2">
              <div>
                <Label className="text-xs sm:text-sm font-semibold text-foreground">Country *</Label>
                <Select value={country} onValueChange={setCountry} required>
                  <SelectTrigger className="mt-1 rounded-xl h-9 sm:h-10 text-sm bg-background/50 border-border/60">
                    <SelectValue placeholder="Select Country" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="India">🇮🇳 India</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs sm:text-sm font-semibold text-foreground">State / Union Territory *</Label>
                <div className="mt-1">
                  <SearchableSelect
                    options={INDIA_STATES}
                    value={state}
                    onChange={(val) => {
                      setState(val);
                      setDistrict("");
                    }}
                    placeholder="Select State"
                    searchPlaceholder="Search State..."
                  />
                </div>
              </div>
            </div>
            <div className="grid gap-3 grid-cols-1 sm:grid-cols-3 mt-3">
              <div>
                <Label className="text-xs sm:text-sm font-semibold text-foreground">District *</Label>
                <div className="mt-1">
                  <SearchableSelect
                    options={state ? STATE_DISTRICTS[state] || [] : []}
                    value={district}
                    onChange={setDistrict}
                    placeholder="Select District"
                    searchPlaceholder="Search District..."
                    disabled={!state}
                  />
                </div>
              </div>
              <div>
                <Label className="text-xs sm:text-sm font-semibold text-foreground">City / Town *</Label>
                <Input
                  name="city"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  required
                  placeholder="City / Town"
                  className="mt-1 rounded-xl h-9 sm:h-10 text-sm"
                />
              </div>
              <div>
                <Label className="text-xs sm:text-sm font-semibold text-foreground">PIN Code *</Label>
                <Input
                  name="pincode"
                  type="number"
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  required
                  placeholder="6 Digit PIN"
                  className="mt-1 rounded-xl h-9 sm:h-10 text-sm"
                />
              </div>
            </div>
          </div>

          {/* Discovery Source */}
          <div className="col-span-2 border-t border-border/40 pt-3 mt-1">
            <h4 className="text-xs font-bold text-foreground mb-2 flex items-center gap-1.5">❓ Discovery</h4>
            <div className="grid gap-3 grid-cols-1 sm:grid-cols-2">
              <div>
                <Label className="text-xs sm:text-sm font-semibold text-foreground">How did you hear about Skyrovix? *</Label>
                <div className="mt-1">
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
                      "Other"
                    ]}
                    value={hearAbout}
                    onChange={setHearAbout}
                    placeholder="Select Source"
                    searchPlaceholder="Search options..."
                  />
                </div>
              </div>

              {(hearAbout === "Friend / Classmate" || hearAbout === "Existing Skyrovix Intern") && (
                <div className="animate-fade-in">
                  <Label className="text-xs sm:text-sm font-semibold text-foreground">Referral Name *</Label>
                  <Input
                    name="referral_name"
                    value={referralName}
                    onChange={(e) => setReferralName(e.target.value)}
                    required
                    placeholder="Friend/Intern's full name"
                    className="mt-1 rounded-xl h-9 sm:h-10 text-sm"
                  />
                </div>
              )}
            </div>
          </div>
          {!defaultDomain && (
            <div>
              <Label className="text-xs sm:text-sm">Domain</Label>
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
                <SelectTrigger className="mt-1 rounded-xl h-9 sm:h-10 text-sm">
                  <SelectValue placeholder="Select a domain" />
                </SelectTrigger>
                <SelectContent>
                  {DOMAINS.map((d) => (
                    <SelectItem key={d.slug} value={d.slug}>{d.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="col-span-2 grid gap-3 sm:grid-cols-2 border-t border-border/40 pt-3 mt-1 w-full min-w-0">
            <div className="min-w-0 w-full">
              <Label className="text-xs sm:text-sm font-semibold">
                Internship Plan <span className="text-[#f95c4b]">*</span>
              </Label>
              <Select
                value={isPremiumTrack ? "premium" : "standard"}
                onValueChange={(val) => {
                  if (val === "premium") {
                    setPlanType("premium");
                    if (applyDuration < 3) setApplyDuration(3);
                  } else {
                    setPlanType("standard");
                    if (isPremiumPlanGlobalEnabled && isPremiumSupportedDomain(currentDomain) && applyDuration >= 3) {
                      setApplyDuration(1);
                    }
                  }
                }}
                required
              >
                <SelectTrigger className="mt-1 w-full min-w-0 max-w-full overflow-hidden rounded-xl h-10 text-sm">
                  <div className="flex items-center gap-2 min-w-0 flex-1 overflow-hidden text-left [&_span]:truncate [&_span]:block">
                    {isPremiumTrack ? (
                      <Crown className="size-3.5 text-amber-500 shrink-0" />
                    ) : (
                      <Sparkles className="size-3.5 text-[#f95c4b] shrink-0" />
                    )}
                    <SelectValue placeholder="Select Internship Plan" />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="standard">
                    {isPremiumPlanGlobalEnabled && isPremiumSupportedDomain(currentDomain)
                      ? `Standard Plan (1–2M · ₹${standardFee})`
                      : `Standard Plan (1–6M · ₹${standardFee})`}
                  </SelectItem>
                  {isPremiumPlanGlobalEnabled && isPremiumSupportedDomain(currentDomain) && (
                    <SelectItem value="premium">
                      Premium Plan (3–6M · 15/20 Tasks · ₹{premiumFee})
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className="min-w-0 w-full">
              <Label className="text-xs sm:text-sm font-semibold">
                Internship Duration <span className="text-[#f95c4b]">*</span>
              </Label>
              <Select
                value={String(applyDuration)}
                onValueChange={(val) => handleDurationChange(Number(val))}
                required
              >
                <SelectTrigger className="mt-1 w-full min-w-0 max-w-full overflow-hidden rounded-xl h-10 text-sm">
                  <SelectValue placeholder="Select Duration" />
                </SelectTrigger>
                <SelectContent>
                  {availableDurations.map((d) => {
                    const supportsPremium = isPremiumPlanGlobalEnabled && isPremiumSupportedDomain(currentDomain);
                    const isDurPremium = supportsPremium && (d.value === 3 || d.value === 6);
                    const count = durationConfig(d.value, currentDomain, isDurPremium ? "premium" : "standard").tasks;
                    return (
                      <SelectItem key={d.value} value={String(d.value)}>
                        {d.label} — {count} Tasks{supportsPremium ? (isDurPremium ? " (Premium)" : " (Standard)") : ""}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>

            <div className={`sm:col-span-2 rounded-xl border px-3 py-2 text-[11px] flex flex-wrap items-center justify-between gap-2 ${
              isPremiumTrack
                ? "border-amber-500/35 bg-amber-50/50 dark:bg-amber-950/20 text-foreground"
                : "border-[#f95c4b]/25 bg-[#f95c4b]/[0.04] dark:bg-[#f95c4b]/10 text-foreground"
            }`}>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="inline-flex items-center gap-1 font-semibold">
                  <Check className={`size-3 shrink-0 ${isPremiumTrack ? "text-amber-600" : "text-emerald-600"}`} />
                  {dur.tasks} {isPremiumTrack ? "Live Deployed Projects" : "Structured Projects"}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Check className={`size-3 shrink-0 ${isPremiumTrack ? "text-amber-600" : "text-emerald-600"}`} />
                  Offer Letter &amp; ID
                </span>
                <span className="inline-flex items-center gap-1">
                  <Check className={`size-3 shrink-0 ${isPremiumTrack ? "text-amber-600" : "text-emerald-600"}`} />
                  {isPremiumTrack ? "QR Certificate + LOR" : "QR Certificate"}
                </span>
              </div>
              <span className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold text-white ${isPremiumTrack ? "bg-amber-500" : "bg-emerald-500"}`}>
                {isPremiumTrack ? `Premium · ₹${premiumFee}` : `Standard · ₹${standardFee}`}
              </span>
            </div>
          </div>

          <div>
            <Label className="text-xs sm:text-sm">Profile Photo</Label>
            <Input type="file" accept="image/*" onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)} className="mt-1 rounded-xl h-9 sm:h-10 text-sm file:truncate" />
          </div>

          <div className="col-span-2">
            {couponApplied ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between rounded-xl border border-green-200 dark:border-green-800/30 bg-green-50 dark:bg-green-950/20 p-2.5 sm:p-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="size-3.5 sm:size-4 text-green-500" />
                    <span className="text-[11px] sm:text-xs font-semibold text-green-700 dark:text-green-300">Code {couponApplied.code} — {couponApplied.discount}</span>
                  </div>
                  <Button type="button" size="sm" variant="ghost" className="h-6 px-2 text-[10px]" onClick={handleRemoveCoupon}>Remove</Button>
                </div>
                <div className="flex items-center justify-between px-2 text-[11px] text-muted-foreground">
                  <span>Original Fee: ₹{baseFee} · Discount: -₹{couponDiscount}</span>
                  <span className="font-bold text-emerald-700">Final Fee: ₹{finalPayable}</span>
                </div>
              </div>
            ) : (
              <div className="flex gap-2">
                <Input
                  placeholder="Promo coupon or referral code (e.g. SKY2026...)"
                  className="mt-1 flex-1 rounded-xl h-9 sm:h-10 text-sm font-mono uppercase"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); handleApplyCoupon(); } }}
                />
                <Button type="button" size="sm" variant="outline" className="mt-1 h-9 sm:h-10 rounded-xl gap-1 shrink-0 text-xs sm:text-sm" onClick={handleApplyCoupon} disabled={!couponCode.trim() || validatingCoupon}>
                  {validatingCoupon ? <Loader2 className="size-3.5 animate-spin" /> : <Sparkles className="size-3.5" />}
                  Apply
                </Button>
              </div>
            )}
          </div>

          <Button type="submit" className="w-full col-span-2 rounded-xl bg-[#f95c4b] hover:bg-[#e04b3a] text-white font-bold shadow-md shadow-[#f95c4b]/25 hover:-translate-y-0.5 active:translate-y-0 transition-all border-0 min-h-11 py-2.5 px-4 text-xs sm:text-sm cursor-pointer whitespace-normal text-center leading-snug" disabled={applying}>
            {applying ? "Submitting & Sending Offer Letter..." : "Submit Application & Get Instant Offer Letter"}
          </Button>
          <p className="col-span-2 text-[11px] text-center text-muted-foreground mt-0.5 leading-relaxed">
            Your official Offer Letter will be emailed automatically. Post-completion fee of ₹{finalPayable} unlocks only after admin approves all tasks.
          </p>
        </form>
      </DialogContent>
    </Dialog>

    {/* Cashfree Payment Gateway Trigger */}
    {pendingPayment && (
      <PaymentSummaryDialog
        open={pendingPayment.open}
        onOpenChange={(op) => {
          if (!op) {
            const p = pendingPayment;
            setPendingPayment(null);
            setSocialOnboarding({
              open: true,
              studentName: p.customerName,
              domainName: p.productService,
            });
          }
        }}
        productType={pendingPayment.productType || "premium_plan"}
        productService={pendingPayment.productService}
        amount={pendingPayment.amount}
        discountAmount={pendingPayment.discountAmount}
        customerName={pendingPayment.customerName}
        customerEmail={pendingPayment.customerEmail}
        customerPhone={pendingPayment.customerPhone}
        userId={pendingPayment.userId || user?.id}
        applicationId={pendingPayment.applicationId}
        couponCode={pendingPayment.couponCode}
        onSuccess={() => {
          const p = pendingPayment;
          setPendingPayment(null);
          toast.success("Payment verified! Welcome to Skyrovix Virtual Internship.");
          setSocialOnboarding({
            open: true,
            studentName: p.customerName,
            domainName: p.productService,
          });
        }}
      />
    )}

    <SocialFollowOnboardingDialog
      open={Boolean(socialOnboarding?.open)}
      studentName={socialOnboarding?.studentName}
      domainName={socialOnboarding?.domainName}
      internId={socialOnboarding?.internId}
      onComplete={() => {
        setSocialOnboarding(null);
        onOpenChange(false);
        onSuccess?.();
        reset();
        navigate({ to: "/dashboard", search: { tab: "overview" } as any });
      }}
    />
  </>
  );
}
