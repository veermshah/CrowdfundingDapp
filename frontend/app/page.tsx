import { Footer } from "../components/layout/Footer";
import { Navbar } from "../components/layout/Navbar";
import { CampaignGrid } from "../components/sections/CampaignGrid";
import { HeroSection } from "../components/sections/HeroSection";
import { StatsStrip } from "../components/sections/StatsStrip";

export default function Home() {
  return (
    <div className="world-orange min-h-screen">
      <Navbar over="split" />
      <main>
        <HeroSection />
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-12 px-4 py-16 sm:px-8 sm:py-20">
          <CampaignGrid />
          <StatsStrip />
        </div>
      </main>
      <Footer />
    </div>
  );
}
