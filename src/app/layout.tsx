import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SafeBanner } from "@/components/SafeBanner";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { AgeGateModal } from "@/components/AgeGateModal";
import { PwaRegister } from "@/components/PwaRegister";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://talktostranger.online").replace(/\/+$/, "");

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#09090f",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "TalkToStranger - Talk to Strangers Online | Free Anonymous Chat & Voice",
  description: "Connect anonymously with real strangers worldwide across instant random text, HD voice call, video cam, and topic chat rooms. 100% free, no sign-up required.",
  keywords: [
    "talk to strangers",
    "talktostranger",
    "random chat",
    "voice chat online with strangers",
    "voice chat strangers",
    "stranger web cam",
    "video chat strangers",
    "anonymous chat online",
    "omegle alternative",
    "free omegle alternative no sign up",
    "text only omegle alternative",
    "free chat rooms",
    "city chat rooms india",
    "anonymous voice call"
  ],
  authors: [{ name: "TalkToStranger" }],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "TalkToStranger - Anonymous Random Chat & Voice Calls",
    description: "Instant stranger matching with text, voice, video cam, and public rooms.",
    type: "website",
    url: SITE_URL,
    siteName: "TalkToStranger",
  },
  twitter: {
    card: "summary_large_image",
    title: "TalkToStranger - Talk to Strangers Online",
    description: "Free anonymous text, voice, and video chat with strangers worldwide.",
  },
  robots: {
    index: true,
    follow: true,
  },
  verification: {
    google: "y1ffNa40I7leuXaeNJR1ZcMiWKOuY2w5qU0eAjMeNZs",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "TalkToStranger",
  },
  icons: {
    apple: "/icons/apple-touch-icon.png",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      name: "TalkToStranger",
      url: SITE_URL,
      description:
        "Connect anonymously with real strangers worldwide across instant random text, HD voice call, video cam, and topic chat rooms.",
      publisher: {
        "@type": "Organization",
        name: "TalkToStranger",
        url: SITE_URL,
      },
    },
    {
      "@type": "FAQPage",
      mainEntity: [
        {
          "@type": "Question",
          name: "Is TalkToStranger a free Omegle alternative with no sign-up?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Yes. TalkToStranger is 100% free and requires no registration, email, or phone number. You can start anonymous text chat, voice calls, or video cam in 1 click.",
          },
        },
        {
          "@type": "Question",
          name: "Can I do voice chat online with strangers without showing my camera?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Yes. Choose Voice Call mode or use the in-chat Call button to talk via crystal-clear WebRTC audio without turning on your camera.",
          },
        },
        {
          "@type": "Question",
          name: "How do City Chat Rooms and Topic Rooms work?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Open City Rooms to join live local rooms like New Delhi, Mumbai, Bengaluru, or Jaipur, or browse Topic Chat Rooms for gaming, anime, music, and casual talk.",
          },
        },
      ],
    },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark scroll-smooth">
      <body className="min-h-dvh flex flex-col bg-[#09090f] text-slate-100 antialiased selection:bg-purple-600 selection:text-white">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <SafeBanner />
        <Navbar />
        <div className="flex-1 flex flex-col min-h-0">
          {children}
        </div>
        <Footer />
        <AgeGateModal />
        <PwaRegister />
      </body>
    </html>
  );
}
