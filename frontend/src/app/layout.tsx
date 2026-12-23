import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";
import "leaflet/dist/leaflet.css";
import "maplibre-gl/dist/maplibre-gl.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-playfair",
});

export const metadata: Metadata = {
  title: "FindIt — Smart Lost & Found Matching Platform | Sylhet",
  description:
    "AI-powered lost and found matching and verification platform for Sylhet. Matches lost and found items by photo, description, location, time, and details with staff-verified ownership handover.",
};

import { AuthProvider } from "../context/AuthContext";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${inter.variable} ${playfair.variable} h-full scroll-smooth`}
      suppressHydrationWarning
    >
      <body
        className="font-body min-h-full flex flex-col bg-[#F7F6F2] text-[#202722] antialiased selection:bg-[#E4F5E4] selection:text-[#002115]"
        suppressHydrationWarning
      >
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
