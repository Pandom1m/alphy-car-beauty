"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Award,
  Gem,
  ShieldCheck,
  MapPin,
  Clock,
  Star,
  Sparkles,
  ArrowRight,
  Check,
  Droplets,
  Car,
} from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { formatPrice, localized } from "@/i18n/helpers";
import { BeforeAfterSlider } from "@/components/BeforeAfterSlider";

interface ServiceItem {
  id: string;
  slug: string;
  nameTr: string;
  nameEn: string;
  nameDe: string;
  descTr: string;
  descEn: string;
  descDe: string;
  featuresTr: string[];
  featuresEn: string[];
  featuresDe: string[];
  basePrice: number;
  durationMinutes: number;
  isPopular: boolean;
  imageUrl: string;
}

interface BranchItem {
  id: string;
  slug: string;
  city: string;
  country: string;
  nameTr: string;
  nameEn: string;
  nameDe: string;
  address: string;
  openHour: number;
  closeHour: number;
  imageUrl: string;
  avgRating: number;
  reviewCount: number;
  washBays: { id: string; priceTwoHours: number }[];
}

export default function HomePage() {
  const { locale, t } = useLocale();
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [branches, setBranches] = useState<BranchItem[]>([]);

  useEffect(() => {
    fetch("/api/services")
      .then((r) => r.json())
      .then((d) => setServices(d.services ?? []))
      .catch(() => {});
    fetch("/api/branches")
      .then((r) => r.json())
      .then((d) => setBranches(d.branches ?? []))
      .catch(() => {});
  }, []);

  return (
    <div>
      {/* HERO SECTION — Deep Black & Navy Luxury with Corporate Identity Slogan */}
      <section className="relative overflow-hidden bg-[#141726]">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-35"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&q=80&w=1920')",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#141726]/85 via-[#151515]/80 to-[#151515]" />

        <div className="relative mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8 lg:py-32 text-center">
          <p className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/40 bg-[#141726]/80 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.22em] text-[#F3DE9E]">
            <Sparkles className="h-3.5 w-3.5 text-[#D4AF37]" />
            {t.home.eyebrow}
          </p>

          <h1 className="mt-6 font-display text-6xl sm:text-7xl lg:text-8xl uppercase leading-[0.95] tracking-wider text-[#F8F5F0]">
            {t.home.heroTitle1}{" "}
            <span className="text-gold-gradient italic block sm:inline">
              {t.home.heroTitleAccent}
            </span>
          </h1>

          <p className="mt-4 font-slogan text-2xl sm:text-3xl text-[#F3DE9E]/90 tracking-wide">
            {t.brand.slogan}
          </p>

          <p className="mx-auto mt-6 max-w-2xl text-base sm:text-lg text-[#E1DED9]/85 leading-relaxed">
            {t.home.heroDesc}
          </p>

          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/booking?type=SELF_WASH"
              className="alphy-btn-gold inline-flex items-center justify-center gap-2 rounded-lg px-7 py-4 text-sm w-full sm:w-auto"
            >
              <Droplets className="h-4 w-4" />
              {t.home.ctaSelfWash}
            </Link>
            <Link
              href="/booking?type=DETAILING"
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#F8F5F0]/40 bg-[#151515]/60 px-7 py-4 text-sm font-bold uppercase tracking-wider text-[#F8F5F0] hover:border-[#D4AF37] hover:text-[#F3DE9E] transition w-full sm:w-auto"
            >
              <Car className="h-4 w-4 text-[#D4AF37]" />
              {t.home.ctaDetailing}
            </Link>
            <Link
              href="/studio"
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#D4AF37]/40 bg-[#141726]/80 px-6 py-4 text-sm font-semibold uppercase tracking-wider text-[#F3DE9E] hover:bg-[#D4AF37]/15 transition w-full sm:w-auto"
            >
              <Sparkles className="h-4 w-4" />
              {t.home.ctaStudio}
            </Link>
          </div>
        </div>
      </section>

      {/* TRUST STRIP — Official Corporate Identity Natural Cream (#F8F5F0) Contrast Band */}
      <section className="bg-[#F8F5F0] text-[#151515] border-y border-[#DAD7D3]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid gap-10 md:grid-cols-3">
            <div className="text-center px-4">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#141726] text-[#F3DE9E]">
                <Award className="h-6 w-6" />
              </div>
              <h3 className="font-display text-2xl uppercase tracking-wider text-[#151515]">
                {t.home.trust1Title}
              </h3>
              <p className="mt-2 text-sm text-[#2B2A2A]/85 leading-relaxed">
                {t.home.trust1Desc}
              </p>
            </div>
            <div className="text-center px-4 md:border-x md:border-[#DAD7D3]">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#141726] text-[#F3DE9E]">
                <Gem className="h-6 w-6" />
              </div>
              <h3 className="font-display text-2xl uppercase tracking-wider text-[#151515]">
                {t.home.trust2Title}
              </h3>
              <p className="mt-2 text-sm text-[#2B2A2A]/85 leading-relaxed">
                {t.home.trust2Desc}
              </p>
            </div>
            <div className="text-center px-4">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#141726] text-[#F3DE9E]">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <h3 className="font-display text-2xl uppercase tracking-wider text-[#151515]">
                {t.home.trust3Title}
              </h3>
              <p className="mt-2 text-sm text-[#2B2A2A]/85 leading-relaxed">
                {t.home.trust3Desc}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SIGNATURE DETAILING PACKAGES */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
          <div>
            <h2 className="font-display text-4xl sm:text-5xl uppercase tracking-wider text-[#F8F5F0]">
              {t.home.servicesTitle}{" "}
              <span className="text-gold-gradient italic">{t.home.servicesAccent}</span>
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#E1DED9]/75 max-w-xl">
              {t.home.servicesSubtitle}
            </p>
          </div>
          <Link
            href="/booking?type=DETAILING"
            className="inline-flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-[#F3DE9E] border-b border-[#D4AF37] pb-1 hover:text-white transition"
          >
            {t.home.viewAll}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {services.slice(0, 3).map((svc) => {
            const feats =
              locale === "tr"
                ? svc.featuresTr
                : locale === "de"
                ? svc.featuresDe
                : svc.featuresEn;
            return (
              <div
                key={svc.id}
                className={`relative flex flex-col justify-between rounded-xl p-7 transition ${
                  svc.isPopular
                    ? "alphy-card-navy ring-1 ring-[#D4AF37]/60 shadow-2xl shadow-[#D4AF37]/10"
                    : "alphy-card hover:border-[#D4AF37]/40"
                }`}
              >
                {svc.isPopular && (
                  <span className="absolute right-4 top-4 rounded bg-gold-gradient px-3 py-1 text-[10px] font-extrabold uppercase tracking-widest text-[#151515]">
                    {t.home.popularBadge}
                  </span>
                )}
                <div>
                  <img
                    src={svc.imageUrl}
                    alt={localized(svc as unknown as Record<string, unknown>, "name", locale)}
                    className="mb-5 h-44 w-full rounded-lg object-cover border border-[#E1DED9]/10"
                  />
                  <h3 className="font-display text-2xl uppercase tracking-wider text-[#F8F5F0]">
                    {localized(svc as unknown as Record<string, unknown>, "name", locale)}
                  </h3>
                  <div className="mt-2 flex items-baseline gap-3">
                    <span className="text-2xl font-bold text-[#F3DE9E]">
                      {formatPrice(svc.basePrice, locale)}
                    </span>
                    <span className="text-xs text-[#DAD7D3]/70">
                      • {Math.round(svc.durationMinutes / 60)} {t.common.hours}
                    </span>
                  </div>
                  <p className="mt-3 text-sm text-[#E1DED9]/75 leading-relaxed">
                    {localized(svc as unknown as Record<string, unknown>, "desc", locale)}
                  </p>
                  <ul className="mt-5 space-y-2 text-xs text-[#E1DED9]/90">
                    {feats.map((f, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D4AF37]" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href={`/booking?type=DETAILING&serviceId=${svc.id}`}
                  className={`mt-7 block rounded-lg py-3 text-center text-xs font-bold uppercase tracking-widest transition ${
                    svc.isPopular
                      ? "alphy-btn-gold"
                      : "border border-[#E1DED9]/30 text-[#F8F5F0] hover:border-[#D4AF37] hover:text-[#F3DE9E]"
                  }`}
                >
                  {t.home.bookService}
                </Link>
              </div>
            );
          })}
        </div>
      </section>

      {/* ALPHY STUDIO (CAPCUT-LIKE TEMPLATES) + BEFORE/AFTER SHOWCASE */}
      <section className="border-y border-[#D4AF37]/20 bg-[#141726]">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 grid gap-12 lg:grid-cols-2 items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37]/15 border border-[#D4AF37]/40 px-3 py-1 text-xs font-bold uppercase tracking-widest text-[#F3DE9E]">
              <Sparkles className="h-3.5 w-3.5" />
              {t.home.studioPromoEyebrow}
            </span>
            <h2 className="mt-4 font-display text-4xl sm:text-5xl uppercase tracking-wider text-[#F8F5F0]">
              {t.home.studioPromoTitle}
            </h2>
            <p className="mt-4 text-base text-[#E1DED9]/80 leading-relaxed">
              {t.home.studioPromoDesc}
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                href="/studio"
                className="alphy-btn-gold inline-flex items-center gap-2 rounded-lg px-6 py-3.5 text-sm"
              >
                <Sparkles className="h-4 w-4" />
                {t.home.studioPromoCta}
              </Link>
              <Link
                href="/forum"
                className="inline-flex items-center gap-2 rounded-lg border border-[#E1DED9]/30 px-6 py-3.5 text-sm font-semibold uppercase tracking-wider text-[#F8F5F0] hover:border-[#D4AF37] hover:text-[#F3DE9E] transition"
              >
                {t.home.communityCta}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <BeforeAfterSlider
            beforeUrl="https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&q=80&w=1000"
            afterUrl="https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&q=80&w=1000"
            hint={t.forum.dragSliderHint}
          />
        </div>
      </section>

      {/* BRANCHES & SELF-WASH BAYS */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
          <div>
            <h2 className="font-display text-4xl sm:text-5xl uppercase tracking-wider text-[#F8F5F0]">
              {t.home.branchesTitle}{" "}
              <span className="text-gold-gradient italic">{t.home.branchesAccent}</span>
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#E1DED9]/75 max-w-xl">
              {t.home.branchesSubtitle}
            </p>
          </div>
          <Link
            href="/branches"
            className="inline-flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-[#F3DE9E] border-b border-[#D4AF37] pb-1"
          >
            {t.nav.branches}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {branches.map((branch) => (
            <div
              key={branch.id}
              className="alphy-card flex flex-col justify-between overflow-hidden rounded-xl hover:border-[#D4AF37]/45 transition"
            >
              <div>
                <div className="relative h-40">
                  <img
                    src={branch.imageUrl}
                    alt={localized(branch as unknown as Record<string, unknown>, "name", locale)}
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute left-3 top-3 rounded bg-[#141726]/90 px-2.5 py-1 text-xs font-semibold text-[#F3DE9E]">
                    {branch.city}
                  </span>
                  <span className="absolute right-3 top-3 flex items-center gap-1 rounded bg-[#151515]/85 px-2 py-1 text-xs font-bold text-[#F3DE9E]">
                    <Star className="h-3 w-3 fill-[#D4AF37] text-[#D4AF37]" />
                    {branch.avgRating.toFixed(1)}
                  </span>
                </div>
                <div className="p-5">
                  <Link
                    href={`/branches/${branch.slug}`}
                    className="font-display text-xl uppercase tracking-wider text-[#F8F5F0] hover:text-[#F3DE9E] transition"
                  >
                    {localized(branch as unknown as Record<string, unknown>, "name", locale)}
                  </Link>
                  <p className="mt-2 flex items-start gap-1.5 text-xs text-[#DAD7D3]/75">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D4AF37]" />
                    <span className="line-clamp-2">{branch.address}</span>
                  </p>
                  <div className="mt-3 flex items-center justify-between text-xs text-[#E1DED9]/80">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-[#D4AF37]" />
                      {String(branch.openHour).padStart(2, "0")}:00–{String(branch.closeHour).padStart(2, "0")}:00
                    </span>
                    <span className="rounded bg-[#D4AF37]/15 px-2 py-0.5 font-semibold text-[#F3DE9E]">
                      {branch.washBays.length} {t.home.openBaysLabel}
                    </span>
                  </div>
                </div>
              </div>
              <div className="px-5 pb-5 flex gap-2">
                <Link
                  href={`/booking?branchId=${branch.id}`}
                  className="alphy-btn-gold flex-1 rounded-md py-2 text-center text-[11px]"
                >
                  {t.home.bookAtBranch}
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
