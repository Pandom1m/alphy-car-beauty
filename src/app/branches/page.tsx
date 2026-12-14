"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { MapPin, Clock, Phone, Star, Droplets, ExternalLink, ArrowRight } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { localized } from "@/i18n/helpers";

interface BranchItem {
  id: string;
  slug: string;
  city: string;
  country: string;
  nameTr: string;
  nameEn: string;
  nameDe: string;
  descTr: string;
  descEn: string;
  descDe: string;
  address: string;
  phone: string;
  openHour: number;
  closeHour: number;
  lat: number;
  lng: number;
  imageUrl: string;
  avgRating: number;
  reviewCount: number;
  washBays: { id: string }[];
}

export default function BranchesPage() {
  const { locale, t } = useLocale();
  const [branches, setBranches] = useState<BranchItem[]>([]);
  const [cityFilter, setCityFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/branches")
      .then((r) => r.json())
      .then((d) => setBranches(d.branches ?? []))
      .finally(() => setLoading(false));
  }, []);

  const cities = useMemo(
    () => Array.from(new Set(branches.map((b) => b.city))),
    [branches]
  );

  const filtered =
    cityFilter === "ALL" ? branches : branches.filter((b) => b.city === cityFilter);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E1DED9]/15 pb-8">
        <div>
          <h1 className="font-display text-5xl uppercase tracking-wider text-[#F8F5F0]">
            {t.branches.title}
          </h1>
          <p className="mt-2 text-[#DAD7D3]/80">{t.branches.subtitle}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCityFilter("ALL")}
            className={`rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-wider transition ${
              cityFilter === "ALL"
                ? "bg-gold-gradient text-[#151515]"
                : "border border-[#E1DED9]/25 text-[#E1DED9] hover:border-[#D4AF37]"
            }`}
          >
            {t.branches.allCities}
          </button>
          {cities.map((city) => (
            <button
              key={city}
              type="button"
              onClick={() => setCityFilter(city)}
              className={`rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-wider transition ${
                cityFilter === city
                  ? "bg-gold-gradient text-[#151515]"
                  : "border border-[#E1DED9]/25 text-[#E1DED9] hover:border-[#D4AF37]"
              }`}
            >
              {city}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <p className="py-20 text-center text-[#DAD7D3]/70">{t.common.loading}</p>
      ) : (
        <div className="mt-10 grid gap-8 md:grid-cols-2">
          {filtered.map((branch) => (
            <article
              key={branch.id}
              className="alphy-card overflow-hidden rounded-2xl flex flex-col justify-between hover:border-[#D4AF37]/45 transition"
            >
              <div>
                <div className="relative h-56">
                  <img
                    src={branch.imageUrl}
                    alt={localized(branch as unknown as Record<string, unknown>, "name", locale)}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#151515] via-transparent to-transparent" />
                  <div className="absolute left-4 top-4 flex gap-2">
                    <span className="rounded bg-[#141726]/90 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#F3DE9E]">
                      {branch.city}, {branch.country}
                    </span>
                  </div>
                  <div className="absolute right-4 top-4 flex items-center gap-1 rounded bg-[#151515]/85 px-3 py-1 text-xs font-bold text-[#F3DE9E]">
                    <Star className="h-3.5 w-3.5 fill-[#D4AF37] text-[#D4AF37]" />
                    {branch.avgRating.toFixed(1)} ({branch.reviewCount})
                  </div>
                </div>

                <div className="p-6">
                  <Link
                    href={`/branches/${branch.slug}`}
                    className="font-display text-3xl uppercase tracking-wider text-[#F8F5F0] hover:text-[#F3DE9E] transition"
                  >
                    {localized(branch as unknown as Record<string, unknown>, "name", locale)}
                  </Link>
                  <p className="mt-2 text-sm text-[#DAD7D3]/80 leading-relaxed">
                    {localized(branch as unknown as Record<string, unknown>, "desc", locale)}
                  </p>

                  <div className="mt-5 grid gap-2 text-xs text-[#E1DED9]/85 sm:grid-cols-2">
                    <p className="flex items-start gap-2">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]" />
                      {branch.address}
                    </p>
                    <div className="space-y-2">
                      <p className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-[#D4AF37]" />
                        {t.branches.workingHours}: {String(branch.openHour).padStart(2, "0")}:00 –{" "}
                        {String(branch.closeHour).padStart(2, "0")}:00
                      </p>
                      <p className="flex items-center gap-2">
                        <Phone className="h-4 w-4 text-[#D4AF37]" />
                        {branch.phone}
                      </p>
                      <p className="flex items-center gap-2 text-[#F3DE9E] font-semibold">
                        <Droplets className="h-4 w-4 text-[#D4AF37]" />
                        {branch.washBays.length} {t.branches.washBaysCount}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="border-t border-[#E1DED9]/10 p-5 flex flex-wrap gap-3">
                <Link
                  href={`/booking?branchId=${branch.id}`}
                  className="alphy-btn-gold flex-1 rounded-lg px-4 py-2.5 text-center text-xs"
                >
                  {t.branches.bookHere}
                </Link>
                <Link
                  href={`/branches/${branch.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E1DED9]/25 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#F8F5F0] hover:border-[#D4AF37] hover:text-[#F3DE9E]"
                >
                  {t.branches.reviewsTitle.split(" ")[0]} / Peronlar
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${branch.lat},${branch.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E1DED9]/20 px-3 py-2.5 text-xs text-[#DAD7D3] hover:text-[#F3DE9E]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  {t.branches.directions}
                </a>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
