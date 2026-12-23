import { Navbar } from "@/components/landing/Navbar";
import { HeroSection } from "@/components/landing/HeroSection";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { AiLearningDemo } from "@/components/landing/AiLearningDemo";
import { ProgressTrackingShowcase } from "@/components/landing/ProgressTrackingShowcase";
import { AnalyticsPreview } from "@/components/landing/AnalyticsPreview";
import { FeatureSection } from "@/components/landing/FeatureSection";
import { FinalCtaAndFooter } from "@/components/landing/Footer";

/**
 * Public landing page — always rendered first for every visitor,
 * whether authenticated or not.
 */
export default function HomePage() {
  return (
    <div className="min-h-screen overflow-x-clip bg-[var(--bg)] text-[var(--fg)]">
      <Navbar />
      <main>
        <HeroSection />
        <HowItWorks />
        <AiLearningDemo />
        <ProgressTrackingShowcase />
        <AnalyticsPreview />
        <FeatureSection />
      </main>
      <FinalCtaAndFooter />
    </div>
  );
}
