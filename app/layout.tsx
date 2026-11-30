import type { Metadata, Viewport } from "next";
import { Montserrat, Space_Grotesk } from "next/font/google";
import { MotionProvider } from "@/components/ui";
import { StripeTransitionProvider } from "@/components/StripeTransition";
import "./globals.css";
import "./landing.css";
import "./vx.css";
import "./admin.css";

/*
 * BRAND FONTS
 * Headings: Space Grotesk. Body text, buttons and forms: Montserrat.
 * app/globals.css maps them to --font-display and --font-body.
 */
const displayFont = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-heading",
  display: "swap",
});
const bodyFont = Montserrat({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-text",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Vigency — AI Skills: Do in 2 Days What Pros Take Months to Do",
  description:
    "Learn the AI workflows top professionals use for graphics, video, ebooks, automation and development. Produce in under two days what usually takes one to three months.",
  metadataBase: new URL("https://vigency.co"),
  openGraph: {
    title: "Vigency — Months of pro work, done in under 2 days",
    description:
      "AI skills courses in Graphics, Video, Ebooks, Automation and Development. Explore real projects, then get the course that teaches them.",
    images: ["/assets/design-collage.png"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0e0e10",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${displayFont.variable} ${bodyFont.variable}`}>
      <body>
        <MotionProvider>
          <StripeTransitionProvider>{children}</StripeTransitionProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
