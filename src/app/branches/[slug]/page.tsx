"use client";

import React, { useEffect, useState, use } from "react";
import Link from "next/link";
import {
  MapPin,
  Clock,
  Phone,
  Star,
  Droplets,
  Flame,
  Wind,
  Sparkles,
  Trash2,
  Edit3,
  ArrowLeft,
} from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { formatDateTime, formatPrice, localized } from "@/i18n/helpers";
import { useAuth } from "@/components/AuthContext";

interface WashBay {
  id: string;
  code: string;
  nameTr: string;
  nameEn: string;
  nameDe: string;
  priceTwoHours: number;
  hasFoamCannon: boolean;
  hasVacuum: boolean;
  hasHotWater: boolean;
}

interface ReviewItem {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
  user: { id: string; name: string };
}

interface BranchDetail {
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
  email: string;
  openHour: number;
  closeHour: number;
  imageUrl: string;
  avgRating: number;
  reviewCount: number;
  washBays: WashBay[];
  reviews: ReviewItem[];
}

export default function BranchDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const { locale, t } = useLocale();
  const { user } = useAuth();

  const [branch, setBranch] = useState<BranchDetail | null>(null);
  const [eligibleBookings, setEligibleBookings] = useState<
    { id: string; bookingCode: string; startTime: string }[]
  >([]);
  const [selectedBookingId, setSelectedBookingId] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [editComment, setEditComment] = useState("");
  const [editRating, setEditRating] = useState(5);
  const [msg, setMsg] = useState("");

  async function loadBranch() {
    const res = await fetch(`/api/branches/${slug}`, { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setBranch(data.branch);
      setEligibleBookings(data.eligibleBookings ?? []);
      if (data.eligibleBookings?.length > 0) {
        setSelectedBookingId(data.eligibleBookings[0].id);
      }
    }
  }

  useEffect(() => {
    loadBranch();
  }, [slug]);

  async function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!branch || !selectedBookingId) return;
    setMsg("");
    const res = await fetch(`/api/branches/${branch.id}/reviews`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookingId: selectedBookingId, rating, comment }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error || t.common.error);
      return;
    }
    setComment("");
    setRating(5);
    await loadBranch();
  }

  async function handleSaveEdit(reviewId: string) {
    const res = await fetch(`/api/reviews/${reviewId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rating: editRating, comment: editComment }),
    });
    if (res.ok) {
      setEditingReviewId(null);
      await loadBranch();
    }
  }

  async function handleDeleteReview(reviewId: string) {
    if (!confirm(t.common.confirmDelete)) return;
    const res = await fetch(`/api/reviews/${reviewId}`, { method: "DELETE" });
    if (res.ok) await loadBranch();
  }

  if (!branch) {
    return <div className="py-24 text-center text-[#DAD7D3]/70">{t.common.loading}</div>;
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-10">
      <Link
        href="/branches"
        className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#F3DE9E] hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        {t.nav.branches}
      </Link>

      {/* Hero Header */}
      <div className="alphy-card-navy overflow-hidden rounded-2xl grid md:grid-cols-2">
        <img
          src={branch.imageUrl}
          alt={localized(branch as unknown as Record<string, unknown>, "name", locale)}
          className="h-64 md:h-full w-full object-cover"
        />
        <div className="p-8 flex flex-col justify-between space-y-6">
          <div>
            <div className="flex items-center justify-between">
              <span className="rounded bg-[#D4AF37]/20 px-3 py-1 text-xs font-bold uppercase text-[#F3DE9E]">
                {branch.city} • {branch.country}
              </span>
              <span className="flex items-center gap-1 text-sm font-bold text-[#F3DE9E]">
                <Star className="h-4 w-4 fill-[#D4AF37] text-[#D4AF37]" />
                {branch.avgRating.toFixed(1)} ({branch.reviewCount})
              </span>
            </div>
            <h1 className="mt-4 font-display text-4xl uppercase tracking-wider text-[#F8F5F0]">
              {localized(branch as unknown as Record<string, unknown>, "name", locale)}
            </h1>
            <p className="mt-3 text-sm text-[#E1DED9]/80 leading-relaxed">
              {localized(branch as unknown as Record<string, unknown>, "desc", locale)}
            </p>

            <div className="mt-5 space-y-2 text-xs text-[#E1DED9]/85">
              <p className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]" />
                {branch.address}
              </p>
              <p className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#D4AF37]" />
                {String(branch.openHour).padStart(2, "0")}:00 – {String(branch.closeHour).padStart(2, "0")}:00
              </p>
              <p className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-[#D4AF37]" />
                {branch.phone}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href={`/booking?branchId=${branch.id}&type=SELF_WASH`}
              className="alphy-btn-gold flex-1 rounded-lg py-3 text-center text-xs"
            >
              {t.home.ctaSelfWash}
            </Link>
            <Link
              href={`/booking?branchId=${branch.id}&type=DETAILING`}
              className="flex-1 rounded-lg border border-[#D4AF37]/50 py-3 text-center text-xs font-bold uppercase tracking-wider text-[#F3DE9E] hover:bg-[#D4AF37]/15"
            >
              {t.home.ctaDetailing}
            </Link>
          </div>
        </div>
      </div>

      {/* Wash Bays List */}
      <section>
        <h2 className="font-display text-3xl uppercase tracking-wider text-[#F8F5F0] mb-5">
          {t.branches.bayListTitle}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {branch.washBays.map((bay) => (
            <div key={bay.id} className="alphy-card rounded-xl p-5 flex flex-col justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-[#D4AF37]">
                  {bay.code}
                </span>
                <h3 className="mt-1 font-semibold text-[#F8F5F0]">
                  {localized(bay as unknown as Record<string, unknown>, "name", locale)}
                </h3>
                <p className="mt-3 text-xl font-bold text-[#F3DE9E]">
                  {formatPrice(bay.priceTwoHours, locale)}{" "}
                  <span className="text-xs font-normal text-[#DAD7D3]/70">
                    {t.branches.twoHourRental}
                  </span>
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] text-[#E1DED9]/80">
                  {bay.hasFoamCannon && (
                    <span className="inline-flex items-center gap-1 rounded bg-[#2B2A2A] px-2 py-0.5">
                      <Sparkles className="h-3 w-3 text-[#D4AF37]" /> Foam
                    </span>
                  )}
                  {bay.hasHotWater && (
                    <span className="inline-flex items-center gap-1 rounded bg-[#2B2A2A] px-2 py-0.5">
                      <Flame className="h-3 w-3 text-[#D4AF37]" /> Hot Water
                    </span>
                  )}
                  {bay.hasVacuum && (
                    <span className="inline-flex items-center gap-1 rounded bg-[#2B2A2A] px-2 py-0.5">
                      <Wind className="h-3 w-3 text-[#D4AF37]" /> Vacuum
                    </span>
                  )}
                </div>
              </div>
              <Link
                href={`/booking?branchId=${branch.id}&type=SELF_WASH`}
                className="mt-5 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#D4AF37]/40 py-2 text-xs font-semibold uppercase text-[#F3DE9E] hover:bg-[#D4AF37]/15"
              >
                <Droplets className="h-3.5 w-3.5" />
                {t.nav.bookNow}
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Verified Customer Reviews */}
      <section className="space-y-6">
        <h2 className="font-display text-3xl uppercase tracking-wider text-[#F8F5F0]">
          {t.branches.reviewsTitle}
        </h2>

        {eligibleBookings.length > 0 ? (
          <form onSubmit={handleReviewSubmit} className="alphy-card-navy rounded-xl p-6 space-y-4">
            <h3 className="font-semibold text-[#F3DE9E]">{t.branches.writeReview}</h3>
            {msg && <p className="text-xs text-red-300">{msg}</p>}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-[#E1DED9]/80">
                  {t.branches.selectCompletedBooking}
                </label>
                <select
                  value={selectedBookingId}
                  onChange={(e) => setSelectedBookingId(e.target.value)}
                  className="alphy-input"
                >
                  {eligibleBookings.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.bookingCode} — {formatDateTime(b.startTime, locale)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#E1DED9]/80">{t.branches.rating}</label>
                <div className="flex gap-2 pt-1.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRating(n)}
                      className="p-1"
                    >
                      <Star
                        className={`h-6 w-6 ${
                          n <= rating ? "fill-[#D4AF37] text-[#D4AF37]" : "text-[#DAD7D3]/30"
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <textarea
              required
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={t.branches.comment}
              className="alphy-input"
            />
            <button type="submit" className="alphy-btn-gold rounded-lg px-5 py-2.5 text-xs">
              {t.branches.submitReview}
            </button>
          </form>
        ) : (
          <p className="rounded-lg border border-[#E1DED9]/15 bg-[#2B2A2A]/40 px-4 py-3 text-xs text-[#DAD7D3]/75">
            {t.branches.reviewEligibleNote}
          </p>
        )}

        <div className="space-y-4">
          {branch.reviews.length === 0 ? (
            <p className="text-sm text-[#DAD7D3]/65">{t.branches.noReviews}</p>
          ) : (
            branch.reviews.map((rev) => {
              const canManage = user && (user.id === rev.user.id || user.role === "ADMIN");
              return (
                <div key={rev.id} className="alphy-card rounded-xl p-5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-[#F8F5F0]">{rev.user.name}</p>
                      <p className="text-[11px] text-[#DAD7D3]/60">
                        {formatDateTime(rev.createdAt, locale)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="flex">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star
                            key={n}
                            className={`h-4 w-4 ${
                              n <= rev.rating
                                ? "fill-[#D4AF37] text-[#D4AF37]"
                                : "text-[#DAD7D3]/25"
                            }`}
                          />
                        ))}
                      </div>
                      {canManage && (
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingReviewId(rev.id);
                              setEditComment(rev.comment);
                              setEditRating(rev.rating);
                            }}
                            className="rounded p-1 text-[#DAD7D3] hover:text-[#F3DE9E]"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteReview(rev.id)}
                            className="rounded p-1 text-[#DAD7D3] hover:text-red-400"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {editingReviewId === rev.id ? (
                    <div className="mt-3 space-y-2">
                      <div className="flex gap-1">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button key={n} type="button" onClick={() => setEditRating(n)}>
                            <Star
                              className={`h-5 w-5 ${
                                n <= editRating
                                  ? "fill-[#D4AF37] text-[#D4AF37]"
                                  : "text-[#DAD7D3]/25"
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                      <textarea
                        value={editComment}
                        onChange={(e) => setEditComment(e.target.value)}
                        className="alphy-input text-sm"
                        rows={2}
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(rev.id)}
                          className="alphy-btn-gold rounded px-3 py-1.5 text-xs"
                        >
                          {t.profile.save}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingReviewId(null)}
                          className="rounded border border-[#E1DED9]/25 px-3 py-1.5 text-xs"
                        >
                          {t.profile.cancel}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-3 text-sm text-[#E1DED9]/85 leading-relaxed">{rev.comment}</p>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
