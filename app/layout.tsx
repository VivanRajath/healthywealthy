import type { Metadata, Viewport } from "next";
import { Instrument_Serif, Instrument_Sans, JetBrains_Mono } from "next/font/google";
import { ModeProvider } from "@/components/ModeProvider";
import { MarketProvider } from "@/components/MarketProvider";
import { Depth3D } from "@/components/Depth3D";
import { Prewarm } from "@/components/Prewarm";
import { Snow } from "@/components/Christmas";
import { WhatsAppFloat } from "@/components/WhatsAppFloat";
import "./xmas.css";
import "./globals.css";
import "./site.css";
import "./markets.css";
import "./sections.css";
import "./services.css";
import "./pages.css";
import "./classes.css";
import "./dark.css";

const serif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
});

const sans = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-sans",
  display: "swap",
});

// Prices, times and chart scales, so the trading side reads like a terminal.
const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "1% Daily Healthy Wealthy: free morning yoga and copy-trading",
  description:
    "A club with two sides: free live yoga on Google Meet every morning at 5:30, and copy-trading into your own account for a 50% profit share.",
  metadataBase: new URL("https://healthywealthy.club"),
  openGraph: {
    title: "1% Daily Healthy Wealthy",
    description: "1% better, every day. Free live morning sessions for your body. Copy-trading for your money.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#070708",
};

/*
  Runs before the page paints: restores the chosen side, then lets the hero text animate in
  on the first frames (without waiting for the page's scripts to load).
*/
const boot = `try{var d=document.documentElement;if(Date.now()<Date.UTC(2027,0,6,18,30)){d.classList.add('xmas')}}catch(e){}try{var d=document.documentElement,m=localStorage.getItem('hw-mode');if(m==='wealth'||m==='health'){d.dataset.mode=m}if(matchMedia('(prefers-reduced-motion: reduce)').matches){d.classList.add('is-ready')}else{requestAnimationFrame(function(){requestAnimationFrame(function(){d.classList.add('is-ready')})})}}catch(e){d.classList.add('is-ready')}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-mode="health" className={`${serif.variable} ${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: boot }} />
      </head>
      {/* Browser extensions (ColorZilla, Grammarly and others) add attributes to <body> before React loads. */}
      <body suppressHydrationWarning>
        <ModeProvider>
          <MarketProvider>
            <Depth3D />
            <Prewarm />
            <Snow />
            {children}
            <WhatsAppFloat />
          </MarketProvider>
        </ModeProvider>
      </body>
    </html>
  );
}
