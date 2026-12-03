import { ContactSection } from "@/components/site/ContactSection";
import { IntroSection } from "@/components/site/IntroSection";
import { PageEffects } from "@/components/site/PageEffects";
import { ProjectsSection } from "@/components/site/ProjectsSection";
import { RobotStage } from "@/components/site/RobotStage";
import { StackSection } from "@/components/site/StackSection";
import { education, site } from "@/content/content";

const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: site.name,
  url: site.url,
  jobTitle: site.footerRole,
  description: site.valueStatement,
  email: `mailto:${site.email}`,
  image: `${site.url}/opengraph-image`,
  address: {
    "@type": "PostalAddress",
    addressLocality: "Calgary",
    addressRegion: "AB",
    addressCountry: "CA",
  },
  alumniOf: { "@type": "CollegeOrUniversity", name: education.school },
  sameAs: [site.socials.github.href, site.socials.linkedin.href],
  knowsAbout: [
    "TypeScript",
    "Python",
    "Next.js",
    "NestJS",
    "FastAPI",
    "PostgreSQL",
    "Retrieval-augmented generation",
  ],
};

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(personJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <RobotStage />
      <PageEffects />
      <IntroSection />
      <StackSection />
      <ProjectsSection />
      <ContactSection />
    </>
  );
}
