import type { Metadata } from "next";
import { IBM_Plex_Mono } from "next/font/google";
import Script from "next/script";
import "./globals.css";

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL || "https://throttle.hackclub.com"),
  title: "Throttle · Hack Club",
  description:
    "Design a plane, drone or rocket, get a grant for the parts, then build it and fly it. A Hack Club You Ship, We Ship program for teens aged 13 to 18.",
  openGraph: {
    title: "Throttle · Build anything that can fly. We fund it.",
    description: "A Hack Club You Ship, We Ship program for teens aged 13 to 18.",
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${plexMono.variable} antialiased`}>
      <body className="font-sans">
        {children}
        <Script id="plausible-init">
          {`
            window.plausible = window.plausible || function () {
              (plausible.q = plausible.q || []).push(arguments);
            };
            plausible.init = plausible.init || function (options) {
              plausible.o = options || {};
            };
            plausible.init();
          `}
        </Script>
        <Script async src="https://plausible.io/js/pa-ISQ10lzBbzi68PSKj7vdB.js" />
      </body>
    </html>
  );
}
