import { useState, useEffect } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { AuroraBackground } from "@/components/AuroraBackground";
import { FadeUp, HeroEntrance, Stagger, RunningNumber } from "@/components/motion";
import { motion } from "framer-motion";
import { transitions } from "@/lib/symboolic.com-motion.framer";
import { BreadcrumbJsonLd, WebPageJsonLd } from "@/components/JsonLd";
import { useRecentReviews, useSubmitReview, useUserReview } from "@/lib/reviews";
import { getPublicPlatformStats } from "@/lib/platform-stats";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { DOMAINS, getDomain } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import {
  Star,
  Quote,
  Users,
  Award,
  TrendingUp,
  ThumbsUp,
  ChevronRight,
  Rocket,
  Send,
  CheckCircle2,
  Loader2,
  MessageSquarePlus,
  LogIn,
} from "lucide-react";

export const Route = createFileRoute("/reviews")({
  head: () => ({
    meta: [
      { title: "Student Reviews — Skyrovix Internship Platform" },
      { name: "description", content: "Read real reviews from students who completed Skyrovix virtual internships. Discover how our internship programs helped students build skills, earn certificates, and launch careers." },
      { name: "keywords", content: "skyrovix reviews, student reviews, internship reviews, skyrovix testimonials, virtual internship feedback, skyrovix experience" },
      { name: "robots", content: "index, follow" },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "Skyrovix" },
      { property: "og:title", content: "Student Reviews — Skyrovix" },
      { property: "og:description", content: "Read real reviews from students who completed Skyrovix virtual internships." },
      { property: "og:url", content: "https://skyrovix.in/reviews" },
      { property: "og:image", content: "https://skyrovix.in/og-default.png" },
      { property: "og:locale", content: "en_IN" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Student Reviews — Skyrovix" },
      { name: "twitter:description", content: "Read real reviews from students who completed Skyrovix virtual internships." },
      { name: "twitter:image", content: "https://skyrovix.in/og-default.png" },
      { rel: "canonical", href: "https://skyrovix.in/reviews" },
    ],
  }),
  component: ReviewsPage,
});

const STATIC_TESTIMONIALS = [
  {
    name: "Aisha Sharma",
    college: "VIT Vellore",
    domain: "Full Stack Development",
    rating: 5,
    title: "Best internship experience!",
    content: "Skyrovix gave me my first real project experience. The tasks were structured and practical — I built a complete web app and got a certificate recognised by my placement team.",
    initials: "AS",
    color: "bg-blue-500",
  },
  {
    name: "Rahul Menon",
    college: "Amrita University",
    domain: "Data Science",
    rating: 5,
    title: "Great platform for beginners",
    content: "I had zero industry experience before Skyrovix. The step-by-step tasks helped me understand real data pipelines. Now I have a project to show in interviews!",
    initials: "RM",
    color: "bg-purple-500",
  },
  {
    name: "Priya Nair",
    college: "Anna University",
    domain: "UI/UX Design",
    rating: 5,
    title: "Certificate accepted by top companies",
    content: "The MSME-registered certificate from Skyrovix added real credibility to my portfolio. I got shortlisted in 3 companies citing my Skyrovix project!",
    initials: "PN",
    color: "bg-pink-500",
  },
  {
    name: "Karthik Raj",
    college: "SRM Institute",
    domain: "AI & Machine Learning",
    rating: 4,
    title: "Practical and industry-relevant",
    content: "The AI/ML track was genuinely challenging. I worked on a real NLP classification task and learned things my college curriculum missed. Highly recommended.",
    initials: "KR",
    color: "bg-emerald-500",
  },
  {
    name: "Sneha Patel",
    college: "Gujarat Technological University",
    domain: "Python Development",
    rating: 5,
    title: "Completed in 30 days, loved it",
    content: "I loved the self-paced format. Completed the entire Python track in a month alongside my semester. The tasks were well-designed and the certificate arrived instantly.",
    initials: "SP",
    color: "bg-orange-500",
  },
  {
    name: "Akash Verma",
    college: "Delhi Technological University",
    domain: "Cyber Security",
    rating: 5,
    title: "Gained real security skills",
    content: "Skyrovix's Cyber Security track gave me hands-on exposure to ethical hacking concepts I couldn't find anywhere else at this price point. Worth every rupee.",
    initials: "AV",
    color: "bg-red-500",
  },
  {
    name: "Divya Krishnan",
    college: "PSG College of Technology",
    domain: "Cloud Computing",
    rating: 4,
    title: "Good structure and support",
    content: "The cloud track covered AWS fundamentals really well. Tasks were practical with clear instructions. Customer support was quick and helpful when I had queries.",
    initials: "DK",
    color: "bg-cyan-500",
  },
  {
    name: "Rohan Singh",
    college: "BITS Pilani",
    domain: "Java Development",
    rating: 5,
    title: "Perfect for college students",
    content: "Skyrovix fits perfectly into a student's schedule. I completed the Java internship while attending classes and now my resume has a real project instead of just college assignments.",
    initials: "RS",
    color: "bg-indigo-500",
  },
  {
    name: "Meera Iyer",
    college: "Madras Institute of Technology",
    domain: "Full Stack Development",
    rating: 5,
    title: "Certificate helped me land a job",
    content: "My interviewer specifically mentioned the Skyrovix project and certificate. It showed I had actual experience beyond classroom theory. Thank you Skyrovix team!",
    initials: "MI",
    color: "bg-teal-500",
  },
];

const STATS = [
  { icon: Users, value: "1,077+", label: "Students Enrolled", color: "text-blue-600", bg: "bg-blue-50" },
  { icon: Star, value: "4.9/5", label: "Average Rating", color: "text-yellow-600", bg: "bg-yellow-50" },
  { icon: Award, value: "95%", label: "Completion Rate", color: "text-emerald-600", bg: "bg-emerald-50" },
  { icon: TrendingUp, value: "25+", label: "Colleges Reached", color: "text-purple-600", bg: "bg-purple-50" },
];

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <Star
          key={s}
          className={`size-3.5 ${s <= rating ? "fill-amber-400 text-amber-400" : "fill-slate-200 text-slate-200"}`}
        />
      ))}
    </div>
  );
}

const RATING_HINTS: Record<number, { label: string; color: string }> = {
  1: { label: "Poor", color: "text-red-500" },
  2: { label: "Fair", color: "text-orange-500" },
  3: { label: "Good", color: "text-amber-500" },
  4: { label: "Great", color: "text-emerald-600" },
  5: { label: "Excellent!", color: "text-[#f95c4b]" },
};

const DRAFT_STORAGE_KEY = "skyrovix_review_draft";

function PublicReviewSubmissionCard() {
  const { user, loading: authLoading } = useAuth();
  const submitReview = useSubmitReview();

  const [targetDomain, setTargetDomain] = useState<string>(DOMAINS[0]?.slug || "fullstack");
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [submittedSuccess, setSubmittedSuccess] = useState(false);

  const { data: existingReview } = useUserReview("internship", targetDomain, user?.id);

  // Restore draft after returning from login
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = sessionStorage.getItem(DRAFT_STORAGE_KEY);
      if (raw) {
        const draft = JSON.parse(raw);
        if (draft.targetDomain) setTargetDomain(draft.targetDomain);
        if (draft.rating) setRating(Number(draft.rating));
        if (draft.title) setTitle(draft.title);
        if (draft.content) setContent(draft.content);
        if (user) sessionStorage.removeItem(DRAFT_STORAGE_KEY);
      }
    } catch {}
  }, [user]);

  useEffect(() => {
    if (existingReview) {
      setRating(existingReview.rating);
      setTitle(existingReview.title ?? "");
      setContent(existingReview.content);
    }
  }, [existingReview]);

  const handleSaveDraft = () => {
    if (typeof window === "undefined") return;
    try {
      sessionStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify({ targetDomain, rating, title, content })
      );
    } catch {}
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      handleSaveDraft();
      toast.info("Please sign in to publish your review.");
      return;
    }
    if (rating < 1 || rating > 5) {
      toast.error("Please choose a star rating (1 to 5)");
      return;
    }
    if (content.trim().length < 10) {
      toast.error("Please share at least 10 characters about your experience");
      return;
    }
    try {
      await submitReview.mutateAsync({
        target_type: "internship",
        target_id: targetDomain,
        rating,
        title: title.trim() || undefined,
        content: content.trim(),
      });
      setSubmittedSuccess(true);
      toast.success(
        existingReview
          ? "Your review has been updated!"
          : "Thank you! Your review is now live."
      );
      setTimeout(() => setSubmittedSuccess(false), 5000);
    } catch (err: any) {
      toast.error(err?.message || "Could not submit review right now. Please try again.");
    }
  };

  const activeStars = hoverRating || rating;
  const hint = RATING_HINTS[activeStars];
  const displayName =
    user?.user_metadata?.full_name || user?.email?.split("@")[0] || "Student";

  return (
    <section id="write-review" className="py-12 sm:py-16 bg-white/70 border-y border-border/50 scroll-mt-24">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <FadeUp>
          <div className="relative overflow-hidden rounded-3xl border border-[#e5e7eb] bg-white shadow-xl shadow-black/[0.04]">
            <div className="h-1.5 w-full bg-gradient-to-r from-[#f95c4b] via-[#ee9590] to-[#7c3aed]" />

            <div className="p-6 sm:p-8 md:p-10">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
                <div className="flex items-start gap-3.5">
                  <div className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[#f95c4b]/10 text-[#f95c4b]">
                    <MessageSquarePlus className="size-5" />
                  </div>
                  <div>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                      Share Your Skyrovix Experience
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                      Completed an internship or project? Help upcoming students with your honest feedback.
                    </p>
                  </div>
                </div>
                {user && (
                  <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-700 shrink-0 self-start sm:self-center">
                    <CheckCircle2 className="size-3.5" />
                    Posting as {displayName}
                  </div>
                )}
              </div>

              <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {/* Track / Domain Select */}
                  <div>
                    <label
                      htmlFor="review-domain"
                      className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2"
                    >
                      Internship Domain
                    </label>
                    <select
                      id="review-domain"
                      value={targetDomain}
                      onChange={(e) => setTargetDomain(e.target.value)}
                      className="flex h-11 w-full rounded-xl border border-slate-200 bg-[#faf8f2]/60 px-3.5 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#f95c4b]/40 focus:border-[#f95c4b] transition"
                    >
                      {DOMAINS.map((d) => (
                        <option key={d.slug} value={d.slug}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Interactive Star Picker */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                      Your Rating
                    </label>
                    <div className="flex items-center gap-3 h-11 px-3.5 rounded-xl border border-slate-200 bg-[#faf8f2]/60">
                      <div className="flex items-center gap-1" onMouseLeave={() => setHoverRating(0)}>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onMouseEnter={() => setHoverRating(star)}
                            onClick={() => setRating(star)}
                            className="p-0.5 transition-transform hover:scale-125 active:scale-95 cursor-pointer"
                            aria-label={`Rate ${star} out of 5 stars`}
                          >
                            <Star
                              className={`size-5 transition-colors ${
                                star <= activeStars
                                  ? "fill-amber-400 text-amber-400"
                                  : "fill-slate-200 text-slate-200"
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                      {hint && (
                        <span className={`text-xs font-bold ml-auto ${hint.color}`}>
                          {activeStars}/5 · {hint.label}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Headline */}
                <div>
                  <label
                    htmlFor="review-title"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2"
                  >
                    Headline <span className="text-slate-400 font-normal normal-case">(optional)</span>
                  </label>
                  <Input
                    id="review-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    maxLength={120}
                    placeholder="e.g., Hands-on tasks & instant verified certificate!"
                    className="h-11 rounded-xl border-slate-200 bg-[#faf8f2]/40 focus-visible:ring-[#f95c4b]"
                  />
                </div>

                {/* Experience Textarea */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label
                      htmlFor="review-content"
                      className="block text-xs font-bold uppercase tracking-wider text-slate-600"
                    >
                      Your Review
                    </label>
                    <span className="text-[11px] text-slate-400">
                      {content.trim().length} characters (min 10)
                    </span>
                  </div>
                  <Textarea
                    id="review-content"
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    rows={4}
                    maxLength={1000}
                    placeholder="Tell students what you built, how mentor feedback helped, and your overall experience with Skyrovix..."
                    className="rounded-xl border-slate-200 bg-[#faf8f2]/40 focus-visible:ring-[#f95c4b] resize-y"
                  />
                </div>

                {submittedSuccess && (
                  <div className="flex items-center gap-2.5 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs sm:text-sm font-medium text-emerald-800">
                    <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
                    <span>
                      Your review has been saved and published! Scroll down to see it in Latest Reviews.
                    </span>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                  <p className="text-xs text-slate-500">
                    {user
                      ? existingReview
                        ? "You already reviewed this track — submitting updates your existing review."
                        : "Reviews from verified students appear immediately in Latest Reviews."
                      : "Sign in with your student account to publish a verified review."}
                  </p>

                  {!authLoading && user ? (
                    <Button
                      type="submit"
                      disabled={submitReview.isPending}
                      className="motion-btn-hover rounded-xl bg-[#f95c4b] hover:bg-[#e04b3a] text-white font-bold h-11 px-6 gap-2 shadow-md shadow-[#f95c4b]/25 cursor-pointer shrink-0"
                    >
                      {submitReview.isPending ? (
                        <>
                          <Loader2 className="size-4 animate-spin" />
                          Publishing...
                        </>
                      ) : (
                        <>
                          <Send className="size-4" />
                          {existingReview ? "Update Review" : "Submit Review"}
                        </>
                      )}
                    </Button>
                  ) : (
                    <Button
                      asChild
                      onClick={handleSaveDraft}
                      className="motion-btn-hover rounded-xl bg-[#181619] hover:bg-[#f95c4b] text-white font-bold h-11 px-6 gap-2 shadow-md cursor-pointer shrink-0"
                    >
                      <Link to="/auth" search={{ redirect: "/reviews" }}>
                        <LogIn className="size-4" />
                        Sign in to Submit Review
                      </Link>
                    </Button>
                  )}
                </div>
              </form>
            </div>
          </div>
        </FadeUp>
      </div>
    </section>
  );
}

function ReviewCard({
  name,
  college,
  domain,
  rating,
  title,
  content,
  initials,
  color,
}: (typeof STATIC_TESTIMONIALS)[0]) {
  return (
    <div
      className="flex flex-col gap-4 rounded-2xl border border-[#e5e7eb] dark:border-white/10 bg-white dark:bg-[#201d22] p-6 shadow-sm motion-card-hover cursor-default h-full"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className={`grid size-10 shrink-0 place-items-center rounded-full ${color} text-white text-sm font-bold`}>
            {initials}
          </div>
          <div className="text-left leading-tight">
            <p className="text-[14px] font-semibold text-slate-900">{name}</p>
            <p className="text-[11.5px] text-slate-500 mt-0.5">{college}</p>
          </div>
        </div>
        <Quote className="size-5 text-slate-200 shrink-0 mt-1" />
      </div>

      <StarRating rating={rating} />

      <div className="text-left">
        <p className="text-[13.5px] font-semibold text-slate-800 mb-1">{title}</p>
        <p className="text-[13px] text-slate-600 leading-relaxed">{content}</p>
      </div>

      <div className="mt-auto pt-3 border-t border-slate-50">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f95c4b]/10 px-3 py-1 text-[11.5px] font-bold text-[#f95c4b]">
          <span className="size-1.5 rounded-full bg-[#f95c4b] inline-block"></span>
          {domain}
        </span>
      </div>
    </div>
  );
}

function ReviewsPage() {
  const { data: liveReviews, isLoading } = useRecentReviews(24);
  const { data: stats } = useQuery({
    queryKey: ["public-platform-stats"],
    queryFn: () => getPublicPlatformStats(),
  });

  const liveStats = [
    { icon: Users, value: stats ? stats.studentsEnrolledDisplay : "—", label: "Students Enrolled", color: "text-blue-600", bg: "bg-blue-50" },
    ...(stats?.averageRating ? [{ icon: Star, value: stats.averageRating, label: "Average Rating", color: "text-yellow-600", bg: "bg-yellow-50" }] : []),
    ...(stats?.completionRateDisplay ? [{ icon: Award, value: stats.completionRateDisplay, label: "Completion Rate", color: "text-emerald-600", bg: "bg-emerald-50" }] : []),
    { icon: TrendingUp, value: stats ? stats.collegesCountDisplay : "—", label: "Colleges Reached", color: "text-purple-600", bg: "bg-purple-50" },
  ];

  const hasLiveReviews = !isLoading && liveReviews && liveReviews.length > 0;

  return (
    <div className="w-full">
      <BreadcrumbJsonLd
        items={[
          { name: "Home", url: "https://skyrovix.in/" },
          { name: "Student Reviews", url: "https://skyrovix.in/reviews" },
        ]}
      />
      <WebPageJsonLd
        title="Student Reviews — Skyrovix Internship Platform"
        description="Read real reviews from students who completed Skyrovix virtual internships."
        url="https://skyrovix.in/reviews"
      />
      <Navbar variant="public" />

      {/* Hero Section */}
      <AuroraBackground>
        <section className="relative pb-10 sm:pb-14 pt-28 sm:pt-32 md:pt-36">
          <div className="mx-auto max-w-4xl px-4 text-center">
            <HeroEntrance>
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#f95c4b]/20 bg-[#f95c4b]/10 px-4 py-1.5 text-xs font-bold text-[#f95c4b] shadow-sm backdrop-blur">
                <ThumbsUp className="size-3.5" />
                Real Reviews · Verified Students
              </div>
              <h1 className="font-display text-3xl sm:text-5xl md:text-6xl font-bold tracking-tight leading-[1.1] mb-5 break-words">
                What Our{" "}
                <span className="brand-text">Students Say</span>
              </h1>
              <p className="text-sm sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed break-words">
                Read real experiences from students who have enrolled in Skyrovix internships — in their own words.
              </p>
              <div className="mt-6">
                <a
                  href="#write-review"
                  className="motion-btn-hover inline-flex items-center gap-2 rounded-full bg-[#f95c4b] hover:bg-[#e04b3a] text-white px-5 py-2.5 text-xs sm:text-sm font-bold shadow-md shadow-[#f95c4b]/25 cursor-pointer"
                >
                  <MessageSquarePlus className="size-4" />
                  Write a Review
                </a>
              </div>
            </HeroEntrance>

            {/* Stats Row */}
            <HeroEntrance delay={0.14}>
              <div className="mt-8 sm:mt-10 grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-4 max-w-3xl mx-auto w-full min-w-0">
                {liveStats.map((stat) => (
                  <div
                    key={stat.label}
                    className="flex flex-col items-center gap-1.5 sm:gap-2 rounded-2xl border border-slate-100 bg-white/80 backdrop-blur p-3 sm:p-4 shadow-sm motion-card-hover min-w-0"
                  >
                    <div className={`grid size-8 sm:size-9 place-items-center rounded-xl ${stat.bg} shrink-0`}>
                      <stat.icon className={`size-4 sm:size-4.5 ${stat.color}`} />
                    </div>
                    <p className="text-base sm:text-[17px] font-bold text-slate-900 truncate">
                      <RunningNumber value={stat.value} />
                    </p>
                    <p className="text-[10px] sm:text-[11.5px] text-slate-500 font-medium text-center leading-tight">{stat.label}</p>
                  </div>
                ))}
              </div>
            </HeroEntrance>
          </div>
        </section>
      </AuroraBackground>

      {/* Collect Student Review Form */}
      <PublicReviewSubmissionCard />

      {/* Live Reviews (from DB) */}
      {hasLiveReviews && (
        <section className="py-14 bg-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <FadeUp>
              <div className="mb-10 text-center">
                <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">Latest Student Reviews</h2>
                <p className="text-sm text-slate-500 mt-2">Verified feedback submitted directly by Skyrovix learners</p>
              </div>
            </FadeUp>
            <Stagger className="grid gap-5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3" staggerDelay={0.055}>
              {liveReviews!.map((review) => {
                const name = review.profiles?.full_name ?? "Skyrovix Student";
                const initials = name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
                const colors = ["bg-blue-500", "bg-purple-500", "bg-emerald-500", "bg-orange-500", "bg-pink-500"];
                const color = colors[name.charCodeAt(0) % colors.length];
                const domainObj = getDomain(review.target_id);
                const trackLabel = domainObj?.name || (review.target_type === "internship" ? "Internship" : "Course");
                return (
                  <div
                    key={review.id}
                    className="flex flex-col gap-4 rounded-2xl border border-[#e5e7eb] dark:border-white/10 bg-white dark:bg-[#201d22] p-6 shadow-sm motion-card-hover cursor-default h-full"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        {review.profiles?.photo_url ? (
                          <img
                            src={review.profiles.photo_url}
                            alt={name}
                            className="size-10 rounded-full object-cover"
                          />
                        ) : (
                          <div className={`grid size-10 shrink-0 place-items-center rounded-full ${color} text-white text-sm font-bold`}>
                            {initials}
                          </div>
                        )}
                        <div className="text-left leading-tight">
                          <p className="text-[14px] font-semibold text-slate-900">{name}</p>
                          <p className="text-[11.5px] text-slate-500 mt-0.5">
                            {new Date(review.created_at).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}
                          </p>
                        </div>
                      </div>
                      <Quote className="size-5 text-slate-200 shrink-0 mt-1" />
                    </div>
                    <StarRating rating={review.rating} />
                    <div className="text-left">
                      {review.title && <p className="text-[13.5px] font-semibold text-slate-800 mb-1">{review.title}</p>}
                      <p className="text-[13px] text-slate-600 leading-relaxed">{review.content}</p>
                    </div>
                    <div className="mt-auto pt-3 border-t border-slate-50">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f95c4b]/10 px-3 py-1 text-[11.5px] font-bold text-[#f95c4b]">
                        <span className="size-1.5 rounded-full bg-[#f95c4b] inline-block"></span>
                        {trackLabel}
                      </span>
                    </div>
                  </div>
                );
              })}
            </Stagger>
          </div>
        </section>
      )}

      {/* Static Featured Testimonials */}
      <section className={`py-14 ${hasLiveReviews ? "bg-[#f8fafc]" : "bg-white"}`}>
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <FadeUp>
            <div className="mb-10 text-center">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
                {hasLiveReviews ? "Featured Stories" : "Student Testimonials"}
              </h2>
              <p className="text-sm text-slate-500 mt-2">Experiences shared by students across India</p>
            </div>
          </FadeUp>
          <div className="grid gap-5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {STATIC_TESTIMONIALS.map((testimonial) => (
              <ReviewCard key={testimonial.name} {...testimonial} />
            ))}
          </div>
        </div>
      </section>

      {/* CTA Banner (Skyrovix Theme) */}
      <section className="py-14 sm:py-18 bg-[#faf8f2] dark:bg-[#141316] px-4">
        <div className="mx-auto max-w-5xl">
          <FadeUp>
            <div className="relative overflow-hidden rounded-3xl border border-[#f95c4b]/20 bg-white dark:bg-[#1e1b20] px-6 py-12 sm:px-12 sm:py-14 text-center shadow-lg">
              <div className="pointer-events-none absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#f95c4b] via-[#ee9590] to-[#181619]" />
              <div className="pointer-events-none absolute -top-24 -right-24 size-64 rounded-full bg-[#f95c4b]/10 blur-3xl" />
              <div className="pointer-events-none absolute -bottom-24 -left-24 size-64 rounded-full bg-[#ee9590]/15 blur-3xl" />

              <div className="relative z-10">
                <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-[#f95c4b]/10 border border-[#f95c4b]/25 px-4 py-1.5 text-xs font-bold text-[#f95c4b]">
                  <Award className="size-3.5" />
                  Join 1,077+ Enrolled Students
                </div>
                <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#181619] dark:text-white mb-4">
                  Ready to Start Your <span className="brand-text">Internship?</span>
                </h2>
                <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-base mb-8 max-w-xl mx-auto leading-relaxed">
                  Get hands-on experience, earn a Govt. MSME registered certificate, and build the skills employers are looking for.
                </p>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                  <motion.div
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.98 }}
                    transition={transitions.fast}
                  >
                    <Link
                      to="/auth"
                      search={{ redirect: undefined }}
                      className="inline-flex items-center gap-2 rounded-2xl bg-[#f95c4b] hover:bg-[#e54b3b] text-white px-7 py-3.5 text-sm font-bold shadow-md shadow-[#f95c4b]/25 transition-colors"
                    >
                      <Rocket className="size-4" />
                      Start Your Internship
                    </Link>
                  </motion.div>
                  <motion.div
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.98 }}
                    transition={transitions.fast}
                  >
                    <Link
                      to="/internship"
                      className="inline-flex items-center gap-2 rounded-2xl border border-[#181619]/15 dark:border-white/15 bg-[#faf8f2] dark:bg-white/5 text-[#181619] dark:text-white px-7 py-3.5 text-sm font-bold hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
                    >
                      Explore Internships
                      <ChevronRight className="size-4" />
                    </Link>
                  </motion.div>
                </div>
              </div>
            </div>
          </FadeUp>
        </div>
      </section>

      <Footer />
    </div>
  );
}
