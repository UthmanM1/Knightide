import type { Metadata, Viewport } from "next";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { ToastProvider } from "@/components/ui/Toast";
import RegisterSW from "@/components/pwa/RegisterSW";
import "@fontsource/barlow-condensed/500.css";
import "@fontsource/barlow-condensed/600.css";
import "@fontsource/barlow-condensed/700.css";
import "@fontsource/barlow/400.css";
import "@fontsource/barlow/500.css";
import "@fontsource/barlow/600.css";
import Effects from "@/components/fx/Effects";

// Hide .reveal content only once we know JS (and motion) is available, so no-JS visitors see everything.
const revealBoot = `try{if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&'IntersectionObserver' in window)document.documentElement.classList.add('js-reveal')}catch(e){}`;

export const metadata: Metadata = {
  title: "Knightide | Premium training, on your terms",
  description:
    "Knightide brings qualified Human Trainer coaching, a 3D trainer, transparent AI Trainer rep counting, qualified Human Trainer coaching and connected progress into one safety-first membership.",
  applicationName: "Knightide",
  // Not "capable": the iPhone/iPad app isn't released yet, so Home Screen icons open in Safari.
  appleWebApp: { capable: false, title: "Knightide", statusBarStyle: "black-translucent" },
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = { themeColor: "#070a07", colorScheme: "dark" };

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: revealBoot }} />
      </head>
      <body className="bg-ink-950 text-mist-100 font-sans antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[300] focus:rounded-md focus:bg-lime-500 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-lime-ink"
        >
          Skip to content
        </a>
        <RegisterSW />
        <Effects />
        <ToastProvider>
          <Header />
          <main id="main-content" className="overflow-x-clip">{children}</main>
          <Footer />
        </ToastProvider>
      </body>
    </html>
  );
}
