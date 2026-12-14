import {
  Children,
  type ReactNode,
  type HTMLAttributes,
  useState,
  useEffect,
  useRef,
} from "react";
import { motion, useScroll, useSpring, type MotionProps } from "framer-motion";
import {
  easings,
  durations,
  springs,
  transitions,
  fade,
  slideUp,
  scaleIn,
  pop,
  stagger,
  brightChatCaret,
  homeClientLogosMarquee,
  inView,
  inViewFadeIn,
  inViewRiseIn,
  buttonHoverTap,
  cardHoverElevation,
} from "@/lib/symboolic.com-motion.framer";

// Re-export all presets from canonical motion file
export {
  easings,
  durations,
  springs,
  transitions,
  fade,
  slideUp,
  scaleIn,
  pop,
  stagger,
  brightChatCaret,
  homeClientLogosMarquee,
  inView,
  inViewFadeIn,
  inViewRiseIn,
  buttonHoverTap,
  cardHoverElevation,
};

/**
 * High-performance, SSR-safe scroll reveal hook.
 * Checks initial viewport bounds synchronously on mount so above-the-fold
 * sections never flash invisible during hydration.
 */
export function useScrollReveal({
  threshold = 0.08,
  rootMargin = "0px 0px -32px 0px",
  once = true,
}: {
  threshold?: number;
  rootMargin?: string;
  once?: boolean;
} = {}) {
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(true);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setIsVisible(true);
      setMounted(true);
      return;
    }

    const rect = node.getBoundingClientRect();
    const alreadyInView =
      rect.top < (window.innerHeight || 900) * 0.96 && rect.bottom > 0;

    if (alreadyInView || typeof IntersectionObserver === "undefined") {
      setIsVisible(true);
      setMounted(true);
      return;
    }

    setIsVisible(false);
    setMounted(true);

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          if (once) observer.unobserve(node);
        } else if (!once) {
          setIsVisible(false);
        }
      },
      { threshold, rootMargin }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [threshold, rootMargin, once]);

  return { ref, isVisible, mounted };
}

// ─── High-Performance, Smooth Reveal Components ───

export function HeroEntrance({
  children,
  className = "",
  delay = 0,
  duration = 0.65,
  style = {},
}: {
  children: ReactNode;
  delay?: number;
  duration?: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <div
      className={`skyrovix-hero-enter ${className}`}
      style={{
        ...style,
        animationDelay: `${delay}s`,
        animationDuration: `${duration}s`,
      }}
    >
      {children}
    </div>
  );
}

export function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 32,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 h-[2.5px] z-[70] origin-left pointer-events-none bg-gradient-to-r from-[#f95c4b] via-[#ff8a7a] to-[#a855f7] shadow-[0_0_8px_rgba(249,92,75,0.45)]"
      style={{ scaleX }}
    />
  );
}

export function PageTransition({
  children,
  routeKey,
  className = "",
}: {
  children: ReactNode;
  routeKey: string;
  className?: string;
}) {
  return (
    <motion.div
      key={routeKey}
      initial={{ opacity: 0.01, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: easings.easeOut }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function FadeUp({
  children,
  className = "",
  delay = 0,
  duration = 0.62,
  y = 24,
  threshold = 0.08,
  style = {},
  ...rest
}: {
  children: ReactNode;
  delay?: number;
  duration?: number;
  y?: number;
  threshold?: number;
  className?: string;
  style?: React.CSSProperties;
} & MotionProps & HTMLAttributes<HTMLDivElement>) {
  const { ref, isVisible, mounted } = useScrollReveal({ threshold });
  const active = !mounted || isVisible;

  return (
    <div
      ref={ref}
      className={`will-change-[transform,opacity,filter] transition-all ${className}`}
      style={{
        ...style,
        opacity: active ? 1 : 0,
        filter: active ? "blur(0px)" : "blur(4px)",
        transform: active ? "translate3d(0, 0, 0) scale(1)" : `translate3d(0, ${y}px, 0) scale(0.988)`,
        transitionDuration: `${duration}s`,
        transitionDelay: `${delay}s`,
        transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
      }}
      {...(rest as any)}
    >
      {children}
    </div>
  );
}

export function FadeIn({
  children,
  className = "",
  delay = 0,
  duration = 0.55,
  threshold = 0.08,
  style = {},
  ...rest
}: {
  children: ReactNode;
  delay?: number;
  duration?: number;
  threshold?: number;
  className?: string;
  style?: React.CSSProperties;
} & MotionProps & HTMLAttributes<HTMLDivElement>) {
  const { ref, isVisible, mounted } = useScrollReveal({ threshold });
  const active = !mounted || isVisible;

  return (
    <div
      ref={ref}
      className={`will-change-[opacity,filter] transition-all ${className}`}
      style={{
        ...style,
        opacity: active ? 1 : 0,
        filter: active ? "blur(0px)" : "blur(3px)",
        transitionDuration: `${duration}s`,
        transitionDelay: `${delay}s`,
        transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
      }}
      {...(rest as any)}
    >
      {children}
    </div>
  );
}

export function ScaleIn({
  children,
  className = "",
  delay = 0,
  duration = 0.58,
  threshold = 0.08,
  scale = 0.94,
  style = {},
  ...rest
}: {
  children: ReactNode;
  delay?: number;
  duration?: number;
  threshold?: number;
  scale?: number;
  className?: string;
  style?: React.CSSProperties;
} & MotionProps & HTMLAttributes<HTMLDivElement>) {
  const { ref, isVisible, mounted } = useScrollReveal({ threshold });
  const active = !mounted || isVisible;

  return (
    <div
      ref={ref}
      className={`will-change-[transform,opacity] transition-all ${className}`}
      style={{
        ...style,
        opacity: active ? 1 : 0,
        transform: active ? "scale(1)" : `scale(${scale})`,
        transitionDuration: `${duration}s`,
        transitionDelay: `${delay}s`,
        transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
      }}
      {...(rest as any)}
    >
      {children}
    </div>
  );
}

export function Reveal({
  children,
  className = "",
  delay = 0,
  duration = 0.65,
  threshold = 0.08,
  style = {},
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  duration?: number;
  threshold?: number;
  style?: React.CSSProperties;
}) {
  const { ref, isVisible, mounted } = useScrollReveal({ threshold });
  const active = !mounted || isVisible;

  return (
    <div
      ref={ref}
      className={`will-change-[transform,opacity,filter] transition-all ${className}`}
      style={{
        ...style,
        opacity: active ? 1 : 0,
        filter: active ? "blur(0px)" : "blur(4px)",
        transform: active ? "translate3d(0, 0, 0) scale(1)" : "translate3d(0, 22px, 0) scale(0.99)",
        transitionDuration: `${duration}s`,
        transitionDelay: `${delay}s`,
        transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
      }}
    >
      {children}
    </div>
  );
}

export function Stagger({
  children,
  className = "",
  staggerDelay = 0.065,
  baseDelay = 0,
  duration = 0.55,
  threshold = 0.06,
}: {
  children: ReactNode;
  className?: string;
  staggerDelay?: number;
  baseDelay?: number;
  duration?: number;
  threshold?: number;
}) {
  const { ref, isVisible, mounted } = useScrollReveal({ threshold });
  const active = !mounted || isVisible;
  const items = Children.toArray(children);

  return (
    <div ref={ref} className={className}>
      {items.map((child, i) => (
        <div
          key={i}
          className="h-full will-change-[transform,opacity] transition-all"
          style={{
            opacity: active ? 1 : 0,
            transform: active ? "translate3d(0, 0, 0) scale(1)" : "translate3d(0, 20px, 0) scale(0.985)",
            transitionDuration: `${duration}s`,
            transitionDelay: `${baseDelay + Math.min(i, 10) * staggerDelay}s`,
            transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          {child}
        </div>
      ))}
    </div>
  );
}

export function SlideLeft({
  children,
  className = "",
  delay = 0,
  duration = 0.6,
  x = 36,
  threshold = 0.08,
  style = {},
}: {
  children: ReactNode;
  delay?: number;
  duration?: number;
  x?: number;
  threshold?: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  const { ref, isVisible, mounted } = useScrollReveal({ threshold });
  const active = !mounted || isVisible;

  return (
    <div
      ref={ref}
      className={`w-full min-w-0 will-change-[transform,opacity] transition-all ${className}`}
      style={{
        ...style,
        opacity: active ? 1 : 0,
        transform: active ? "translateX(0)" : `translateX(-${x}px)`,
        transitionDuration: `${duration}s`,
        transitionDelay: `${delay}s`,
        transitionTimingFunction: "cubic-bezier(0.16, 1, 0.3, 1)",
      }}
    >
      {children}
    </div>
  );
}

export function SlideRight({
  children,
  className = "",
  delay = 0,
  duration = 0.6,
  x = 36,
  threshold = 0.08,
  style = {},
}: {
  children: ReactNode;
  delay?: number;
  duration?: number;
  x?: number;
  threshold?: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  const { ref, isVisible, mounted } = useScrollReveal({ threshold });
  const active = !mounted || isVisible;

  return (
    <div
      ref={ref}
      className={`w-full min-w-0 will-change-[transform,opacity] transition-all ${className}`}
      style={{
        ...style,
        opacity: active ? 1 : 0,
        transform: active ? "translateX(0)" : `translateX(${x}px)`,
        transitionDuration: `${duration}s`,
        transitionDelay: `${delay}s`,
        transitionTimingFunction: "cubic-bezier(0.16, 1, 0.3, 1)",
      }}
    >
      {children}
    </div>
  );
}

// ─── Direct Mapping Wrappers for Legacy & Symboolic Support ───

export function MotionSlideUp(props: Parameters<typeof FadeUp>[0]) {
  return <FadeUp {...props} />;
}

export function MotionFade(props: Parameters<typeof FadeIn>[0]) {
  return <FadeIn {...props} />;
}

export function MotionScaleIn(props: Parameters<typeof ScaleIn>[0]) {
  return <ScaleIn {...props} />;
}

export function MotionPop(props: Parameters<typeof ScaleIn>[0]) {
  return <ScaleIn scale={0.9} duration={0.45} {...props} />;
}

export function MotionRiseIn(props: Parameters<typeof FadeUp>[0]) {
  return <FadeUp y={36} duration={0.7} {...props} />;
}

export function MotionStagger({
  children,
  className = "",
  staggerDelay = 0.08,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  staggerDelay?: number;
  delay?: number;
} & MotionProps) {
  const childrenArray = Array.isArray(children) ? children : [children];
  return (
    <Stagger
      className={className}
      staggerDelay={staggerDelay}
      baseDelay={delay}
    >
      {childrenArray}
    </Stagger>
  );
}

/**
 * Animated running number counter supporting formatted KPI strings
 * such as "1,084+", "25+", "175+", "4.8/5", "95%", and "48+ Verified".
 * Renders the full target value on SSR and counts smoothly when in view.
 */
export function RunningNumber({
  value,
  duration = 1450,
  className = "",
}: {
  value: string | number;
  duration?: number;
  className?: string;
}) {
  const str = String(value ?? "");
  const match = str.match(/^([^\d]*)(\d[\d,]*(?:\.\d+)?)(.*)$/);
  const spanRef = useRef<HTMLSpanElement>(null);
  const [display, setDisplay] = useState(str);
  const [hasEntered, setHasEntered] = useState(false);
  const prevTargetRef = useRef<number>(0);

  useEffect(() => {
    const el = spanRef.current;
    if (!el || !match) {
      setDisplay(str);
      return;
    }

    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setDisplay(str);
      return;
    }

    const rect = el.getBoundingClientRect();
    if (rect.top < (window.innerHeight || 900) * 1.02 && rect.bottom > -20) {
      setHasEntered(true);
      return;
    }

    if (typeof IntersectionObserver === "undefined") {
      setHasEntered(true);
      return;
    }

    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setHasEntered(true);
          obs.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [str]);

  useEffect(() => {
    if (!hasEntered || !match) return;
    const [, prefix, numRaw, suffix] = match;
    const cleanNum = numRaw.replace(/,/g, "");
    const target = Number(cleanNum);
    if (!Number.isFinite(target)) {
      setDisplay(str);
      return;
    }

    const decimals = cleanNum.includes(".") ? cleanNum.split(".")[1].length : 0;
    const useCommas = numRaw.includes(",") || target >= 1000;
    const startVal = prevTargetRef.current;
    prevTargetRef.current = target;

    if (startVal === target) {
      setDisplay(str);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const formatNum = (val: number) => {
      const fixed = val.toFixed(decimals);
      if (!useCommas) return fixed;
      const [intPart, decPart] = fixed.split(".");
      const withCommas = Number(intPart).toLocaleString("en-US");
      return decPart !== undefined ? `${withCommas}.${decPart}` : withCommas;
    };

    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      // Cubic ease-out for crisp fast start & smooth landing
      const eased = 1 - Math.pow(1 - t, 3);
      const current = startVal + (target - startVal) * eased;
      setDisplay(t >= 1 ? str : `${prefix}${formatNum(current)}${suffix}`);
      if (t < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [hasEntered, str, duration]);

  return (
    <span ref={spanRef} className={`tabular-nums inline-block ${className}`}>
      {display}
    </span>
  );
}
