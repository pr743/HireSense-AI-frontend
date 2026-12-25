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

export const metadata: Metadata = {
  title: {
    default: "HireSense AI | Smarter Hiring. Brighter Careers.",
    template: "%s | HireSense AI",
  },
  description:
    "HireSense AI is an intelligent recruitment platform for AI-powered resume analysis, smart job matching, candidate assessments, and recruitment management.",
  applicationName: "HireSense AI",
  keywords: [
    "HireSense AI",
    "AI recruitment",
    "resume analysis",
    "job matching",
    "candidate assessment",
    "recruitment platform",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        {children}
      </body>
    </html>
  );
}
