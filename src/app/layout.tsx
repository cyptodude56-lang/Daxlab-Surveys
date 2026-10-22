import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { NavProgress } from "@/components/NavProgress";
import "./globals.css";

// Atkinson Hyperlegible, self-hosted through next/font: Next preloads the two files and
// sizes the fallback font to match, so text doesn't jump when the font arrives (no layout shift).
const atkinson = localFont({
  src: [
    { path: "../../node_modules/@fontsource/atkinson-hyperlegible/files/atkinson-hyperlegible-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../../node_modules/@fontsource/atkinson-hyperlegible/files/atkinson-hyperlegible-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-atkinson",
  display: "swap",
  fallback: ["system-ui", "-apple-system", "Segoe UI", "Arial", "sans-serif"],
});

// Numbers only: Marcellus (free OFL lookalike of Trafalgar) is limited to the digits 0–9,
// so every number on the site uses it while letters stay in Atkinson.
const digits = localFont({
  src: [{ path: "./fonts/marcellus-400.woff2", weight: "400", style: "normal" }],
  variable: "--font-digits",
  display: "swap",
  declarations: [{ prop: "unicode-range", value: "U+0030-0039" }],
  adjustFontFallback: false, // no generic fallback face – it would cover letters too
  fallback: [],
});

export const metadata: Metadata = {
  title: "DaxLab Surveys – Get paid for your opinion",
  description: "Take paid surveys, earn points and cash out in USDT on Solana, BEP-20 or TRC-20.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover", // lets the bottom nav respect the iPhone home bar
  themeColor: "#f97316",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${atkinson.variable} ${digits.variable}`}>
      <body className="antialiased">
        <NavProgress />
        {children}
      </body>
    </html>
  );
}
