"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, X, User, Shield, LogOut, Sparkles, Award } from "lucide-react";
import { AlphyLogo } from "./AlphyLogo";
import { useLocale } from "@/i18n/LocaleContext";
import { useAuth } from "./AuthContext";
import type { Locale } from "@/i18n/types";

export function Navbar() {
  const { locale, setLocale, t } = useLocale();
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { href: "/", label: t.nav.home },
    { href: "/branches", label: t.nav.branches },
    { href: "/booking", label: t.nav.booking },
    { href: "/studio", label: t.nav.studio, icon: Sparkles },
    { href: "/forum", label: t.nav.forum },
  ];

  const locales: { code: Locale; label: string }[] = [
    { code: "tr", label: "TR" },
    { code: "en", label: "EN" },
    { code: "de", label: "DE" },
  ];

  async function handleLogout() {
    await logout();
    router.push("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-50 border-b border-[#E1DED9]/15 bg-[#151515]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2 shrink-0" aria-label="Alphy Car Beauty Home">
          <AlphyLogo variant="gold" className="h-10 w-auto sm:h-11" />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-6 text-sm uppercase tracking-widest">
          {navItems.map((item) => {
            const active =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-1.5 transition ${
                  active
                    ? "text-[#F3DE9E] font-semibold"
                    : "text-[#E1DED9]/80 hover:text-[#F3DE9E]"
                }`}
              >
                {item.icon && <item.icon className="h-3.5 w-3.5 text-[#D4AF37]" />}
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="hidden lg:flex items-center gap-3">
          {/* Language Switcher TR | EN | DE */}
          <div
            className="flex items-center rounded-md border border-[#E1DED9]/20 bg-[#2B2A2A]/70 p-0.5 text-xs"
            role="group"
            aria-label="Language Selector"
          >
            {locales.map((l) => (
              <button
                key={l.code}
                type="button"
                onClick={() => setLocale(l.code)}
                className={`rounded px-2 py-1 font-semibold transition ${
                  locale === l.code
                    ? "bg-gold-gradient text-[#151515]"
                    : "text-[#E1DED9]/70 hover:text-white"
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>

          {user ? (
            <div className="flex items-center gap-2">
              <Link
                href="/profile"
                className="flex items-center gap-2 rounded-md border border-[#D4AF37]/30 bg-[#141726] px-3 py-1.5 text-xs text-[#F8F5F0] hover:border-[#D4AF37] transition"
              >
                <User className="h-3.5 w-3.5 text-[#D4AF37]" />
                <span className="max-w-[110px] truncate font-medium">{user.name}</span>
                <span className="flex items-center gap-0.5 rounded bg-[#D4AF37]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#F3DE9E]">
                  <Award className="h-3 w-3" />
                  {user.loyaltyPoints}
                </span>
              </Link>
              {user.role === "ADMIN" && (
                <Link
                  href="/admin"
                  className="flex items-center gap-1 rounded-md border border-[#D4AF37]/40 bg-[#2B2A2A] px-2.5 py-1.5 text-xs font-semibold text-[#F3DE9E] hover:bg-[#D4AF37]/20 transition"
                >
                  <Shield className="h-3.5 w-3.5" />
                  {t.nav.admin}
                </Link>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-md border border-[#E1DED9]/20 p-1.5 text-[#E1DED9]/70 hover:border-red-400/50 hover:text-red-300 transition"
                title={t.nav.logout}
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/auth/login"
                className="rounded-md border border-[#E1DED9]/25 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-[#F8F5F0] hover:border-[#D4AF37] hover:text-[#F3DE9E] transition"
              >
                {t.nav.login}
              </Link>
              <Link
                href="/auth/register"
                className="alphy-btn-gold rounded-md px-3.5 py-1.5 text-xs"
              >
                {t.nav.register}
              </Link>
            </div>
          )}
        </div>

        {/* Mobile menu trigger */}
        <div className="flex items-center gap-2 lg:hidden">
          <div className="flex items-center rounded border border-[#E1DED9]/20 bg-[#2B2A2A] p-0.5 text-[11px]">
            {locales.map((l) => (
              <button
                key={l.code}
                type="button"
                onClick={() => setLocale(l.code)}
                className={`rounded px-1.5 py-0.5 font-semibold ${
                  locale === l.code ? "bg-gold-gradient text-[#151515]" : "text-[#E1DED9]/70"
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="rounded-md border border-[#E1DED9]/20 p-2 text-[#F8F5F0]"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="border-t border-[#E1DED9]/15 bg-[#141726] px-4 py-4 lg:hidden space-y-3">
          <div className="flex flex-col gap-2">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded px-3 py-2 text-sm uppercase tracking-wider text-[#F8F5F0] hover:bg-[#2B2A2A]"
              >
                {item.label}
              </Link>
            ))}
          </div>
          <div className="border-t border-[#E1DED9]/15 pt-3 flex flex-wrap gap-2">
            {user ? (
              <>
                <Link
                  href="/profile"
                  onClick={() => setMobileOpen(false)}
                  className="rounded border border-[#D4AF37]/40 px-3 py-2 text-xs font-semibold text-[#F3DE9E]"
                >
                  {t.nav.profile} ({user.loyaltyPoints})
                </Link>
                {user.role === "ADMIN" && (
                  <Link
                    href="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="rounded bg-[#2B2A2A] px-3 py-2 text-xs font-semibold text-[#F3DE9E]"
                  >
                    {t.nav.admin}
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    handleLogout();
                  }}
                  className="rounded border border-red-400/40 px-3 py-2 text-xs text-red-300"
                >
                  {t.nav.logout}
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/auth/login"
                  onClick={() => setMobileOpen(false)}
                  className="rounded border border-[#E1DED9]/30 px-4 py-2 text-xs uppercase text-[#F8F5F0]"
                >
                  {t.nav.login}
                </Link>
                <Link
                  href="/auth/register"
                  onClick={() => setMobileOpen(false)}
                  className="alphy-btn-gold rounded px-4 py-2 text-xs"
                >
                  {t.nav.register}
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
