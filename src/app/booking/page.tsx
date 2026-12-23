"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Droplets,
  Sparkles,
  Calendar,
  Car,
  CreditCard,
  Tag,
  Award,
  CheckCircle2,
  ShieldCheck,
  Lock,
  Receipt,
  AlertTriangle,
  X,
} from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { formatDateTime, formatPrice, localized } from "@/i18n/helpers";
import { useAuth } from "@/components/AuthContext";
import {
  getSegmentMultiplier,
  normalizeBodyType,
  POINTS_PER_TRY,
  type BodyType,
} from "@/lib/booking";

interface BranchItem {
  id: string;
  city: string;
  nameTr: string;
  nameEn: string;
  nameDe: string;
  openHour: number;
  closeHour: number;
}

interface ServiceItem {
  id: string;
  nameTr: string;
  nameEn: string;
  nameDe: string;
  descTr: string;
  descEn: string;
  descDe: string;
  basePrice: number;
  durationMinutes: number;
  isPopular: boolean;
}

interface BayAvailability {
  id: string;
  code: string;
  nameTr: string;
  nameEn: string;
  nameDe: string;
  priceTwoHours: number;
  slots: { startIso: string; endIso: string; label: string; available: boolean }[];
}

interface DetailingSlot {
  startIso: string;
  endIso: string;
  label: string;
  available: boolean;
  remainingCapacity: number;
}

interface ActiveBookingRef {
  id: string;
  bookingCode: string;
  type: string;
  startTime: string;
  endTime: string;
  status: string;
  branch?: { nameTr: string; nameEn: string; nameDe: string } | null;
  service?: { nameTr: string; nameEn: string; nameDe: string } | null;
  washBay?: { nameTr: string; nameEn: string; nameDe: string } | null;
}

interface VehicleItem {
  id: string;
  brand: string;
  model: string;
  year: number;
  plate: string;
  segment: string;
  photos: string[];
  activeBookings?: ActiveBookingRef[];
}

function getTomorrowDateStr() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

function BookingContent() {
  const searchParams = useSearchParams();
  const { locale, t } = useLocale();
  const { user, refreshUser } = useAuth();

  const initialType =
    searchParams.get("type") === "DETAILING" ? "DETAILING" : "SELF_WASH";
  const initialBranchId = searchParams.get("branchId") || "";
  const initialServiceId = searchParams.get("serviceId") || "";

  const [bookingType, setBookingType] = useState<"SELF_WASH" | "DETAILING">(initialType);
  const [branches, setBranches] = useState<BranchItem[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [vehicles, setVehicles] = useState<VehicleItem[]>([]);
  const [paymentInfo, setPaymentInfo] = useState<{
    activeProvider: string;
    stripeReady: boolean;
  }>({ activeProvider: "MOCK", stripeReady: false });

  const [branchId, setBranchId] = useState(initialBranchId);
  const [serviceId, setServiceId] = useState(initialServiceId);
  const [dateStr, setDateStr] = useState(getTomorrowDateStr());
  const [bays, setBays] = useState<BayAvailability[]>([]);
  const [detailingSlots, setDetailingSlots] = useState<DetailingSlot[]>([]);
  const [loadingAvail, setLoadingAvail] = useState(false);

  const [selectedBayId, setSelectedBayId] = useState("");
  const [selectedStartIso, setSelectedStartIso] = useState("");
  const [selectedVehicleId, setSelectedVehicleId] = useState("");
  const [selectedBodyType, setSelectedBodyType] = useState<BodyType | "">("");
  const [notes, setNotes] = useState("");

  // Duplicate vehicle booking confirmation modal
  const [duplicateConfirmOpen, setDuplicateConfirmOpen] = useState(false);
  const [duplicateBookings, setDuplicateBookings] = useState<ActiveBookingRef[]>([]);

  // Coupon & Loyalty Points (10 points = 1 TRY)
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountType: string;
    discountValue: number;
    minAmount: number;
  } | null>(null);
  const [couponMsg, setCouponMsg] = useState("");
  const [pointsToRedeem, setPointsToRedeem] = useState(0);

  // Payment card inputs (Sandbox / Stripe-compatible)
  const [cardHolder, setCardHolder] = useState("");
  const [cardNumber, setCardNumber] = useState("4242 4242 4242 4242");
  const [expiry, setExpiry] = useState("12/29");
  const [cvv, setCvv] = useState("424");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [confirmedBooking, setConfirmedBooking] = useState<{
    bookingCode: string;
    totalAmount: number;
    vehicleSegment?: string | null;
    startTime: string;
    endTime: string;
    payment?: { providerTxId: string; cardBrand?: string; cardLast4?: string; provider: string };
    branch?: { nameTr: string; nameEn: string; nameDe: string };
  } | null>(null);

  useEffect(() => {
    fetch("/api/branches")
      .then((r) => r.json())
      .then((d) => {
        const list = d.branches ?? [];
        setBranches(list);
        if (!branchId && list.length > 0) setBranchId(list[0].id);
      });
    fetch("/api/services")
      .then((r) => r.json())
      .then((d) => {
        const list = d.services ?? [];
        setServices(list);
        if (!serviceId && list.length > 0) setServiceId(list[0].id);
      });
    fetch("/api/payments/status")
      .then((r) => r.json())
      .then((d) => setPaymentInfo(d))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (user) {
      setCardHolder((prev) => prev || user.name);
      fetch("/api/vehicles", { cache: "no-store" })
        .then((r) => r.json())
        .then((d) => {
          setVehicles(d.vehicles ?? []);
        })
        .catch(() => {});
    }
  }, [user]);

  useEffect(() => {
    if (!branchId || !dateStr) return;
    setLoadingAvail(true);
    setSelectedBayId("");
    setSelectedStartIso("");

    const qs = new URLSearchParams({
      branchId,
      date: dateStr,
      type: bookingType,
      ...(bookingType === "DETAILING" && serviceId ? { serviceId } : {}),
    });

    fetch(`/api/availability?${qs.toString()}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (bookingType === "SELF_WASH") {
          setBays(d.bays ?? []);
          setDetailingSlots([]);
        } else {
          setDetailingSlots(d.slots ?? []);
          setBays([]);
        }
      })
      .finally(() => setLoadingAvail(false));
  }, [branchId, dateStr, bookingType, serviceId]);

  const selectedVehicle = useMemo(
    () => vehicles.find((v) => v.id === selectedVehicleId) || null,
    [vehicles, selectedVehicleId]
  );

  // Active bookings already attached to the selected garage vehicle
  const selectedVehicleActiveBookings = useMemo(
    () => selectedVehicle?.activeBookings ?? [],
    [selectedVehicle]
  );

  const selectedService = useMemo(
    () => services.find((s) => s.id === serviceId) || null,
    [services, serviceId]
  );

  const selectedBay = useMemo(
    () => bays.find((b) => b.id === selectedBayId) || null,
    [bays, selectedBayId]
  );

  function handleSelectVehicle(v: VehicleItem | null) {
    if (!v) {
      setSelectedVehicleId("");
      return;
    }
    setSelectedVehicleId(v.id);
    const normalized = normalizeBodyType(v.segment);
    if (normalized) {
      setSelectedBodyType(normalized);
    }
  }

  // Live price summary (10 points = 1 TRY; Detailing uses BINEK/SUV/PICKUP/TICARI)
  const pricing = useMemo(() => {
    const rawBase =
      bookingType === "SELF_WASH"
        ? selectedBay?.priceTwoHours ?? bays[0]?.priceTwoHours ?? 450
        : selectedService?.basePrice ?? 0;

    const effectiveBodyType =
      selectedBodyType || normalizeBodyType(selectedVehicle?.segment) || null;
    const mult =
      bookingType === "DETAILING" ? getSegmentMultiplier(effectiveBodyType) : 1.0;
    const adjusted = Math.round(rawBase * mult);

    let couponDiscount = 0;
    if (appliedCoupon && adjusted >= appliedCoupon.minAmount) {
      couponDiscount =
        appliedCoupon.discountType === "PERCENT"
          ? Math.round((adjusted * appliedCoupon.discountValue) / 100)
          : Math.round(appliedCoupon.discountValue);
      couponDiscount = Math.min(couponDiscount, adjusted);
    }

    const afterCoupon = Math.max(0, adjusted - couponDiscount);
    // 10 points = 1 TRY, max 50% of afterCoupon
    const maxDiscountTry = Math.floor(afterCoupon * 0.5);
    const maxUsablePoints = Math.min(
      Math.floor((user?.loyaltyPoints ?? 0) / POINTS_PER_TRY) * POINTS_PER_TRY,
      maxDiscountTry * POINTS_PER_TRY
    );
    const clampedPointsUsed = Math.min(
      Math.floor(Math.max(0, pointsToRedeem) / POINTS_PER_TRY) * POINTS_PER_TRY,
      maxUsablePoints
    );
    const pointsDiscount = Math.floor(clampedPointsUsed / POINTS_PER_TRY);
    const total = Math.max(0, afterCoupon - pointsDiscount);

    return {
      rawBase,
      effectiveBodyType,
      mult,
      adjusted,
      couponDiscount,
      maxUsablePoints,
      pointsUsed: clampedPointsUsed,
      pointsDiscount,
      total,
    };
  }, [
    bookingType,
    selectedBay,
    bays,
    selectedService,
    selectedBodyType,
    selectedVehicle,
    appliedCoupon,
    pointsToRedeem,
    user,
  ]);

  async function handleValidateCoupon() {
    setCouponMsg("");
    if (!couponInput.trim()) return;
    const res = await fetch("/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: couponInput.trim(), amount: pricing.adjusted }),
    });
    const data = await res.json();
    if (!res.ok) {
      setAppliedCoupon(null);
      setCouponMsg(data.error || "Invalid coupon");
      return;
    }
    setAppliedCoupon(data.coupon);
    setCouponMsg(`✓ ${data.coupon.code} (-${formatPrice(data.discountAmount, locale)})`);
  }

  async function submitBookingRequest(confirmDuplicateVehicle: boolean) {
    setErrorMsg("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          branchId,
          type: bookingType,
          washBayId: bookingType === "SELF_WASH" ? selectedBayId : null,
          serviceId: bookingType === "DETAILING" ? serviceId : null,
          vehicleId: selectedVehicleId || null,
          vehicleSegment:
            bookingType === "DETAILING"
              ? selectedBodyType || normalizeBodyType(selectedVehicle?.segment) || null
              : selectedBodyType || normalizeBodyType(selectedVehicle?.segment) || null,
          confirmDuplicateVehicle,
          startTime: selectedStartIso,
          couponCode: appliedCoupon?.code || null,
          pointsToRedeem: pricing.pointsUsed,
          notes,
          card: {
            cardHolder,
            cardNumber,
            expiry,
            cvv,
          },
        }),
      });
      const data = await res.json();
      if (res.status === 409 && data.code === "VEHICLE_HAS_ACTIVE_BOOKING") {
        setDuplicateBookings(data.existingBookings ?? selectedVehicleActiveBookings);
        setDuplicateConfirmOpen(true);
        return;
      }
      if (!res.ok) {
        setErrorMsg(data.error || t.common.error);
        return;
      }
      setDuplicateConfirmOpen(false);
      setConfirmedBooking(data.booking);
      await refreshUser();
      // Refresh vehicles so activeBookings list stays fresh
      const vRes = await fetch("/api/vehicles", { cache: "no-store" });
      if (vRes.ok) {
        const vd = await vRes.json();
        setVehicles(vd.vehicles ?? []);
      }
    } catch {
      setErrorMsg(t.common.error);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmBooking(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");

    if (!user) {
      setErrorMsg(t.booking.loginRequired);
      return;
    }
    if (!selectedStartIso || (bookingType === "SELF_WASH" && !selectedBayId)) {
      setErrorMsg(t.booking.selectSlotError);
      return;
    }
    if (bookingType === "DETAILING" && !pricing.effectiveBodyType) {
      setErrorMsg(t.booking.bodyTypeRequiredError);
      return;
    }

    // If the chosen vehicle already has an active upcoming booking, ask "Are you sure?"
    if (selectedVehicleId && selectedVehicleActiveBookings.length > 0) {
      setDuplicateBookings(selectedVehicleActiveBookings);
      setDuplicateConfirmOpen(true);
      return;
    }

    await submitBookingRequest(false);
  }

  const bodyTypeOptions: { key: BodyType; label: string; multLabel: string }[] = [
    { key: "BINEK", label: t.booking.bodyTypes.BINEK, multLabel: "1.0x" },
    { key: "SUV", label: t.booking.bodyTypes.SUV, multLabel: "1.2x" },
    { key: "PICKUP", label: t.booking.bodyTypes.PICKUP, multLabel: "1.3x" },
    { key: "TICARI", label: t.booking.bodyTypes.TICARI, multLabel: "1.4x" },
  ];

  if (confirmedBooking) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <div className="alphy-card-navy rounded-2xl p-8 text-center space-y-6">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gold-gradient text-[#151515]">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <h1 className="font-display text-4xl uppercase tracking-wider text-[#F8F5F0]">
            {t.booking.successTitle}
          </h1>
          <p className="text-sm text-[#DAD7D3]/85">{t.booking.successSubtitle}</p>

          {/* Official Natural Cream Printable Receipt Card */}
          <div className="mx-auto max-w-md rounded-xl bg-[#F8F5F0] p-6 text-left text-[#151515] shadow-xl space-y-3">
            <div className="flex items-center justify-between border-b border-[#DAD7D3] pb-3">
              <span className="font-display text-xl uppercase tracking-wider">
                ALPHY CAR BEAUTY
              </span>
              <span className="flex items-center gap-1 rounded bg-[#141726] px-2 py-0.5 text-[10px] font-bold uppercase text-[#F3DE9E]">
                <Receipt className="h-3 w-3" />
                PAID
              </span>
            </div>
            <div className="text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-[#2B2A2A]/70">{t.booking.bookingCodeLabel}:</span>
                <span className="font-bold">{confirmedBooking.bookingCode}</span>
              </div>
              {confirmedBooking.branch && (
                <div className="flex justify-between">
                  <span className="text-[#2B2A2A]/70">{t.booking.receiptBranch}:</span>
                  <span className="font-semibold">
                    {localized(
                      confirmedBooking.branch as unknown as Record<string, unknown>,
                      "name",
                      locale
                    )}
                  </span>
                </div>
              )}
              {confirmedBooking.vehicleSegment && (
                <div className="flex justify-between">
                  <span className="text-[#2B2A2A]/70">{t.booking.receiptBodyType}:</span>
                  <span className="font-semibold">{confirmedBooking.vehicleSegment}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#2B2A2A]/70">{t.booking.receiptDate}:</span>
                <span className="font-semibold">
                  {formatDateTime(confirmedBooking.startTime, locale)}
                </span>
              </div>
              {confirmedBooking.payment && (
                <>
                  <div className="flex justify-between">
                    <span className="text-[#2B2A2A]/70">{t.booking.txIdLabel}:</span>
                    <span className="font-mono text-[11px]">
                      {confirmedBooking.payment.providerTxId}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#2B2A2A]/70">{t.booking.receiptPayment}:</span>
                    <span>
                      {confirmedBooking.payment.cardBrand} •••• {confirmedBooking.payment.cardLast4} (
                      {confirmedBooking.payment.provider})
                    </span>
                  </div>
                </>
              )}
              <div className="flex justify-between border-t border-[#DAD7D3] pt-2 text-base font-bold">
                <span>{t.booking.total}:</span>
                <span>{formatPrice(confirmedBooking.totalAmount, locale)}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link href="/profile" className="alphy-btn-gold rounded-lg px-6 py-3 text-xs">
              {t.booking.viewMyBookings}
            </Link>
            <button
              type="button"
              onClick={() => {
                setConfirmedBooking(null);
                setSelectedStartIso("");
                setSelectedBayId("");
              }}
              className="rounded-lg border border-[#E1DED9]/30 px-6 py-3 text-xs font-semibold uppercase tracking-wider hover:border-[#D4AF37]"
            >
              {t.booking.newBooking}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="font-display text-5xl uppercase tracking-wider text-[#F8F5F0]">
          {t.booking.title}
        </h1>
        <p className="mt-2 text-sm text-[#DAD7D3]/80">{t.booking.subtitle}</p>
      </div>

      {/* Mode Tabs: Self-Wash (2h) vs Detailing */}
      <div className="grid gap-4 sm:grid-cols-2 mb-8">
        <button
          type="button"
          onClick={() => setBookingType("SELF_WASH")}
          className={`flex items-start gap-4 rounded-xl p-5 text-left transition border ${
            bookingType === "SELF_WASH"
              ? "alphy-card-navy border-[#D4AF37] ring-1 ring-[#D4AF37]/50"
              : "alphy-card hover:border-[#D4AF37]/40"
          }`}
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-gold-gradient text-[#151515]">
            <Droplets className="h-6 w-6" />
          </div>
          <div>
            <h2 className="font-display text-2xl uppercase tracking-wider text-[#F8F5F0]">
              {t.booking.tabSelfWash}
            </h2>
            <p className="text-xs text-[#DAD7D3]/80 mt-0.5">{t.booking.tabSelfWashSub}</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setBookingType("DETAILING")}
          className={`flex items-start gap-4 rounded-xl p-5 text-left transition border ${
            bookingType === "DETAILING"
              ? "alphy-card-navy border-[#D4AF37] ring-1 ring-[#D4AF37]/50"
              : "alphy-card hover:border-[#D4AF37]/40"
          }`}
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-gold-gradient text-[#151515]">
            <Sparkles className="h-6 w-6" />
          </div>
          <div>
            <h2 className="font-display text-2xl uppercase tracking-wider text-[#F8F5F0]">
              {t.booking.tabDetailing}
            </h2>
            <p className="text-xs text-[#DAD7D3]/80 mt-0.5">{t.booking.tabDetailingSub}</p>
          </div>
        </button>
      </div>

      <form onSubmit={handleConfirmBooking} className="grid gap-8 lg:grid-cols-3">
        {/* Left 2 columns: Booking Steps */}
        <div className="lg:col-span-2 space-y-6">
          {/* Step 1: Branch & Date */}
          <div className="alphy-card rounded-xl p-6 space-y-4">
            <h3 className="font-display text-2xl uppercase tracking-wider text-[#F3DE9E] flex items-center gap-2">
              <Calendar className="h-5 w-5 text-[#D4AF37]" />
              {t.booking.stepBranch} & {t.booking.selectDate}
            </h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs uppercase text-[#E1DED9]/80">
                  {t.booking.selectBranch}
                </label>
                <select
                  value={branchId}
                  onChange={(e) => setBranchId(e.target.value)}
                  className="alphy-input"
                >
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {localized(b as unknown as Record<string, unknown>, "name", locale)} ({b.city})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs uppercase text-[#E1DED9]/80">
                  {t.booking.selectDate}
                </label>
                <input
                  type="date"
                  value={dateStr}
                  min={new Date().toISOString().slice(0, 10)}
                  onChange={(e) => setDateStr(e.target.value)}
                  className="alphy-input"
                />
              </div>
            </div>
          </div>

          {/* Step 2: Detailing Service Selection */}
          {bookingType === "DETAILING" && (
            <div className="alphy-card rounded-xl p-6 space-y-4">
              <h3 className="font-display text-2xl uppercase tracking-wider text-[#F3DE9E]">
                {t.booking.selectService}
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">
                {services.map((svc) => (
                  <button
                    key={svc.id}
                    type="button"
                    onClick={() => setServiceId(svc.id)}
                    className={`rounded-xl border p-4 text-left transition ${
                      serviceId === svc.id
                        ? "border-[#D4AF37] bg-[#141726]"
                        : "border-[#E1DED9]/15 bg-[#151515]/60 hover:border-[#D4AF37]/40"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-sm text-[#F8F5F0]">
                        {localized(svc as unknown as Record<string, unknown>, "name", locale)}
                      </span>
                      <span className="text-sm font-bold text-[#F3DE9E] shrink-0">
                        {formatPrice(svc.basePrice, locale)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-[#DAD7D3]/75 line-clamp-2">
                      {localized(svc as unknown as Record<string, unknown>, "desc", locale)}
                    </p>
                    <p className="mt-2 text-[11px] text-[#D4AF37]">
                      {Math.round(svc.durationMinutes / 60)} {t.common.hours}
                    </p>
                  </button>
                ))}
              </div>
              <p className="text-xs text-[#DAD7D3]/75">{t.booking.segmentMultiplierNote}</p>
            </div>
          )}

          {/* Step 3: Live Availability Matrix */}
          <div className="alphy-card rounded-xl p-6 space-y-4">
            <h3 className="font-display text-2xl uppercase tracking-wider text-[#F3DE9E]">
              {bookingType === "SELF_WASH" ? t.booking.selectBaySlot : t.booking.selectStartTime}
            </h3>

            {loadingAvail ? (
              <p className="py-6 text-sm text-[#DAD7D3]/70">{t.common.loading}</p>
            ) : bookingType === "SELF_WASH" ? (
              <div className="space-y-5">
                {bays.map((bay) => (
                  <div
                    key={bay.id}
                    className="rounded-xl border border-[#E1DED9]/15 bg-[#151515]/60 p-4"
                  >
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-widest text-[#D4AF37]">
                          {bay.code}
                        </span>
                        <h4 className="font-semibold text-sm text-[#F8F5F0]">
                          {localized(bay as unknown as Record<string, unknown>, "name", locale)}
                        </h4>
                      </div>
                      <span className="rounded bg-[#D4AF37]/15 px-2.5 py-1 text-xs font-bold text-[#F3DE9E]">
                        {formatPrice(bay.priceTwoHours, locale)} / {t.booking.twoHours}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
                      {bay.slots.map((slot) => {
                        const isSelected =
                          selectedBayId === bay.id && selectedStartIso === slot.startIso;
                        return (
                          <button
                            key={slot.startIso}
                            type="button"
                            disabled={!slot.available}
                            onClick={() => {
                              setSelectedBayId(bay.id);
                              setSelectedStartIso(slot.startIso);
                            }}
                            className={`rounded-lg border px-2 py-2 text-center text-xs font-semibold transition ${
                              !slot.available
                                ? "cursor-not-allowed border-red-900/40 bg-red-950/30 text-red-300/60 line-through"
                                : isSelected
                                ? "border-[#F3DE9E] bg-gold-gradient text-[#151515] shadow"
                                : "border-[#E1DED9]/20 bg-[#2B2A2A]/50 text-[#F8F5F0] hover:border-[#D4AF37]"
                            }`}
                          >
                            <div>{slot.label}</div>
                            <div className="text-[10px] opacity-80">
                              {!slot.available
                                ? t.booking.booked
                                : isSelected
                                ? t.booking.selected
                                : t.booking.available}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {detailingSlots.map((slot) => {
                  const isSelected = selectedStartIso === slot.startIso;
                  return (
                    <button
                      key={slot.startIso}
                      type="button"
                      disabled={!slot.available}
                      onClick={() => setSelectedStartIso(slot.startIso)}
                      className={`rounded-lg border px-3 py-2.5 text-center text-xs font-semibold transition ${
                        !slot.available
                          ? "cursor-not-allowed border-red-900/40 bg-red-950/30 text-red-300/60 line-through"
                          : isSelected
                          ? "border-[#F3DE9E] bg-gold-gradient text-[#151515]"
                          : "border-[#E1DED9]/20 bg-[#2B2A2A]/50 text-[#F8F5F0] hover:border-[#D4AF37]"
                      }`}
                    >
                      <div>{slot.label}</div>
                      <div className="text-[10px] opacity-80">
                        {slot.available ? t.booking.available : t.booking.booked}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Step 4: Vehicle & Mandatory Body Type (Detailing) / Optional Vehicle (Self-Wash) */}
          <div className="alphy-card rounded-xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-2xl uppercase tracking-wider text-[#F3DE9E] flex items-center gap-2">
                <Car className="h-5 w-5 text-[#D4AF37]" />
                {t.booking.stepVehicle}
              </h3>
              {bookingType === "SELF_WASH" ? (
                <span className="rounded-full border border-[#E1DED9]/25 bg-[#2B2A2A] px-3 py-0.5 text-[11px] font-semibold text-[#E1DED9]">
                  {t.booking.optionalBadge}
                </span>
              ) : (
                <span className="rounded-full border border-[#D4AF37]/50 bg-[#D4AF37]/15 px-3 py-0.5 text-[11px] font-bold text-[#F3DE9E]">
                  {t.booking.bodyTypeRequiredBadge}
                </span>
              )}
            </div>

            {bookingType === "SELF_WASH" && (
              <p className="text-xs text-[#DAD7D3]/80">{t.booking.vehicleOptionalSelfWash}</p>
            )}

            {/* Required Body Type Selector for DETAILING */}
            {bookingType === "DETAILING" && (
              <div className="rounded-xl border border-[#D4AF37]/35 bg-[#141726]/70 p-4 space-y-3">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#F3DE9E]">
                  {t.booking.bodyTypeRequiredTitle} *
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {bodyTypeOptions.map((opt) => {
                    const active = selectedBodyType === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setSelectedBodyType(opt.key)}
                        className={`rounded-lg border px-3 py-3 text-center transition ${
                          active
                            ? "border-[#F3DE9E] bg-gold-gradient text-[#151515] font-bold shadow"
                            : "border-[#E1DED9]/20 bg-[#151515]/70 text-[#F8F5F0] hover:border-[#D4AF37]"
                        }`}
                      >
                        <div className="text-xs font-bold">{opt.label}</div>
                        <div className="text-[10px] opacity-80 mt-0.5">{opt.multLabel}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Garage Vehicle Picker */}
            {!user ? (
              <div className="rounded-lg border border-[#D4AF37]/30 bg-[#141726] p-4 text-xs text-[#F3DE9E] flex flex-wrap items-center justify-between gap-3">
                <span>{t.booking.loginRequired}</span>
                <div className="flex items-center gap-2">
                  <Link
                    href="/auth/login"
                    className="rounded border border-[#D4AF37]/50 px-3 py-1.5 text-[11px] font-bold uppercase text-[#F3DE9E] hover:bg-[#D4AF37]/15"
                  >
                    {t.nav.login}
                  </Link>
                  <Link href="/auth/register" className="alphy-btn-gold rounded px-3 py-1.5 text-[11px]">
                    {t.nav.register}
                  </Link>
                </div>
              </div>
            ) : vehicles.length === 0 ? (
              <div className="rounded-lg border border-[#E1DED9]/15 bg-[#151515]/60 p-4 text-xs text-[#DAD7D3]">
                {t.booking.noVehiclesHint}{" "}
                <Link href="/profile" className="font-bold text-[#F3DE9E] underline">
                  {t.booking.addVehicleLink}
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  {/* Explicit Skip / No Vehicle Option */}
                  <button
                    type="button"
                    onClick={() => handleSelectVehicle(null)}
                    className={`flex items-center justify-center gap-2 rounded-xl border border-dashed p-3 text-xs font-semibold transition sm:col-span-2 ${
                      selectedVehicleId === ""
                        ? "border-[#D4AF37] bg-[#141726] text-[#F3DE9E]"
                        : "border-[#E1DED9]/25 bg-[#151515]/40 text-[#DAD7D3]/80 hover:border-[#D4AF37]/50"
                    }`}
                  >
                    {t.booking.skipVehicleOption}
                  </button>

                  {vehicles.map((v) => {
                    const hasActive = (v.activeBookings?.length ?? 0) > 0;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => handleSelectVehicle(v)}
                        className={`relative flex items-center gap-3 rounded-xl border p-3 text-left transition ${
                          selectedVehicleId === v.id
                            ? "border-[#D4AF37] bg-[#141726]"
                            : "border-[#E1DED9]/15 bg-[#151515]/50 hover:border-[#D4AF37]/40"
                        }`}
                      >
                        {v.photos[0] ? (
                          <img
                            src={v.photos[0]}
                            alt={v.model}
                            className="h-14 w-20 rounded-lg object-cover"
                          />
                        ) : (
                          <div className="flex h-14 w-20 items-center justify-center rounded-lg bg-[#2B2A2A]">
                            <Car className="h-6 w-6 text-[#D4AF37]" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-sm text-[#F8F5F0] truncate">
                            {v.brand} {v.model} ({v.year})
                          </p>
                          <p className="text-xs text-[#F3DE9E]">
                            {v.plate} • {normalizeBodyType(v.segment) ?? v.segment}
                          </p>
                          {hasActive && (
                            <span className="mt-1 inline-flex items-center gap-1 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                              <AlertTriangle className="h-3 w-3" />
                              {t.booking.activeBookingBadge} ({v.activeBookings?.length})
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Immediate Warning Banner if selected vehicle already has an active appointment */}
                {selectedVehicle && selectedVehicleActiveBookings.length > 0 && (
                  <div className="rounded-xl border border-amber-400/50 bg-amber-950/35 p-4 text-xs text-amber-100 space-y-2">
                    <p className="flex items-center gap-2 font-bold text-amber-300">
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                      {t.booking.duplicateVehicleBannerTitle}
                    </p>
                    <ul className="space-y-1 pl-6 list-disc text-amber-100/90">
                      {selectedVehicleActiveBookings.map((ab) => (
                        <li key={ab.id}>
                          <span className="font-mono font-bold">{ab.bookingCode}</span> —{" "}
                          {ab.branch
                            ? localized(ab.branch as unknown as Record<string, unknown>, "name", locale)
                            : ""}{" "}
                          • {formatDateTime(ab.startTime, locale)}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs uppercase text-[#E1DED9]/80">
                {t.booking.notesLabel}
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t.booking.notesPlaceholder}
                className="alphy-input text-sm"
              />
            </div>
          </div>
        </div>

        {/* Right Column: Order Summary, Coupon, Loyalty (10:1) & Payment */}
        <div className="space-y-6">
          <div className="alphy-card-navy rounded-2xl p-6 space-y-5 sticky top-24">
            <h3 className="font-display text-2xl uppercase tracking-wider text-[#F3DE9E]">
              {t.booking.summaryTitle}
            </h3>

            {/* Coupon */}
            <div className="space-y-1.5">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder={t.booking.couponPlaceholder}
                  className="alphy-input text-xs"
                />
                <button
                  type="button"
                  onClick={handleValidateCoupon}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#D4AF37]/50 px-3 text-xs font-bold uppercase text-[#F3DE9E] hover:bg-[#D4AF37]/15 shrink-0"
                >
                  <Tag className="h-3.5 w-3.5" />
                  {t.booking.applyCoupon}
                </button>
              </div>
              {couponMsg && (
                <p
                  className={`text-xs ${
                    appliedCoupon ? "text-emerald-300" : "text-red-300"
                  }`}
                >
                  {couponMsg}
                </p>
              )}
            </div>

            {/* Loyalty Points (10 Points = 1 TRY) */}
            {user && user.loyaltyPoints >= POINTS_PER_TRY && (
              <div className="rounded-lg border border-[#D4AF37]/25 bg-[#151515]/60 p-3 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1 font-semibold text-[#F3DE9E]">
                    <Award className="h-3.5 w-3.5" />
                    {t.booking.usePoints}
                  </span>
                  <span className="text-[#DAD7D3]">
                    {user.loyaltyPoints} pts ({formatPrice(Math.floor(user.loyaltyPoints / POINTS_PER_TRY), locale)})
                  </span>
                </div>
                <p className="text-[10px] text-[#DAD7D3]/70">{t.booking.pointsRatioNote}</p>
                <input
                  type="range"
                  min={0}
                  max={pricing.maxUsablePoints}
                  step={POINTS_PER_TRY}
                  value={pricing.pointsUsed}
                  onChange={(e) => setPointsToRedeem(Number(e.target.value))}
                  className="w-full accent-[#D4AF37]"
                />
                <div className="flex justify-between text-[11px] text-[#DAD7D3]/80">
                  <span>0</span>
                  <span className="font-bold text-[#F3DE9E]">
                    {pricing.pointsUsed} pts = -{formatPrice(pricing.pointsDiscount, locale)}
                  </span>
                  <span>{pricing.maxUsablePoints} pts</span>
                </div>
              </div>
            )}

            {/* Breakdown */}
            <div className="space-y-2 border-y border-[#E1DED9]/15 py-4 text-xs">
              <div className="flex justify-between text-[#E1DED9]/80">
                <span>{t.booking.subtotal}</span>
                <span>{formatPrice(pricing.rawBase, locale)}</span>
              </div>
              {bookingType === "DETAILING" && pricing.effectiveBodyType && (
                <div className="flex justify-between text-[#F3DE9E]">
                  <span>
                    {t.booking.segmentAdj} ({pricing.effectiveBodyType})
                  </span>
                  <span>×{pricing.mult.toFixed(2)}</span>
                </div>
              )}
              {pricing.couponDiscount > 0 && (
                <div className="flex justify-between text-emerald-300">
                  <span>
                    {t.booking.couponDiscount} ({appliedCoupon?.code})
                  </span>
                  <span>-{formatPrice(pricing.couponDiscount, locale)}</span>
                </div>
              )}
              {pricing.pointsDiscount > 0 && (
                <div className="flex justify-between text-emerald-300">
                  <span>
                    {t.booking.pointsDiscount} ({pricing.pointsUsed} pts)
                  </span>
                  <span>-{formatPrice(pricing.pointsDiscount, locale)}</span>
                </div>
              )}
              <div className="flex justify-between pt-2 text-lg font-bold text-[#F8F5F0]">
                <span>{t.booking.total}</span>
                <span className="text-[#F3DE9E]">{formatPrice(pricing.total, locale)}</span>
              </div>
            </div>

            {/* Payment Section */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="flex items-center gap-1.5 text-sm font-bold uppercase tracking-wider text-[#F8F5F0]">
                  <CreditCard className="h-4 w-4 text-[#D4AF37]" />
                  {t.booking.paymentTitle}
                </h4>
                <span className="inline-flex items-center gap-1 rounded bg-[#2B2A2A] px-2 py-0.5 text-[10px] font-semibold text-[#F3DE9E]">
                  <ShieldCheck className="h-3 w-3" />
                  {paymentInfo.activeProvider === "STRIPE"
                    ? t.booking.paymentModeStripe
                    : t.booking.paymentModeMock}
                </span>
              </div>

              <input
                type="text"
                required
                value={cardHolder}
                onChange={(e) => setCardHolder(e.target.value)}
                placeholder={t.booking.cardHolder}
                className="alphy-input text-xs"
              />
              <input
                type="text"
                required
                value={cardNumber}
                onChange={(e) => setCardNumber(e.target.value)}
                placeholder={t.booking.cardNumber}
                className="alphy-input font-mono text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={expiry}
                  onChange={(e) => setExpiry(e.target.value)}
                  placeholder={t.booking.expiry}
                  className="alphy-input font-mono text-xs"
                />
                <input
                  type="text"
                  required
                  value={cvv}
                  onChange={(e) => setCvv(e.target.value)}
                  placeholder={t.booking.cvv}
                  className="alphy-input font-mono text-xs"
                />
              </div>
              <p className="text-[11px] text-[#DAD7D3]/65 leading-snug">
                {t.booking.testCardsHint}
              </p>
            </div>

            {errorMsg && (
              <div className="rounded-lg border border-red-400/40 bg-red-950/50 px-3 py-2 text-xs text-red-200">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || !user || !selectedStartIso}
              className="alphy-btn-gold flex w-full items-center justify-center gap-2 rounded-lg py-3.5 text-xs"
            >
              <Lock className="h-4 w-4" />
              {submitting ? t.booking.processing : t.booking.payAndConfirm}
            </button>
          </div>
        </div>
      </form>

      {/* "Are You Sure?" Confirmation Modal for Duplicate Vehicle Booking */}
      {duplicateConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="alphy-card-navy w-full max-w-lg rounded-2xl border border-amber-400/50 p-6 shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-500/20 text-amber-300">
                  <AlertTriangle className="h-6 w-6" />
                </div>
                <h3 className="font-display text-2xl uppercase tracking-wider text-amber-200">
                  {t.booking.duplicateVehicleModalTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDuplicateConfirmOpen(false)}
                className="rounded p-1 text-[#DAD7D3] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="text-sm text-[#E1DED9]/90 leading-relaxed">
              {t.booking.duplicateVehicleModalBody}
            </p>

            {selectedVehicle && (
              <div className="rounded-lg bg-[#151515]/80 border border-[#D4AF37]/30 px-4 py-2.5 text-xs">
                <span className="font-bold text-[#F3DE9E]">
                  {selectedVehicle.brand} {selectedVehicle.model}
                </span>{" "}
                — <span className="font-mono">{selectedVehicle.plate}</span>
              </div>
            )}

            <div className="space-y-2 max-h-44 overflow-y-auto">
              {duplicateBookings.map((ab) => (
                <div
                  key={ab.id}
                  className="rounded-lg border border-amber-400/30 bg-amber-950/30 px-3.5 py-2.5 text-xs text-amber-100"
                >
                  <div className="flex items-center justify-between font-semibold">
                    <span className="font-mono text-amber-300">{ab.bookingCode}</span>
                    <span>{formatDateTime(ab.startTime, locale)}</span>
                  </div>
                  <p className="text-[11px] text-amber-100/80 mt-0.5">
                    {ab.branch
                      ? localized(ab.branch as unknown as Record<string, unknown>, "name", locale)
                      : ""}{" "}
                    {ab.service
                      ? `• ${localized(ab.service as unknown as Record<string, unknown>, "name", locale)}`
                      : ab.washBay
                      ? `• ${localized(ab.washBay as unknown as Record<string, unknown>, "name", locale)}`
                      : ""}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDuplicateConfirmOpen(false)}
                className="rounded-lg border border-[#E1DED9]/30 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#E1DED9] hover:border-white"
              >
                {t.booking.duplicateVehicleCancelBtn}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => submitBookingRequest(true)}
                className="alphy-btn-gold rounded-lg px-5 py-2.5 text-xs"
              >
                {submitting ? t.booking.processing : t.booking.duplicateVehicleConfirmBtn}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function BookingPage() {
  return (
    <Suspense fallback={<div className="py-24 text-center text-[#DAD7D3]">Loading...</div>}>
      <BookingContent />
    </Suspense>
  );
}
