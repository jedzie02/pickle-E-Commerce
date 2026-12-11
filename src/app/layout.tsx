import type { Metadata } from "next";
import { Geist, Geist_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { MotionProvider } from "@/components/motion/MotionProvider";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
});

export const metadata: Metadata = {
  title: {
    default: "CourtLab PH | Pickleball Paddles & Court Gear",
    template: "%s | CourtLab PH",
  },
  description:
    "Dedicated single-brand pickleball store in the Philippines. Shop paddles by skill level and playstyle, outdoor balls, and court gear in PHP with Stripe and GCash QR checkout.",
  openGraph: {
    title: "CourtLab PH | Pickleball Paddles & Court Gear",
    description:
      "Dedicated single-brand pickleball store in the Philippines. Shop paddles by skill level and playstyle in PHP with Stripe and GCash QR checkout.",
    type: "website",
    locale: "en_PH",
    siteName: "CourtLab PH",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${plusJakartaSans.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans">
        <MotionProvider>
          {children}
          <Toaster theme="light" position="bottom-right" />
        </MotionProvider>
      </body>
    </html>
  );
}
