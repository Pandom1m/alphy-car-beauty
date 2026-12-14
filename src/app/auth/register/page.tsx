"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserPlus, Award, Eye, EyeOff } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { useAuth } from "@/components/AuthContext";
import { AlphyLogo } from "@/components/AlphyLogo";

export default function RegisterPage() {
  const { locale, t } = useLocale();
  const { setUser } = useAuth();
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (password.length < 6) {
      setError("Şifre en az 6 karakter olmalıdır.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Girilen şifreler eşleşmiyor.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, password, preferredLocale: locale }),
      });
      const data = await res.json();
      if (!res.ok) {
        const detailMsg = data.details
          ? Object.values(data.details).flat().join(" • ")
          : "";
        setError(detailMsg || data.error || t.common.error);
        return;
      }
      setUser(data.user);
      router.push("/profile");
      router.refresh();
    } catch {
      setError(t.common.error);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-14">
      <div className="alphy-card-navy w-full rounded-2xl p-8 shadow-2xl">
        <div className="flex flex-col items-center text-center">
          <AlphyLogo variant="gold" className="h-11 w-auto" />
          <h1 className="mt-4 font-display text-3xl uppercase tracking-wider text-[#F8F5F0]">
            {t.auth.registerTitle}
          </h1>
          <p className="mt-1 text-sm text-[#DAD7D3]/80">{t.auth.registerSubtitle}</p>
          <span className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/15 px-3 py-1 text-[11px] font-semibold text-[#F3DE9E]">
            <Award className="h-3.5 w-3.5 text-[#D4AF37]" />
            +100 Hoş Geldin Puanı (10 ₺ değerinde)
          </span>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error && (
            <div className="rounded-lg border border-red-400/40 bg-red-950/50 px-3 py-2 text-xs text-red-200">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#E1DED9]/80">
              {t.auth.name}
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="alphy-input"
              placeholder="Ad Soyad"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#E1DED9]/80">
              {t.auth.email}
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="alphy-input"
              placeholder="ornek@email.com"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#E1DED9]/80">
              {t.auth.phone}
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="alphy-input"
              placeholder="+90 5xx xxx xx xx"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#E1DED9]/80">
              {t.auth.password}
            </label>
            <div className="relative">
              <input
                type={showPass ? "text" : "password"}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="alphy-input pr-10"
                placeholder="En az 6 karakter"
              />
              <button
                type="button"
                onClick={() => setShowPass((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#DAD7D3]/70 hover:text-[#F3DE9E]"
                aria-label="Toggle password visibility"
              >
                {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#E1DED9]/80">
              {t.auth.password} (Tekrar)
            </label>
            <input
              type={showPass ? "text" : "password"}
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="alphy-input"
              placeholder="Şifrenizi tekrar girin"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="alphy-btn-gold mt-2 flex w-full items-center justify-center gap-2 rounded-lg py-3 text-sm"
          >
            <UserPlus className="h-4 w-4" />
            {loading ? t.common.loading : t.auth.submitRegister}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[#DAD7D3]/75">
          {t.auth.haveAccount}{" "}
          <Link href="/auth/login" className="font-semibold text-[#F3DE9E] hover:underline">
            {t.nav.login}
          </Link>
        </p>
      </div>
    </div>
  );
}
