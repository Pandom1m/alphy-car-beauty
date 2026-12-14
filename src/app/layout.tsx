import type { Metadata } from "next";
import { cookies } from "next/headers";
import { League_Gothic } from "next/font/google";
import "./globals.css";
import { LocaleProvider } from "@/i18n/LocaleContext";
import { isValidLocale, type Locale } from "@/i18n";
import { AuthProvider } from "@/components/AuthContext";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

const leagueGothic = League_Gothic({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-league-gothic",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Alphy Car Beauty | Elegance in Every Detail",
  description:
    "Premium Oto Yıkama, 2 Saatlik Kendin Yıka Peronları, Pasta Cila, Seramik Kaplama, Alphy Studio & Topluluk Forumu.",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const rawLocale = cookieStore.get("alphy_locale")?.value;
  const initialLocale: Locale = isValidLocale(rawLocale) ? rawLocale : "tr";

  return (
    <html lang={initialLocale} className={leagueGothic.variable}>
      <body className="min-h-screen flex flex-col bg-[#151515] text-[#F8F5F0]">
        <LocaleProvider initialLocale={initialLocale}>
          <AuthProvider>
            <Navbar />
            <main className="flex-1">{children}</main>
            <Footer />
          </AuthProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}
