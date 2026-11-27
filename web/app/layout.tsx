import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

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

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
