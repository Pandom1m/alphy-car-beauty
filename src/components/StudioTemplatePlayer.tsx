"use client";

import React, { useEffect, useRef, useState } from "react";
import { Play, Pause, Sparkles } from "lucide-react";

export interface StudioTemplateConfig {
  templateId: "split-wipe" | "cinematic-reel" | "three-step" | "showroom-gloss";
  aspectRatio: "16:9" | "1:1" | "9:16";
  filter: "gold-luxury" | "natural" | "navy-cool" | "high-contrast";
  headline: string;
  subheadline: string;
  badgeBefore?: string;
  badgeAfter?: string;
  speed?: number;
}

function getCanvasSize(ratio: StudioTemplateConfig["aspectRatio"]) {
  if (ratio === "9:16") return { w: 540, h: 960 };
  if (ratio === "1:1") return { w: 720, h: 720 };
  return { w: 960, h: 540 };
}

function getFilterString(grade: StudioTemplateConfig["filter"], isBefore = false) {
  if (isBefore) return "grayscale(45%) brightness(0.78) contrast(0.95)";
  switch (grade) {
    case "gold-luxury":
      return "contrast(1.12) saturate(1.18) sepia(0.14) brightness(1.04)";
    case "navy-cool":
      return "contrast(1.14) saturate(1.1) hue-rotate(-8deg) brightness(1.02)";
    case "high-contrast":
      return "contrast(1.24) saturate(1.22) brightness(1.03)";
    default:
      return "none";
  }
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  w: number,
  h: number,
  zoom = 1,
  panX = 0
) {
  const imgRatio = img.width / img.height;
  const canvasRatio = w / h;
  let drawW = w;
  let drawH = h;
  if (imgRatio > canvasRatio) {
    drawH = h * zoom;
    drawW = drawH * imgRatio;
  } else {
    drawW = w * zoom;
    drawH = drawW / imgRatio;
  }
  const x = (w - drawW) / 2 + panX;
  const y = (h - drawH) / 2;
  ctx.drawImage(img, x, y, drawW, drawH);
}

export function StudioTemplatePlayer({
  beforeUrl,
  afterUrl,
  midUrl,
  config,
  canvasRefExternal,
  autoPlay = true,
  className = "",
}: {
  beforeUrl: string;
  afterUrl: string;
  midUrl?: string;
  config: StudioTemplateConfig;
  canvasRefExternal?: React.RefObject<HTMLCanvasElement | null>;
  autoPlay?: boolean;
  className?: string;
}) {
  const localRef = useRef<HTMLCanvasElement | null>(null);
  const canvasRef = canvasRefExternal ?? localRef;
  const [playing, setPlaying] = useState(autoPlay);
  const imagesRef = useRef<{
    before: HTMLImageElement | null;
    mid: HTMLImageElement | null;
    after: HTMLImageElement | null;
  }>({ before: null, mid: null, after: null });

  // Load images with crossOrigin anonymous for safe canvas drawing & recording
  useEffect(() => {
    let active = true;
    const loadImg = (src?: string): Promise<HTMLImageElement | null> =>
      new Promise((resolve) => {
        if (!src) return resolve(null);
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = src;
      });

    Promise.all([loadImg(beforeUrl), loadImg(midUrl), loadImg(afterUrl)]).then(
      ([b, m, a]) => {
        if (!active) return;
        imagesRef.current = { before: b, mid: m, after: a };
      }
    );

    return () => {
      active = false;
    };
  }, [beforeUrl, midUrl, afterUrl]);

  useEffect(() => {
    let rafId = 0;
    const startTs = performance.now();
    const { w, h } = getCanvasSize(config.aspectRatio);

    const renderFrame = (now: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const speed = config.speed ?? 1;
      const elapsedSec = ((now - startTs) / 1000) * speed;
      const loopDuration = 6; // 6-second smooth loop
      const t = (elapsedSec % loopDuration) / loopDuration; // 0..1

      ctx.save();
      ctx.fillStyle = "#151515";
      ctx.fillRect(0, 0, w, h);

      const { before, mid, after } = imagesRef.current;

      if (config.templateId === "split-wipe") {
        // Oscillating smooth gilded laser wipe
        const wipe = 0.5 + 0.45 * Math.sin(t * Math.PI * 2 - Math.PI / 2);
        const splitX = w * wipe;

        if (after) {
          ctx.save();
          ctx.filter = getFilterString(config.filter, false);
          drawCover(ctx, after, w, h, 1.04 + 0.03 * Math.sin(t * Math.PI * 2));
          ctx.restore();
        }

        if (before) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, 0, splitX, h);
          ctx.clip();
          ctx.filter = getFilterString(config.filter, true);
          drawCover(ctx, before, w, h, 1.04 + 0.03 * Math.sin(t * Math.PI * 2));
          ctx.restore();
        }

        // Gilded gold beam
        const grad = ctx.createLinearGradient(splitX - 6, 0, splitX + 6, 0);
        grad.addColorStop(0, "rgba(212,175,55,0)");
        grad.addColorStop(0.5, "#F5E2A6");
        grad.addColorStop(1, "rgba(212,175,55,0)");
        ctx.fillStyle = grad;
        ctx.fillRect(splitX - 6, 0, 12, h);
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(splitX - 1, 0, 2, h);

        // Badges
        ctx.fillStyle = "rgba(21,21,21,0.78)";
        ctx.fillRect(24, 24, 112, 34);
        ctx.fillStyle = "#E1DED9";
        ctx.font = "bold 15px sans-serif";
        ctx.fillText(config.badgeBefore || "BEFORE", 42, 47);

        ctx.fillStyle = "#D4AF37";
        ctx.fillRect(w - 136, 24, 112, 34);
        ctx.fillStyle = "#151515";
        ctx.fillText(config.badgeAfter || "AFTER", w - 108, 47);
      } else if (config.templateId === "cinematic-reel") {
        // Speed-ramp Ken Burns cut with white flash transition
        const isSecondHalf = t >= 0.45;
        const activeImg = isSecondHalf ? after || before : before || after;
        const localT = isSecondHalf ? (t - 0.45) / 0.55 : t / 0.45;
        const zoom = 1.02 + localT * 0.16;
        const pan = (localT - 0.5) * 28;

        if (activeImg) {
          ctx.save();
          ctx.filter = getFilterString(config.filter, !isSecondHalf);
          drawCover(ctx, activeImg, w, h, zoom, pan);
          ctx.restore();
        }

        // Cinematic letterbox bars
        ctx.fillStyle = "#141726";
        const barH = Math.round(h * 0.08);
        ctx.fillRect(0, 0, w, barH);
        ctx.fillRect(0, h - barH, w, barH);

        // Flash pulse right at the cut
        const distFromCut = Math.abs(t - 0.45);
        if (distFromCut < 0.06) {
          const alpha = (1 - distFromCut / 0.06) * 0.85;
          ctx.fillStyle = `rgba(245, 226, 166, ${alpha})`;
          ctx.fillRect(0, 0, w, h);
        }

        ctx.fillStyle = "#F3DE9E";
        ctx.font = "bold 16px sans-serif";
        ctx.fillText(isSecondHalf ? "✦ AFTER DETAILING" : "RAW CONDITION", 28, barH - 12);
      } else if (config.templateId === "three-step") {
        // 3-Stage Detailing Story: Dirty -> Foam/Polish -> Mirror Gloss
        const stage = t < 0.33 ? 0 : t < 0.66 ? 1 : 2;
        const img =
          stage === 0 ? before || after : stage === 1 ? mid || before || after : after || before;
        const stageT = (t % 0.333) / 0.333;
        if (img) {
          ctx.save();
          ctx.filter =
            stage === 0
              ? getFilterString(config.filter, true)
              : stage === 1
              ? "contrast(1.05) brightness(1.08) saturate(0.95)"
              : getFilterString(config.filter, false);
          drawCover(ctx, img, w, h, 1.03 + stageT * 0.08);
          ctx.restore();
        }

        // 3 progress pills at top (Instagram/CapCut Story feel)
        const pillW = (w - 64) / 3;
        for (let i = 0; i < 3; i++) {
          ctx.fillStyle = "rgba(255,255,255,0.25)";
          ctx.fillRect(24 + i * (pillW + 8), 20, pillW, 5);
          if (i < stage) {
            ctx.fillStyle = "#D4AF37";
            ctx.fillRect(24 + i * (pillW + 8), 20, pillW, 5);
          } else if (i === stage) {
            ctx.fillStyle = "#F5E2A6";
            ctx.fillRect(24 + i * (pillW + 8), 20, pillW * stageT, 5);
          }
        }

        const stageLabels = ["01 • BEFORE", "02 • FOAM & POLISH", "03 • MIRROR GLOSS"];
        ctx.fillStyle = "rgba(20, 23, 38, 0.85)";
        ctx.fillRect(24, 38, 220, 34);
        ctx.fillStyle = "#F3DE9E";
        ctx.font = "bold 15px sans-serif";
        ctx.fillText(stageLabels[stage], 38, 60);
      } else {
        // Showroom Gold Spotlight
        const img = after || before;
        if (img) {
          ctx.save();
          ctx.filter = getFilterString(config.filter, false);
          drawCover(ctx, img, w, h, 1.05 + 0.04 * Math.sin(t * Math.PI * 2));
          ctx.restore();
        }

        // Diagonal golden specular sweep
        const sweepX = -w * 0.4 + t * (w * 1.8);
        const sweepGrad = ctx.createLinearGradient(sweepX - 100, 0, sweepX + 100, h);
        sweepGrad.addColorStop(0, "rgba(245, 226, 166, 0)");
        sweepGrad.addColorStop(0.5, "rgba(245, 226, 166, 0.28)");
        sweepGrad.addColorStop(1, "rgba(245, 226, 166, 0)");
        ctx.fillStyle = sweepGrad;
        ctx.fillRect(0, 0, w, h);

        // Luxury frame
        ctx.strokeStyle = "#D4AF37";
        ctx.lineWidth = 4;
        ctx.strokeRect(18, 18, w - 36, h - 36);
      }

      // Bottom brand overlay gradient & typography
      const bottomGrad = ctx.createLinearGradient(0, h * 0.65, 0, h);
      bottomGrad.addColorStop(0, "rgba(21,21,21,0)");
      bottomGrad.addColorStop(1, "rgba(20,23,38,0.92)");
      ctx.fillStyle = bottomGrad;
      ctx.fillRect(0, h * 0.65, w, h * 0.35);

      ctx.fillStyle = "#F8F5F0";
      ctx.font = `bold ${w < 600 ? 28 : 34}px sans-serif`;
      ctx.fillText(config.headline || "ALPHY CAR BEAUTY", 28, h - 54);

      ctx.fillStyle = "#F3DE9E";
      ctx.font = `600 ${w < 600 ? 15 : 17}px sans-serif`;
      ctx.fillText(config.subheadline || "ELEGANCE IN EVERY DETAIL", 28, h - 26);

      // Alphy watermark right corner
      ctx.textAlign = "right";
      ctx.fillStyle = "rgba(243, 222, 158, 0.9)";
      ctx.font = "italic bold 16px sans-serif";
      ctx.fillText("ALPHY CAR BEAUTY ✦", w - 28, h - 26);
      ctx.textAlign = "left";

      ctx.restore();

      if (playing) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [config, playing, canvasRef]);

  return (
    <div className={`relative overflow-hidden rounded-xl border border-[#D4AF37]/35 bg-[#151515] ${className}`}>
      <canvas
        ref={canvasRef}
        className="mx-auto block max-h-[520px] w-full object-contain"
      />
      <div className="absolute right-3 top-3 flex items-center gap-2">
        <span className="flex items-center gap-1 rounded-full bg-[#141726]/85 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#F3DE9E] border border-[#D4AF37]/30">
          <Sparkles className="h-3 w-3" />
          Alphy Studio
        </span>
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          className="flex h-8 w-8 items-center justify-center rounded-full bg-[#151515]/80 text-[#F8F5F0] border border-[#E1DED9]/25 hover:border-[#D4AF37]"
          aria-label="Play or pause preview"
        >
          {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}
