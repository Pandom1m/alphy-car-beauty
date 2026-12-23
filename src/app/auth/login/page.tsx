"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogIn, Sparkles } from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { useAuth } from "@/components/AuthContext";
import { AlphyLogo } from "@/components/AlphyLogo";

export default function LoginPage() {
  const { t } = useLocale();
  const { setUser } = useAuth();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || t.common.error);
        return;
      }
      setUser(data.user);
      router.push(data.user.role === "ADMIN" ? "/admin" : "/profile");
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
            {t.auth.loginTitle}
          </h1>
          <p className="mt-1 text-sm text-[#DAD7D3]/80">{t.auth.loginSubtitle}</p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error && (
            <div className="rounded-lg border border-red-400/40 bg-red-950/50 px-3 py-2 text-xs text-red-200">
              {error}
            </div>
          )}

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
              placeholder="demo@alphycarbeauty.com"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[#E1DED9]/80">
              {t.auth.password}
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="alphy-input"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="alphy-btn-gold mt-2 flex w-full items-center justify-center gap-2 rounded-lg py-3 text-sm"
          >
            <LogIn className="h-4 w-4" />
            {loading ? t.common.loading : t.auth.submitLogin}
          </button>
        </form>

        {/* Quick-fill demo helpers */}
        <div className="mt-5 rounded-lg border border-[#D4AF37]/25 bg-[#151515]/70 p-3 text-xs text-[#DAD7D3]/80 space-y-2">
          <p className="flex items-center gap-1.5 font-semibold text-[#F3DE9E]">
            <Sparkles className="h-3.5 w-3.5" />
            {t.auth.demoHint}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setEmail("demo@alphycarbeauty.com");
                setPassword("Demo123!");
              }}
              className="flex-1 rounded border border-[#E1DED9]/20 py-1.5 text-[11px] font-semibold hover:border-[#D4AF37] hover:text-[#F3DE9E]"
            >
              {t.auth.fillDemoMember}
            </button>
            <button
              type="button"
              onClick={() => {
                setEmail("admin@alphycarbeauty.com");
                setPassword("Admin123!");
              }}
              className="flex-1 rounded border border-[#D4AF37]/30 py-1.5 text-[11px] font-semibold text-[#F3DE9E] hover:bg-[#D4AF37]/15"
            >
              {t.auth.fillAdmin}
            </button>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-[#DAD7D3]/75">
          {t.auth.noAccount}{" "}
          <Link href="/auth/register" className="font-semibold text-[#F3DE9E] hover:underline">
            {t.nav.register}
          </Link>
        </p>
      </div>
    </div>
  );
}
