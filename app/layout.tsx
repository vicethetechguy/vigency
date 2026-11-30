import type { Metadata, Viewport } from "next";
import { Inter_Tight } from "next/font/google";
import { MotionProvider } from "@/components/ui";
import "./globals.css";
import "./landing.css";

/*
 * BRAND FONT
 * Inter Tight is used everywhere: body text, headings and buttons.
 * Headings use light weights (500) with tight tracking for the editorial,
 * bento-card look. The CSS variables --font-body and --font-display in
 * app/globals.css both point at it.
 */
const interTight = Inter_Tight({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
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
      "AI skills bootcamps in Graphics, Video, Ebooks, Automation and Development. Learn the workflow, ship a real project.",
    images: ["/assets/design-collage.png"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f4f4f1",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={interTight.variable}>
      <body>
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
