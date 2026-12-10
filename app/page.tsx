import { HomeApp } from "@/components/portfolio/HomeApp";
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
      <HomeApp />
    </>
  );
}
