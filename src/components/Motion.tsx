"use client";

import { motion, useScroll, useTransform } from "framer-motion";
import { useRef, type ReactNode } from "react";

const EASE_LUXURY = [0.22, 1, 0.36, 1] as const;

export function FadeUp({
  children,
  delay = 0,
  duration = 0.7,
  y = 22,
  className = "",
}: {
  children: ReactNode;
  delay?: number;
  duration?: number;
  y?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration, delay, ease: EASE_LUXURY }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerGrid({
  children,
  className = "",
  stagger = 0.1,
}: {
  children: ReactNode;
  className?: string;
  stagger?: number;
}) {
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.1 }}
      variants={{
        hidden: {},
        visible: { transition: { staggerChildren: stagger } },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 24 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.65, ease: EASE_LUXURY },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function ParallaxLayer({
  children,
  offset = 32,
  className = "",
}: {
  children: ReactNode;
  offset?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], [-offset, offset]);

  return (
    <div ref={ref} className={className}>
      <motion.div style={{ y }}>{children}</motion.div>
    </div>
  );
}

export function ConstellationOverlay({ paused = false }: { paused?: boolean }) {
  return (
    <div
      className={`pointer-events-none absolute inset-0 overflow-hidden ${paused ? "motion-paused" : ""}`}
      aria-hidden="true"
    >
      {/* Subtle drifting golden aura */}
      <div
        className="animate-shimmer-drift absolute -top-24 right-[8%] h-96 w-96 rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(214,182,108,0.16) 0%, rgba(214,182,108,0.03) 45%, transparent 70%)",
        }}
      />
      {/* Rotating orbital hairline rings */}
      <svg
        viewBox="0 0 800 800"
        className="animate-orbit-slow absolute top-1/2 -right-24 h-[520px] w-[520px] -translate-y-1/2 opacity-25 lg:right-[3%] lg:h-[680px] lg:w-[680px]"
        fill="none"
      >
        <circle cx="400" cy="400" r="340" stroke="#D6B66C" strokeWidth="0.7" strokeDasharray="3 10" />
        <circle cx="400" cy="400" r="285" stroke="#D6B66C" strokeWidth="0.5" strokeOpacity="0.6" />
        <circle cx="400" cy="60" r="3.5" fill="#D6B66C" />
        <circle cx="740" cy="400" r="2.5" fill="#F3E2B3" />
        <circle cx="158" cy="642" r="2" fill="#D6B66C" />
      </svg>

      {/* Animated constellation line drawing */}
      <svg
        viewBox="0 0 1200 700"
        className="absolute inset-0 h-full w-full opacity-35"
        fill="none"
      >
        <motion.path
          d="M110 140 L185 178 L242 132 L310 164 L276 238 L185 178"
          stroke="#D6B66C"
          strokeWidth="0.65"
          strokeOpacity="0.55"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 2.6, ease: EASE_LUXURY, delay: 0.4 }}
        />
        {[
          { cx: 110, cy: 140, d: "0s" },
          { cx: 185, cy: 178, d: "0.8s" },
          { cx: 242, cy: 132, d: "1.6s" },
          { cx: 310, cy: 164, d: "2.2s" },
          { cx: 276, cy: 238, d: "1.1s" },
          { cx: 480, cy: 96, d: "2.7s" },
          { cx: 612, cy: 580, d: "0.5s" },
          { cx: 148, cy: 520, d: "1.9s" },
          { cx: 380, cy: 495, d: "3.1s" },
        ].map((star, idx) => (
          <circle
            key={idx}
            cx={star.cx}
            cy={star.cy}
            r={idx % 3 === 0 ? 2 : 1.3}
            fill="#F3E2B3"
            className="animate-twinkle"
            style={{ animationDelay: star.d }}
          />
        ))}
      </svg>
    </div>
  );
}
