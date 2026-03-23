"use client";

import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";

const PSYCH_FACTS = [
  {
    fact: "Your brain processes 11 million bits of information every second — but you're only conscious of about 40.",
    layer: "Cognitive Engine",
  },
  {
    fact: "The 'self' you experience is partially constructed from other people's perceptions of you, absorbed over a lifetime.",
    layer: "Relational World",
  },
  {
    fact: "Emotions are not reactions to events. They are predictions your nervous system makes about what events mean.",
    layer: "Emotional Architecture",
  },
  {
    fact: "You have approximately 6,200 thoughts per day — most of them identical to yesterday's.",
    layer: "Cognitive Engine",
  },
  {
    fact: "The stories you tell about your past are continuously rewritten every time you retrieve them.",
    layer: "Biographical Memory",
  },
  {
    fact: "People with a strong sense of identity actually change more easily — because they're not afraid the change will erase them.",
    layer: "Core Self",
  },
  {
    fact: "Attachment patterns formed before age 3 still shape how you respond to conflict at 35.",
    layer: "Relational World",
  },
  {
    fact: "The mind uses avoidance as a feature, not a bug. What you don't look at directly is often what you most need to see.",
    layer: "Emotional Architecture",
  },
  {
    fact: "Cognitive dissonance — holding two contradictory beliefs — is not a flaw. It's evidence of a complex inner life.",
    layer: "Cognitive Engine",
  },
  {
    fact: "Your core fears were almost certainly adaptive at some point. They protected you. They just outlasted the threat.",
    layer: "Core Self",
  },
  {
    fact: "You make most decisions emotionally and explain them rationally afterward. This is not a weakness — it's human.",
    layer: "Emotional Architecture",
  },
  {
    fact: "Memory is reconstructive, not reproductive. You don't remember events; you remember the last time you remembered them.",
    layer: "Biographical Memory",
  },
  {
    fact: "The traits you dislike most in others are often projections of what you refuse to see in yourself.",
    layer: "Core Self",
  },
  {
    fact: "Curiosity activates the same neural reward circuits as hunger. Your mind was built to seek, not just to know.",
    layer: "Cognitive Engine",
  },
  {
    fact: "The way you treat yourself during failure is often the most revealing thing about your inner world.",
    layer: "Core Self",
  },
  {
    fact: "Social pain — rejection, exclusion — activates the same brain regions as physical pain. Belonging is not optional.",
    layer: "Relational World",
  },
  {
    fact: "Most emotional patterns are unconsciously inherited. You may be living out a story that began before you were born.",
    layer: "Biographical Memory",
  },
  {
    fact: "The brain cannot distinguish between imagining something vividly and experiencing it. Your inner world is real to your body.",
    layer: "Emotional Architecture",
  },
];

const LAYER_COLORS: Record<string, string> = {
  "Cognitive Engine": "#7BAE9F",
  "Relational World": "#C4956A",
  "Emotional Architecture": "#9B6B8A",
  "Biographical Memory": "#8A7BAE",
  "Core Self": "#C9A96E",
  "Surface Preferences": "#2D9B9B",
};

interface BuildingMentalModelProps {
  /** External progress (0-100) from real API calls. When provided, overrides simulated progress above that value. */
  apiProgress?: number;
}

export function BuildingMentalModel({ apiProgress }: BuildingMentalModelProps) {
  const [factIndex, setFactIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const progressRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    // Shuffle facts on mount
    const shuffled = [...PSYCH_FACTS].sort(() => Math.random() - 0.5);
    PSYCH_FACTS.splice(0, PSYCH_FACTS.length, ...shuffled);
  }, []);

  useEffect(() => {
    // Cycle facts every 4 seconds
    intervalRef.current = setInterval(() => {
      setFactIndex((i) => (i + 1) % PSYCH_FACTS.length);
    }, 4200);

    // Slow simulated progress bar
    let p = 0;
    progressRef.current = setInterval(() => {
      setProgress((prev) => {
        // If external progress is ahead, jump to it; otherwise simulate
        const externalCap = apiProgress ?? 88;
        const cap = Math.min(externalCap, 88);
        if (prev >= cap) return prev;
        p = prev + Math.random() * 1.8;
        return Math.min(p, cap);
      });
    }, 280);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (progressRef.current) clearInterval(progressRef.current);
    };
  }, []);

  // Sync with external progress — jump ahead when real API reports further
  useEffect(() => {
    if (apiProgress !== undefined) {
      setProgress((prev) => (apiProgress > prev ? apiProgress : prev));
    }
  }, [apiProgress]);

  const currentFact = PSYCH_FACTS[factIndex];
  const layerColor = LAYER_COLORS[currentFact.layer] ?? "#2D9B9B";

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.6 }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center"
      style={{ background: "#0D1F1F" }}
    >
      {/* Ambient background glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 70% 50% at 50% 40%, rgba(45,155,155,0.08) 0%, transparent 70%)",
        }}
      />

      {/* Floating graph nodes background */}
      <BackgroundNodes />

      <div className="relative z-10 flex flex-col items-center text-center px-6 max-w-lg w-full">
        {/* Logo */}
        <AnimatedLogo />

        {/* Divider */}
        <div className="w-px h-10 bg-gradient-to-b from-primary-teal/40 to-transparent my-8" />

        {/* Fact card */}
        <div className="w-full min-h-[140px] flex flex-col items-center justify-center mb-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={factIndex}
              initial={{ opacity: 0, y: 16, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -12, filter: "blur(4px)" }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col items-center gap-3"
            >
              {/* Layer badge */}
              <span
                className="text-xs font-sans font-medium tracking-widest uppercase px-3 py-1 rounded-full"
                style={{
                  color: layerColor,
                  background: `${layerColor}18`,
                  border: `1px solid ${layerColor}30`,
                }}
              >
                {currentFact.layer}
              </span>

              {/* Fact text */}
              <p
                className="font-serif text-xl md:text-2xl leading-relaxed text-text-primary"
                style={{ letterSpacing: "0.01em" }}
              >
                {currentFact.fact}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Progress bar */}
        <div className="w-full max-w-xs mb-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-text-muted font-sans">
              Building your mental model
            </span>
            <span className="text-xs text-text-muted font-sans">
              {Math.round(progress)}%
            </span>
          </div>
          <div
            className="w-full h-px rounded-full overflow-hidden"
            style={{ background: "rgba(45,155,155,0.15)" }}
          >
            <motion.div
              className="h-full rounded-full"
              style={{
                background:
                  "linear-gradient(90deg, #2D9B9B, #7BAE9F, #C9A96E)",
              }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.4, ease: "easeOut" }}
            />
          </div>
        </div>

        {/* Dots indicator */}
        <div className="flex gap-1.5 mt-2">
          {Array.from({ length: PSYCH_FACTS.length }).map((_, i) => (
            <motion.div
              key={i}
              className="rounded-full"
              style={{ background: i === factIndex ? "#2D9B9B" : "rgba(45,155,155,0.2)" }}
              animate={{
                width: i === factIndex ? 16 : 4,
                height: 4,
              }}
              transition={{ duration: 0.3 }}
            />
          ))}
        </div>
      </div>
    </motion.div>
  );
}

// ─── Animated Logo ────────────────────────────────────────────────────────────

function AnimatedLogo() {
  return (
    <div className="flex flex-col items-center gap-3">
      {/* SVG logo mark — pulsing node graph */}
      <motion.div
        animate={{
          scale: [1, 1.04, 1],
          opacity: [0.85, 1, 0.85],
        }}
        transition={{
          duration: 3,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      >
        <svg
          width="64"
          height="64"
          viewBox="0 0 64 64"
          fill="none"
          aria-hidden="true"
        >
          {/* Outer ring */}
          <circle
            cx="32"
            cy="32"
            r="30"
            stroke="rgba(45,155,155,0.15)"
            strokeWidth="1"
          />
          {/* Core node */}
          <motion.circle
            cx="32"
            cy="32"
            r="5"
            fill="#2D9B9B"
            animate={{ r: [5, 6, 5], opacity: [0.9, 1, 0.9] }}
            transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
          />
          <circle cx="32" cy="32" r="10" fill="rgba(45,155,155,0.08)" />

          {/* Satellite nodes */}
          {[
            { cx: 14, cy: 20, r: 3, color: "#C9A96E", delay: 0 },
            { cx: 50, cy: 18, r: 2.5, color: "#7BAE9F", delay: 0.4 },
            { cx: 10, cy: 46, r: 2.5, color: "#9B6B8A", delay: 0.8 },
            { cx: 54, cy: 46, r: 3, color: "#C4956A", delay: 1.2 },
            { cx: 32, cy: 8, r: 2, color: "#8A7BAE", delay: 0.6 },
            { cx: 32, cy: 56, r: 2, color: "#2D9B9B", delay: 1.0 },
          ].map((node, i) => (
            <motion.circle
              key={i}
              cx={node.cx}
              cy={node.cy}
              r={node.r}
              fill={node.color}
              animate={{ opacity: [0.5, 1, 0.5], r: [node.r, node.r + 0.8, node.r] }}
              transition={{
                duration: 3,
                repeat: Infinity,
                delay: node.delay,
                ease: "easeInOut",
              }}
            />
          ))}

          {/* Edges */}
          {[
            { x1: 32, y1: 32, x2: 14, y2: 20 },
            { x1: 32, y1: 32, x2: 50, y2: 18 },
            { x1: 32, y1: 32, x2: 10, y2: 46 },
            { x1: 32, y1: 32, x2: 54, y2: 46 },
            { x1: 32, y1: 32, x2: 32, y2: 8 },
            { x1: 32, y1: 32, x2: 32, y2: 56 },
          ].map((line, i) => (
            <motion.line
              key={i}
              x1={line.x1}
              y1={line.y1}
              x2={line.x2}
              y2={line.y2}
              stroke="rgba(45,155,155,0.3)"
              strokeWidth="0.75"
              animate={{ opacity: [0.2, 0.5, 0.2] }}
              transition={{
                duration: 3,
                repeat: Infinity,
                delay: i * 0.2,
                ease: "easeInOut",
              }}
            />
          ))}
        </svg>
      </motion.div>

      {/* Wordmark */}
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.2 }}
        className="text-center"
      >
        <h1
          className="font-serif text-2xl font-medium tracking-wider text-text-primary"
          style={{ letterSpacing: "0.12em" }}
        >
          Tomorokoshi
        </h1>
        <p className="text-xs text-text-muted font-sans tracking-widest uppercase mt-1">
          A mirror that learns you
        </p>
      </motion.div>
    </div>
  );
}

// ─── Drifting background nodes ────────────────────────────────────────────────

function BackgroundNodes() {
  const nodes = Array.from({ length: 12 }, (_, i) => ({
    id: i,
    x: 5 + (i * 8.5) % 90,
    y: 10 + (i * 7.3) % 80,
    size: 1.5 + (i % 3) * 1,
    color: ["#2D9B9B", "#7BAE9F", "#C9A96E", "#9B6B8A"][i % 4],
    duration: 6 + (i % 4) * 2,
    delay: i * 0.5,
  }));

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {nodes.map((node) => (
        <motion.div
          key={node.id}
          className="absolute rounded-full"
          style={{
            left: `${node.x}%`,
            top: `${node.y}%`,
            width: node.size * 2,
            height: node.size * 2,
            background: node.color,
            opacity: 0.25,
          }}
          animate={{
            y: [0, -12, 6, -8, 0],
            x: [0, 6, -4, 8, 0],
            opacity: [0.15, 0.35, 0.2, 0.3, 0.15],
          }}
          transition={{
            duration: node.duration,
            repeat: Infinity,
            delay: node.delay,
            ease: "easeInOut",
          }}
        />
      ))}
    </div>
  );
}
