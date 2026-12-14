"use client";

import React from "react";

export function AlphyLogo({
  variant = "gold",
  className = "h-10 w-auto",
}: {
  variant?: "gold" | "light" | "dark";
  className?: string;
}) {
  const gradId = `alphy-gold-${variant}`;
  const fill =
    variant === "gold"
      ? `url(#${gradId})`
      : variant === "dark"
      ? "#151515"
      : "#F8F5F0";

  return (
    <svg
      viewBox="0 0 340 105"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Alphy Car Beauty"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="340" y2="105" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#B8862D" />
          <stop offset="38%" stopColor="#F5E2A6" />
          <stop offset="70%" stopColor="#D4AF37" />
          <stop offset="100%" stopColor="#9C7221" />
        </linearGradient>
      </defs>
      {/* CAR BEAUTY italic condensed tag */}
      <text
        x="8"
        y="64"
        fill={fill}
        fontStyle="italic"
        fontWeight="700"
        fontSize="19"
        letterSpacing="1.5"
        style={{ fontFamily: "var(--font-league-gothic), 'AlphyBahnschrift', sans-serif" }}
      >
        CAR BEAUTY
      </text>
      {/* Signature swoosh & stylized Alphy A */}
      <path
        d="M12 70 L108 70 L282 68"
        stroke={fill}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M15 70 L66 94 C88 76 116 44 139 11 L142 97"
        stroke={fill}
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Calligraphic lphy */}
      <text
        x="151"
        y="76"
        fill={fill}
        fontStyle="italic"
        fontWeight="400"
        fontSize="52"
        style={{ fontFamily: "'Brush Script MT', 'Segoe Script', Georgia, serif" }}
      >
        lphy
      </text>
      {/* Signature 4-point star */}
      <path
        d="M294 18 L299 42 L322 47 L299 53 L294 78 L288 53 L266 47 L288 42 Z"
        fill={fill}
      />
    </svg>
  );
}
