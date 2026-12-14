"use client";

import React, { useState } from "react";
import { MoveHorizontal } from "lucide-react";

export function BeforeAfterSlider({
  beforeUrl,
  afterUrl,
  beforeLabel = "BEFORE",
  afterLabel = "AFTER",
  hint,
  className = "aspect-[16/10]",
}: {
  beforeUrl: string;
  afterUrl: string;
  beforeLabel?: string;
  afterLabel?: string;
  hint?: string;
  className?: string;
}) {
  const [percent, setPercent] = useState(50);

  return (
    <div className={`relative w-full overflow-hidden rounded-xl border border-[#D4AF37]/30 bg-[#151515] select-none ${className}`}>
      {/* After image (full background) */}
      <img
        src={afterUrl}
        alt={afterLabel}
        className="h-full w-full object-cover"
        draggable={false}
      />

      {/* Before image (clipped left side) */}
      <div
        className="absolute inset-0 overflow-hidden"
        style={{ clipPath: `inset(0 ${100 - percent}% 0 0)` }}
      >
        <img
          src={beforeUrl}
          alt={beforeLabel}
          className="h-full w-full object-cover filter brightness-75 saturate-50 contrast-95"
          draggable={false}
        />
      </div>

      {/* Labels */}
      <span className="absolute left-3 top-3 rounded bg-[#151515]/80 px-2.5 py-1 text-[11px] font-bold uppercase tracking-widest text-[#E1DED9] backdrop-blur">
        {beforeLabel}
      </span>
      <span className="absolute right-3 top-3 rounded bg-gold-gradient px-2.5 py-1 text-[11px] font-bold uppercase tracking-widest text-[#151515]">
        {afterLabel}
      </span>

      {/* Divider line + gold handle */}
      <div
        className="pointer-events-none absolute inset-y-0 w-0.5 bg-[#F3DE9E] shadow-[0_0_12px_rgba(212,175,55,0.9)]"
        style={{ left: `${percent}%` }}
      >
        <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-gold-gradient text-[#151515] shadow-lg">
          <MoveHorizontal className="h-5 w-5" />
        </div>
      </div>

      {hint && (
        <span className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-[#151515]/75 px-3 py-1 text-[11px] text-[#E1DED9]/90 backdrop-blur">
          {hint}
        </span>
      )}

      {/* Accessible range control overlay */}
      <input
        type="range"
        min={5}
        max={95}
        value={percent}
        onChange={(e) => setPercent(Number(e.target.value))}
        aria-label="Before and after comparison slider"
        className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
      />
    </div>
  );
}
