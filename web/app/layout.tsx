import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "./components/ThemeProvider";
import { ViewportProvider } from "./components/ViewportProvider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://pactflow-pk.vercel.app";
const SITE_DESCRIPTION = "AI-verified milestone escrow for Pakistan's freelancers and IT exporters, on Avalanche Fuji.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "PactFlow PK",
  description: SITE_DESCRIPTION,
  openGraph: {
    title: "PactFlow PK",
    description: SITE_DESCRIPTION,
    url: "/",
    siteName: "PactFlow PK",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "PactFlow PK",
    description: SITE_DESCRIPTION,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f7f5" },
    { media: "(prefers-color-scheme: dark)", color: "#060a09" },
  ],
};

// Runs pre-paint to bind System/Light/Dark theme and Mobile/Desktop device flags with zero flicker.
const PREPAINT_INIT = `(function(){try{var d=document.documentElement;var m=localStorage.getItem('pactflow.theme')||'system';var s=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches;var r=m==='system'?(s?'dark':'light'):m;d.classList.toggle('dark',r==='dark');d.dataset.theme=r;d.dataset.themeMode=m;d.style.colorScheme=r;var ua=/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);var mob=window.innerWidth<768||(ua&&window.innerWidth<900);d.dataset.device=mob?'mobile':'desktop';d.dataset.coarse=String((window.matchMedia&&window.matchMedia('(pointer: coarse)').matches)||ua);}catch(e){}})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: PREPAINT_INIT }} />
      </head>
      <body className="pf-grid-backdrop min-h-full flex flex-col">
        <ThemeProvider>
          <ViewportProvider>{children}</ViewportProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
