import { Suspense } from "react";
import type { Metadata } from "next";
import { JetBrains_Mono, Manrope, Oswald } from "next/font/google";
import { BRAND } from "@/lib/brand";
import { RouteProgressBar } from "@/components/layout/RouteProgressBar";
import { MotionProvider } from "@/components/motion/MotionProvider";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const manrope = Manrope({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const oswald = Oswald({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: {
    default: `${BRAND.name} | ${BRAND.tagline}`,
    template: `%s | ${BRAND.name}`,
  },
  description:
    "Dedicated single-brand pickleball store in the Philippines. Shop paddles by skill level and playstyle, outdoor balls, and court gear in PHP with Stripe and GCash QR checkout.",
  openGraph: {
    title: `${BRAND.name} | ${BRAND.tagline}`,
    description:
      "Dedicated single-brand pickleball store in the Philippines. Shop paddles by skill level and playstyle in PHP with Stripe and GCash QR checkout.",
    type: "website",
    locale: "en_PH",
    siteName: BRAND.name,
  },
  icons: {
    icon: BRAND.logoMarkUrl,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${manrope.variable} ${jetbrainsMono.variable} ${oswald.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans">
        <Suspense fallback={null}>
          <RouteProgressBar />
        </Suspense>
        <MotionProvider>
          {children}
          <Toaster theme="light" position="bottom-right" />
        </MotionProvider>
      </body>
    </html>
  );
}
