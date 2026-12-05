import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import LandingNav from "./components/LandingNav/LandingNav";
import MobileOrderBar from "./components/MobileOrderBar/MobileOrderBar";
import Hero from "./components/Hero/Hero";
import InAction from "./components/InAction/InAction";
import HowItWorks from "./components/HowItWorks/HowItWorks";
import TwoWays from "./components/TwoWays/TwoWays";
import Features from "./components/Features/Features";
import PacksSection from "./components/PacksSection/PacksSection";
import Story from "./components/Story/Story";
import Team from "./components/Team/Team";
import Faq from "./components/Faq/Faq";
import FinalCta from "./components/FinalCta/FinalCta";
import Footer from "./components/Footer/Footer";
import "../../shared/ui/Button/Button.css";
import "./LandingPage.css";


export default function LandingPage() {
  const { i18n } = useTranslation();
  const { hash } = useLocation();

  useEffect(() => {
    if (!hash) return;
    const target = document.getElementById(hash.slice(1));
    if (target) target.scrollIntoView();
  }, [hash]);

  return (
    <div className="landing" dir={i18n.dir()}>
      <LandingNav />
      <main>
        <Hero />
        <InAction />
        <HowItWorks />
        <TwoWays />
        <Features />
        <PacksSection />
        <Story />
        <Team />
        <Faq />
        <FinalCta />
      </main>
      <Footer />
      <MobileOrderBar />
    </div>
  );
}
