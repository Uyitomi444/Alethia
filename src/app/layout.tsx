import type { Metadata } from "next";
import { connection } from "next/server";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";

// Self-hosted at build time: no requests to Google from visitors' browsers.
const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-inter" });
const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-space-grotesk",
});

export const metadata: Metadata = {
  title: "Alethia — Recurring Psychiatric Fitness-for-Duty Certification",
  description:
    "Alethia delivers proctored, recurring psychiatric fitness-for-duty certification for Nigeria's armed and private security personnel — administered at CBT centers and reviewed by licensed psychiatrists.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Render every page per request so Next.js can apply the CSP nonce set in src/proxy.ts.
  await connection();
  return (
    <html lang="en" className={`h-full antialiased scroll-smooth ${inter.variable} ${spaceGrotesk.variable}`}>
      <body className="min-h-full flex flex-col font-sans bg-[#F8F9FA] text-[#121814]">{children}</body>
    </html>
  );
}
