"use client";

import type { MotionValue } from "framer-motion";
import { FloatingCard, type FloatingCardConfig } from "./FloatingCard";
import {
  PdfUploadCard,
  AiTutorCard,
  LearningProgressCard,
  StudyAnalyticsCard,
  QuizPerformanceCard,
  RecentActivityCard,
  DocumentOverviewCard,
  StudyTimeCard,
  PdfPreviewCard,
} from "./HeroCards";

interface FloatingCardGroupProps {
  scrollYProgress: MotionValue<number>;
  mouseX: MotionValue<number>;
  mouseY: MotionValue<number>;
}

const CARD_CONFIGS: Array<FloatingCardConfig & { content: React.ReactNode }> = [
  // 1. Top-left: PDF Upload
  {
    id: "card-upload",
    className: "hidden lg:block left-[2.5%] xl:left-[4.5%] top-[12%]",
    initialOffset: { x: -85, y: -40 },
    rotate: -6,
    scale: 0.94,
    delay: 0.12,
    floatDuration: 7.4,
    floatY: 6,
    floatRotate: 0.6,
    depth: 0.9,
    zIndex: 12,
    scrollRange: [0, 0.88],
    scrollTo: { x: -240, y: -120, rotate: -14, scale: 0.82 },
    fadeOutRange: [0.42, 0.86],
    content: <PdfUploadCard />,
  },
  // 7. Top-center-right: Document Overview
  {
    id: "card-doc-overview",
    className: "hidden xl:block right-[24%] top-[8.5%]",
    initialOffset: { x: 40, y: -70 },
    rotate: 3.5,
    scale: 0.88,
    delay: 0.28,
    floatDuration: 8.6,
    floatY: 5,
    floatRotate: 0.5,
    depth: 0.65,
    zIndex: 8,
    scrollRange: [0, 0.92],
    scrollTo: { x: 140, y: -160, rotate: 10, scale: 0.78 },
    fadeOutRange: [0.38, 0.82],
    content: <DocumentOverviewCard />,
  },
  // 2. Right-upper: AI Tutor
  {
    id: "card-ai-tutor",
    className: "hidden md:block right-[2%] xl:right-[3.8%] top-[15%]",
    initialOffset: { x: 95, y: -35 },
    rotate: 5,
    scale: 0.94,
    delay: 0.18,
    floatDuration: 8.2,
    floatY: 8,
    floatRotate: 0.75,
    depth: 1.15,
    zIndex: 14,
    scrollRange: [0, 0.9],
    scrollTo: { x: 260, y: -110, rotate: 13, scale: 0.84 },
    fadeOutRange: [0.46, 0.9],
    content: <AiTutorCard />,
  },
  // 3. Left-mid: Learning Progress
  {
    id: "card-progress",
    className: "hidden md:block left-[1.5%] xl:left-[3%] top-[44%]",
    initialOffset: { x: -100, y: 12 },
    rotate: 3.8,
    scale: 0.93,
    delay: 0.24,
    floatDuration: 7.8,
    floatY: 7,
    floatRotate: 0.6,
    depth: 1.1,
    zIndex: 13,
    scrollRange: [0, 0.9],
    scrollTo: { x: -270, y: 20, rotate: -9, scale: 0.82 },
    fadeOutRange: [0.44, 0.88],
    content: <LearningProgressCard />,
  },
  // 4. Right-mid/lower: Study Analytics
  {
    id: "card-analytics",
    className: "hidden lg:block right-[2.5%] xl:right-[4%] bottom-[22%]",
    initialOffset: { x: 90, y: 40 },
    rotate: -4.2,
    scale: 0.92,
    delay: 0.32,
    floatDuration: 8.9,
    floatY: 6,
    floatRotate: 0.55,
    depth: 0.85,
    zIndex: 11,
    scrollRange: [0, 0.92],
    scrollTo: { x: 250, y: 110, rotate: -12, scale: 0.8 },
    fadeOutRange: [0.48, 0.92],
    content: <StudyAnalyticsCard />,
  },
  // 5. Bottom-left: Quiz Performance
  {
    id: "card-quiz",
    className: "hidden md:block left-[5%] xl:left-[9%] bottom-[11%]",
    initialOffset: { x: -65, y: 75 },
    rotate: -4.8,
    scale: 0.92,
    delay: 0.36,
    floatDuration: 7.1,
    floatY: 6,
    floatRotate: 0.7,
    depth: 1.0,
    zIndex: 12,
    scrollRange: [0, 0.94],
    scrollTo: { x: -195, y: 175, rotate: -12, scale: 0.78 },
    fadeOutRange: [0.46, 0.9],
    content: <QuizPerformanceCard />,
  },
  // 6. Bottom-center-left: Recent Activity
  {
    id: "card-activity",
    className: "hidden xl:block left-[26%] bottom-[6.5%]",
    initialOffset: { x: -25, y: 85 },
    rotate: 2.8,
    scale: 0.87,
    delay: 0.42,
    floatDuration: 9.2,
    floatY: 5,
    floatRotate: 0.45,
    depth: 0.7,
    zIndex: 9,
    scrollRange: [0, 0.95],
    scrollTo: { x: -95, y: 210, rotate: 8, scale: 0.76 },
    fadeOutRange: [0.4, 0.84],
    content: <RecentActivityCard />,
  },
  // 9. Bottom-center-right: PDF Preview
  {
    id: "card-pdf-preview",
    className: "hidden xl:block right-[27%] bottom-[7%]",
    initialOffset: { x: 30, y: 80 },
    rotate: -3.2,
    scale: 0.88,
    delay: 0.4,
    floatDuration: 8.5,
    floatY: 6,
    floatRotate: 0.55,
    depth: 0.78,
    zIndex: 9,
    scrollRange: [0, 0.94],
    scrollTo: { x: 105, y: 205, rotate: -9, scale: 0.78 },
    fadeOutRange: [0.42, 0.86],
    content: <PdfPreviewCard />,
  },
  // 8. Bottom-right: Study Time
  {
    id: "card-study-time",
    className: "hidden md:block right-[6%] xl:right-[10%] bottom-[8.5%]",
    initialOffset: { x: 65, y: 80 },
    rotate: 4.5,
    scale: 0.92,
    delay: 0.3,
    floatDuration: 7.7,
    floatY: 7,
    floatRotate: 0.6,
    depth: 1.05,
    zIndex: 13,
    scrollRange: [0, 0.94],
    scrollTo: { x: 205, y: 185, rotate: 11, scale: 0.8 },
    fadeOutRange: [0.48, 0.94],
    content: <StudyTimeCard />,
  },
];

export function FloatingCardGroup({
  scrollYProgress,
  mouseX,
  mouseY,
}: FloatingCardGroupProps) {
  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden hero-perspective"
      aria-hidden="true"
    >
      {CARD_CONFIGS.map((card) => (
        <FloatingCard
          key={card.id}
          config={card}
          scrollYProgress={scrollYProgress}
          mouseX={mouseX}
          mouseY={mouseY}
        >
          {card.content}
        </FloatingCard>
      ))}
    </div>
  );
}
