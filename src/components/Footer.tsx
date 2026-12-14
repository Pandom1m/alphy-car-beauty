"use client";

import React from "react";
import Link from "next/link";
import { MapPin, Phone, Mail, Globe } from "lucide-react";
import { AlphyLogo } from "./AlphyLogo";
import { useLocale } from "@/i18n/LocaleContext";

export function Footer() {
  const { t } = useLocale();

  return (
    <footer className="border-t border-[#D4AF37]/25 bg-[#141726] text-[#E1DED9]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-3">
          <div className="space-y-4">
            <AlphyLogo variant="gold" className="h-12 w-auto" />
            <p className="font-slogan text-2xl text-[#F8F5F0] tracking-wide">
              {t.brand.slogan}
            </p>
            <p className="text-sm text-[#DAD7D3]/80">{t.brand.tagline}</p>
          </div>

          <div className="space-y-3 text-sm">
            <h3 className="font-display text-xl uppercase tracking-wider text-[#F3DE9E]">
              HQ — ANKARA BEYSUKENT
            </h3>
            <p className="flex items-start gap-2 text-[#E1DED9]/85">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]" />
              Mutlukent Mah. 1920. Cadde No: 45/A, Beysukent, Çankaya / ANKARA
            </p>
            <p className="flex items-center gap-2 text-[#E1DED9]/85">
              <Phone className="h-4 w-4 text-[#D4AF37]" />
              +90 555 555 55 55
            </p>
            <p className="flex items-center gap-2 text-[#E1DED9]/85">
              <Mail className="h-4 w-4 text-[#D4AF37]" />
              carbeauty@alphy.com
            </p>
            <p className="flex items-center gap-2 text-[#E1DED9]/85">
              <Globe className="h-4 w-4 text-[#D4AF37]" />
              alphycarbeauty.com
            </p>
          </div>

          <div className="space-y-3 text-sm">
            <h3 className="font-display text-xl uppercase tracking-wider text-[#F3DE9E]">
              Alphy Car Beauty
            </h3>
            <ul className="space-y-2">
              <li>
                <Link href="/branches" className="hover:text-[#F3DE9E] transition">
                  {t.nav.branches}
                </Link>
              </li>
              <li>
                <Link href="/booking" className="hover:text-[#F3DE9E] transition">
                  {t.nav.booking}
                </Link>
              </li>
              <li>
                <Link href="/studio" className="hover:text-[#F3DE9E] transition">
                  {t.nav.studio}
                </Link>
              </li>
              <li>
                <Link href="/forum" className="hover:text-[#F3DE9E] transition">
                  {t.nav.forum}
                </Link>
              </li>
              <li>
                <Link href="/profile" className="hover:text-[#F3DE9E] transition">
                  {t.nav.profile}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-[#E1DED9]/15 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#DAD7D3]/70">
          <p>&copy; {new Date().getFullYear()} {t.brand.footerCopy}</p>
          <p>TR • EN • DE | Self-Wash • Detailing • Ceramic • Alphy Studio</p>
        </div>
      </div>
    </footer>
  );
}
