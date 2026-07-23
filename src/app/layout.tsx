import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Alethia — Recurring Psychiatric Fitness-for-Duty Certification",
  description: "Alethia delivers proctored, recurring psychiatric fitness-for-duty certification for Nigeria's armed and private security personnel — administered at verified CBT centers, reviewed by licensed psychiatrists, and defensible on record.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className="h-full antialiased scroll-smooth"
    >
      <body className="min-h-full flex flex-col font-sans bg-[#F8F9FA] text-[#121814]">{children}</body>
    </html>
  );
}

