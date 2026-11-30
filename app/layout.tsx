import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import { MotionProvider } from "@/components/ui";
import { StripeTransitionProvider } from "@/components/StripeTransition";
import "./globals.css";
import "./landing.css";
import "./vx.css";
import "./admin.css";

/*
 * BRAND FONT
 * Archivo (variable weight and width) — a bold, slightly wide grotesk closest
 * to the reference app UI among Google Fonts. Headings use a wider cut via
 * font-stretch in app/vx.css. To swap fonts, change this one import; the CSS
 * variables --font-body and --font-display in app/globals.css point at it.
 */
const brandFont = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-brand",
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
    <html lang="en" className={brandFont.variable}>
      <body>
        <MotionProvider>
          <StripeTransitionProvider>{children}</StripeTransitionProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
