import Hero from "@/components/Hero";
import NowSection from "@/components/sections/NowSection";
import PatternSection from "@/components/sections/PatternSection";
import WorkSection from "@/components/sections/WorkSection";
import LogSection from "@/components/sections/LogSection";
import ProofSection from "@/components/sections/ProofSection";
import StackSection from "@/components/sections/StackSection";
import BuildSection from "@/components/sections/BuildSection";
import ContactSection from "@/components/sections/ContactSection";

// ISR: the shell is static and re-rendered at most hourly; third-party stats cache for a day inside getStats().
export const revalidate = 3600;

export default function Home() {
  return (
    <>
      <Hero />
      <NowSection />
      <PatternSection />
      <WorkSection />
      <LogSection />
      <ProofSection />
      <StackSection />
      <BuildSection />
      <ContactSection />
    </>
  );
}
