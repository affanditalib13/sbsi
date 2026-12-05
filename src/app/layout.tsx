import type { Metadata } from "next";
import { Inter, Inter_Tight } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { PageTitle } from "./components/PageTitle";
import { SiteHeader } from "./components/SiteHeader";
import { SiteFooter } from "./components/SiteFooter";

// next/font downloads the fonts at build time and serves them from this site,
// so the browser sends no request to Google (BRIEF.md: nothing in the network tab).
const inter = Inter({ subsets: ["latin"], variable: "--font-text" });
const interTight = Inter_Tight({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-display" });

// No title here: components/PageTitle.tsx gives each page its own, in EN or BM.
export const metadata: Metadata = {
  description:
    "Screens local authority development projects for sustainability exposure early.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${interTight.variable}`}>
      <body>
        <Providers>
          <PageTitle />
          <SiteHeader />
          {/* id and tabIndex: the target of the skip link in SiteHeader. */}
          <main className="wrap" id="main" tabIndex={-1}>
            {children}
          </main>
          <SiteFooter />
        </Providers>
      </body>
    </html>
  );
}
