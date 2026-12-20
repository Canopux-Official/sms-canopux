// LandingPage.tsx
import { useEffect, useState } from 'react';
import { ThemeProvider, CssBaseline, Box, CircularProgress } from '@mui/material'
import Header from '../../components/landing_new/Header';
import Hero from '../../components/landing_new/Hero';
import Results from '../../components/landing_new/Results';
import Courses from '../../components/landing_new/Courses';
import Faculty from '../../components/landing_new/Faculty';
import FAQ from '../../components/landing_new/FAQ';
import Footer from '../../components/landing_new/Footer';
import theme from '../../components/landing_new/theme/theme';
import { getLandingPage } from '../../api/apiFunctions';
import SEO from '../../components/SEO';
import { pageSections } from '../../components/landing_new/pageSections';
import Gallery from '../../components/landing_new/Gallery';
import { landingSeo } from '../../seo/instituteSeo';

interface FooterData {
  brandDescription?: string;
  ctaHeading?: string;
  ctaSubtext?: string;
  ctaButtonPrimary?: string;
  ctaButtonSecondary?: string;
  courseLinks?: { label: string; href: string }[];
  companyLinks?: { label: string; href: string }[];
  phones?: string[];
  email?: string;
  address?: string;
  copyrightText?: string;
  socialLinks?: { facebook?: string; instagram?: string; linkedin?: string; twitter?: string };
}

interface LandingData {
  hero?: { heading?: React.ReactNode; subheading?: string; stats?: { target: number; suffix: string; divisor: number; label: string }[]; image?: string };
  results?: { id: number; name: string; score: string; scoreLabel: string; exam: string; course: string; image: string; bio: string; youtubeLink?: string }[];
  courses?: { id: string; title: string; description: string; level: string; students: number; duration: string; features: string[]; gradient: string; courseId?: string }[];
  faculty?: { id: string; name: string; title: string; subject: string; experience: string; qualification: string; specialty: string; initials: string; image: string; bio: string }[];
  facultyStats?: { value: string; label: string }[];
  faqs?: { q: string; a: string; id?: string }[];
  footer?: FooterData;
  gallery?: { publicid: string; url: string }[];
}

interface OrgInfo {
  name: string;
  slug: string;
  branding?: { logoUrl?: string, faviconUrl?: string };
}

const LandingPage = () => {
  const [data, setData] = useState<LandingData | null>(null);
  const [loading, setLoading] = useState(true);

  const [org, setOrg] = useState<OrgInfo | null>(null);

  useEffect(() => {
    const fetchLandingData = async () => {
      try {
        const response = await getLandingPage();
        if (response.success) {
          const payload = response.data as { data: LandingData; organization?: OrgInfo | null };
          setData(payload.data);
          setOrg(payload.organization ?? null);
        }
      } catch (error) {
        console.error("Failed to fetch landing page data:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchLandingData();
  }, []);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', bgcolor: '#fafaf8' }}>
        <CircularProgress sx={{ color: '#0a2540' }} />
      </Box>
    );
  }

  if (!org) {
    return (
      <Box sx={{ display: 'grid', placeContent: 'center', minHeight: '100vh', p: 3, textAlign: 'center', fontFamily: 'sans-serif' }}>
        <h1 style={{ fontSize: '1.5rem' }}>This page could not be opened</h1>
        <p>Check the web address, or try again in a moment.</p>
      </Box>
    );
  }

  // Menus link only to what is on the page: empty sections are not shown.
  const sections = pageSections(data);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <SEO seo={landingSeo(org, data)} />
      {/* Inject premium fonts */}
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,wght@0,400;0,600;0,700;0,800;1,400;1,700&family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500;9..40,600;9..40,700&display=swap');`}</style>
      <Header sections={sections} orgName={org.name} logoUrl={org?.branding?.logoUrl} />
      <Hero data={data?.hero} orgName={org.name} />
      {Boolean(data?.results?.length) && <Results data={data?.results} />}
      {Boolean(data?.courses?.length) && <Courses data={data?.courses} />}
      {Boolean(data?.faculty?.length) && <Faculty data={data?.faculty} stats={data?.facultyStats} />}
      {Boolean(data?.faqs?.length) && <FAQ data={data?.faqs} />}
      {Boolean(data?.gallery?.length) && <Gallery data={data?.gallery} orgName={org.name} />}
      <Footer sections={sections} data={data?.footer} orgName={org?.name} logoUrl={org?.branding?.logoUrl} />
    </ThemeProvider>
  );
};

export default LandingPage;