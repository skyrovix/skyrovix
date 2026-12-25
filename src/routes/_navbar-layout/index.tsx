import { useState, useEffect, useRef, useMemo, lazy, Suspense } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { getPublicFeeSettings, type PublicFeeSettings } from "@/lib/fee-service";
import {
  getPublicPlatformStats,
  getPublicPricing,
  type PublicPlatformStats,
  type PublicPricingInfo,
} from "@/lib/platform-stats";
import { Button } from "@/components/ui/button";
import { DOMAINS } from "@/lib/constants";
import { useAuth } from "@/lib/auth";
import { useRecentReviews } from "@/lib/reviews";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import { HeroBackdrop } from "@/components/HeroBackdrop";
import { HeroEntrance, Reveal, Stagger, RunningNumber } from "@/components/motion";
import {
  BookOpen, Layers, Monitor, Server, BarChart3, Brain, Palette,
  Code2, Shield, TrendingUp, ArrowRight, Award, FileCheck, Rocket,
  ShieldCheck, GraduationCap, IndianRupee, Sparkles, ChevronRight, CheckCircle2,
  Star, Globe, Users, Clock, MessageSquare, Briefcase, Play, FileText, Cloud, LayoutGrid,
} from "lucide-react";
import { MobileFloatingIcons } from "@/components/MobileFloatingIcons";
import { FAQJsonLd, BreadcrumbJsonLd } from "@/components/JsonLd";
import { FAQ_DATA } from "@/lib/seo";
import heroTeamImage from "@/assets/hero section team img.webp";
import { HeroRunningLetters } from "@/components/HeroRunningLetters";
import { HeroRunningTicker } from "@/components/HeroRunningTicker";

import yrTechLogo from "@/assets/yr-tech.webp";
import vinixLogo from "@/assets/vinix.webp";
import skyrovixLogo from "@/assets/logo.webp";
import skyrovixLogoWhite from "@/assets/sk-logo-white.webp";
import { EMAIL_ASSETS } from "@/lib/email-assets";
import { COMPANY } from "@/lib/constants";
import { QRCodeSVG } from "qrcode.react";

const collegeLogoModules = import.meta.glob<string>(
  "../../assets/college-logo-verified/*.png",
  { eager: true, import: "default" }
);

const COLLEGE_DISPLAY_NAMES: Record<string, string> = {
  "aditya-univ": "Aditya University",
  "aktu": "AKTU Lucknow",
  "alliance-univ": "Alliance University",
  "amrita": "Amrita Vishwa Vidyapeetham",
  "andhra-univ": "Andhra University",
  "anna-university": "Anna University",
  "bamu": "Dr. BAMU Aurangabad",
  "banasthali": "Banasthali Vidyapith",
  "bharathiar": "Bharathiar University",
  "bits-pilani": "BITS Pilani",
  "cbit": "CBIT Hyderabad",
  "cmrit": "CMR Inst. of Technology",
  "csjmu": "CSJMU Kanpur",
  "dayananda-sagar": "Dayananda Sagar University",
  "dbatu": "Dr. BATU Lonere",
  "dy-patil-univ": "D.Y. Patil Vidyapeeth",
  "erode-sengunthar": "Erode Sengunthar EC",
  "ggsipu": "GGSIPU Delhi",
  "gndec": "GNDEC Ludhiana",
  "graphic-era": "Graphic Era University",
  "griet": "GRIET Hyderabad",
  "gtu": "Gujarat Technological Univ",
  "gujarat-univ": "Gujarat University",
  "hbtu": "HBTU Kanpur",
  "hindustan-hits": "Hindustan Inst. of Tech",
  "ignou": "IGNOU",
  "iit-jodhpur": "IIT Jodhpur",
  "iit-patna": "IIT Patna",
  "jain-univ": "JAIN University",
  "jntuh": "JNTU Hyderabad",
  "jnvu": "Jai Narain Vyas Univ",
  "jss-ate": "JSS Academy of Tech",
  "kakatiya-kits": "KITS Warangal",
  "kakatiya-univ": "Kakatiya University",
  "kalasalingam": "Kalasalingam Academy",
  "kannur-univ": "Kannur University",
  "kl-university": "KL University",
  "lpu": "Lovely Professional Univ",
  "lucknow-univ": "University of Lucknow",
  "mahendra": "Mahendra Engineering College",
  "malla-reddy": "Malla Reddy University",
  "manipal-jaipur": "Manipal Univ. Jaipur",
  "msit-delhi": "MSIT New Delhi",
  "mumbai-univ": "University of Mumbai",
  "niet-noida": "NIET Greater Noida",
  "niit-univ": "NIIT University",
  "nit-kurukshetra": "NIT Kurukshetra",
  "nit-surathkal": "NITK Surathkal",
  "oriental-univ": "Oriental University",
  "periyar-univ": "Periyar University",
  "presidency-univ": "Presidency University",
  "raisoni": "G.H. Raisoni College",
  "reva-univ": "REVA University",
  "rgpv": "RGPV Bhopal",
  "rmlau": "Dr. RMLAU Ayodhya",
  "sairam-ce": "Sri Sairam Engineering",
  "sandip-univ": "Sandip University",
  "saurashtra": "Saurashtra University",
  "shivaji-univ": "Shivaji University",
  "sppu-pune": "Savitribai Phule Pune Univ",
  "sreenidhi": "Sreenidhi Inst. (SNIST)",
  "srm-ist": "SRM IST",
  "subharti": "Subharti University",
  "svce-chennai": "Sri Venkateswara CE",
  "takshashila": "Takshashila University",
  "veltech": "Vel Tech University",
  "vignan": "Vignan's Foundation",
  "vistas-vels": "Vels University (VISTAS)",
  "vit-bhopal": "VIT Bhopal",
  "vit-vellore": "VIT Vellore",
  "vtu": "VTU Belagavi",
};

const STUDENT_CAMPUS_LOGOS = Object.entries(collegeLogoModules)
  .map(([filePath, src], idx) => {
    const slug = filePath.split("/").pop()?.replace(/\.[^.]+$/, "") || `college-${idx}`;
    const name = COLLEGE_DISPLAY_NAMES[slug] || slug.replace(/-/g, " ");
    return {
      id: slug,
      src,
      name,
    };
  })
  .sort((a, b) => a.name.localeCompare(b.name));

const STUDENT_CAMPUS_SPLIT = Math.ceil(STUDENT_CAMPUS_LOGOS.length / 2);
const STUDENT_CAMPUS_ROW_1 = STUDENT_CAMPUS_LOGOS.slice(0, STUDENT_CAMPUS_SPLIT);
const STUDENT_CAMPUS_ROW_2 = STUDENT_CAMPUS_LOGOS.slice(STUDENT_CAMPUS_SPLIT);

const FounderProfileView = lazy(() =>
  import("@/components/FounderProfileView").then((m) => ({ default: m.FounderProfileView }))
);
const ApplicationFormDialog = lazy(() =>
  import("@/components/ApplicationFormDialog").then((m) => ({ default: m.ApplicationFormDialog }))
);
const FlyingRocketAnimation = lazy(() =>
  import("@/components/FlyingRocketAnimation").then((m) => ({ default: m.FlyingRocketAnimation }))
);

type ImpactStageId = "learn" | "build" | "grow";

const IMPACT_STAGES: Record<
  ImpactStageId,
  {
    id: ImpactStageId;
    step: string;
    label: string;
    headline: string;
    description: string;
    highlights: string[];
    ctaLabel: string;
    ctaTo: "/internship" | "/projects" | "/verify-certificate";
  }
> = {
  learn: {
    id: "learn",
    step: "STAGE 01",
    label: "Learn",
    headline: "Master Industry-Demanded Tech Tracks",
    description:
      "Start with structured roadmaps across 25+ domains — Full Stack, AI/ML, Python, Cyber Security, Data Analytics, and UI/UX.",
    highlights: ["Instant Offer Letter", "1–6 Month Roadmaps", "₹0 Application Fee"],
    ctaLabel: "Explore Internship Tracks",
    ctaTo: "/internship",
  },
  build: {
    id: "build",
    step: "STAGE 02",
    label: "Build",
    headline: "Ship Real-World Capstone & Project Challenges",
    description:
      "Tackle industry-grade assignments and deploy live GitHub repositories reviewed by mentors with actionable feedback.",
    highlights: ["50+ Real Projects", "GitHub + Live Demo", "Mentor Code Review"],
    ctaLabel: "Browse Project Challenges",
    ctaTo: "/projects",
  },
  grow: {
    id: "grow",
    step: "STAGE 03",
    label: "Grow",
    headline: "Graduate with Dual Verified Credentials",
    description:
      "Unlock QR-verifiable Completion & Skill Achievement Certificates, LORs, and Earn & Learn rewards built for recruiters.",
    highlights: ["QR Verified Credentials", "MSME Registered", "Earn & Learn Rewards"],
    ctaLabel: "Verify a Credential",
    ctaTo: "/verify-certificate",
  },
};

const COURSE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  BookOpen, Layers, Monitor, Server, BarChart3, Brain, Palette, Code2, Shield, TrendingUp,
};

export const Route = createFileRoute("/_navbar-layout/")({
  head: () => {
    const isFounderSubdomain = typeof window !== "undefined" && (
      window.location.hostname === "founder.skyrovix.in" ||
      window.location.search.includes("founder=true")
    );

    if (isFounderSubdomain) {
      return {
        meta: [
          { title: "Hariharan S & Maheshwaran S | Founder & Co-Founder of Skyrovix | Leadership Profile" },
          { name: "description", content: "Hariharan S (Founder & CEO) and Maheshwaran S (Co-Founder & Lead Architect) of Skyrovix (skyrovix.in), leading virtual skill development, MSME-registered internships, and code-sandbox learning ecosystems." },
          { name: "keywords", content: "Hariharan S, Maheshwaran S, Skyrovix Founder, Skyrovix Co-Founder, Hariharan Skyrovix, Maheshwaran Skyrovix, Hariharan S CEO, virtual internship founder, India skill development leadership, Skyrovix CEO profile" },
          { name: "robots", content: "index, follow" },
          { property: "og:type", content: "profile" },
          { property: "og:title", content: "Hariharan S & Maheshwaran S — Founder & Co-Founder of Skyrovix" },
          { property: "og:description", content: "Leading the next generation of project-based virtual learning programs for students in India at skyrovix.in." },
          { property: "og:url", content: "https://skyrovix.in/founder" },
          { property: "og:image", content: "https://skyrovix.in/founder.jpeg" },
          { name: "twitter:card", content: "summary_large_image" },
          { name: "twitter:title", content: "Hariharan S & Maheshwaran S — Founder & Co-Founder of Skyrovix" },
          { name: "twitter:description", content: "Leading the next generation of project-based virtual learning programs for students in India at skyrovix.in." },
          { rel: "canonical", href: "https://skyrovix.in/founder" },
        ],
      };
    }

    return {
      links: [
        {
          rel: "preload",
          as: "image",
          href: heroTeamImage,
          type: "image/webp",
          fetchPriority: "high",
        },
      ],
      meta: [
        { title: "Skyrovix | Virtual Internship with Certificate & Real Projects (skyrovix.in)" },
        { name: "description", content: "Skyrovix (skyrovix.in) is an MSME-registered virtual internship platform founded by Hariharan S and co-founded by Maheshwaran S, offering hands-on projects, instant offer letters, digital ID cards, and QR-verified certificates in Full Stack, AI, Python, Data Science, Cyber Security, Cloud, UI/UX, and 25+ domains." },
        { name: "keywords", content: "Skyrovix, skyrovix.in, Hariharan S, Maheshwaran S, Skyrovix Founder, Skyrovix Co-Founder, Skyrovix Internship, Skyrovix Virtual Internship, Skyrovix IT Solutions Internship, online internship India, virtual internship with certificate, remote internship for students, project based internship, full stack development internship, Python internship, Java internship, AI internship, machine learning internship, data science internship, cyber security internship, cloud computing internship, React internship, MERN stack internship, UI UX internship, graphic design internship, internship with offer letter, internship with certificate, internship with real projects, internship for college students, engineering internship, computer science internship, free internship, work from home internship, summer internship 2026, internship program India, best virtual internship for engineering students, online internship with certificate and offer letter, internship with QR verified certificate, internship for CSE students, internship for IT students, web development internship India" },
        { name: "robots", content: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" },
        { property: "og:type", content: "website" },
        { property: "og:site_name", content: "Skyrovix" },
        { property: "og:title", content: "Skyrovix: Virtual Internship with Certificate & Real Projects | skyrovix.in" },
        { property: "og:description", content: "Skyrovix (skyrovix.in) is an MSME-registered virtual internship platform with hands-on projects, offer letters, and certificates in Full Stack, AI, Python, Data Science, Cyber Security, Cloud, UI/UX & more." },
        { property: "og:url", content: "https://skyrovix.in/" },
        { property: "og:image", content: "https://skyrovix.in/og-default.png" },
        { property: "og:image:width", content: "1200" },
        { property: "og:image:height", content: "630" },
        { property: "og:image:alt", content: "Skyrovix Virtual Internship with Certificate & Real Projects" },
        { property: "og:locale", content: "en_IN" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:site", content: "@skyrovix" },
        { name: "twitter:title", content: "Skyrovix: Virtual Internship with Certificate & Real Projects | skyrovix.in" },
        { name: "twitter:description", content: "Skyrovix (skyrovix.in) virtual internship platform — hands-on projects, offer letters, and certificates in Full Stack, AI, Python, Data Science, Cyber Security & more." },
        { name: "twitter:image", content: "https://skyrovix.in/og-default.png" },
        { name: "twitter:image:alt", content: "Skyrovix Virtual Internship with Certificate & Real Projects" },
        { rel: "canonical", href: "https://skyrovix.in/" },
      ],
    };
  },
  component: Landing,
});

type CredentialPreviewType = "completion" | "project" | "skill";
type CredentialDomainKey = "fullstack" | "aiml" | "cybersecurity";

const CREDENTIAL_TYPE_TABS: ReadonlyArray<{
  id: CredentialPreviewType;
  label: string;
  title: string;
  subtitle: string;
  certCode: string;
  metaRightLabel: string;
  metaRightValue: string;
  statusText: string;
}> = [
  {
    id: "completion",
    label: "Completion Cert",
    title: "CERTIFICATE OF EXCELLENCE",
    subtitle: "VIRTUAL INTERNSHIP & SKILL DEVELOPMENT",
    certCode: "SKX-CERT-2026",
    metaRightLabel: "INTERN ID",
    metaRightValue: "SKX-2026-0708",
    statusText: "Verified & Completed",
  },
  {
    id: "project",
    label: "Project Cert",
    title: "PROJECT COMPLETION CERTIFICATE",
    subtitle: "INDUSTRY CAPSTONE • CHALLENGE EVALUATION",
    certCode: "SKX-PROJ-2026",
    metaRightLabel: "LEVEL",
    metaRightValue: "Advanced",
    statusText: "Verified & Approved",
  },
  {
    id: "skill",
    label: "Skill Cert",
    title: "SKILL ACHIEVEMENT CERTIFICATE",
    subtitle: "INDEPENDENT TECHNICAL SKILL VALIDATION",
    certCode: "SKX-SKIL-2026",
    metaRightLabel: "SCORE",
    metaRightValue: "94 / 100",
    statusText: "Distinction Tier",
  },
];

const CREDENTIAL_DOMAINS: Record<
  CredentialDomainKey,
  {
    label: string;
    domainTitle: string;
    projectTitle: string;
    skills: string;
    verifySlug: string;
  }
> = {
  fullstack: {
    label: "Full Stack",
    domainTitle: "Full Stack Development",
    projectTitle: "Multi-Tenant SaaS Workflow Platform",
    skills: "React, TypeScript, Node.js, MySQL",
    verifySlug: "SKX-CERT-2026-FS",
  },
  aiml: {
    label: "AI & ML",
    domainTitle: "AI & Machine Learning",
    projectTitle: "Enterprise RAG Document Intelligence Engine",
    skills: "Python, PyTorch, Vector DB, FastAPI",
    verifySlug: "SKX-CERT-2026-AI",
  },
  cybersecurity: {
    label: "Cyber Security",
    domainTitle: "Cyber Security",
    projectTitle: "Zero-Trust API Gateway & Audit Monitor",
    skills: "OWASP, JWT RBAC, Threat Modeling, SIEM",
    verifySlug: "SKX-CERT-2026-CS",
  },
};

function Landing() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [applyDomain, setApplyDomain] = useState<string | null>(null);
  const [isFounder, setIsFounder] = useState(false);
  const [impactStage, setImpactStage] = useState<ImpactStageId>("learn");
  const [impactPaused, setImpactPaused] = useState(false);
  const [previewCertType, setPreviewCertType] = useState<CredentialPreviewType>("completion");
  const [previewDomainKey, setPreviewDomainKey] = useState<CredentialDomainKey>("fullstack");
  const [certTilt, setCertTilt] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [activeJourneyStep, setActiveJourneyStep] = useState(0);

  useEffect(() => {
    if (impactPaused) return;
    const order: ImpactStageId[] = ["learn", "build", "grow"];
    const timer = window.setInterval(() => {
      setImpactStage((prev) => order[(order.indexOf(prev) + 1) % order.length]);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [impactPaused]);

  const selectImpactStage = (stage: ImpactStageId) => {
    setImpactStage(stage);
    setImpactPaused(true);
  };

  const { data: feeSettings } = useQuery<PublicFeeSettings>({
    queryKey: ["public-fee-settings"],
    queryFn: () => getPublicFeeSettings(),
    staleTime: 1000 * 60 * 30,
    refetchOnWindowFocus: false,
  });

  const { data: stats } = useQuery<PublicPlatformStats>({
    queryKey: ["platform-stats"],
    queryFn: () => getPublicPlatformStats(),
    staleTime: 1000 * 60 * 2,
    refetchInterval: 1000 * 60 * 5,
    refetchOnWindowFocus: true,
  });

  const { data: pricing } = useQuery<PublicPricingInfo>({
    queryKey: ["public-pricing"],
    queryFn: () => getPublicPricing(),
    staleTime: 1000 * 60 * 2,
    refetchOnWindowFocus: true,
  });

  const certFee = feeSettings?.certificateFee?.amount ?? 100;
  const premiumFee = feeSettings?.premiumPlan?.amount ?? 200;

  const steps = useMemo(() => [
    {
      icon: Rocket,
      title: "Apply",
      timing: "2 Mins • Free",
      desc: "Pick a domain, duration, and track plan.",
      summary: "Choose from 25+ industry tracks and 1 to 6 month durations with zero upfront application fee.",
      iconBg: "from-[#f95c4b] to-orange-500 shadow-[#f95c4b]/25",
      cornerTint: "bg-orange-50/90 dark:bg-orange-500/10",
      ctaLabel: "Browse Internships",
      to: "/internship" as const,
    },
    {
      icon: FileCheck,
      title: "Offer + ID",
      timing: "Instant Delivery",
      desc: "Instant offer letter & digital ID card.",
      summary: "Receive your signed Offer Letter via email and unlock your digital Intern ID inside your dashboard immediately.",
      iconBg: "from-sky-400 to-blue-600 shadow-blue-500/25",
      cornerTint: "bg-sky-50/90 dark:bg-sky-500/10",
      ctaLabel: "Apply Now",
      to: "/internship" as const,
    },
    {
      icon: GraduationCap,
      title: "Duration Tasks",
      timing: "Self-Paced",
      desc: "5 to 12+ real projects matched to your duration (1–6 months).",
      summary: "Build hands-on projects via GitHub and live deployments with mentor reviews and revision feedback.",
      iconBg: "from-violet-400 to-purple-600 shadow-purple-500/25",
      cornerTint: "bg-violet-50/90 dark:bg-violet-500/10",
      ctaLabel: "Explore Challenges",
      to: "/projects" as const,
    },
    {
      icon: IndianRupee,
      title: "Plan Payment",
      timing: "At Completion",
      desc: `Pay certification fee as per chosen plan (Standard ₹${certFee} / Premium ₹${premiumFee}) via UPI/Cashfree.`,
      summary: "Certification fees unlock only after all required tasks are reviewed and approved — zero hidden charges.",
      iconBg: "from-amber-400 to-orange-500 shadow-amber-500/25",
      cornerTint: "bg-amber-50/90 dark:bg-amber-500/10",
      ctaLabel: "See Tracks & Plans",
      to: "/internship" as const,
    },
    {
      icon: Award,
      title: "Certificate",
      timing: "QR Verified",
      desc: "Verified certificate with QR code.",
      summary: "Download your MSME-listed Completion Certificate, LOR, Project Certificate, and Skill Certificate.",
      iconBg: "from-emerald-400 to-teal-600 shadow-emerald-500/25",
      cornerTint: "bg-emerald-50/90 dark:bg-emerald-500/10",
      ctaLabel: "Verify Certificate",
      to: "/verify-certificate" as const,
    },
  ], [certFee, premiumFee]);

  const faqItems = useMemo(() => [
    { q: "What is the Skyrovix internship program?", a: "It is a task-based virtual internship where you complete practical projects in your chosen domain tailored to your duration (5, 8, 10, or 12+ tasks). You get an instant offer letter, digital ID card, mentor reviews, and a verified certificate with QR code upon completion." },
    { q: "Is there any application fee?", a: `No. Applying and receiving the offer letter and ID card is completely free. The certification fee is payable according to your chosen plan (Standard ₹${certFee} / Premium ₹${premiumFee}) only after completing all duration tasks, just before the certificate is issued.` },
    { q: "How long does the internship take?", a: "The internship is self-paced. Durations range from 1, 2, 3, to 6 months. Most students complete their tasks in 2–4 weeks, but you can finish faster or take more time depending on your schedule." },
    { q: "What domains are available?", a: "We offer 25+ domains including Full Stack Development, Frontend, Backend, Data Science, AI & ML, UI/UX Design, Python, Java, Cyber Security, Digital Marketing, and many more." },
    { q: "Will I get an offer letter and ID card?", a: "Yes. Immediately after applying, you receive an instant offer letter and a digital ID card with your name, domain, intern ID, and a QR code." },
    { q: "Is the certificate verifiable?", a: "Yes. Every certificate has a unique ID and QR code. Employers can verify its authenticity on our Verify Certificate page." },
    { q: "Who reviews my task submissions?", a: "Each task is reviewed by our mentor team. You'll receive feedback and can resubmit if needed. A task is marked approved once it meets the required standards." },
    { q: "Do I get a certificate if I don't complete all tasks?", a: `The certificate is issued only after you complete and get approval on all required duration tasks and pay the certification fee as per your chosen plan.` },
  ], [certFee, premiumFee]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setIsFounder(
        window.location.hostname === "founder.skyrovix.in" ||
        window.location.search.includes("founder=true")
      );
    }
  }, []);

  if (isFounder) {
    return (
      <Suspense fallback={<div className="min-h-screen bg-[#faf8f2]" />}>
        <FounderProfileView />
      </Suspense>
    );
  }

  return (
    <div className="w-full">
      <FAQJsonLd faqs={FAQ_DATA} />
      <BreadcrumbJsonLd items={[{ name: "Home", url: "https://skyrovix.in/" }]} />
      {/* ─── MOBILE HERO (Clean Single Section, Full Viewport) ─── */}
      <section className="lg:hidden relative w-full min-h-[100dvh] pt-20 sm:pt-24 pb-0 flex flex-col justify-between overflow-hidden">
        <HeroBackdrop variant="mobile" />

        <div className="relative z-10 w-full max-w-lg mx-auto px-4 flex flex-col items-start text-left flex-1 justify-center">
          {/* Internship Platform Badge */}
          <HeroEntrance delay={0.02} duration={0.5}>
            <div className="mb-2.5 inline-flex items-center gap-2 rounded-full border border-[#f95c4b]/25 bg-gradient-to-r from-[#f95c4b]/10 via-[#ee9590]/10 to-[#f95c4b]/5 px-3 py-1.5 text-[10px] sm:text-[11px] font-extrabold text-[#f95c4b] dark:text-[#ee9590] shadow-2xs backdrop-blur-md">
              <span className="relative flex size-2 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#f95c4b] opacity-75" />
                <span className="relative inline-flex rounded-full size-2 bg-[#f95c4b]" />
              </span>
              <span className="tracking-wide">INDIA'S MOST PRACTICAL VIRTUAL INTERNSHIP</span>
            </div>
          </HeroEntrance>

          {/* Primary Heading with Running Letters Dynamic Animation */}
          <HeroEntrance delay={0.08} duration={0.6}>
            <h1 className="font-display text-[29px] sm:text-4xl leading-[1.14] font-black tracking-tight text-[#181619] dark:text-white text-left break-words">
              Build Skills.<br />
              Gain Experience.<br />
              <HeroRunningLetters
                words={[
                  "Get Certified.",
                  "Launch Your Career.",
                  "Earn Verified LOR.",
                  "Master Future Tech.",
                  "Land Dream Jobs.",
                ]}
              />
            </h1>
          </HeroEntrance>

          {/* Sub-headline description */}
          <HeroEntrance delay={0.14} duration={0.6}>
            <p className="mt-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed text-left font-medium">
              Skyrovix empowers students and aspiring engineers with hands-on capstone projects, 1-on-1 mentor guidance, and verified MSME credentials that accelerate your tech career.
            </p>
          </HeroEntrance>

          {/* Checklist items — 2x2 grid */}
          <HeroEntrance delay={0.20} duration={0.6} className="w-full">
            <div className="mt-3 grid grid-cols-2 gap-2 w-full">
              {[
                { label: "Real-world Projects", icon: Code2, desc: "GitHub Tasks", color: "text-[#f95c4b]" },
                { label: "Mentor Guidance", icon: Users, desc: "1-on-1 Review", color: "text-[#f95c4b] dark:text-[#ee9590]" },
                { label: "Certificate & LOR", icon: FileText, desc: "MSME Verified", color: "text-emerald-600 dark:text-emerald-400" },
                { label: "100% Remote", icon: Globe, desc: "Self Paced", color: "text-[#f95c4b]" },
              ].map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2 px-2.5 py-1.5 sm:py-2 rounded-xl border border-border/60 bg-white/90 dark:bg-[#201d22]/90 backdrop-blur-sm shadow-2xs min-w-0"
                >
                  <div className={`size-7 rounded-lg bg-[#f95c4b]/10 dark:bg-white/10 flex items-center justify-center ${item.color} shrink-0`}>
                    <item.icon className="size-3.5" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] font-bold text-slate-900 dark:text-white/95 block truncate">{item.label}</span>
                    <span className="text-[9px] text-muted-foreground font-semibold block">{item.desc}</span>
                  </div>
                </div>
              ))}
            </div>
          </HeroEntrance>

          {/* Buttons Row */}
          <HeroEntrance delay={0.26} duration={0.6} className="w-full">
            <div className="mt-3 flex flex-row items-center gap-2.5 w-full">
              <Link to="/internship" className="flex-1">
                <Button size="default" className="motion-btn-hover w-full rounded-xl bg-gradient-to-r from-[#f95c4b] to-[#ea5342] text-white border-0 px-3 py-2.5 text-xs font-bold shadow-md shadow-[#f95c4b]/25 flex items-center justify-center gap-1.5 cursor-pointer">
                  Explore Internships <ArrowRight className="size-3.5" />
                </Button>
              </Link>
              <a href="#how-it-works" className="flex-1">
                <Button size="default" variant="outline" className="w-full rounded-xl border border-border/70 dark:border-white/15 px-3 py-2.5 text-xs font-bold text-[#181619] dark:text-white bg-white/70 dark:bg-white/5 backdrop-blur-md flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-transform">
                  <Play className="size-3 fill-current text-[#f95c4b]" />
                  How It Works
                </Button>
              </a>
            </div>

            {/* Social Proof & Rating */}
            <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground font-medium">
              <div className="flex -space-x-1.5 shrink-0 select-none">
                <div className="size-6 rounded-full ring-2 ring-white dark:ring-[#181619] bg-gradient-to-tr from-amber-500 to-orange-500 text-white font-black text-[10px] grid place-items-center shadow-xs">
                  <span>H</span>
                </div>
                <div className="size-6 rounded-full ring-2 ring-white dark:ring-[#181619] bg-gradient-to-tr from-blue-500 to-indigo-600 text-white font-black text-[10px] grid place-items-center shadow-xs">
                  <span>P</span>
                </div>
                <div className="size-6 rounded-full ring-2 ring-white dark:ring-[#181619] bg-gradient-to-tr from-emerald-500 to-teal-600 text-white font-black text-[10px] grid place-items-center shadow-xs">
                  <span>S</span>
                </div>
                <div className="size-6 rounded-full ring-2 ring-white dark:ring-[#181619] bg-gradient-to-tr from-purple-500 to-pink-500 text-white font-black text-[10px] grid place-items-center shadow-xs">
                  <span>R</span>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {stats?.averageRating && (
                  <>
                    <div className="flex text-amber-500">
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} className="size-3 fill-amber-500 text-amber-500" />
                      ))}
                    </div>
                    <span className="font-extrabold text-[#181619] dark:text-white text-[11px]"><RunningNumber value={stats.averageRating} /></span>
                  </>
                )}
                <span className="text-[10px] text-muted-foreground font-medium">(<RunningNumber value={stats ? stats.studentsEnrolledDisplay : "0"} /> Students)</span>
              </div>

              <span className="inline-flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400 font-bold shrink-0">
                <CheckCircle2 className="size-3" /> Govt MSME Registered
              </span>
            </div>
          </HeroEntrance>

          {/* Coupon Banner - Shown only while backend confirms FIRST100 redemptions < 100 */}
          {pricing?.first100Available && (
            <HeroEntrance delay={0.32} duration={0.6} className="w-full">
              <div className="mt-3 p-2.5 rounded-2xl bg-gradient-to-r from-amber-500/10 via-amber-50/60 to-amber-500/5 dark:from-amber-500/10 dark:via-[#201d22]/90 dark:to-transparent border border-amber-500/30 w-full flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 backdrop-blur-md shadow-2xs">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="size-7.5 rounded-xl bg-gradient-to-br from-amber-500 to-amber-600 flex items-center justify-center text-white shrink-0 shadow-xs">
                    <Sparkles className="size-3.5" />
                  </div>
                  <div className="text-left min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="text-[10.5px] font-black uppercase tracking-wider text-amber-800 dark:text-amber-300">FIRST100 COUPON</p>
                      <span className="text-[8px] font-black uppercase tracking-wider bg-amber-500/20 text-amber-800 dark:text-amber-300 px-1.5 py-0.5 rounded-full border border-amber-500/30 whitespace-nowrap inline-flex">
                        {pricing.first100Remaining} / {pricing.first100Cap} Left
                      </span>
                    </div>
                    <p className="text-[9.5px] text-slate-600 dark:text-slate-400 font-medium">100% off the certificate fee for the first 100 redemptions!</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setApplyDomain(DOMAINS[0]?.slug)}
                  className="w-full sm:w-auto shrink-0 px-3 py-1.5 rounded-xl bg-[#181619] hover:bg-[#f95c4b] dark:bg-[#f95c4b] text-white text-[10.5px] font-extrabold shadow-sm transition-all duration-200 cursor-pointer flex items-center justify-center gap-1"
                >
                  <span>Apply with FIRST100</span>
                  <ChevronRight className="size-3" />
                </button>
              </div>
            </HeroEntrance>
          )}
        </div>

        {/* Continuous Running Letters Highlights Ticker on Mobile (Full Width at Bottom) */}
        <div className="relative z-20 w-full shrink-0 mt-4">
          <HeroRunningTicker />
        </div>
      </section>

      {/* ─── DESKTOP HERO (lg+) ─── */}
      <div className="hidden lg:block w-full">
        <div className="relative h-screen max-h-screen flex flex-col justify-between overflow-hidden">
          <HeroBackdrop variant="desktop" />
          <section className="relative z-[1] flex-1 pt-20 lg:pt-20 pb-3 flex items-center justify-center overflow-hidden">
            {/* Floating programming language icons across entire hero */}
            <MobileFloatingIcons />
            <div className="mx-auto max-w-7xl px-4 relative z-10 w-full">
              <div className="grid grid-cols-12 gap-8 items-center">

              {/* Left Column: Hero Text Content with Clean, Fast Rendering */}
              <div className="lg:col-span-7 flex flex-col items-start text-left w-full px-2 sm:px-0">

                {/* Internship Platform Badge */}
                <HeroEntrance delay={0.02} duration={0.5}>
                  <div className="mb-3 sm:mb-3.5 inline-flex items-center gap-2 rounded-full border border-[#f95c4b]/25 bg-gradient-to-r from-[#f95c4b]/10 via-[#ee9590]/10 to-[#f95c4b]/5 px-3.5 py-1.5 text-[10px] sm:text-[11px] font-extrabold text-[#f95c4b] dark:text-[#ee9590] shadow-2xs backdrop-blur-md">
                    <span className="relative flex size-2 shrink-0">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#f95c4b] opacity-75" />
                      <span className="relative inline-flex rounded-full size-2 bg-[#f95c4b]" />
                    </span>
                    <span className="tracking-wide">INDIA'S MOST PRACTICAL VIRTUAL INTERNSHIP PLATFORM</span>
                  </div>
                </HeroEntrance>

                {/* Primary Heading with Running Letters Dynamic Animation */}
                <HeroEntrance delay={0.08} duration={0.65}>
                  <h1 className="font-display text-2xl sm:text-4xl lg:text-[44px] xl:text-[50px] leading-[1.12] font-black tracking-tight text-[#181619] dark:text-white text-left break-words">
                    Build Skills.<br />
                    Gain Experience.<br />
                    <HeroRunningLetters
                      words={[
                        "Get Certified.",
                        "Launch Your Career.",
                        "Earn Verified LOR.",
                        "Master Future Tech.",
                        "Land Dream Jobs.",
                      ]}
                    />
                  </h1>
                </HeroEntrance>

                {/* Sub-headline description */}
                <HeroEntrance delay={0.14} duration={0.65}>
                  <p className="mt-2.5 sm:mt-3 max-w-xl text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed text-left font-medium break-words">
                    Skyrovix empowers students and aspiring engineers with hands-on capstone projects, 1-on-1 mentor guidance, and verified MSME credentials that accelerate your tech career.
                  </p>
                </HeroEntrance>

                {/* Checklist items — glassmorphism on dark */}
                <HeroEntrance delay={0.20} duration={0.65} className="w-full max-w-lg">
                  <div className="mt-3 sm:mt-3.5 grid grid-cols-2 gap-1.5 sm:gap-2 max-w-lg w-full min-w-0">
                    {[
                      { label: "Real-world Projects", icon: Code2, desc: "GitHub Tasks", color: "text-[#f95c4b]", bg: "bg-white/90 dark:bg-[#201d22]/90 border-border/60 hover:border-[#f95c4b]/40" },
                      { label: "Mentor Guidance", icon: Users, desc: "1-on-1 Review", color: "text-[#403b42] dark:text-[#ee9590]", bg: "bg-white/90 dark:bg-[#201d22]/90 border-border/60 hover:border-[#f95c4b]/40" },
                      { label: "Certificate & LOR", icon: FileText, desc: "MSME Verified", color: "text-emerald-600 dark:text-emerald-400", bg: "bg-white/90 dark:bg-[#201d22]/90 border-border/60 hover:border-[#f95c4b]/40" },
                      { label: "100% Remote", icon: Globe, desc: "Self Paced", color: "text-[#f95c4b]", bg: "bg-white/90 dark:bg-[#201d22]/90 border-border/60 hover:border-[#f95c4b]/40" },
                    ].map((item, idx) => (
                      <div
                        key={idx}
                        className={`flex items-center gap-2 sm:gap-2.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl border ${item.bg} backdrop-blur-sm transition-all duration-300 shadow-2xs hover:scale-[1.02] hover:-translate-y-0.5 hover:shadow-md cursor-default min-w-0`}
                      >
                        <div className={`size-6 sm:size-7 rounded-lg bg-[#f95c4b]/10 dark:bg-white/10 flex items-center justify-center ${item.color} shrink-0 shadow-2xs`}>
                          <item.icon className="size-3 sm:size-3.5" />
                        </div>
                        <div className="min-w-0">
                          <span className="text-[10.5px] sm:text-xs font-bold text-slate-900 dark:text-white/95 block truncate">{item.label}</span>
                          <span className="text-[8.5px] sm:text-[9.5px] text-muted-foreground font-semibold block">{item.desc}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </HeroEntrance>

                {/* Buttons Row with smooth CSS hover & tap */}
                <HeroEntrance delay={0.26} duration={0.65} className="w-full sm:w-auto">
                  <div className="mt-4 flex flex-row items-center gap-3 w-full sm:w-auto">
                    <Link to="/internship" className="block">
                      <Button size="default" className="motion-btn-hover group h-11 rounded-xl bg-gradient-to-r from-[#f95c4b] to-[#ea5342] hover:opacity-95 text-white border-0 px-6 text-sm font-bold shadow-lg shadow-[#f95c4b]/25 cursor-pointer">
                        Explore Internships <ArrowRight className="ml-1.5 size-4 transition-transform duration-200 group-hover:translate-x-1" />
                      </Button>
                    </Link>
                    <a href="#how-it-works" className="block">
                      <Button size="default" variant="outline" className="h-11 rounded-xl border border-border/70 dark:border-white/15 px-5 text-sm font-bold text-[#181619] dark:text-white hover:bg-white dark:hover:bg-white/10 hover:border-[#f95c4b] transition-all flex items-center justify-center gap-2 bg-white/75 dark:bg-white/5 backdrop-blur-md cursor-pointer hover:-translate-y-0.5 active:scale-95 duration-200 shadow-2xs">
                        <div className="size-5 rounded-full bg-[#f95c4b]/10 dark:bg-white/15 flex items-center justify-center text-[#f95c4b] dark:text-white">
                          <Play className="size-2.5 fill-current ml-0.5" />
                        </div>
                        How It Works
                      </Button>
                    </a>
                  </div>

                  {/* Trust & Social Proof Row with synced rating & student count */}
                  <div className="mt-3 flex flex-wrap items-center gap-2.5 text-xs text-muted-foreground font-medium">
                    {/* Overlapping Student Circle Avatars with 100% centered letters */}
                    <div className="flex -space-x-2 shrink-0 select-none">
                      <div className="size-6.5 rounded-full ring-2 ring-white dark:ring-[#181619] bg-gradient-to-tr from-amber-500 to-orange-500 text-white font-black text-[10.5px] grid place-items-center shadow-xs">
                        <span className="translate-y-[0.5px]">H</span>
                      </div>
                      <div className="size-6.5 rounded-full ring-2 ring-white dark:ring-[#181619] bg-gradient-to-tr from-blue-500 to-indigo-600 text-white font-black text-[10.5px] grid place-items-center shadow-xs">
                        <span className="translate-y-[0.5px]">P</span>
                      </div>
                      <div className="size-6.5 rounded-full ring-2 ring-white dark:ring-[#181619] bg-gradient-to-tr from-emerald-500 to-teal-600 text-white font-black text-[10.5px] grid place-items-center shadow-xs">
                        <span className="translate-y-[0.5px]">S</span>
                      </div>
                      <div className="size-6.5 rounded-full ring-2 ring-white dark:ring-[#181619] bg-gradient-to-tr from-purple-500 to-pink-500 text-white font-black text-[10.5px] grid place-items-center shadow-xs">
                        <span className="translate-y-[0.5px]">R</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {stats?.averageRating && (
                        <>
                          <div className="flex text-amber-500">
                            {[...Array(5)].map((_, i) => (
                              <Star key={i} className="size-3.5 fill-amber-500 text-amber-500" />
                            ))}
                          </div>
                          <span className="font-extrabold text-[#181619] dark:text-white text-xs tabular-nums">
                            <RunningNumber value={stats.averageRating} /> Rating
                          </span>
                        </>
                      )}
                      <span className="text-[11px] text-muted-foreground font-medium tabular-nums">
                        (<RunningNumber value={stats ? stats.studentsEnrolledDisplay : "0"} /> Students)
                      </span>
                    </div>

                    <span className="hidden sm:inline text-muted-foreground/30">•</span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-bold shrink-0">
                      <CheckCircle2 className="size-3.5" /> Govt MSME Registered
                    </span>
                  </div>
                </HeroEntrance>

                {/* Coupon banner - Shown only while backend confirms FIRST100 redemptions < 100 */}
                {pricing?.first100Available && (
                  <HeroEntrance delay={0.32} duration={0.65} className="w-full max-w-lg">
                    <div className="mt-3.5 p-2.5 rounded-xl bg-gradient-to-r from-amber-500/10 via-white/95 to-amber-500/5 dark:from-amber-500/10 dark:via-[#201d22]/90 dark:to-transparent border border-dashed border-amber-500/45 max-w-lg w-full flex flex-row items-center justify-between gap-2.5 backdrop-blur-md shadow-xs min-w-0 transition-all duration-300 hover:shadow-md hover:border-amber-500/70">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="size-8 rounded-lg bg-gradient-to-br from-amber-500 to-amber-600 flex items-center justify-center text-white shrink-0 shadow-xs">
                          <Sparkles className="size-4" />
                        </div>
                        <div className="text-left min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="text-[11px] font-black uppercase tracking-wider text-amber-800 dark:text-amber-300">FIRST100 COUPON</p>
                            <span className="text-[8.5px] font-black uppercase tracking-wider bg-amber-500/20 text-amber-800 dark:text-amber-300 px-1.5 py-0.2 rounded-full border border-amber-500/30">
                              {pricing.first100Remaining} / {pricing.first100Cap} Left
                            </span>
                          </div>
                          <p className="text-[10.5px] text-slate-600 dark:text-slate-400 font-medium truncate">100% off certificate fee for the first 100 redemptions!</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setApplyDomain(DOMAINS[0]?.slug)}
                        className="whitespace-nowrap shrink-0 px-3.5 py-1.5 rounded-lg bg-[#181619] hover:bg-[#f95c4b] dark:bg-[#f95c4b] text-white text-xs font-extrabold shadow-sm transition-all duration-200 cursor-pointer hover:scale-105 active:scale-95 flex items-center gap-1"
                      >
                        <span>Apply with FIRST100</span>
                        <ChevronRight className="size-3" />
                      </button>
                    </div>
                  </HeroEntrance>
                )}

              </div>

              {/* Right Column: Dynamic Graphic & Stats overlay */}
              <div className="lg:col-span-5 flex flex-col items-center relative w-full lg:mt-0 mt-6">

                {/* Student team image - clean entrance + luminous studio stage */}
                <HeroEntrance delay={0.14} duration={0.75} className="w-full flex items-center justify-center">
                  <div className="relative w-full max-w-[480px] sm:max-w-[520px] lg:max-w-[530px] xl:max-w-[560px] flex items-center justify-center">
                  {/* Soft luminous coral/amber studio glow anchoring the hero graphic */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-6 inset-y-4 rounded-full blur-3xl opacity-80 dark:opacity-60"
                    style={{
                      background:
                        "radial-gradient(circle at 52% 48%, rgba(249, 92, 75, 0.22) 0%, rgba(251, 146, 60, 0.13) 45%, rgba(139, 92, 246, 0.08) 75%, transparent 100%)",
                    }}
                  />
                  <img
                    src={heroTeamImage}
                    alt="Skyrovix Interns"
                    width={612}
                    height={408}
                    loading="eager"
                    fetchPriority="high"
                    decoding="sync"
                    className="relative z-10 w-full max-w-[360px] sm:max-w-[460px] lg:max-w-[500px] xl:max-w-[540px] h-auto object-contain select-none pointer-events-none drop-shadow-sm"
                  />

                  {/* Floating Badge Cards positioned cleanly around the student visual */}
                  {/* Live Projects — left side */}
                  <div className="animate-float-badge-1 absolute top-[26%] -left-2 sm:-left-6 lg:-left-10 xl:-left-12 bg-white/95 dark:bg-[#201d22] border border-[#f95c4b]/20 dark:border-white/10 rounded-xl p-2 shadow-lg backdrop-blur-md flex items-center gap-2 z-20 cursor-default hover:scale-105 transition-transform duration-200">
                    <div className="size-7 rounded-lg bg-[#f95c4b]/10 flex items-center justify-center text-[#f95c4b] font-bold shrink-0 shadow-2xs"><Rocket className="size-3.5" /></div>
                    <span className="text-[10.5px] font-bold text-gray-800 dark:text-gray-200 whitespace-nowrap">5–20 Live Projects</span>
                  </div>

                  {/* QR Instant Verify — top center */}
                  <div className="animate-float-badge-2 absolute -top-3 sm:-top-5 left-1/2 -translate-x-1/2 bg-white/95 dark:bg-[#201d22] border border-[#f95c4b]/20 dark:border-white/10 rounded-xl p-2 shadow-lg backdrop-blur-md flex items-center gap-2 z-20 whitespace-nowrap cursor-default hover:scale-105 transition-transform duration-200">
                    <div className="size-7 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-600 dark:text-emerald-400 font-bold shrink-0 shadow-2xs"><ShieldCheck className="size-3.5" /></div>
                    <span className="text-[10.5px] font-bold text-gray-800 dark:text-gray-200">QR Instant Verify</span>
                  </div>

                  {/* Instant Offer Letter — right side top */}
                  <div className="animate-float-badge-3 absolute top-[18%] -right-2 sm:-right-6 lg:-right-10 xl:-right-12 bg-white/95 dark:bg-[#201d22] border border-[#f95c4b]/20 dark:border-white/10 rounded-xl p-2 shadow-lg backdrop-blur-md flex items-center gap-2 z-20 cursor-default hover:scale-105 transition-transform duration-200">
                    <div className="size-7 rounded-lg bg-[#f95c4b]/10 flex items-center justify-center text-[#f95c4b] font-bold shrink-0 shadow-2xs"><FileCheck className="size-3.5" /></div>
                    <span className="text-[10.5px] font-bold text-gray-800 dark:text-gray-200 whitespace-nowrap">Instant Offer Letter</span>
                  </div>

                  {/* MSME Registered — right side bottom */}
                  <div className="animate-float-badge-4 absolute bottom-[24%] -right-2 sm:-right-6 lg:-right-10 xl:-right-12 bg-white/95 dark:bg-[#201d22] border border-[#f95c4b]/20 dark:border-white/10 rounded-xl p-2 shadow-lg backdrop-blur-md flex items-center gap-2 z-20 cursor-default hover:scale-105 transition-transform duration-200">
                    <div className="size-7 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-600 dark:text-amber-400 font-bold shrink-0 shadow-2xs"><Award className="size-3.5" /></div>
                    <span className="text-[10.5px] font-bold text-gray-800 dark:text-gray-200 whitespace-nowrap">MSME UDYAM Listed</span>
                  </div>
                </div>
                </HeroEntrance>

                {/* Statistics Card — 2×2 on mobile, 4-col on sm+ with compact padding */}
                <HeroEntrance delay={0.30} duration={0.65} className="relative z-30 w-full mt-2 sm:mt-2.5">
                  <div className="relative z-30 w-full bg-white dark:bg-[#201d22] rounded-2xl border border-[#e5e7eb] dark:border-white/10 shadow-[0_10px_30px_rgba(0,0,0,0.06)] grid grid-cols-2 sm:grid-cols-4 max-w-xl overflow-hidden backdrop-blur-md">
                    {/* Students Enrolled */}
                    <div className="text-center flex flex-col items-center justify-center py-2.5 sm:py-3 px-1.5 border-r border-b sm:border-b-0 border-slate-100 dark:border-slate-800/80 transition-colors duration-200 hover:bg-slate-50/50 dark:hover:bg-white/5">
                      <div className="size-7 sm:size-8 rounded-full bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 mb-1">
                        <Users className="size-3.5 sm:size-4" />
                      </div>
                      <div className="text-sm sm:text-base font-extrabold text-[#181619] dark:text-white leading-tight tracking-tight">
                        <RunningNumber value={stats?.studentsEnrolledDisplay || "1,077+"} />
                      </div>
                      <div className="mt-0.5 text-[9.5px] sm:text-[10px] text-muted-foreground font-bold leading-tight">Students Enrolled</div>
                    </div>

                    {/* Internship Domains */}
                    <div className="text-center flex flex-col items-center justify-center py-2.5 sm:py-3 px-1.5 border-b sm:border-b-0 sm:border-r border-slate-100 dark:border-slate-800/80 transition-colors duration-200 hover:bg-slate-50/50 dark:hover:bg-white/5">
                      <div className="size-7 sm:size-8 rounded-full bg-emerald-50 dark:bg-emerald-900/30 flex items-center justify-center text-emerald-600 mb-1">
                        <Briefcase className="size-3.5 sm:size-4" />
                      </div>
                      <div className="text-sm sm:text-base font-extrabold text-[#181619] dark:text-white leading-tight tracking-tight">
                        <RunningNumber value={stats?.internshipDomainsDisplay || "25+"} />
                      </div>
                      <div className="mt-0.5 text-[9.5px] sm:text-[10px] text-muted-foreground font-bold leading-tight">Internship Domains</div>
                    </div>

                    {/* Projects Available */}
                    <div className="text-center flex flex-col items-center justify-center py-2.5 sm:py-3 px-1.5 border-r border-slate-100 dark:border-slate-800/80 transition-colors duration-200 hover:bg-slate-50/50 dark:hover:bg-white/5">
                      <div className="size-7 sm:size-8 rounded-full bg-purple-50 dark:bg-purple-900/30 flex items-center justify-center text-purple-600 mb-1">
                        <Code2 className="size-3.5 sm:size-4" />
                      </div>
                      <div className="text-sm sm:text-base font-extrabold text-[#181619] dark:text-white leading-tight tracking-tight">
                        <RunningNumber value={stats?.projectsAvailableDisplay || "175+"} />
                      </div>
                      <div className="mt-0.5 text-[9.5px] sm:text-[10px] text-muted-foreground font-bold leading-tight">Projects Available</div>
                    </div>

                    {/* Average Rating */}
                    <div className="text-center flex flex-col items-center justify-center py-2.5 sm:py-3 px-1.5 transition-colors duration-200 hover:bg-slate-50/50 dark:hover:bg-white/5">
                      <div className="size-7 sm:size-8 rounded-full bg-amber-50 dark:bg-amber-900/30 flex items-center justify-center text-amber-500 mb-1">
                        <Star className="size-3.5 sm:size-4 fill-amber-500" />
                      </div>
                      <div className="text-sm sm:text-base font-extrabold text-[#181619] dark:text-white leading-tight tracking-tight">
                        <RunningNumber value={stats?.averageRating || "—"} />
                      </div>
                      <div className="mt-0.5 text-[9.5px] sm:text-[10px] text-muted-foreground font-bold leading-tight">Average Rating</div>
                    </div>
                  </div>
                </HeroEntrance>

              </div>
            </div>
          </div>
        </section>

        {/* Continuous Running Letters Highlights Ticker */}
        <HeroRunningTicker />
      </div>
    </div>

      {/* ─── OUR IMPACT (TRUSTED BY STUDENTS, BUILT FOR A BETTER FUTURE) ─── */}
      <Reveal delay={0.1}>
        <section
          onMouseEnter={() => setImpactPaused(true)}
          onMouseLeave={() => setImpactPaused(false)}
          className="relative border-b border-[#e5e7eb] dark:border-white/10 bg-gradient-to-b from-[#faf8f2] via-white to-white dark:from-[#181619] dark:via-[#161418] dark:to-[#181619] py-14 sm:py-18 lg:py-20 overflow-hidden z-10"
        >
          {/* Soft ambient decorative shapes in Skyrovix signature coral brand colors */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-24 size-80 sm:size-96 rounded-full bg-gradient-to-tr from-[#f95c4b]/15 via-[#ee9590]/10 to-transparent dark:from-[#f95c4b]/10 blur-2xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -right-20 size-72 sm:size-80 rounded-full bg-[#f95c4b]/10 dark:bg-[#ee9590]/10 blur-3xl"
          />

          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              {/* Left Column: Interactive Impact Pillars + Live Spotlight */}
              <div className="lg:col-span-7 flex flex-col items-start text-left">
                {/* Badge + Horizontal Line */}
                <div className="flex items-center gap-3.5">
                  <span className="inline-flex items-center px-4 py-1.5 rounded-full text-[11px] sm:text-xs font-black uppercase tracking-wider bg-[#f95c4b]/10 text-[#f95c4b] dark:text-[#ee9590] border border-[#f95c4b]/20 shadow-2xs">
                    OUR IMPACT
                  </span>
                  <span
                    aria-hidden="true"
                    className="w-10 sm:w-12 h-[2.5px] rounded-full bg-[#f95c4b] dark:bg-[#ee9590]"
                  />
                </div>

                {/* Main Heading */}
                <h2 className="mt-5 text-3xl sm:text-4xl md:text-5xl lg:text-[3.25rem] font-black tracking-tight text-slate-900 dark:text-white leading-[1.14]">
                  Trusted by Students,
                  <br />
                  Built for a{" "}
                  <span className="relative inline-block bg-gradient-to-r from-[#f95c4b] via-[#f95c4b] to-[#ee9590] bg-clip-text text-transparent">
                    Better Future
                    <svg
                      className="absolute -bottom-2.5 sm:-bottom-3 left-0 w-[104%] h-3 sm:h-3.5 text-[#f95c4b] dark:text-[#ee9590] pointer-events-none overflow-visible"
                      viewBox="0 0 250 14"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      aria-hidden="true"
                    >
                      <path
                        d="M3 11C55 4.5 175 4 247 9.5"
                        stroke="currentColor"
                        strokeWidth="3.6"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>
                </h2>

                {/* Description */}
                <p className="mt-5 text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed font-normal max-w-xl">
                  SKYROVIX empowers students with industry-relevant skills, real-world projects, and verified credentials — explore our three-step journey below.
                </p>

                {/* Interactive Learn | Build | Grow Tabs */}
                <div className="mt-7 flex flex-wrap items-center gap-2.5 sm:gap-3" role="tablist" aria-label="Skyrovix journey stages">
                  {(["learn", "build", "grow"] as ImpactStageId[]).map((stageId, idx) => {
                    const active = impactStage === stageId;
                    const Icon = stageId === "learn" ? GraduationCap : stageId === "build" ? Code2 : Rocket;
                    const label = IMPACT_STAGES[stageId].label;
                    return (
                      <button
                        key={stageId}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => selectImpactStage(stageId)}
                        className={`flex items-center gap-2.5 px-3.5 py-2 rounded-full border transition-all duration-300 cursor-pointer ${
                          active
                            ? "bg-[#181619] text-white border-[#181619] dark:bg-[#f95c4b] dark:border-[#f95c4b] shadow-md shadow-[#f95c4b]/15 scale-[1.03]"
                            : "bg-white/90 dark:bg-[#201d22] text-slate-700 dark:text-slate-200 border-[#f95c4b]/20 hover:border-[#f95c4b]/60 hover:bg-[#faf8f2]"
                        }`}
                      >
                        <span
                          className={`size-8 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                            active
                              ? "bg-[#f95c4b] text-white dark:bg-[#181619]"
                              : "bg-[#f95c4b]/10 text-[#f95c4b] dark:text-[#ee9590]"
                          }`}
                        >
                          <Icon className="size-4 stroke-[2.2]" />
                        </span>
                        <span className="text-left leading-tight pr-1">
                          <span className={`block text-[9px] font-mono uppercase tracking-wider ${active ? "text-[#ee9590] dark:text-white/80" : "text-slate-400"}`}>
                            0{idx + 1}
                          </span>
                          <span className="text-xs sm:text-sm font-extrabold">{label}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Interactive Stage Spotlight Card */}
                {(() => {
                  const stage = IMPACT_STAGES[impactStage];
                  return (
                    <div className="mt-5 w-full max-w-xl rounded-2xl border border-[#f95c4b]/20 bg-white/95 dark:bg-[#201d22]/90 p-5 shadow-sm transition-all duration-300">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[10px] font-black tracking-[0.16em] uppercase text-[#f95c4b]">
                          {stage.step} • {stage.label}
                        </span>
                        <div className="flex items-center gap-1">
                          {(["learn", "build", "grow"] as ImpactStageId[]).map((dot) => (
                            <button
                              key={dot}
                              type="button"
                              aria-label={`Select ${dot} stage`}
                              onClick={() => selectImpactStage(dot)}
                              className={`h-1.5 rounded-full transition-all cursor-pointer ${
                                impactStage === dot ? "w-5 bg-[#f95c4b]" : "w-1.5 bg-slate-300 dark:bg-slate-600 hover:bg-[#f95c4b]/50"
                              }`}
                            />
                          ))}
                        </div>
                      </div>

                      <h3 className="mt-1.5 text-base sm:text-lg font-extrabold text-[#181619] dark:text-white">
                        {stage.headline}
                      </h3>
                      <p className="mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        {stage.description}
                      </p>

                      <div className="mt-3.5 flex flex-wrap gap-2">
                        {stage.highlights.map((h) => (
                          <span
                            key={h}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#faf8f2] dark:bg-white/5 border border-[#f95c4b]/15 text-[#181619] dark:text-slate-200"
                          >
                            <CheckCircle2 className="size-3 text-[#f95c4b]" />
                            {h}
                          </span>
                        ))}
                      </div>

                      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
                        <Link
                          to={stage.ctaTo as any}
                          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-[#f95c4b] hover:text-[#d94b3b] transition-colors group"
                        >
                          <span>{stage.ctaLabel}</span>
                          <ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                        </Link>
                        <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400 font-semibold">
                          <span><RunningNumber value={stats ? stats.studentsEnrolledDisplay : "0"} /> Learners</span>
                          <span>•</span>
                          <span><RunningNumber value={stats ? stats.collegesCountDisplay : "0"} /> Campuses</span>
                          {stats?.averageRating && (
                            <>
                              <span>•</span>
                              <span><RunningNumber value={stats.averageRating} /> ★</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Right Column: Interactive Flying Rocket Stage */}
              <div className="lg:col-span-5 w-full flex items-center justify-center">
                <Suspense fallback={<div className="h-48 w-48" />}>
                  <FlyingRocketAnimation
                    activeStage={impactStage}
                    onSelectStage={selectImpactStage}
                  />
                </Suspense>
              </div>
            </div>
          </div>
        </section>
      </Reveal>

      {/* ─── STUDENT CAMPUSES MARQUEE (Right-to-Left, Community Representation Only) ─── */}
      {STUDENT_CAMPUS_LOGOS.length > 0 && (
        <section className="py-12 sm:py-16 border-b border-[#e5e7eb]/70 dark:border-white/10 bg-[#faf8f2]/70 dark:bg-[#181619]/60 overflow-hidden relative z-10">
          <div className="mx-auto max-w-6xl px-4 text-center mb-8">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#f95c4b]/25 bg-[#f95c4b]/10 px-3.5 py-1 text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#f95c4b] dark:text-[#ee9590] mb-3">
              <GraduationCap className="size-3.5 text-[#f95c4b]" />
              <span>STUDENT COMMUNITY • 70+ CAMPUSES ACROSS INDIA</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#181619] dark:text-white">
              Students From{" "}
              <span className="text-[#f95c4b]">Campuses Across India</span>
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
              Learners from engineering, arts, and science institutions across India independently enroll in Skyrovix to gain hands-on internship and project experience.
            </p>
          </div>

          <div className="space-y-4">
            {/* Row 1: Right-to-Left */}
            <div className="college-marquee-container py-1">
              <div
                className="college-marquee-track items-center gap-4 sm:gap-5 px-3"
                style={{ animationDuration: "62s" }}
              >
                {[0, 1].map((dupIdx) => (
                  <div
                    key={dupIdx}
                    aria-hidden={dupIdx === 1}
                    className="flex items-center gap-4 sm:gap-5 shrink-0"
                  >
                    {STUDENT_CAMPUS_ROW_1.map((item) => (
                      <div
                        key={`r1-${dupIdx}-${item.id}`}
                        title={item.name}
                        className="h-22 sm:h-25 w-[170px] sm:w-[198px] px-3.5 py-2.5 rounded-2xl bg-white border border-[#f95c4b]/15 shadow-xs hover:border-[#f95c4b]/45 hover:shadow-md transition-all duration-300 flex flex-col items-center justify-center gap-1.5 shrink-0 text-center"
                      >
                        <img
                          src={item.src}
                          alt={dupIdx === 0 ? `${item.name} emblem` : ""}
                          loading="lazy"
                          decoding="async"
                          className="h-10 sm:h-12 w-auto max-w-[140px] object-contain shrink-0"
                        />
                        <span className="text-[10.5px] sm:text-[11px] font-bold text-[#181619] leading-tight line-clamp-1 w-full">
                          {item.name}
                        </span>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>

            {/* Row 2: Left-to-Right */}
            <div className="college-marquee-container py-1">
              <div
                className="college-marquee-track-reverse items-center gap-4 sm:gap-5 px-3"
                style={{ animationDuration: "62s" }}
              >
                {[0, 1].map((dupIdx) => (
                  <div
                    key={dupIdx}
                    aria-hidden={dupIdx === 1}
                    className="flex items-center gap-4 sm:gap-5 shrink-0"
                  >
                    {STUDENT_CAMPUS_ROW_2.map((item) => (
                      <div
                        key={`r2-${dupIdx}-${item.id}`}
                        title={item.name}
                        className="h-22 sm:h-25 w-[170px] sm:w-[198px] px-3.5 py-2.5 rounded-2xl bg-white border border-[#f95c4b]/15 shadow-xs hover:border-[#f95c4b]/45 hover:shadow-md transition-all duration-300 flex flex-col items-center justify-center gap-1.5 shrink-0 text-center"
                      >
                        <img
                          src={item.src}
                          alt={dupIdx === 0 ? `${item.name} emblem` : ""}
                          loading="lazy"
                          decoding="async"
                          className="h-10 sm:h-12 w-auto max-w-[140px] object-contain shrink-0"
                        />
                        <span className="text-[10.5px] sm:text-[11px] font-bold text-[#181619] leading-tight line-clamp-1 w-full">
                          {item.name}
                        </span>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="mx-auto max-w-4xl px-4 mt-6 text-center">
            <p className="text-[10.5px] sm:text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              *Logos shown above reflect colleges attended by enrolled learners and alumni on the platform. Skyrovix operates independently and does not claim official institutional partnership or endorsement.
            </p>
          </div>
        </section>
      )}

      {/* ─── COMPACT ABOUT ─── */}
      <section className="py-20 sm:py-24 overflow-hidden relative z-10">
        <div className="mx-auto max-w-6xl px-4">
          <Reveal>
            <div className="relative rounded-3xl border border-border/60 bg-gradient-to-br from-[#faf8f2] via-white to-white dark:from-[#201d22] dark:via-[#181619] dark:to-[#181619] p-8 sm:p-12 border-[#e5e7eb] dark:border-white/10 shadow-lg">
              <div className="absolute -top-20 -right-20 size-60 rounded-full bg-blue-500/5 blur-3xl" />
              <div className="relative grid items-center gap-8 sm:grid-cols-2">
                <div>
                  <p className="inline-flex items-center gap-1.5 rounded-full border border-[#f95c4b]/20 bg-[#f95c4b]/10 px-3.5 py-1 text-xs font-bold tracking-widest text-[#f95c4b] dark:text-[#ee9590] uppercase mb-5">About Skyrovix</p>
                  <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-800 dark:text-white">
                    MSME-registered. <span className="bg-gradient-to-r from-[#f95c4b] to-[#ee9590] bg-clip-text text-transparent">Student-built.</span>
                  </h2>
                  <p className="mt-4 text-sm sm:text-base text-muted-foreground leading-relaxed font-medium">
                    Skyrovix runs a task-based virtual internship program across {stats?.internshipDomainsDisplay || "25+"} domains. Apply free, get
                    an instant offer letter and ID card, complete {stats ? stats.projectsAvailableDisplay : "real"} projects, earn a QR-verified
                    certificate.
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  {[
                    { value: stats ? stats.internshipDomainsDisplay : String(DOMAINS.length), label: "Domains", color: "text-violet-600 dark:text-violet-400", bg: "bg-violet-50/50 dark:bg-violet-950/20" },
                    { value: stats ? stats.projectsAvailableDisplay : "0", label: "Projects", color: "text-emerald-600 dark:text-emerald-400", bg: "bg-emerald-50/50 dark:bg-emerald-950/20" },
                    { value: "100%", label: "Online", color: "text-blue-600 dark:text-blue-400", bg: "bg-blue-50/50 dark:bg-blue-950/20" },
                    { value: stats ? stats.collegesCountDisplay : "0", label: "Colleges", color: "text-amber-600 dark:text-amber-400", bg: "bg-amber-50/50 dark:bg-amber-950/20" },
                  ].map((s) => (
                    <div
                      key={s.label}
                      className="group rounded-2xl border border-slate-200/50 dark:border-slate-800/60 bg-white/70 dark:bg-[#201d22]/70 p-4 text-center shadow-sm hover:shadow-md transition-all duration-300 cursor-default hover:-translate-y-1"
                    >
                      <div className={`text-2xl font-black ${s.color}`}>
                        <RunningNumber value={s.value} />
                      </div>
                      <div className="text-[11px] text-muted-foreground font-bold mt-1 uppercase tracking-wider">{s.label}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>


      {/* ─── HOW IT WORKS ─── */}
      <section id="how-it-works" className="border-y border-[#e5e7eb] dark:border-white/10 bg-[#faf8f2] dark:bg-[#181619] py-20 sm:py-24 relative z-10 scroll-mt-20">
        <div className="mx-auto max-w-7xl px-4">
          <Reveal>
            <div className="mx-auto mb-12 max-w-2xl text-center">
              <Badge variant="secondary" className="mb-4 px-4 py-1.5 text-xs font-semibold rounded-full border border-border/60 uppercase tracking-widest text-[#f95c4b] dark:text-[#ee9590] bg-[#f95c4b]/10 border-[#f95c4b]/20">
                How it works
              </Badge>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                Your journey to certification
              </h2>
              <p className="mt-3 text-sm sm:text-base text-muted-foreground font-medium">
                A transparent 5-step path from free registration to QR-verified certification. Click any step to inspect details.
              </p>
            </div>
          </Reveal>

          {/* Connected Step Cards Pipeline */}
          <div className="relative">
            {/* Desktop connecting track bar behind cards */}
            <div
              aria-hidden="true"
              className="hidden lg:block pointer-events-none absolute top-[52px] left-[8%] right-[8%] h-1 rounded-full bg-slate-200/80 dark:bg-white/10 z-0 overflow-hidden"
            >
              <div
                className="h-full bg-gradient-to-r from-[#f95c4b] via-[#ee9590] to-emerald-500 transition-all duration-500 ease-out rounded-full"
                style={{ width: `${(activeJourneyStep / Math.max(1, steps.length - 1)) * 100}%` }}
              />
            </div>

            <Stagger className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 sm:gap-5 relative z-10 items-stretch" staggerDelay={0.07}>
              {steps.map((s, i) => {
                const isActive = activeJourneyStep === i;
                const isPassed = i <= activeJourneyStep;
                return (
                  <button
                    key={s.title}
                    type="button"
                    onClick={() => setActiveJourneyStep(i)}
                    aria-pressed={isActive}
                    className={`group relative flex flex-col justify-between text-left h-full overflow-hidden rounded-2xl border p-5 sm:p-6 transition-all duration-300 cursor-pointer ${
                      isActive
                        ? "border-[#f95c4b] bg-white dark:bg-[#201d22] shadow-xl shadow-[#f95c4b]/10 -translate-y-1"
                        : "border-slate-200/80 dark:border-white/10 bg-white/95 dark:bg-[#201d22]/90 shadow-xs hover:shadow-lg hover:-translate-y-0.5 hover:border-[#f95c4b]/40"
                    }`}
                  >
                    {/* Subtle Top-Right Pastel Corner Accent */}
                    <div
                      aria-hidden="true"
                      className={`pointer-events-none absolute -top-9 -right-9 size-24 rounded-full ${s.cornerTint} transition-transform duration-500 ${
                        isActive ? "scale-115" : "group-hover:scale-110"
                      }`}
                    />

                    <div className="relative z-10 w-full">
                      {/* Header Row: Gradient Icon Tile + Clean Step Pill */}
                      <div className="flex items-center justify-between gap-2 mb-4">
                        <div
                          className={`size-11 rounded-xl bg-gradient-to-br ${s.iconBg} text-white flex items-center justify-center shadow-md transition-transform duration-300 ${
                            isActive ? "scale-105" : "group-hover:scale-105"
                          }`}
                        >
                          <s.icon className="size-5" />
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider transition-colors ${
                            isActive
                              ? "bg-[#f95c4b] text-white"
                              : isPassed
                              ? "bg-[#f95c4b]/15 text-[#f95c4b]"
                              : "bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300"
                          }`}
                        >
                          Step 0{i + 1}
                        </span>
                      </div>

                      <h3 className="font-bold text-[#181619] dark:text-white transition-colors duration-200 group-hover:text-[#f95c4b] dark:group-hover:text-[#ee9590] text-[15px] leading-snug">
                        {s.title}
                      </h3>
                      <p className="mt-2 text-xs text-muted-foreground leading-relaxed font-medium">
                        {s.desc}
                      </p>
                    </div>

                    <div className="relative z-10 mt-4 pt-3 border-t border-slate-100 dark:border-white/10 w-full flex items-center justify-between">
                      <span className="text-[10.5px] font-bold text-slate-500 dark:text-slate-400">
                        {s.timing}
                      </span>
                      <ChevronRight
                        className={`size-3.5 transition-transform duration-200 ${
                          isActive
                            ? "text-[#f95c4b] translate-x-0.5"
                            : "text-slate-400 group-hover:text-[#f95c4b] group-hover:translate-x-0.5"
                        }`}
                      />
                    </div>
                  </button>
                );
              })}
            </Stagger>
          </div>

          {/* Interactive Selected Step Detail Strip */}
          {(() => {
            const active = steps[activeJourneyStep] ?? steps[0];
            return (
              <div className="mt-6 rounded-2xl border border-[#f95c4b]/20 bg-white dark:bg-[#201d22] p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start sm:items-center gap-3.5">
                  <div className={`size-10 rounded-xl bg-gradient-to-br ${active.iconBg} text-white flex items-center justify-center shrink-0 shadow-sm`}>
                    <active.icon className="size-4.5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#f95c4b]">
                        Step 0{activeJourneyStep + 1} Details
                      </span>
                      <span className="size-1 rounded-full bg-slate-300 dark:bg-white/20" />
                      <span className="text-[11px] font-semibold text-muted-foreground">
                        {active.timing}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm font-semibold text-[#181619] dark:text-white mt-0.5">
                      {active.summary}
                    </p>
                  </div>
                </div>

                <Button
                  asChild
                  size="sm"
                  className="w-full sm:w-auto justify-center shrink-0 rounded-xl bg-[#181619] hover:bg-[#2b272d] dark:bg-[#f95c4b] dark:hover:bg-[#e04838] text-white font-bold text-xs h-10 sm:h-9 px-4"
                >
                  <Link to={active.to}>
                    {active.ctaLabel}
                    <ArrowRight className="ml-1.5 size-3.5" />
                  </Link>
                </Button>
              </div>
            );
          })()}
        </div>
      </section>

      {/* ─── INDUSTRY & ECOSYSTEM PARTNERS ─── */}
      <Reveal delay={0.15}>
        <section className="border-b border-border/30 bg-white/50 dark:bg-slate-950/10 py-8 sm:py-10 relative z-10">
          <div className="mx-auto max-w-7xl px-4 flex flex-col lg:flex-row items-center justify-between gap-6 lg:gap-8">
            {/* Left Title */}
            <div className="text-center lg:text-left shrink-0 max-w-[280px]">
              <p className="text-[11px] sm:text-[12px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 leading-tight">
                Our Official Strategic &amp; Ecosystem Partners
              </p>
            </div>

            {/* Right Logos Only Container */}
            <div className="flex items-center justify-center lg:justify-start gap-8 sm:gap-14 flex-wrap w-full lg:max-w-4xl">
              <img
                src={skyrovixLogo}
                alt="Skyrovix IT Solutions"
                width={48}
                height={48}
                loading="lazy"
                decoding="async"
                className="h-9 sm:h-12 w-auto object-contain transition-all duration-300 hover:scale-105 opacity-90 hover:opacity-100 dark:hidden"
              />
              <img
                src={skyrovixLogoWhite}
                alt="Skyrovix IT Solutions"
                width={48}
                height={48}
                loading="lazy"
                decoding="async"
                className="h-9 sm:h-12 w-auto object-contain transition-all duration-300 hover:scale-105 opacity-90 hover:opacity-100 hidden dark:block"
              />
              <img
                src={vinixLogo}
                alt="Vinix Partner"
                width={100}
                height={44}
                loading="lazy"
                decoding="async"
                className="h-8 sm:h-11 w-auto object-contain transition-all duration-300 hover:scale-105 opacity-90 hover:opacity-100 dark:brightness-110"
              />
              <img
                src={yrTechLogo}
                alt="YR Tech"
                width={72}
                height={48}
                loading="lazy"
                decoding="async"
                className="h-9 sm:h-12 w-auto object-contain transition-all duration-300 hover:scale-105 opacity-90 hover:opacity-100 dark:brightness-110"
              />
            </div>
          </div>
        </section>
      </Reveal>

      {/* ─── WHY SKYROVIX ─── */}
      <section className="py-14 sm:py-24 relative z-10 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] dark:bg-[radial-gradient(#2e2a32_1px,transparent_1px)] [background-size:20px_20px]">
        <div className="mx-auto max-w-7xl px-4">
          <Reveal>
            <div className="mx-auto mb-10 sm:mb-14 max-w-2xl text-center">
              <Badge variant="secondary" className="mb-3 sm:mb-4 px-4 py-1.5 text-xs font-semibold rounded-full border border-border/60 uppercase tracking-widest text-[#f95c4b] dark:text-[#ee9590] bg-[#f95c4b]/10 border-[#f95c4b]/20">Why Skyrovix</Badge>
              <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-800 dark:text-white">Built differently</h2>
              <p className="mt-2.5 sm:mt-3 text-sm sm:text-base text-muted-foreground font-medium">Everything you need to launch your career — in one platform.</p>
            </div>
          </Reveal>
          <Stagger className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6" staggerDelay={0.07}>
            {[
              {
                icon: Briefcase,
                title: "Real Projects",
                desc: "Build portfolio-grade work, not toy assignments. Every task ships production-quality code.",
                iconBg: "from-sky-400 to-blue-600 shadow-blue-500/25",
                cornerTint: "bg-sky-50/90 dark:bg-sky-500/10",
                ctaText: "Explore Projects",
                ctaColor: "text-sky-600 dark:text-sky-400",
                to: "/projects" as const,
              },
              {
                icon: MessageSquare,
                title: "Mentor Reviews",
                desc: "Get detailed feedback on every submission. Revise, improve, and ship better work.",
                iconBg: "from-rose-400 to-[#f95c4b] shadow-rose-500/25",
                cornerTint: "bg-rose-50/90 dark:bg-rose-500/10",
                ctaText: "View Reviews",
                ctaColor: "text-[#f95c4b] dark:text-[#ee9590]",
                to: "/reviews" as const,
              },
              {
                icon: Clock,
                title: "Self-Paced",
                desc: "Learn on your schedule across 1, 2, 3, or 6-month tracks — it's up to you.",
                iconBg: "from-violet-400 to-purple-600 shadow-purple-500/25",
                cornerTint: "bg-violet-50/90 dark:bg-violet-500/10",
                ctaText: "Start Anytime",
                ctaColor: "text-violet-600 dark:text-violet-400",
                to: "/internship" as const,
              },
              {
                icon: Award,
                title: "Verified Certificate",
                desc: "Every certificate has a unique ID and QR code. Share it with recruiters instantly.",
                iconBg: "from-emerald-400 to-teal-600 shadow-emerald-500/25",
                cornerTint: "bg-emerald-50/90 dark:bg-emerald-500/10",
                ctaText: "Verify Now",
                ctaColor: "text-emerald-600 dark:text-emerald-400",
                to: "/verify-certificate" as const,
              },
              {
                icon: ShieldCheck,
                title: "MSME Registered",
                desc: "Issued by a registered IT company. Adds real weight to your resume and LinkedIn.",
                iconBg: "from-[#f95c4b] to-orange-500 shadow-[#f95c4b]/25",
                cornerTint: "bg-orange-50/90 dark:bg-orange-500/10",
                ctaText: "About Skyrovix",
                ctaColor: "text-[#f95c4b] dark:text-[#ee9590]",
                to: "/about" as const,
              },
              {
                icon: IndianRupee,
                title: "No Hidden Fees",
                desc: `Apply and start for free. Pay only nominal fee (from ₹${certFee}) as per your plan at certification — no strings attached.`,
                iconBg: "from-blue-500 to-indigo-600 shadow-indigo-500/25",
                cornerTint: "bg-indigo-50/90 dark:bg-indigo-500/10",
                ctaText: "Browse Tracks",
                ctaColor: "text-indigo-600 dark:text-indigo-400",
                to: "/internship" as const,
              },
            ].map((b) => (
              <Link
                key={b.title}
                to={b.to}
                className="group relative flex flex-col justify-between h-full overflow-hidden rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#201d22] p-6 sm:p-7 shadow-xs hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
              >
                {/* Signature Top-Right Pastel Quarter-Circle Corner */}
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute -top-10 -right-10 size-28 sm:size-32 rounded-full ${b.cornerTint} transition-transform duration-500 group-hover:scale-110`}
                />

                <div className="relative z-10">
                  <div className={`grid size-12 place-items-center rounded-xl bg-gradient-to-br ${b.iconBg} text-white shadow-md transition-transform duration-300 group-hover:scale-105`}>
                    <b.icon className="size-5.5" />
                  </div>
                  <h3 className="mt-5 font-bold text-gray-900 dark:text-white transition-colors duration-300 group-hover:text-[#f95c4b] dark:group-hover:text-[#ee9590] text-base">
                    {b.title}
                  </h3>
                  <p className="mt-2 text-xs sm:text-sm text-muted-foreground leading-relaxed font-medium">
                    {b.desc}
                  </p>
                </div>

                <div className={`relative z-10 mt-5 inline-flex items-center gap-1.5 text-xs font-bold ${b.ctaColor}`}>
                  <span>{b.ctaText}</span>
                  <ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                </div>
              </Link>
            ))}
          </Stagger>
        </div>
      </section>

      {/* ─── DOMAINS ─── */}
      <section className="border-y border-[#e5e7eb] dark:border-white/10 bg-[#faf8f2] dark:bg-[#181619] py-14 sm:py-24 relative z-10 overflow-hidden">
        <div className="mx-auto max-w-7xl px-4">
          <Reveal>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 sm:gap-6 mb-8 sm:mb-12">
              <div className="max-w-2xl text-left">
                <Badge variant="secondary" className="mb-3 px-4 py-1.5 text-xs font-semibold rounded-full border uppercase tracking-widest text-[#f95c4b] dark:text-[#ee9590] bg-[#f95c4b]/10 border-[#f95c4b]/20">
                  Domains
                </Badge>
                <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                  Explore Internship Domains
                </h2>
                <p className="mt-2 sm:mt-2.5 text-sm sm:text-base text-muted-foreground font-medium">
                  Select a specialization track to view real-world projects or apply immediately in 60 seconds.
                </p>
              </div>
              <Button
                asChild
                variant="outline"
                className="w-full sm:w-auto justify-center md:self-auto rounded-xl border-[#f95c4b]/30 bg-white dark:bg-[#201d22] text-[#181619] dark:text-white hover:bg-[#f95c4b]/10 hover:border-[#f95c4b] font-bold h-10 px-4 text-xs shadow-2xs shrink-0"
              >
                <Link to="/internship" search={{ apply: undefined }}>
                  Browse All {stats?.internshipDomainsDisplay || "25+"} Domains
                  <ArrowRight className="ml-1.5 size-3.5 text-[#f95c4b]" />
                </Link>
              </Button>
            </div>
          </Reveal>

          <Stagger className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch" staggerDelay={0.05}>
            {([
              {
                slug: "fullstack",
                name: "Full Stack Development",
                stack: "React • Node.js • MySQL",
                count: "5–20 Projects",
                tag: "Popular",
                icon: Code2,
                iconBg: "from-violet-500 to-purple-600 shadow-purple-500/25",
                cornerTint: "bg-violet-50/90 dark:bg-violet-500/10",
                accentText: "text-violet-600 dark:text-violet-400",
              },
              {
                slug: "datascience",
                name: "Data Science & Analytics",
                stack: "Python • Pandas • ML",
                count: "5–12 Projects",
                tag: "High Demand",
                icon: BarChart3,
                iconBg: "from-emerald-400 to-teal-600 shadow-emerald-500/25",
                cornerTint: "bg-emerald-50/90 dark:bg-emerald-500/10",
                accentText: "text-emerald-600 dark:text-emerald-400",
              },
              {
                slug: "aiml",
                name: "Artificial Intelligence",
                stack: "PyTorch • LLMs • Vision",
                count: "5–12 Projects",
                tag: "Trending",
                icon: Brain,
                iconBg: "from-[#f95c4b] to-rose-600 shadow-rose-500/25",
                cornerTint: "bg-rose-50/90 dark:bg-rose-500/10",
                accentText: "text-[#f95c4b] dark:text-[#ee9590]",
              },
              {
                slug: "cloudcomputing",
                name: "Cloud Computing",
                stack: "AWS • Serverless • Docker",
                count: "5–12 Projects",
                tag: "Remote",
                icon: Cloud,
                iconBg: "from-sky-400 to-blue-600 shadow-blue-500/25",
                cornerTint: "bg-sky-50/90 dark:bg-sky-500/10",
                accentText: "text-sky-600 dark:text-sky-400",
              },
              {
                slug: "cybersecurity",
                name: "Cyber Security",
                stack: "OWASP • Pentest • Auth",
                count: "5–12 Projects",
                tag: "Security",
                icon: Shield,
                iconBg: "from-red-500 to-orange-500 shadow-red-500/25",
                cornerTint: "bg-red-50/90 dark:bg-red-500/10",
                accentText: "text-red-600 dark:text-red-400",
              },
              {
                slug: "uiux",
                name: "UI/UX Design",
                stack: "Figma • Prototypes • Systems",
                count: "5–20 Projects",
                tag: "Creative",
                icon: Palette,
                iconBg: "from-amber-400 to-orange-500 shadow-amber-500/25",
                cornerTint: "bg-amber-50/90 dark:bg-amber-500/10",
                accentText: "text-amber-600 dark:text-amber-400",
              },
              {
                slug: "mernstack",
                name: "MERN Stack Development",
                stack: "MongoDB • Express • React",
                count: "5–20 Projects",
                tag: "Full Stack",
                icon: Layers,
                iconBg: "from-teal-500 to-cyan-600 shadow-cyan-500/25",
                cornerTint: "bg-cyan-50/90 dark:bg-cyan-500/10",
                accentText: "text-teal-600 dark:text-teal-400",
              },
            ] as const).map((d) => {
              const CardIcon = d.icon;
              return (
                <div
                  key={d.slug}
                  className="group relative flex flex-col justify-between h-full overflow-hidden rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#201d22] p-5 sm:p-6 shadow-xs hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
                >
                  {/* Top-Right Pastel Quarter-Circle Corner */}
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute -top-10 -right-10 size-28 rounded-full ${d.cornerTint} transition-transform duration-500 group-hover:scale-110`}
                  />

                  <div className="relative z-10">
                    <div className="flex items-start justify-between gap-2">
                      <div className={`size-11 rounded-xl bg-gradient-to-br ${d.iconBg} text-white flex items-center justify-center shadow-md transition-transform duration-300 group-hover:scale-105`}>
                        <CardIcon className="size-5" />
                      </div>
                      <span className="inline-flex items-center rounded-lg bg-[#faf8f2] dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/10 px-2.5 py-1 text-[10px] font-bold text-slate-600 dark:text-slate-300">
                        {d.count}
                      </span>
                    </div>

                    <h3 className="mt-4 text-[15px] font-extrabold text-[#181619] dark:text-white leading-snug transition-colors duration-200 group-hover:text-[#f95c4b] dark:group-hover:text-[#ee9590]">
                      {d.name}
                    </h3>
                    <p className="mt-1.5 text-xs text-muted-foreground font-medium">
                      {d.stack}
                    </p>
                  </div>

                  <div className="relative z-10 mt-5 pt-3.5 border-t border-slate-100 dark:border-white/10 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setApplyDomain(d.slug)}
                      className={`inline-flex items-center gap-1 text-xs font-bold ${d.accentText} hover:underline cursor-pointer`}
                    >
                      Quick Apply
                      <ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                    </button>
                    <Link
                      to="/internship/$slug"
                      params={{ slug: d.slug }}
                      className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 hover:text-[#181619] dark:hover:text-white transition-colors"
                    >
                      Syllabus
                    </Link>
                  </div>
                </div>
              );
            }).concat(
              <Link
                key="all-domains"
                to="/internship"
                search={{ apply: undefined }}
                className="group relative flex flex-col justify-between h-full overflow-hidden rounded-2xl border border-[#181619] dark:border-[#f95c4b]/30 bg-[#181619] text-white p-5 sm:p-6 shadow-lg hover:shadow-2xl hover:-translate-y-1 transition-all duration-300"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-12 -right-12 size-36 rounded-full bg-[#f95c4b]/20 blur-xl transition-transform duration-500 group-hover:scale-125"
                />
                <div className="relative z-10">
                  <div className="flex items-start justify-between gap-2">
                    <div className="size-11 rounded-xl bg-gradient-to-br from-[#f95c4b] to-[#ee9590] text-white flex items-center justify-center shadow-md shadow-[#f95c4b]/25 transition-transform duration-300 group-hover:scale-105">
                      <LayoutGrid className="size-5" />
                    </div>
                    <span className="inline-flex items-center rounded-lg bg-white/10 border border-white/15 px-2.5 py-1 text-[10px] font-bold text-[#ee9590]">
                      All Catalog
                    </span>
                  </div>

                  <h3 className="mt-4 text-lg font-extrabold leading-snug">
                    <span className="tabular-nums">
                      <RunningNumber value={stats?.internshipDomainsDisplay || "25+"} />
                    </span>{" "}
                    Domains Ready
                  </h3>
                  <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
                    Python, Java, DevOps, Mobile App, Flutter, Digital Marketing &amp; more tracks.
                  </p>
                </div>

                <div className="relative z-10 mt-5 pt-3.5 border-t border-white/15 flex items-center justify-between text-xs font-bold text-[#f95c4b]">
                  <span>View All Internships</span>
                  <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1" />
                </div>
              </Link>
            )}
          </Stagger>
        </div>
      </section>


      {/* ─── TESTIMONIALS ─── */}
      <section className="py-14 sm:py-24 overflow-hidden bg-background relative z-10">
        <div className="mx-auto max-w-7xl px-4">
          <Reveal>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 sm:gap-6 mb-8 sm:mb-10">
              <div className="max-w-2xl text-left">
                <Badge variant="secondary" className="mb-3 px-4 py-1.5 text-xs font-semibold rounded-full border uppercase tracking-widest text-[#f95c4b] dark:text-[#ee9590] bg-[#f95c4b]/10 border-[#f95c4b]/20">
                  Student Reviews
                </Badge>
                <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                  What students say
                </h2>
                <p className="mt-2 sm:mt-2.5 text-sm sm:text-base text-muted-foreground font-medium">
                  Real experiences from interns across India who built projects and earned verified credentials.
                </p>
              </div>

              {/* Rating Summary + Actions */}
              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 shrink-0 w-full sm:w-auto">
                <div className="inline-flex items-center justify-between sm:justify-start gap-2.5 rounded-2xl border border-[#f95c4b]/20 bg-white dark:bg-[#201d22] px-4 py-2.5 sm:py-2 shadow-2xs">
                  <div className="flex items-center gap-0.5 text-amber-500">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <Star key={idx} className="size-3.5 fill-amber-400 text-amber-400" />
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-extrabold text-[#181619] dark:text-white tabular-nums">
                      <RunningNumber value={stats?.averageRating || "—"} />
                    </span>
                    <span className="text-[11px] font-medium text-muted-foreground">
                      Verified Rating
                    </span>
                  </div>
                </div>

                <Button
                  asChild
                  variant="outline"
                  className="w-full sm:w-auto justify-center rounded-xl border-[#f95c4b]/30 bg-white dark:bg-[#201d22] text-[#181619] dark:text-white hover:bg-[#f95c4b]/10 hover:border-[#f95c4b] font-bold h-10 px-4 text-xs shadow-2xs"
                >
                  <Link to="/reviews">
                    Write or Read Reviews
                    <ArrowRight className="ml-1.5 size-3.5 text-[#f95c4b]" />
                  </Link>
                </Button>
              </div>
            </div>
          </Reveal>
        </div>
        <ReviewsMarquee />
      </section>

      {/* ─── FAQ ─── */}
      <section className="border-y border-[#e5e7eb] dark:border-white/10 bg-[#faf8f2] dark:bg-[#181619] py-20 sm:py-24">
        <div className="mx-auto max-w-3xl px-4">
          <Reveal>
            <div className="mx-auto mb-14 max-w-2xl text-center">
              <Badge variant="secondary" className="mb-4 px-4 py-1.5 text-xs font-medium rounded-full border border-border/60">FAQ</Badge>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">Frequently Asked Questions</h2>
              <p className="mt-3 text-muted-foreground">Everything you need to know about the Skyrovix internship program.</p>
            </div>
          </Reveal>
          <Accordion type="single" collapsible className="space-y-3">
            {faqItems.map((item, i) => (
              <Reveal key={i} delay={i * 0.05}>
                <AccordionItem value={`faq-${i}`} className="rounded-2xl border border-border/50 bg-white/60 dark:bg-[#201d22]/60 px-5 sm:px-6 transition-all hover:border-border">
                  <AccordionTrigger className="py-4 text-left text-sm sm:text-base font-medium hover:no-underline">{item.q}</AccordionTrigger>
                  <AccordionContent className="pb-4 text-sm leading-relaxed text-muted-foreground">{item.a}</AccordionContent>
                </AccordionItem>
              </Reveal>
            ))}
          </Accordion>
        </div>
      </section>

      {/* ─── VERIFIED CREDENTIAL SHOWCASE CTA ─── */}
      <section className="px-4 py-16 sm:py-22">
        <div className="mx-auto max-w-6xl">
          <Reveal>
            {(() => {
              const activeCred =
                CREDENTIAL_TYPE_TABS.find((t) => t.id === previewCertType) ?? CREDENTIAL_TYPE_TABS[0];
              const activeDomain = CREDENTIAL_DOMAINS[previewDomainKey];

              return (
                <div className="relative overflow-hidden rounded-3xl bg-white dark:bg-[#1e1b20] border border-[#f95c4b]/20 dark:border-white/10 shadow-2xl shadow-[#181619]/10">
                  {/* Skyrovix Top Gradient Accent Bar */}
                  <div className="h-1.5 w-full bg-gradient-to-r from-[#f95c4b] via-[#ee9590] to-[#181619]" />

                  {/* Subtle Architectural Dot Grid & Warm Skyrovix Ambient Accents */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-[radial-gradient(#181619_1px,transparent_1px)] dark:bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:22px_22px] opacity-[0.025] dark:opacity-[0.04]"
                  />
                  <div aria-hidden="true" className="pointer-events-none absolute -top-28 -right-24 size-[420px] rounded-full bg-[#f95c4b]/10 blur-[120px]" />
                  <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 -left-24 size-[340px] rounded-full bg-[#faf8f2] dark:bg-[#f95c4b]/5 blur-[95px]" />

                  <div className="relative z-10 p-4 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-7 sm:gap-8 lg:gap-10 items-center">
                    {/* Left Column: Credential Messaging, Feature Pills & Single-Row CTAs */}
                    <div className="lg:col-span-6 text-left min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-4 sm:mb-5">
                        <div className="inline-flex items-center gap-1.5 sm:gap-2 rounded-full bg-[#f95c4b]/10 px-3 sm:px-3.5 py-1.5 text-[10px] sm:text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#f95c4b] border border-[#f95c4b]/25">
                          <Award className="size-3.5 text-[#f95c4b]" />
                          <span>VERIFIED CREDENTIAL</span>
                        </div>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#faf8f2] dark:bg-white/[0.06] px-2.5 sm:px-3 py-1.5 text-[10px] sm:text-[10.5px] font-semibold text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-white/10">
                          <Sparkles className="size-3 text-[#f95c4b]" />
                          3 Credential Tiers
                        </span>
                      </div>

                      <h2 className="font-display text-2xl sm:text-4xl lg:text-[2.65rem] font-extrabold leading-[1.14] tracking-tight text-[#181619] dark:text-white">
                        Earn a Recognized
                        <br />
                        <span className="bg-gradient-to-r from-[#f95c4b] via-[#e04838] to-[#181619] dark:to-[#ee9590] bg-clip-text text-transparent">
                          Certificate of Completion
                        </span>
                      </h2>

                      <p className="mt-3 sm:mt-4 text-xs sm:text-[15px] text-slate-600 dark:text-slate-300 max-w-lg leading-relaxed font-normal">
                        Showcase your achievement with verified SKYROVIX credentials — covering Internship Completion, Real-World Project Challenges, and Technical Skill Validation with zero application fee.
                      </p>

                      {/* Credential Value Highlights */}
                      <div className="mt-4 sm:mt-5 flex flex-wrap items-center gap-1.5 sm:gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#faf8f2] dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/10 px-2.5 py-1.5 text-[10.5px] sm:text-[11.5px] font-semibold text-[#181619] dark:text-slate-200">
                          <ShieldCheck className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                          QR Instant Verify
                        </span>
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#faf8f2] dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/10 px-2.5 py-1.5 text-[10.5px] sm:text-[11.5px] font-semibold text-[#181619] dark:text-slate-200">
                          <Award className="size-3.5 text-[#f95c4b]" />
                          LinkedIn Ready
                        </span>
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#faf8f2] dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/10 px-2.5 py-1.5 text-[10.5px] sm:text-[11.5px] font-semibold text-[#181619] dark:text-slate-200">
                          <FileCheck className="size-3.5 text-amber-600 dark:text-amber-400" />
                          Dual Project &amp; Skill Certs
                        </span>
                      </div>

                      {/* Responsive Action Buttons: stacked clean 1+2 on mobile, single row on sm+ */}
                      <div className="mt-5 sm:mt-6 grid grid-cols-2 sm:flex sm:flex-nowrap items-center gap-2 sm:gap-2.5">
                        <Button
                          asChild
                          size="default"
                          className="motion-btn-hover col-span-2 sm:col-span-1 w-full sm:w-auto justify-center shrink-0 whitespace-nowrap rounded-xl bg-[#181619] text-white hover:bg-[#2c282e] dark:bg-[#f95c4b] dark:hover:bg-[#e04838] border-0 shadow-lg shadow-[#181619]/15 font-bold h-10 px-4.5 text-xs cursor-pointer group"
                        >
                          <Link to="/auth" search={{ redirect: undefined }}>
                            Start Your Journey
                            <ArrowRight className="ml-1.5 size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                          </Link>
                        </Button>

                        <Button
                          asChild
                          size="default"
                          variant="outline"
                          className="w-full sm:w-auto justify-center shrink-0 whitespace-nowrap rounded-xl bg-[#faf8f2] dark:bg-white/[0.06] border border-[#f95c4b]/25 text-[#181619] dark:text-white hover:bg-[#f95c4b]/10 hover:border-[#f95c4b]/50 font-semibold h-10 px-2.5 sm:px-3.5 text-[11px] sm:text-xs transition-all duration-200 cursor-pointer"
                        >
                          <Link to="/verify-certificate">
                            Verify Certificate
                            <CheckCircle2 className="ml-1 sm:ml-1.5 size-3.5 text-emerald-600 dark:text-emerald-400" />
                          </Link>
                        </Button>

                        <Button
                          asChild
                          size="default"
                          variant="outline"
                          className="w-full sm:w-auto justify-center shrink-0 whitespace-nowrap rounded-xl bg-white dark:bg-white/[0.04] border border-slate-200 dark:border-white/15 text-[#181619] dark:text-slate-200 hover:bg-[#faf8f2] hover:border-[#f95c4b]/40 hover:text-[#f95c4b] font-semibold h-10 px-2.5 sm:px-3.5 text-[11px] sm:text-xs transition-all duration-200 cursor-pointer"
                        >
                          <Link to="/internship" search={{ apply: undefined }}>
                            Explore Tracks
                            <FileText className="ml-1 sm:ml-1.5 size-3.5 text-[#f95c4b]" />
                          </Link>
                        </Button>
                      </div>

                      {/* Subtle Trust & Running Count Line */}
                      <div className="mt-5 sm:mt-6 pt-4 sm:pt-5 border-t border-slate-200/80 dark:border-white/10 flex flex-wrap items-center gap-x-3.5 sm:gap-x-4 gap-y-2 text-slate-600 dark:text-slate-400 text-[11px] sm:text-xs font-medium">
                        <span className="flex items-center gap-1.5">
                          <ShieldCheck className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                          MSME (UDYAM-TN-17-0076606)
                        </span>
                        <span className="size-1 rounded-full bg-slate-300 dark:bg-white/20 hidden sm:inline-block" />
                        <span className="flex items-center gap-1.5">
                          <Award className="size-3.5 text-[#f95c4b]" />
                          <strong className="text-[#181619] dark:text-white font-bold tabular-nums">
                            <RunningNumber value={stats?.internshipDomainsDisplay || "25+"} />
                          </strong>{" "}
                          Domains
                        </span>
                        <span className="size-1 rounded-full bg-slate-300 dark:bg-white/20 hidden sm:inline-block" />
                        <span className="flex items-center gap-1.5">
                          <Users className="size-3.5 text-[#f95c4b]" />
                          <strong className="text-[#181619] dark:text-white font-bold tabular-nums">
                            <RunningNumber value={stats?.studentsEnrolledDisplay || "1,084+"} />
                          </strong>{" "}
                          Learners
                        </span>
                      </div>
                    </div>

                    {/* Right Column: Interactive Multi-Certificate Stage + Floating Verified Pill */}
                    <div className="lg:col-span-6 relative flex flex-col items-center lg:items-end pb-6 sm:pb-7 min-w-0">
                      <div className="relative w-full max-w-[550px]">
                        {/* Interactive Credential & Domain Controls: full-width 3-col on mobile */}
                        <div className="mb-3 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-between gap-2">
                          <div
                            role="tablist"
                            aria-label="Preview certificate type"
                            className="w-full sm:w-auto grid grid-cols-3 sm:inline-flex items-center rounded-xl bg-[#faf8f2] dark:bg-white/[0.05] p-1 border border-[#f95c4b]/20 dark:border-white/10 shadow-2xs"
                          >
                            {CREDENTIAL_TYPE_TABS.map((tab) => {
                              const isActive = previewCertType === tab.id;
                              return (
                                <button
                                  key={tab.id}
                                  type="button"
                                  role="tab"
                                  aria-selected={isActive}
                                  onClick={() => setPreviewCertType(tab.id)}
                                  className={`px-1.5 sm:px-2.5 py-1.5 sm:py-1 rounded-lg text-[10px] sm:text-[11px] font-bold transition-all duration-200 cursor-pointer whitespace-nowrap text-center truncate ${
                                    isActive
                                      ? "bg-[#181619] dark:bg-[#f95c4b] text-white shadow-sm"
                                      : "text-slate-600 dark:text-slate-300 hover:text-[#181619] dark:hover:text-white"
                                  }`}
                                >
                                  {tab.label}
                                </button>
                              );
                            })}
                          </div>

                          <div className="w-full sm:w-auto grid grid-cols-3 sm:inline-flex items-center gap-1 rounded-xl bg-[#faf8f2] dark:bg-white/[0.05] p-1 border border-slate-200/80 dark:border-white/10">
                            {(Object.keys(CREDENTIAL_DOMAINS) as CredentialDomainKey[]).map((key) => {
                              const isDomainActive = previewDomainKey === key;
                              return (
                                <button
                                  key={key}
                                  type="button"
                                  onClick={() => setPreviewDomainKey(key)}
                                  className={`px-1.5 sm:px-2 py-1.5 sm:py-1 rounded-lg text-[10px] sm:text-[10.5px] font-semibold transition-all duration-200 cursor-pointer whitespace-nowrap text-center truncate ${
                                    isDomainActive
                                      ? "bg-white dark:bg-white/15 text-[#f95c4b] shadow-2xs border border-[#f95c4b]/25"
                                      : "text-slate-500 dark:text-slate-400 hover:text-[#181619] dark:hover:text-white"
                                  }`}
                                >
                                  {CREDENTIAL_DOMAINS[key].label}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Interactive 3D Hover Stage */}
                        <div
                          className="relative group"
                          style={{ perspective: "1100px" }}
                          onMouseMove={(e) => {
                            const rect = e.currentTarget.getBoundingClientRect();
                            const nx = (e.clientX - rect.left) / rect.width - 0.5;
                            const ny = (e.clientY - rect.top) / rect.height - 0.5;
                            setCertTilt({
                              x: Number((-ny * 7).toFixed(2)),
                              y: Number((nx * 8).toFixed(2)),
                            });
                          }}
                          onMouseLeave={() => setCertTilt({ x: 0, y: 0 })}
                        >
                          {/* Soft Skyrovix halo behind certificate */}
                          <div
                            aria-hidden="true"
                            className="absolute -inset-2 sm:-inset-3 rounded-3xl bg-gradient-to-tr from-[#f95c4b]/20 via-[#ee9590]/15 to-[#181619]/10 blur-2xl opacity-75 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                          />

                          {/* White Skyrovix-Themed Certificate Card */}
                          <div
                            className="relative w-full rounded-xl sm:rounded-2xl overflow-hidden shadow-2xl border border-[#f95c4b]/25 bg-white text-[#181619] select-none flex flex-col transition-transform duration-300 ease-out"
                            style={{
                              aspectRatio: "1.414 / 1",
                              transform: `rotateX(${certTilt.x}deg) rotateY(${certTilt.y}deg) translateY(${certTilt.x !== 0 || certTilt.y !== 0 ? "-3px" : "0px"})`,
                            }}
                          >
                            {/* Subtle Gloss Sheen on Hover */}
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-tr from-transparent via-white/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                            />

                            {/* Top Coral-to-Obsidian Accent & Bottom Strip */}
                            <div className="h-0.5 sm:h-1 w-full shrink-0 bg-gradient-to-r from-[#f95c4b] via-[#ee9590] to-[#181619]" />
                            <div className="absolute bottom-0 inset-x-0 h-0.5 bg-[#181619]/80 pointer-events-none" />

                            {/* Crisp Dual Theme Borders */}
                            <div className="absolute inset-1.5 top-2 sm:inset-2 sm:top-3 rounded-lg sm:rounded-xl pointer-events-none border border-[#f95c4b]/25" />
                            <div className="absolute inset-2.5 top-3 sm:inset-3.5 sm:top-4.5 rounded-md sm:rounded-lg pointer-events-none border border-[#181619]/10" />

                            {/* Tilted Skyrovix Watermark */}
                            {EMAIL_ASSETS?.skyrovixLogo && (
                              <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
                                <img
                                  src={EMAIL_ASSETS.skyrovixLogo}
                                  alt=""
                                  className="w-[44%] sm:w-[46%] max-w-[240px] object-contain opacity-[0.10] -rotate-18"
                                />
                              </div>
                            )}

                            <div className="relative z-10 flex-1 flex flex-col justify-between p-2.5 sm:p-5">
                              {/* Header Logos & Center Skyrovix Wordmark */}
                              <div className="flex items-center justify-between gap-1">
                                <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                                  <img src={EMAIL_ASSETS?.logo || skyrovixLogo} alt="Skyrovix" className="h-4 sm:h-7 w-auto object-contain" />
                                  <img src={vinixLogo} alt="Vinix" className="h-2.5 sm:h-4.5 w-auto object-contain" />
                                </div>

                                <div className="flex flex-col items-center text-center px-0.5 sm:px-1 min-w-0">
                                  {EMAIL_ASSETS?.skyrovixLogo ? (
                                    <img src={EMAIL_ASSETS.skyrovixLogo} alt="SKYROVIX" className="h-3.5 sm:h-6 w-auto object-contain" />
                                  ) : (
                                    <div className="text-[9px] sm:text-sm font-black tracking-[0.22em] text-[#181619] uppercase leading-none">
                                      SKYROVIX
                                    </div>
                                  )}
                                  <p className="text-[4.2px] sm:text-[6.5px] font-bold tracking-wider text-slate-700 mt-0.5 truncate max-w-full">
                                    Skill Development &amp; Future Tech Innovations • MSME Certified
                                  </p>
                                  <p className="text-[3.8px] sm:text-[5.5px] text-[#f95c4b] font-semibold tracking-wide truncate max-w-full">
                                    Registered under MSME, Ministry of MSME, Govt. of India (UDYAM-TN-17-0076606)
                                  </p>
                                </div>

                                <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                                  <img src={yrTechLogo} alt="YR Novatech" className="h-4.5 sm:h-7.5 w-auto object-contain" />
                                  {EMAIL_ASSETS?.msmeLogo2 && (
                                    <img src={EMAIL_ASSETS.msmeLogo2} alt="MSME India" className="h-3 sm:h-5.5 w-auto object-contain rounded-xs" />
                                  )}
                                </div>
                              </div>

                              {/* Certificate Center Citation (Dynamic by Type & Domain) */}
                              <div className="text-center my-auto py-0.5">
                                <h3 className="text-[9px] sm:text-[15px] font-black tracking-[0.12em] sm:tracking-[0.16em] uppercase text-[#181619] leading-tight">
                                  {activeCred.title}
                                </h3>
                                <p className="text-[4.5px] sm:text-[6.8px] font-bold tracking-[0.16em] sm:tracking-[0.2em] text-[#f95c4b] uppercase mt-0.5">
                                  {activeCred.subtitle}
                                </p>
                                <div className="mx-auto w-10 sm:w-14 h-[1.5px] sm:h-0.5 bg-gradient-to-r from-[#f95c4b] to-[#181619] my-0.5 sm:my-1 rounded-full" />

                                <p className="text-[5.5px] sm:text-[8px] italic text-slate-600">
                                  This certificate is proudly awarded to
                                </p>
                                <div className="text-[11px] sm:text-lg font-black tracking-wide uppercase font-display text-[#181619] mt-0.5 leading-tight">
                                  HARIHARAN S
                                </div>
                                <div className="mx-auto w-14 sm:w-24 h-[1.5px] sm:h-0.5 bg-[#f95c4b] my-0.5 sm:my-1 rounded-full" />

                                {previewCertType === "completion" && (
                                  <p className="text-[4.8px] sm:text-[7.2px] max-w-md mx-auto leading-snug sm:leading-relaxed text-slate-700 px-1.5 sm:px-2">
                                    In recognition of outstanding performance and successful completion of the industry-oriented virtual internship program in{" "}
                                    <span className="font-bold text-[#f95c4b]">{activeDomain.domainTitle}</span>, demonstrating technical proficiency, professional dedication, and capstone project completion.
                                  </p>
                                )}

                                {previewCertType === "project" && (
                                  <p className="text-[4.8px] sm:text-[7.2px] max-w-md mx-auto leading-snug sm:leading-relaxed text-slate-700 px-1.5 sm:px-2">
                                    For designing, engineering, and delivering the evaluated project challenge{" "}
                                    <span className="font-bold text-[#181619]">&ldquo;{activeDomain.projectTitle}&rdquo;</span> under the{" "}
                                    <span className="font-bold text-[#f95c4b]">{activeDomain.domainTitle}</span> track, meeting all technical &amp; deployment benchmarks.
                                  </p>
                                )}

                                {previewCertType === "skill" && (
                                  <p className="text-[4.8px] sm:text-[7.2px] max-w-md mx-auto leading-snug sm:leading-relaxed text-slate-700 px-1.5 sm:px-2">
                                    For demonstrating independently verified technical mastery in{" "}
                                    <span className="font-bold text-[#f95c4b]">{activeDomain.skills}</span> within the{" "}
                                    <span className="font-bold text-[#181619]">{activeDomain.domainTitle}</span> assessment rubric.
                                  </p>
                                )}

                                {/* Metadata Badges Pill */}
                                <div className="inline-flex items-center gap-1 sm:gap-1.5 px-1.5 sm:px-2.5 py-0.5 rounded-full mt-1 sm:mt-1.5 text-[4.2px] sm:text-[6px] font-mono border bg-[#faf8f2]/90 border-[#f95c4b]/25 text-[#181619] shadow-2xs">
                                  <span>CERT ID: <strong className="text-[#181619]">{activeCred.certCode}</strong></span>
                                  <span className="text-slate-300">|</span>
                                  <span>{activeCred.metaRightLabel}: <strong className="text-[#f95c4b]">{activeCred.metaRightValue}</strong></span>
                                  <span className="text-slate-300">|</span>
                                  <span>STATUS: <strong className="text-emerald-700">{activeCred.statusText}</strong></span>
                                </div>
                              </div>

                              {/* 4-Column Bottom: Founder Sig + Seal + QR + Co-Founder Sig */}
                              <div className="grid grid-cols-4 items-end gap-0.5 sm:gap-1 pt-0.5">
                                <div className="text-center">
                                  {EMAIL_ASSETS?.sigFounder && (
                                    <img src={EMAIL_ASSETS.sigFounder} alt="Founder Sign" className="h-3 sm:h-5.5 mx-auto object-contain" />
                                  )}
                                  <div className="w-9 sm:w-14 h-px mx-auto my-0.5 bg-[#f95c4b]/60" />
                                  <p className="font-bold text-[4.5px] sm:text-[7px] text-[#181619] leading-tight truncate">{COMPANY.founder.name}</p>
                                  <p className="text-[3.8px] sm:text-[5.5px] text-[#f95c4b] font-bold leading-tight truncate">{COMPANY.founder.title}</p>
                                </div>

                                <div className="text-center">
                                  {EMAIL_ASSETS?.seal && (
                                    <img src={EMAIL_ASSETS.seal} alt="Official Seal" className="size-3.5 sm:size-6 mx-auto object-contain" />
                                  )}
                                  <p className="font-bold text-[4px] sm:text-[6.2px] text-slate-600 leading-tight mt-0.5 truncate">Official Seal</p>
                                  <p className="text-[3.6px] sm:text-[5.2px] text-[#f95c4b] font-semibold leading-tight truncate">SKYROVIX</p>
                                </div>

                                <div className="text-center">
                                  <div className="p-0.5 inline-block rounded bg-white border border-slate-200">
                                    <QRCodeSVG value={`https://skyrovix.in/verify-certificate?sample=${activeDomain.verifySlug}`} size={16} />
                                  </div>
                                  <p className="font-bold text-[4px] sm:text-[6.2px] text-slate-600 leading-tight truncate">Digitally Verified</p>
                                  <p className="text-[3.6px] sm:text-[5.2px] text-slate-500 font-mono leading-tight truncate">Scan QR</p>
                                </div>

                                <div className="text-center">
                                  {EMAIL_ASSETS?.sigCofounder && (
                                    <img src={EMAIL_ASSETS.sigCofounder} alt="Co-Founder Sign" className="h-3 sm:h-5.5 mx-auto object-contain" />
                                  )}
                                  <div className="w-9 sm:w-14 h-px mx-auto my-0.5 bg-[#f95c4b]/60" />
                                  <p className="font-bold text-[4.5px] sm:text-[7px] text-[#181619] leading-tight truncate">{COMPANY.cofounder.name}</p>
                                  <p className="text-[3.8px] sm:text-[5.5px] text-[#f95c4b] font-bold leading-tight truncate">{COMPANY.cofounder.title}</p>
                                </div>
                              </div>

                              {/* Security Footer */}
                              <div className="flex items-center justify-between text-[3.8px] sm:text-[5.5px] text-slate-500 pt-0.5 sm:pt-1 border-t border-slate-200 mt-0.5 sm:mt-1 gap-1 sm:gap-2">
                                <span className="truncate">Digitally verifiable credential issued by SKYROVIX (Ministry of MSME, Govt. of India).</span>
                                <span className="shrink-0">Verify: <span className="text-[#f95c4b] font-bold">skyrovix.in/verify-certificate</span></span>
                              </div>
                            </div>
                          </div>

                          {/* Interactive Hint on Bottom Left */}
                          <div className="mt-2 sm:mt-2.5 flex items-center justify-between px-1">
                            <span className="text-[10px] sm:text-[11px] font-medium text-slate-500 dark:text-slate-400">
                              Tap tabs above to switch preview
                            </span>
                          </div>

                          {/* Floating Bottom-Right Verified & Valid Pill positioned cleanly below the certificate */}
                          <Link
                            to="/verify-certificate"
                            className="animate-float-badge-2 absolute -bottom-4 sm:-bottom-6 right-1.5 sm:right-3 bg-white text-[#181619] rounded-xl border border-[#f95c4b]/25 shadow-xl px-2.5 py-1.5 sm:px-3.5 sm:py-2 flex items-center gap-2 sm:gap-2.5 z-20 hover:border-[#f95c4b] hover:shadow-2xl transition-all duration-200"
                          >
                            <div className="size-6 sm:size-7.5 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 shrink-0">
                              <ShieldCheck className="size-3.5 sm:size-4" />
                            </div>
                            <div className="leading-tight">
                              <p className="text-[7px] sm:text-[8px] font-bold uppercase tracking-wider text-slate-400">
                                {activeCred.certCode}
                              </p>
                              <p className="text-[10.5px] sm:text-xs font-extrabold text-[#181619]">
                                Verified &amp; Valid
                              </p>
                            </div>
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}
          </Reveal>
        </div>
      </section>

      {/* ─── APPLY DIALOG ─── */}
      {applyDomain && (
        <Suspense fallback={null}>
          <ApplicationFormDialog
            open={!!applyDomain}
            onOpenChange={(o) => { if (!o) setApplyDomain(null); }}
            defaultDomain={applyDomain ?? undefined}
          />
        </Suspense>
      )}
    </div>
  );
}

const STATIC_REVIEWS = [
  { id: "s1", rating: 5, content: "The Skyrovix Virtual Internship gave me practical experience through real-world tasks. The structured learning path, quick support, and verified certificate made it an excellent learning experience.", name: "Vishal R", role: "Full Stack Development" },
  { id: "s2", rating: 5, content: "I improved my AI and prompt engineering skills significantly during this internship. The tasks were well designed and the certificate verification made it more valuable.", name: "Gandhi Rajan", role: "Prompt Engineering" },
  { id: "s3", rating: 5, content: "The internship provided hands-on assignments that helped me understand real cybersecurity concepts. I highly recommend Skyrovix to students looking for practical learning.", name: "Rohit", role: "Cyber Security" },
  { id: "s4", rating: 5, content: "I enjoyed completing the project-based tasks. The dashboard, offer letter, and certificate verification system were smooth and professional.", name: "Sivaraman", role: "Python Development" },
  { id: "s5", rating: 5, content: "The internship helped me strengthen both frontend and backend skills. The learning was organized and the admin verification process ensured quality throughout.", name: "Manikandan", role: "Full Stack Development" },
  { id: "s6", rating: 5, content: "Skyrovix provides an excellent platform for students to gain industry-oriented experience. The practical projects and mentor feedback were extremely helpful.", name: "Sharik", role: "AI & Machine Learning" },
  { id: "s7", rating: 5, content: "Completed the UI/UX track in just 3 weeks. The design tasks were real-world and challenging. My portfolio looks 10x better now thanks to Skyrovix!", name: "Priya N", role: "UI/UX Design" },
  { id: "s8", rating: 5, content: "Got my certificate the same day I finished. The QR verification impressed my placement officer. Skyrovix is legit and highly recommended!", name: "Arjun M", role: "Data Science" },
  { id: "s9", rating: 4, content: "Very well structured internship. The tasks pushed me to learn Docker, CI/CD and REST APIs. I came out a much better developer than I was before.", name: "Karan P", role: "Backend Development" },
  { id: "s10", rating: 5, content: "The cloud computing track was fantastic. AWS basics to advanced — all covered. Perfect for anyone wanting a cloud career.", name: "Divya K", role: "Cloud Computing" },
  { id: "s11", rating: 5, content: "Self-paced format was a lifesaver during my semester exams. Completed it on weekends and still got a great certificate. 10/10!", name: "Sneha R", role: "Python Development" },
  { id: "s12", rating: 5, content: "The Java internship tasks were industry-relevant. Got hands-on with Spring Boot and REST APIs. Best investment I've spent for my career.", name: "Aditya S", role: "Java Development" },
];

type MarqueeItem = { id: string; rating: number; content: string; name: string; role: string };

const AVATAR_PALETTE = [
  { bg: "#e0e7ff", text: "#4338ca" },
  { bg: "#ede9fe", text: "#6d28d9" },
  { bg: "#cffafe", text: "#0e7490" },
  { bg: "#d1fae5", text: "#065f46" },
  { bg: "#fef3c7", text: "#92400e" },
  { bg: "#ffe4e6", text: "#be123c" },
];

function ReviewShowcaseCard({
  item,
  className = "",
}: {
  item: MarqueeItem;
  className?: string;
}) {
  const initials =
    item.name
      .split(" ")
      .filter(Boolean)
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "SX";
  const p = AVATAR_PALETTE[(item.name.charCodeAt(0) || 0) % AVATAR_PALETTE.length];

  return (
    <div
      className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#201d22] shadow-xs hover:shadow-xl hover:border-[#f95c4b]/35 transition-all duration-300 select-none ${className}`}
    >
      {/* Skyrovix Coral-to-Obsidian Top Accent */}
      <div className="h-1 w-full shrink-0 bg-gradient-to-r from-[#f95c4b] via-[#ee9590] to-[#181619]" />

      {/* Subtle Top-Right Pastel Corner Accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-9 -right-9 size-24 rounded-full bg-[#f95c4b]/[0.07] dark:bg-[#f95c4b]/10 transition-transform duration-500 group-hover:scale-110"
      />

      <div className="relative z-10 p-5 flex flex-col flex-1 justify-between">
        <div>
          {/* Stars + Verified Pill */}
          <div className="flex items-center justify-between gap-2 mb-3.5">
            <div className="flex items-center gap-1.5">
              <div className="flex gap-0.5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    size={13}
                    fill={i < item.rating ? "#f59e0b" : "#e5e7eb"}
                    color={i < item.rating ? "#f59e0b" : "#e5e7eb"}
                  />
                ))}
              </div>
              <span className="text-[11px] font-bold text-[#181619] dark:text-slate-200 tabular-nums">
                {item.rating}.0
              </span>
            </div>

            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 rounded-full px-2.5 py-0.5 border border-emerald-200 dark:border-emerald-800 shrink-0">
              <CheckCircle2 className="size-3" />
              Verified
            </span>
          </div>

          {/* Review Text */}
          <p className="text-[13px] leading-[1.7] text-slate-700 dark:text-slate-300 line-clamp-4 font-medium">
            &ldquo;{item.content}&rdquo;
          </p>
        </div>

        {/* Author Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-100 dark:border-white/10 pt-3.5 mt-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="grid size-9 shrink-0 place-items-center rounded-xl text-xs font-extrabold shadow-xs"
              style={{ background: p.bg, color: p.text }}
            >
              {initials}
            </div>
            <div className="min-w-0">
              <p className="font-bold text-[#181619] dark:text-white text-[13px] leading-tight truncate">
                {item.name}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium truncate mt-0.5">
                {item.role}
              </p>
            </div>
          </div>

          <span className="text-[10px] font-semibold text-[#f95c4b] bg-[#f95c4b]/10 px-2 py-0.5 rounded-md shrink-0">
            Skyrovix
          </span>
        </div>
      </div>
    </div>
  );
}

function isShowcaseQualityReview(r: { rating: number; content?: string | null }) {
  const txt = (r.content ?? "").trim();
  if (r.rating < 4) return false;
  if (txt.length < 25) return false;
  if (/^\.{2,}$/.test(txt)) return false;
  if (!/[a-zA-Z]{3,}/.test(txt)) return false;
  return true;
}

function ReviewsMarquee() {
  const { data: liveReviews = [] } = useRecentReviews(24);

  const curatedLive: MarqueeItem[] = liveReviews
    .filter(isShowcaseQualityReview)
    .map((r) => ({
      id: r.id,
      rating: r.rating,
      content: r.content.trim(),
      name: r.profiles?.full_name?.trim() || "Verified Intern",
      role: r.target_type === "internship" ? "Internship Track" : "Course Track",
    }));

  const seenContent = new Set(curatedLive.map((c) => c.content.toLowerCase()));
  const allItems: MarqueeItem[] = [
    ...curatedLive,
    ...STATIC_REVIEWS.filter((s) => !seenContent.has(s.content.toLowerCase())),
  ];

  const mid = Math.ceil(allItems.length / 2);
  const firstHalf = allItems.slice(0, mid);
  const secondHalf = allItems.slice(mid);
  const row1 = [...firstHalf, ...firstHalf];
  const row2 = [...(secondHalf.length > 0 ? secondHalf : firstHalf), ...(secondHalf.length > 0 ? secondHalf : firstHalf)];

  const duration1 = Math.max(28, row1.length * 4.5);
  const duration2 = Math.max(30, row2.length * 4.5);

  const [activeIdx, setActiveIdx] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const autoPaused = useRef(false);
  const autoTimer = useRef<ReturnType<typeof setInterval> | undefined>(undefined);

  // Track scroll position
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onScroll = () => {
      const idx = Math.round(el.scrollLeft / el.clientWidth);
      setActiveIdx(Math.min(idx, allItems.length - 1));
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [allItems.length]);

  // Auto-advance carousel on mobile
  useEffect(() => {
    if (allItems.length <= 1) return;
    autoTimer.current = setInterval(() => {
      if (autoPaused.current) return;
      const el = scrollRef.current;
      if (!el) return;
      const next = (activeIdx + 1) % allItems.length;
      el.scrollTo({ left: el.clientWidth * next, behavior: "smooth" });
    }, 4500);
    return () => {
      if (autoTimer.current) clearInterval(autoTimer.current);
    };
  }, [activeIdx, allItems.length]);

  // Pause on touch/scroll, resume after idle
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    let resumeTimeout: ReturnType<typeof setTimeout>;
    const pause = () => {
      autoPaused.current = true;
      clearTimeout(resumeTimeout);
      resumeTimeout = setTimeout(() => {
        autoPaused.current = false;
      }, 6000);
    };
    el.addEventListener("touchstart", pause, { passive: true });
    el.addEventListener("scroll", pause, { passive: true });
    return () => {
      el.removeEventListener("touchstart", pause);
      el.removeEventListener("scroll", pause);
      clearTimeout(resumeTimeout);
    };
  }, []);

  return (
    <div className="relative mt-2 py-1">
      {/* Mobile: clean snap carousel */}
      <div className="sm:hidden px-4">
        <div ref={scrollRef} className="flex snap-x snap-mandatory gap-0 overflow-x-auto scroll-smooth pb-5">
          {allItems.slice(0, 10).map((item, i) => (
            <div key={`m-${item.id}-${i}`} className="snap-center shrink-0 w-full px-1">
              <ReviewShowcaseCard item={item} className="h-full" />
            </div>
          ))}
        </div>
        <div className="flex items-center justify-center gap-1.5">
          {allItems.slice(0, 10).map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                const el = scrollRef.current;
                if (el) el.scrollTo({ left: el.clientWidth * i, behavior: "smooth" });
              }}
              className="min-h-[28px] min-w-[20px] inline-flex items-center justify-center p-1 cursor-pointer focus-visible:outline-none"
              aria-label={`Go to review ${i + 1}`}
            >
              <span
                className={`h-1.5 rounded-full transition-all duration-300 block ${
                  i === activeIdx % Math.min(allItems.length, 10) ? "w-6 bg-[#f95c4b]" : "w-1.5 bg-slate-300 dark:bg-white/30"
                }`}
              />
            </button>
          ))}
        </div>
      </div>

      {/* Desktop: counter-scrolling dual marquee with background-matched fade edges */}
      <div className="hidden sm:block relative">
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-24 md:w-32 bg-gradient-to-r from-background to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-24 md:w-32 bg-gradient-to-l from-background to-transparent" />
        <div className="space-y-5 overflow-hidden py-1">
          <div className="marquee-track flex w-max items-stretch" style={{ animation: `reviews-marquee-left ${duration1}s linear infinite` }}>
            {row1.map((item, i) => (
              <ReviewShowcaseCard
                key={`r1-${item.id}-${i}`}
                item={item}
                className="w-[350px] shrink-0 mx-2.5"
              />
            ))}
          </div>
          <div className="marquee-track flex w-max items-stretch" style={{ animation: `reviews-marquee-right ${duration2}s linear infinite` }}>
            {row2.map((item, i) => (
              <ReviewShowcaseCard
                key={`r2-${item.id}-${i}`}
                item={item}
                className="w-[350px] shrink-0 mx-2.5"
              />
            ))}
          </div>
        </div>
        <p className="mt-5 text-center text-[11px] font-medium text-muted-foreground">
          Showing top verified reviews • Hover any card to pause
        </p>
      </div>

      <style>{`
        @keyframes reviews-marquee-left {
          0%   { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        @keyframes reviews-marquee-right {
          0%   { transform: translateX(-50%); }
          100% { transform: translateX(0); }
        }
        .marquee-track:hover { animation-play-state: paused; }
        .snap-x::-webkit-scrollbar { display: none; }
      `}</style>
    </div>
  );
}
