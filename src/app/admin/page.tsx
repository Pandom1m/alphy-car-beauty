"use client";

import React, { useEffect, useState } from "react";
import {
  Shield,
  TrendingUp,
  Calendar,
  Users,
  MessageSquare,
  Building2,
  Sparkles,
  Tag,
  Trash2,
  Plus,
  Pin,
} from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { formatDateTime, formatPrice, localized } from "@/i18n/helpers";
import { useAuth } from "@/components/AuthContext";

export default function AdminPage() {
  const { locale, t } = useLocale();
  const { user, loading: authLoading } = useAuth();

  const [tab, setTab] = useState<
    "OVERVIEW" | "BOOKINGS" | "BRANCHES" | "SERVICES" | "COUPONS" | "FORUM"
  >("OVERVIEW");

  const [kpis, setKpis] = useState<{
    totalRevenue: number;
    totalBookings: number;
    totalUsers: number;
    totalPosts: number;
    statusBreakdown: Record<string, number>;
  } | null>(null);
  const [bookings, setBookings] = useState<any[]>([]);
  const [branches, setBranches] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [coupons, setCoupons] = useState<any[]>([]);
  const [posts, setPosts] = useState<any[]>([]);

  // Quick-add forms
  const [newBranch, setNewBranch] = useState({
    slug: "",
    city: "",
    country: "Türkiye",
    nameTr: "",
    nameEn: "",
    nameDe: "",
    descTr: "Premium detailing ve kendin yıka şubesi.",
    descEn: "Premium detailing and self-wash studio.",
    descDe: "Premium Detailing- und SB-Waschstudio.",
    address: "",
    phone: "+90 555 000 00 00",
    email: "branch@alphy.com",
  });

  const [newService, setNewService] = useState({
    slug: "",
    category: "PACKAGE",
    nameTr: "",
    nameEn: "",
    nameDe: "",
    descTr: "",
    descEn: "",
    descDe: "",
    basePrice: 3500,
    durationMinutes: 180,
  });

  const [newCoupon, setNewCoupon] = useState({
    code: "",
    discountType: "PERCENT",
    discountValue: 15,
    minAmount: 500,
    maxUses: 100,
  });

  async function loadAdminData() {
    const [dRes, bRes, brRes, sRes, cRes, pRes] = await Promise.all([
      fetch("/api/admin/dashboard", { cache: "no-store" }),
      fetch("/api/bookings?scope=admin", { cache: "no-store" }),
      fetch("/api/branches?all=true", { cache: "no-store" }),
      fetch("/api/services?all=true", { cache: "no-store" }),
      fetch("/api/admin/coupons", { cache: "no-store" }),
      fetch("/api/posts", { cache: "no-store" }),
    ]);
    if (dRes.ok) setKpis((await dRes.json()).kpis);
    if (bRes.ok) setBookings((await bRes.json()).bookings ?? []);
    if (brRes.ok) setBranches((await brRes.json()).branches ?? []);
    if (sRes.ok) setServices((await sRes.json()).services ?? []);
    if (cRes.ok) setCoupons((await cRes.json()).coupons ?? []);
    if (pRes.ok) setPosts((await pRes.json()).posts ?? []);
  }

  useEffect(() => {
    if (user?.role === "ADMIN") {
      loadAdminData();
    }
  }, [user]);

  async function updateBookingStatus(id: string, status: string) {
    const res = await fetch(`/api/bookings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) await loadAdminData();
  }

  async function handleAddBranch(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/branches", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...newBranch,
        nameEn: newBranch.nameEn || newBranch.nameTr,
        nameDe: newBranch.nameDe || newBranch.nameTr,
      }),
    });
    if (res.ok) {
      setNewBranch({ ...newBranch, slug: "", city: "", nameTr: "", nameEn: "", nameDe: "", address: "" });
      await loadAdminData();
    }
  }

  async function handleAddBay(branchId: string, existingCount: number) {
    const n = existingCount + 1;
    await fetch(`/api/branches/${branchId}/bays`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: `PERON-${n}`,
        nameTr: `Self-Servis Peron ${n}`,
        nameEn: `Self-Wash Bay ${n}`,
        nameDe: `SB-Waschbox ${n}`,
        priceTwoHours: 500,
      }),
    });
    await loadAdminData();
  }

  async function handleDeleteBranch(id: string) {
    if (!confirm(t.common.confirmDelete)) return;
    await fetch(`/api/branches/${id}`, { method: "DELETE" });
    await loadAdminData();
  }

  async function handleAddService(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/services", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...newService,
        nameEn: newService.nameEn || newService.nameTr,
        nameDe: newService.nameDe || newService.nameTr,
        descEn: newService.descEn || newService.descTr,
        descDe: newService.descDe || newService.descTr,
      }),
    });
    if (res.ok) {
      setNewService({ ...newService, slug: "", nameTr: "", nameEn: "", nameDe: "", descTr: "" });
      await loadAdminData();
    }
  }

  async function handleDeleteService(id: string) {
    if (!confirm(t.common.confirmDelete)) return;
    await fetch(`/api/services/${id}`, { method: "DELETE" });
    await loadAdminData();
  }

  async function handleAddCoupon(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/coupons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newCoupon),
    });
    if (res.ok) {
      setNewCoupon({ ...newCoupon, code: "" });
      await loadAdminData();
    }
  }

  async function handleToggleCoupon(id: string, isActive: boolean) {
    await fetch(`/api/admin/coupons/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !isActive }),
    });
    await loadAdminData();
  }

  async function handleDeleteCoupon(id: string) {
    if (!confirm(t.common.confirmDelete)) return;
    await fetch(`/api/admin/coupons/${id}`, { method: "DELETE" });
    await loadAdminData();
  }

  async function handleTogglePin(postId: string, isPinned: boolean) {
    await fetch(`/api/posts/${postId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPinned: !isPinned }),
    });
    await loadAdminData();
  }

  async function handleDeletePost(postId: string) {
    if (!confirm(t.common.confirmDelete)) return;
    await fetch(`/api/posts/${postId}`, { method: "DELETE" });
    await loadAdminData();
  }

  if (authLoading) return <div className="py-24 text-center">{t.common.loading}</div>;
  if (!user || user.role !== "ADMIN") {
    return (
      <div className="mx-auto max-w-lg px-4 py-24 text-center space-y-3">
        <Shield className="mx-auto h-12 w-12 text-[#D4AF37]" />
        <h1 className="font-display text-3xl uppercase">{t.admin.title}</h1>
        <p className="text-sm text-[#DAD7D3]/80">{t.admin.unauthorized}</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="border-b border-[#E1DED9]/15 pb-6">
        <h1 className="font-display text-5xl uppercase tracking-wider text-[#F8F5F0] flex items-center gap-3">
          <Shield className="h-9 w-9 text-[#D4AF37]" />
          {t.admin.title}
        </h1>
        <p className="mt-1 text-sm text-[#DAD7D3]/80">{t.admin.subtitle}</p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: "OVERVIEW" as const, label: t.admin.tabOverview, icon: TrendingUp },
          { key: "BOOKINGS" as const, label: t.admin.tabBookings, icon: Calendar },
          { key: "BRANCHES" as const, label: t.admin.tabBranches, icon: Building2 },
          { key: "SERVICES" as const, label: t.admin.tabServices, icon: Sparkles },
          { key: "COUPONS" as const, label: t.admin.tabCoupons, icon: Tag },
          { key: "FORUM" as const, label: t.admin.tabForum, icon: MessageSquare },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
              tab === item.key
                ? "bg-gold-gradient text-[#151515]"
                : "border border-[#E1DED9]/20 text-[#E1DED9] hover:border-[#D4AF37]"
            }`}
          >
            <item.icon className="h-3.5 w-3.5" />
            {item.label}
          </button>
        ))}
      </div>

      {/* KPI OVERVIEW */}
      {tab === "OVERVIEW" && kpis && (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="alphy-card-navy rounded-2xl p-6">
            <TrendingUp className="h-6 w-6 text-[#D4AF37]" />
            <p className="mt-3 text-xs uppercase text-[#DAD7D3]/75">{t.admin.kpiRevenue}</p>
            <p className="mt-1 text-3xl font-bold text-[#F3DE9E]">
              {formatPrice(kpis.totalRevenue, locale)}
            </p>
          </div>
          <div className="alphy-card rounded-2xl p-6">
            <Calendar className="h-6 w-6 text-[#D4AF37]" />
            <p className="mt-3 text-xs uppercase text-[#DAD7D3]/75">{t.admin.kpiBookings}</p>
            <p className="mt-1 text-3xl font-bold text-[#F8F5F0]">{kpis.totalBookings}</p>
          </div>
          <div className="alphy-card rounded-2xl p-6">
            <Users className="h-6 w-6 text-[#D4AF37]" />
            <p className="mt-3 text-xs uppercase text-[#DAD7D3]/75">{t.admin.kpiUsers}</p>
            <p className="mt-1 text-3xl font-bold text-[#F8F5F0]">{kpis.totalUsers}</p>
          </div>
          <div className="alphy-card rounded-2xl p-6">
            <MessageSquare className="h-6 w-6 text-[#D4AF37]" />
            <p className="mt-3 text-xs uppercase text-[#DAD7D3]/75">{t.admin.kpiPosts}</p>
            <p className="mt-1 text-3xl font-bold text-[#F8F5F0]">{kpis.totalPosts}</p>
          </div>
        </div>
      )}

      {/* BOOKINGS MANAGEMENT */}
      {tab === "BOOKINGS" && (
        <div className="space-y-3">
          {bookings.map((b) => (
            <div
              key={b.id}
              className="alphy-card rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-bold text-[#F3DE9E]">{b.bookingCode}</span>
                  <span className="rounded bg-[#2B2A2A] px-2 py-0.5 font-bold">{b.type}</span>
                  <span className="rounded bg-[#141726] border border-[#D4AF37]/30 px-2 py-0.5 text-[#F3DE9E]">
                    {b.status}
                  </span>
                  <span className="font-bold text-[#F8F5F0]">
                    {formatPrice(b.totalAmount, locale)}
                  </span>
                </div>
                <p className="text-sm font-semibold text-[#F8F5F0]">
                  {b.user?.name} ({b.user?.email}) — {localized(b.branch, "name", locale)}
                </p>
                <p className="text-[#DAD7D3]/75">
                  {formatDateTime(b.startTime, locale)}
                  {b.vehicle ? ` • ${b.vehicle.brand} ${b.vehicle.model} (${b.vehicle.plate})` : ""}
                  {b.service ? ` • ${localized(b.service, "name", locale)}` : ""}
                  {b.washBay ? ` • ${localized(b.washBay, "name", locale)}` : ""}
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => updateBookingStatus(b.id, "CONFIRMED")}
                  className="rounded border border-[#D4AF37]/40 px-2.5 py-1 text-[11px] text-[#F3DE9E] hover:bg-[#D4AF37]/15"
                >
                  {t.admin.markConfirmed}
                </button>
                <button
                  type="button"
                  onClick={() => updateBookingStatus(b.id, "IN_PROGRESS")}
                  className="rounded border border-sky-400/40 px-2.5 py-1 text-[11px] text-sky-300 hover:bg-sky-950/40"
                >
                  {t.admin.markInProgress}
                </button>
                <button
                  type="button"
                  onClick={() => updateBookingStatus(b.id, "COMPLETED")}
                  className="rounded bg-emerald-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-600"
                >
                  {t.admin.markCompleted}
                </button>
                <button
                  type="button"
                  onClick={() => updateBookingStatus(b.id, "CANCELLED")}
                  className="rounded border border-red-400/40 px-2.5 py-1 text-[11px] text-red-300 hover:bg-red-950/40"
                >
                  {t.admin.markCancelled}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* BRANCHES & WASH BAYS CRUD */}
      {tab === "BRANCHES" && (
        <div className="space-y-6">
          <form onSubmit={handleAddBranch} className="alphy-card-navy rounded-xl p-5 space-y-3">
            <h2 className="font-display text-2xl uppercase text-[#F3DE9E]">{t.admin.addBranch}</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <input
                required
                placeholder="Slug (ör: izmir-alsancak)"
                value={newBranch.slug}
                onChange={(e) => setNewBranch({ ...newBranch, slug: e.target.value })}
                className="alphy-input text-xs"
              />
              <input
                required
                placeholder="Şehir (ör: İzmir)"
                value={newBranch.city}
                onChange={(e) => setNewBranch({ ...newBranch, city: e.target.value })}
                className="alphy-input text-xs"
              />
              <input
                required
                placeholder="Şube Adı (TR)"
                value={newBranch.nameTr}
                onChange={(e) => setNewBranch({ ...newBranch, nameTr: e.target.value })}
                className="alphy-input text-xs"
              />
              <input
                required
                placeholder="Adres"
                value={newBranch.address}
                onChange={(e) => setNewBranch({ ...newBranch, address: e.target.value })}
                className="alphy-input text-xs sm:col-span-2"
              />
              <button type="submit" className="alphy-btn-gold rounded-lg text-xs py-2">
                <Plus className="inline h-3.5 w-3.5 mr-1" />
                {t.admin.addBranch}
              </button>
            </div>
          </form>

          <div className="grid gap-4 md:grid-cols-2">
            {branches.map((br) => (
              <div key={br.id} className="alphy-card rounded-xl p-5 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-display text-2xl uppercase text-[#F8F5F0]">
                      {localized(br, "name", locale)}
                    </h3>
                    <p className="text-xs text-[#DAD7D3]/75">{br.address}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteBranch(br.id)}
                    className="rounded p-1.5 text-red-400 hover:bg-red-950/40"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  {br.washBays?.map((bay: any) => (
                    <span
                      key={bay.id}
                      className="rounded bg-[#2B2A2A] px-2.5 py-1 text-[#F3DE9E]"
                    >
                      {bay.code} ({formatPrice(bay.priceTwoHours, locale)})
                    </span>
                  ))}
                  <button
                    type="button"
                    onClick={() => handleAddBay(br.id, br.washBays?.length || 0)}
                    className="rounded border border-dashed border-[#D4AF37]/50 px-2.5 py-1 text-[#F3DE9E] hover:bg-[#D4AF37]/15"
                  >
                    + {t.admin.addBay}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* DETAILING SERVICES CRUD */}
      {tab === "SERVICES" && (
        <div className="space-y-6">
          <form onSubmit={handleAddService} className="alphy-card-navy rounded-xl p-5 space-y-3">
            <h2 className="font-display text-2xl uppercase text-[#F3DE9E]">{t.admin.addService}</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <input
                required
                placeholder="Slug (ör: far-parlatma)"
                value={newService.slug}
                onChange={(e) => setNewService({ ...newService, slug: e.target.value })}
                className="alphy-input text-xs"
              />
              <input
                required
                placeholder="Paket Adı (TR)"
                value={newService.nameTr}
                onChange={(e) => setNewService({ ...newService, nameTr: e.target.value })}
                className="alphy-input text-xs"
              />
              <input
                required
                type="number"
                placeholder="Fiyat (TRY)"
                value={newService.basePrice}
                onChange={(e) =>
                  setNewService({ ...newService, basePrice: Number(e.target.value) })
                }
                className="alphy-input text-xs"
              />
              <input
                required
                placeholder="Açıklama (TR)"
                value={newService.descTr}
                onChange={(e) => setNewService({ ...newService, descTr: e.target.value })}
                className="alphy-input text-xs sm:col-span-2"
              />
              <button type="submit" className="alphy-btn-gold rounded-lg text-xs py-2">
                + {t.admin.addService}
              </button>
            </div>
          </form>

          <div className="space-y-3">
            {services.map((s) => (
              <div
                key={s.id}
                className="alphy-card rounded-xl p-4 flex items-center justify-between gap-4"
              >
                <div>
                  <h3 className="font-semibold text-[#F8F5F0]">{localized(s, "name", locale)}</h3>
                  <p className="text-xs text-[#DAD7D3]/75">
                    {formatPrice(s.basePrice, locale)} • {s.durationMinutes} {t.common.minutes}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteService(s.id)}
                  className="rounded p-2 text-red-400 hover:bg-red-950/40"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* COUPONS CRUD */}
      {tab === "COUPONS" && (
        <div className="space-y-6">
          <form onSubmit={handleAddCoupon} className="alphy-card-navy rounded-xl p-5 space-y-3">
            <h2 className="font-display text-2xl uppercase text-[#F3DE9E]">{t.admin.addCoupon}</h2>
            <div className="grid gap-3 sm:grid-cols-5">
              <input
                required
                placeholder="KOD (ör: ALPHY25)"
                value={newCoupon.code}
                onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })}
                className="alphy-input text-xs uppercase"
              />
              <select
                value={newCoupon.discountType}
                onChange={(e) => setNewCoupon({ ...newCoupon, discountType: e.target.value })}
                className="alphy-input text-xs"
              >
                <option value="PERCENT">% Yüzde</option>
                <option value="FIXED">₺ Sabit</option>
              </select>
              <input
                type="number"
                required
                value={newCoupon.discountValue}
                onChange={(e) =>
                  setNewCoupon({ ...newCoupon, discountValue: Number(e.target.value) })
                }
                className="alphy-input text-xs"
              />
              <input
                type="number"
                required
                placeholder="Min Tutar"
                value={newCoupon.minAmount}
                onChange={(e) => setNewCoupon({ ...newCoupon, minAmount: Number(e.target.value) })}
                className="alphy-input text-xs"
              />
              <button type="submit" className="alphy-btn-gold rounded-lg text-xs py-2">
                + {t.admin.addCoupon}
              </button>
            </div>
          </form>

          <div className="space-y-3">
            {coupons.map((c) => (
              <div
                key={c.id}
                className="alphy-card rounded-xl p-4 flex items-center justify-between gap-4 text-xs"
              >
                <div>
                  <span className="font-mono text-base font-bold text-[#F3DE9E]">{c.code}</span>
                  <p className="text-[#DAD7D3]/75">
                    {c.discountType === "PERCENT" ? `%${c.discountValue}` : `${c.discountValue} ₺`}{" "}
                    • Min: {c.minAmount} ₺ • Kullanım: {c.usedCount}/{c.maxUses}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleCoupon(c.id, c.isActive)}
                    className={`rounded px-3 py-1 font-bold ${
                      c.isActive
                        ? "bg-emerald-900/50 text-emerald-300"
                        : "bg-zinc-800 text-zinc-400"
                    }`}
                  >
                    {c.isActive ? t.admin.activeBadge : t.admin.inactiveBadge}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteCoupon(c.id)}
                    className="rounded p-1.5 text-red-400 hover:bg-red-950/40"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* FORUM MODERATION */}
      {tab === "FORUM" && (
        <div className="space-y-3">
          {posts.map((p) => (
            <div
              key={p.id}
              className="alphy-card rounded-xl p-4 flex items-center justify-between gap-4"
            >
              <div>
                <p className="font-semibold text-[#F8F5F0]">
                  {p.isPinned && <span className="text-[#D4AF37] mr-1.5">[PIN]</span>}
                  {p.title}
                </p>
                <p className="text-xs text-[#DAD7D3]/70">
                  {p.user?.name} • {p.category} • {p.likeCount} likes • {p.comments?.length || 0} comments
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleTogglePin(p.id, p.isPinned)}
                  className="inline-flex items-center gap-1 rounded border border-[#D4AF37]/40 px-3 py-1.5 text-xs text-[#F3DE9E]"
                >
                  <Pin className="h-3.5 w-3.5" />
                  {t.admin.pinToggle}
                </button>
                <button
                  type="button"
                  onClick={() => handleDeletePost(p.id)}
                  className="rounded p-1.5 text-red-400 hover:bg-red-950/40"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
