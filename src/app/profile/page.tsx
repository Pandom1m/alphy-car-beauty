"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Car,
  Plus,
  Edit3,
  Trash2,
  Calendar,
  Award,
  Upload,
  History,
  Receipt,
  Settings,
  AlertTriangle,
  X,
} from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { formatDateTime, formatPrice, localized } from "@/i18n/helpers";
import { useAuth } from "@/components/AuthContext";
import type { Locale } from "@/i18n/types";

interface VehicleHistoryItem {
  id: string;
  bookingCode: string;
  type: string;
  startTime: string;
  totalAmount: number;
  branch: { nameTr: string; nameEn: string; nameDe: string; city: string };
  service?: { nameTr: string; nameEn: string; nameDe: string } | null;
  washBay?: { nameTr: string; nameEn: string; nameDe: string } | null;
}

interface VehicleItem {
  id: string;
  brand: string;
  model: string;
  year: number;
  plate: string;
  color: string;
  segment: string;
  photos: string[];
  notes?: string | null;
  bookings: VehicleHistoryItem[];
}

interface BookingItem {
  id: string;
  bookingCode: string;
  type: string;
  startTime: string;
  endTime: string;
  status: "PENDING" | "CONFIRMED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
  totalAmount: number;
  pointsAwarded: number;
  branch: { id: string; slug: string; nameTr: string; nameEn: string; nameDe: string };
  vehicle?: { brand: string; model: string; plate: string } | null;
  washBay?: { nameTr: string; nameEn: string; nameDe: string } | null;
  service?: { nameTr: string; nameEn: string; nameDe: string } | null;
  payment?: { provider: string; providerTxId: string; status: string; cardBrand?: string; cardLast4?: string } | null;
}

export default function ProfilePage() {
  const { locale, setLocale, t } = useLocale();
  const { user, loading: authLoading, refreshUser, logout } = useAuth();
  const router = useRouter();

  const [tab, setTab] = useState<"GARAGE" | "BOOKINGS" | "ACCOUNT">("GARAGE");
  const [vehicles, setVehicles] = useState<VehicleItem[]>([]);
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [receiptModal, setReceiptModal] = useState<BookingItem | null>(null);

  // Vehicle form state
  const [showVehicleForm, setShowVehicleForm] = useState(false);
  const [editingVehicleId, setEditingVehicleId] = useState<string | null>(null);
  const [vBrand, setVBrand] = useState("");
  const [vModel, setVModel] = useState("");
  const [vYear, setVYear] = useState(2024);
  const [vPlate, setVPlate] = useState("");
  const [vColor, setVColor] = useState("");
  const [vSegment, setVSegment] = useState("BINEK");
  const [vPhotos, setVPhotos] = useState<string[]>([]);
  const [vNotes, setVNotes] = useState("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Account form state
  const [accName, setAccName] = useState("");
  const [accPhone, setAccPhone] = useState("");
  const [accLocale, setAccLocale] = useState<Locale>("tr");
  const [accPassword, setAccPassword] = useState("");
  const [statusMsg, setStatusMsg] = useState("");

  async function loadAll() {
    const [vRes, bRes] = await Promise.all([
      fetch("/api/vehicles", { cache: "no-store" }),
      fetch("/api/bookings", { cache: "no-store" }),
    ]);
    if (vRes.ok) {
      const vd = await vRes.json();
      setVehicles(vd.vehicles ?? []);
    }
    if (bRes.ok) {
      const bd = await bRes.json();
      setBookings(bd.bookings ?? []);
    }
  }

  useEffect(() => {
    if (user) {
      setAccName(user.name);
      setAccPhone(user.phone || "");
      setAccLocale((user.preferredLocale as Locale) || "tr");
      loadAll();
    }
  }, [user]);

  function openAddVehicle() {
    setEditingVehicleId(null);
    setVBrand("");
    setVModel("");
    setVYear(2024);
    setVPlate("");
    setVColor("");
    setVSegment("BINEK");
    setVPhotos([]);
    setVNotes("");
    setShowVehicleForm(true);
  }

  function openEditVehicle(v: VehicleItem) {
    setEditingVehicleId(v.id);
    setVBrand(v.brand);
    setVModel(v.model);
    setVYear(v.year);
    setVPlate(v.plate);
    setVColor(v.color);
    setVSegment(v.segment);
    setVPhotos(v.photos);
    setVNotes(v.notes || "");
    setShowVehicleForm(true);
  }

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadingPhoto(true);
    try {
      const uploaded: string[] = [];
      for (const file of Array.from(files)) {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("folder", "vehicles");
        const res = await fetch("/api/upload", { method: "POST", body: fd });
        if (res.ok) {
          const data = await res.json();
          uploaded.push(data.url);
        }
      }
      setVPhotos((prev) => [...prev, ...uploaded]);
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function handleSaveVehicle(e: React.FormEvent) {
    e.preventDefault();
    const payload = {
      brand: vBrand,
      model: vModel,
      year: Number(vYear),
      plate: vPlate,
      color: vColor,
      segment: vSegment,
      photos: vPhotos,
      notes: vNotes,
    };
    const url = editingVehicleId ? `/api/vehicles/${editingVehicleId}` : "/api/vehicles";
    const method = editingVehicleId ? "PATCH" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      setShowVehicleForm(false);
      await loadAll();
    }
  }

  async function handleDeleteVehicle(id: string) {
    if (!confirm(t.common.confirmDelete)) return;
    const res = await fetch(`/api/vehicles/${id}`, { method: "DELETE" });
    if (res.ok) await loadAll();
  }

  async function handleCancelBooking(id: string) {
    if (!confirm(t.common.confirmDelete)) return;
    const res = await fetch(`/api/bookings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "CANCELLED" }),
    });
    if (res.ok) await loadAll();
  }

  async function handleReschedulePlusOneDay(b: BookingItem) {
    const next = new Date(b.startTime);
    next.setDate(next.getDate() + 1);
    const res = await fetch(`/api/bookings/${b.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ startTime: next.toISOString() }),
    });
    if (res.ok) {
      await loadAll();
    } else {
      const d = await res.json();
      alert(d.error || t.common.error);
    }
  }

  async function handleUpdateAccount(e: React.FormEvent) {
    e.preventDefault();
    setStatusMsg("");
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: accName,
        phone: accPhone,
        preferredLocale: accLocale,
        newPassword: accPassword || undefined,
      }),
    });
    if (res.ok) {
      setLocale(accLocale);
      setAccPassword("");
      await refreshUser();
      setStatusMsg(t.common.saved);
    }
  }

  async function handleDeleteAccount() {
    if (!confirm(t.profile.deleteAccountConfirm)) return;
    const res = await fetch("/api/profile", { method: "DELETE" });
    if (res.ok) {
      await logout();
      router.push("/");
    }
  }

  if (authLoading) {
    return <div className="py-24 text-center text-[#DAD7D3]">{t.common.loading}</div>;
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-24 text-center space-y-4">
        <h1 className="font-display text-4xl uppercase text-[#F8F5F0]">{t.profile.title}</h1>
        <p className="text-sm text-[#DAD7D3]/80">{t.auth.loginSubtitle}</p>
        <div className="flex items-center justify-center gap-3">
          <Link
            href="/auth/login"
            className="rounded-lg border border-[#D4AF37]/50 px-6 py-3 text-xs font-bold uppercase tracking-wider text-[#F3DE9E] hover:bg-[#D4AF37]/15"
          >
            {t.nav.login}
          </Link>
          <Link href="/auth/register" className="alphy-btn-gold inline-block rounded-lg px-6 py-3 text-xs">
            {t.nav.register}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      {/* Header Banner */}
      <div className="alphy-card-navy rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl uppercase tracking-wider text-[#F8F5F0]">
            {user.name}
          </h1>
          <p className="text-sm text-[#DAD7D3]/80">{user.email}</p>
        </div>
        <div className="flex items-center gap-3 rounded-xl border border-[#D4AF37]/40 bg-[#151515]/80 px-5 py-3">
          <Award className="h-7 w-7 text-[#D4AF37]" />
          <div>
            <p className="text-[11px] uppercase tracking-wider text-[#DAD7D3]/70">
              {t.profile.loyaltyBalance}
            </p>
            <p className="text-2xl font-bold text-[#F3DE9E]">
              {user.loyaltyPoints} {t.profile.pointsUnit}
            </p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E1DED9]/15 pb-3">
        {[
          { key: "GARAGE" as const, label: t.profile.tabGarage, icon: Car },
          { key: "BOOKINGS" as const, label: t.profile.tabBookings, icon: Calendar },
          { key: "ACCOUNT" as const, label: t.profile.tabAccount, icon: Settings },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
              tab === item.key
                ? "bg-gold-gradient text-[#151515]"
                : "border border-[#E1DED9]/20 text-[#E1DED9] hover:border-[#D4AF37]"
            }`}
          >
            <item.icon className="h-4 w-4" />
            {item.label}
          </button>
        ))}
      </div>

      {/* TAB 1: MY GARAGE */}
      {tab === "GARAGE" && (
        <div className="space-y-6">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={openAddVehicle}
              className="alphy-btn-gold inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-xs"
            >
              <Plus className="h-4 w-4" />
              {t.profile.addVehicle}
            </button>
          </div>

          {showVehicleForm && (
            <form onSubmit={handleSaveVehicle} className="alphy-card-navy rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl uppercase text-[#F3DE9E]">
                  {editingVehicleId ? t.profile.editVehicle : t.profile.addVehicle}
                </h2>
                <button
                  type="button"
                  onClick={() => setShowVehicleForm(false)}
                  className="text-[#DAD7D3] hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs text-[#E1DED9]/80">{t.profile.brand}</label>
                  <input
                    required
                    value={vBrand}
                    onChange={(e) => setVBrand(e.target.value)}
                    placeholder="BMW, Mercedes, Porsche..."
                    className="alphy-input text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#E1DED9]/80">{t.profile.model}</label>
                  <input
                    required
                    value={vModel}
                    onChange={(e) => setVModel(e.target.value)}
                    placeholder="M340i, C200, 911..."
                    className="alphy-input text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#E1DED9]/80">{t.profile.year}</label>
                  <input
                    type="number"
                    required
                    min={1950}
                    max={2030}
                    value={vYear}
                    onChange={(e) => setVYear(Number(e.target.value))}
                    className="alphy-input text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#E1DED9]/80">{t.profile.plate}</label>
                  <input
                    required
                    value={vPlate}
                    onChange={(e) => setVPlate(e.target.value)}
                    placeholder="06 ALP 001"
                    className="alphy-input text-sm uppercase"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#E1DED9]/80">{t.profile.color}</label>
                  <input
                    required
                    value={vColor}
                    onChange={(e) => setVColor(e.target.value)}
                    placeholder="Obsidian Black"
                    className="alphy-input text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#E1DED9]/80">{t.profile.segment}</label>
                  <select
                    value={vSegment}
                    onChange={(e) => setVSegment(e.target.value)}
                    className="alphy-input text-sm"
                  >
                    <option value="BINEK">{t.booking.bodyTypes.BINEK}</option>
                    <option value="SUV">{t.booking.bodyTypes.SUV}</option>
                    <option value="PICKUP">{t.booking.bodyTypes.PICKUP}</option>
                    <option value="TICARI">{t.booking.bodyTypes.TICARI}</option>
                  </select>
                </div>
              </div>

              {/* Multi-Photo Upload */}
              <div>
                <label className="mb-1 block text-xs text-[#E1DED9]/80">{t.profile.photos}</label>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-[#D4AF37]/50 bg-[#151515]/60 px-4 py-2.5 text-xs font-semibold text-[#F3DE9E] hover:bg-[#D4AF37]/10">
                    <Upload className="h-4 w-4" />
                    {uploadingPhoto ? t.common.loading : t.profile.uploadPhotos}
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </label>
                  {vPhotos.map((url, idx) => (
                    <div key={idx} className="relative h-16 w-24 overflow-hidden rounded-lg border border-[#E1DED9]/20">
                      <img src={url} alt="car" className="h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setVPhotos((p) => p.filter((_, i) => i !== idx))}
                        className="absolute right-1 top-1 rounded-full bg-black/75 p-0.5 text-white"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs text-[#E1DED9]/80">{t.profile.vehicleNotes}</label>
                <textarea
                  rows={2}
                  value={vNotes}
                  onChange={(e) => setVNotes(e.target.value)}
                  className="alphy-input text-sm"
                />
              </div>

              <div className="flex gap-3">
                <button type="submit" className="alphy-btn-gold rounded-lg px-6 py-2.5 text-xs">
                  {t.profile.save}
                </button>
                <button
                  type="button"
                  onClick={() => setShowVehicleForm(false)}
                  className="rounded-lg border border-[#E1DED9]/25 px-5 py-2.5 text-xs"
                >
                  {t.profile.cancel}
                </button>
              </div>
            </form>
          )}

          {vehicles.length === 0 ? (
            <div className="alphy-card rounded-xl p-10 text-center text-sm text-[#DAD7D3]/75">
              {t.profile.noVehicles}
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2">
              {vehicles.map((v) => (
                <div key={v.id} className="alphy-card overflow-hidden rounded-2xl flex flex-col justify-between">
                  <div>
                    <div className="relative h-52 bg-[#141726]">
                      {v.photos[0] ? (
                        <img
                          src={v.photos[0]}
                          alt={`${v.brand} ${v.model}`}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center">
                          <Car className="h-14 w-14 text-[#D4AF37]/40" />
                        </div>
                      )}
                      <span className="absolute left-3 top-3 rounded bg-[#141726]/90 px-2.5 py-1 text-xs font-bold text-[#F3DE9E]">
                        {v.plate}
                      </span>
                      <span className="absolute right-3 top-3 rounded bg-[#151515]/85 px-2.5 py-1 text-[11px] font-semibold text-[#E1DED9]">
                        {v.segment}
                      </span>
                    </div>

                    {v.photos.length > 1 && (
                      <div className="flex gap-2 overflow-x-auto bg-[#151515] px-4 py-2 border-b border-[#E1DED9]/10">
                        {v.photos.map((p, i) => (
                          <img
                            key={i}
                            src={p}
                            alt=""
                            className="h-12 w-16 shrink-0 rounded object-cover border border-[#E1DED9]/20"
                          />
                        ))}
                      </div>
                    )}

                    <div className="p-5 space-y-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-display text-3xl uppercase tracking-wider text-[#F8F5F0]">
                            {v.brand} {v.model}
                          </h3>
                          <p className="text-xs text-[#DAD7D3]/75">
                            {v.year} • {v.color}
                          </p>
                        </div>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditVehicle(v)}
                            className="rounded-lg border border-[#E1DED9]/20 p-2 text-[#E1DED9] hover:border-[#D4AF37] hover:text-[#F3DE9E]"
                            title={t.profile.edit}
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteVehicle(v.id)}
                            className="rounded-lg border border-[#E1DED9]/20 p-2 text-[#E1DED9] hover:border-red-400 hover:text-red-400"
                            title={t.profile.delete}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      {v.notes && <p className="text-xs text-[#DAD7D3]/80 italic">{v.notes}</p>}

                      {/* Automatic Vehicle Maintenance History */}
                      <div className="rounded-xl border border-[#D4AF37]/20 bg-[#141726]/70 p-4">
                        <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#F3DE9E] mb-2">
                          <History className="h-3.5 w-3.5" />
                          {t.profile.maintenanceHistory}
                        </h4>
                        {v.bookings.length === 0 ? (
                          <p className="text-xs text-[#DAD7D3]/60">{t.profile.noHistory}</p>
                        ) : (
                          <ul className="space-y-2 text-xs">
                            {v.bookings.map((hb) => (
                              <li
                                key={hb.id}
                                className="flex items-center justify-between border-b border-[#E1DED9]/10 pb-1.5 last:border-0"
                              >
                                <div>
                                  <p className="font-semibold text-[#F8F5F0]">
                                    {hb.service
                                      ? localized(hb.service as unknown as Record<string, unknown>, "name", locale)
                                      : hb.washBay
                                      ? localized(hb.washBay as unknown as Record<string, unknown>, "name", locale)
                                      : hb.type}
                                  </p>
                                  <p className="text-[11px] text-[#DAD7D3]/70">
                                    {localized(hb.branch as unknown as Record<string, unknown>, "name", locale)} •{" "}
                                    {formatDateTime(hb.startTime, locale)}
                                  </p>
                                </div>
                                <span className="font-bold text-[#F3DE9E]">
                                  {formatPrice(hb.totalAmount, locale)}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: MY BOOKINGS */}
      {tab === "BOOKINGS" && (
        <div className="space-y-4">
          {bookings.length === 0 ? (
            <div className="alphy-card rounded-xl p-10 text-center text-sm text-[#DAD7D3]/75">
              {t.profile.noBookings}
            </div>
          ) : (
            bookings.map((b) => (
              <div
                key={b.id}
                className="alphy-card rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#F3DE9E]">
                      {b.bookingCode}
                    </span>
                    <span className="rounded bg-[#2B2A2A] px-2 py-0.5 text-[10px] font-bold uppercase text-[#E1DED9]">
                      {b.type === "SELF_WASH" ? t.booking.tabSelfWash : t.booking.tabDetailing}
                    </span>
                    <span
                      className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                        b.status === "COMPLETED"
                          ? "bg-emerald-900/50 text-emerald-300"
                          : b.status === "CANCELLED"
                          ? "bg-red-900/50 text-red-300"
                          : "bg-[#D4AF37]/20 text-[#F3DE9E]"
                      }`}
                    >
                      {t.profile.status[b.status]}
                    </span>
                  </div>
                  <h3 className="font-semibold text-[#F8F5F0]">
                    {b.service
                      ? localized(b.service as unknown as Record<string, unknown>, "name", locale)
                      : b.washBay
                      ? localized(b.washBay as unknown as Record<string, unknown>, "name", locale)
                      : b.type}
                    {" — "}
                    <span className="text-[#F3DE9E]">
                      {localized(b.branch as unknown as Record<string, unknown>, "name", locale)}
                    </span>
                  </h3>
                  <p className="text-xs text-[#DAD7D3]/75">
                    {formatDateTime(b.startTime, locale)}
                    {b.vehicle && ` • ${b.vehicle.brand} ${b.vehicle.model} (${b.vehicle.plate})`}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-lg font-bold text-[#F3DE9E] mr-2">
                    {formatPrice(b.totalAmount, locale)}
                  </span>
                  {b.payment && (
                    <button
                      type="button"
                      onClick={() => setReceiptModal(b)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#D4AF37]/40 px-3 py-1.5 text-xs text-[#F3DE9E] hover:bg-[#D4AF37]/15"
                    >
                      <Receipt className="h-3.5 w-3.5" />
                      {t.profile.receipt}
                    </button>
                  )}
                  {(b.status === "PENDING" || b.status === "CONFIRMED") && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleReschedulePlusOneDay(b)}
                        className="rounded-lg border border-[#E1DED9]/25 px-3 py-1.5 text-xs hover:border-[#D4AF37]"
                      >
                        {t.profile.reschedulePlusOneDay} ({t.profile.reschedule})
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCancelBooking(b.id)}
                        className="rounded-lg border border-red-400/40 px-3 py-1.5 text-xs text-red-300 hover:bg-red-950/40"
                      >
                        {t.profile.cancelBooking}
                      </button>
                    </>
                  )}
                  {b.status === "COMPLETED" && (
                    <Link
                      href={`/branches/${b.branch.slug}`}
                      className="alphy-btn-gold rounded-lg px-3 py-1.5 text-[11px]"
                    >
                      {t.branches.writeReview}
                    </Link>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 3: ACCOUNT & LOYALTY */}
      {tab === "ACCOUNT" && (
        <div className="grid gap-8 md:grid-cols-2">
          <form onSubmit={handleUpdateAccount} className="alphy-card rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-2xl uppercase text-[#F3DE9E]">
              {t.profile.accountSettings}
            </h2>
            {statusMsg && (
              <p className="rounded bg-emerald-950/60 border border-emerald-500/40 px-3 py-2 text-xs text-emerald-200">
                {statusMsg}
              </p>
            )}
            <div>
              <label className="mb-1 block text-xs text-[#E1DED9]/80">{t.auth.name}</label>
              <input
                required
                value={accName}
                onChange={(e) => setAccName(e.target.value)}
                className="alphy-input text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#E1DED9]/80">{t.auth.phone}</label>
              <input
                value={accPhone}
                onChange={(e) => setAccPhone(e.target.value)}
                className="alphy-input text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#E1DED9]/80">{t.profile.preferredLang}</label>
              <select
                value={accLocale}
                onChange={(e) => setAccLocale(e.target.value as Locale)}
                className="alphy-input text-sm"
              >
                <option value="tr">Türkçe (TR)</option>
                <option value="en">English (EN)</option>
                <option value="de">Deutsch (DE)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#E1DED9]/80">
                {t.profile.newPasswordOptional}
              </label>
              <input
                type="password"
                minLength={6}
                value={accPassword}
                onChange={(e) => setAccPassword(e.target.value)}
                className="alphy-input text-sm"
                placeholder="••••••••"
              />
            </div>
            <button type="submit" className="alphy-btn-gold rounded-lg px-6 py-2.5 text-xs">
              {t.profile.updateProfile}
            </button>
          </form>

          <div className="alphy-card rounded-2xl p-6 space-y-4 border-red-900/40">
            <h2 className="flex items-center gap-2 font-display text-2xl uppercase text-red-400">
              <AlertTriangle className="h-5 w-5" />
              {t.profile.dangerZone}
            </h2>
            <p className="text-xs text-[#DAD7D3]/75">{t.profile.deleteAccountConfirm}</p>
            <button
              type="button"
              onClick={handleDeleteAccount}
              className="rounded-lg border border-red-500/60 bg-red-950/40 px-5 py-2.5 text-xs font-bold uppercase text-red-200 hover:bg-red-900/50"
            >
              {t.profile.deleteAccount}
            </button>
          </div>
        </div>
      )}

      {/* Digital Receipt Modal */}
      {receiptModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#F8F5F0] p-6 text-[#151515] shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#DAD7D3] pb-3">
              <div>
                <h3 className="font-display text-2xl uppercase tracking-wider">ALPHY CAR BEAUTY</h3>
                <p className="font-slogan text-sm text-[#2B2A2A]">“ Elegance in Every Detail ”</p>
              </div>
              <button
                type="button"
                onClick={() => setReceiptModal(null)}
                className="rounded p-1 hover:bg-[#E1DED9]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span>{t.profile.receiptCode}:</span>
                <span className="font-bold">{receiptModal.bookingCode}</span>
              </div>
              <div className="flex justify-between">
                <span>{t.profile.receiptBranch}:</span>
                <span className="font-semibold">
                  {localized(receiptModal.branch as unknown as Record<string, unknown>, "name", locale)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>{t.profile.receiptDate}:</span>
                <span>{formatDateTime(receiptModal.startTime, locale)}</span>
              </div>
              {receiptModal.payment && (
                <>
                  <div className="flex justify-between">
                    <span>{t.profile.receiptTxId}:</span>
                    <span className="font-mono">{receiptModal.payment.providerTxId}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>{t.profile.receiptCard}:</span>
                    <span>
                      {receiptModal.payment.cardBrand} •••• {receiptModal.payment.cardLast4}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>{t.profile.receiptStatus}:</span>
                    <span className="font-bold">{receiptModal.payment.status}</span>
                  </div>
                </>
              )}
              <div className="flex justify-between border-t border-[#DAD7D3] pt-2 text-base font-bold">
                <span>{t.profile.receiptTotal}:</span>
                <span>{formatPrice(receiptModal.totalAmount, locale)}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="w-full rounded-lg bg-[#141726] py-2.5 text-xs font-bold uppercase tracking-wider text-[#F3DE9E]"
            >
              {t.profile.printPdf}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
