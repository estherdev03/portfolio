import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Schibsted_Grotesk } from "next/font/google";
import { Chrome } from "@/components/site/Chrome";
import { ResumeDialog } from "@/components/site/ResumeDialog";
import { site } from "@/content/content";
import "./site.css";

const sans = Schibsted_Grotesk({ subsets: ["latin"], variable: "--font-schibsted", display: "swap" });
const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  variable: "--font-plex",
  display: "swap",
  weight: ["300", "400", "500"],
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.seo.title, template: `%s · ${site.name}` },
  description: site.seo.description,
  applicationName: site.name,
  authors: [{ name: site.name, url: site.url }],
  keywords: [
    "Esther Tran",
    "software engineer",
    "internship",
    "Winter 2027",
    "University of Calgary",
    "TypeScript",
    "Python",
    "Next.js",
    "RAG",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: site.url,
    siteName: site.name,
    title: site.seo.title,
    description: site.seo.description,
    locale: "en_CA",
  },
  twitter: { card: "summary_large_image", title: site.seo.title, description: site.seo.description },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#efece6",
};

/** Runs before first paint: marks JS as available so the scroll-reveal styles apply (content stays visible without JS). */
const bootScript = `document.documentElement.classList.add('js')`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning className={`${sans.variable} ${mono.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
      </head>
      <body>
        <a href="#main" className="skip">
          Skip to content
        </a>
        <div className="grid" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
        <Chrome />
        <main id="main">{children}</main>
        <ResumeDialog />
      </body>
    </html>
  );
}
