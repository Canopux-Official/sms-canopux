import Nav from '../../components/Nav/Nav';
import HeroSection from '../../components/HeroSection/HeroSection';
import FeaturesSection from '../../components/FeaturesSection/FeaturesSection';
import ShowcaseSection from '../../components/ShowcaseSection/ShowcaseSection';
import FeesSection from '../../components/FeesSection/FeesSection';
import IdentitySection from '../../components/IdentitySection/IdentitySection';
import PricingSection from '../../components/PricingSection/PricingSection';
import StartSection from '../../components/StartSection/StartSection';
import QuestionsSection from '../../components/QuestionsSection/QuestionsSection';
import Footer from '../../components/Footer/Footer';

export default function LandingPage() {
  return (
    <>
      <Nav />
      <main>
        <HeroSection />
        <FeaturesSection />
        <ShowcaseSection />
        <FeesSection />
        <IdentitySection />
        <PricingSection />
        <StartSection />
        <QuestionsSection />
      </main>
      <Footer />
    </>
  );
}
