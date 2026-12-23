import type { Metadata, Viewport } from "next";
import { DM_Sans, Dela_Gothic_One, Martian_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
});

const dela = Dela_Gothic_One({
  variable: "--font-dela",
  weight: "400",
  subsets: ["latin"],
});

const martian = Martian_Mono({
  variable: "--font-martian",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "ChainFund | All-or-nothing crowdfunding on Ethereum",
  description:
    "The contract holds the money. If a campaign meets its goal the creator gets paid. If it misses, every backer can take their ETH back.",
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${dmSans.variable} ${dela.variable} ${martian.variable} h-full antialiased`}
    >
      <body className="accent-cobalt min-h-full">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
