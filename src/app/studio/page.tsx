"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  Upload,
  Download,
  Share2,
  Film,
  Layers,
  Wand2,
  CheckCircle2,
} from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { useAuth } from "@/components/AuthContext";
import { localized } from "@/i18n/helpers";
import {
  StudioTemplatePlayer,
  type StudioTemplateConfig,
} from "@/components/StudioTemplatePlayer";

const SAMPLE_BEFORE =
  "https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&q=80&w=1000";
const SAMPLE_MID =
  "https://images.unsplash.com/photo-1607860108855-64acf2078ed9?auto=format&fit=crop&q=80&w=1000";
const SAMPLE_AFTER =
  "https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&q=80&w=1000";

export default function AlphyStudioPage() {
  const { locale, t } = useLocale();
  const { user } = useAuth();
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [config, setConfig] = useState<StudioTemplateConfig>({
    templateId: "split-wipe",
    aspectRatio: "16:9",
    filter: "gold-luxury",
    headline: "BMW M340i xDrive",
    subheadline: "9H CERAMIC COATING • ANKARA HQ",
    badgeBefore: "BEFORE",
    badgeAfter: "AFTER",
    speed: 1,
  });

  const [beforeUrl, setBeforeUrl] = useState(SAMPLE_BEFORE);
  const [midUrl, setMidUrl] = useState(SAMPLE_MID);
  const [afterUrl, setAfterUrl] = useState(SAMPLE_AFTER);

  const [vehicles, setVehicles] = useState<{ id: string; brand: string; model: string }[]>([]);
  const [branches, setBranches] = useState<
    { id: string; nameTr: string; nameEn: string; nameDe: string }[]
  >([]);
  const [vehicleId, setVehicleId] = useState("");
  const [branchId, setBranchId] = useState("");
  const [postTitle, setPostTitle] = useState("Alphy Studio Dönüşüm Reel ✨");
  const [postCaption, setPostCaption] = useState(
    "Alphy Car Beauty hazır şablonu ile hazırlanan detailing öncesi/sonrası çalışmam!"
  );

  const [exporting, setExporting] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [sharedOk, setSharedOk] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    fetch("/api/branches")
      .then((r) => r.json())
      .then((d) => setBranches(d.branches ?? []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (user) {
      fetch("/api/vehicles")
        .then((r) => r.json())
        .then((d) => setVehicles(d.vehicles ?? []))
        .catch(() => {});
    }
  }, [user]);

  async function uploadStudioImage(
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (url: string) => void
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!user) {
      // Fallback to local object URL for preview if not logged in
      setter(URL.createObjectURL(file));
      return;
    }
    const fd = new FormData();
    fd.append("file", file);
    fd.append("folder", "studio");
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    if (res.ok) {
      const data = await res.json();
      setter(data.url);
    } else {
      setter(URL.createObjectURL(file));
    }
  }

  async function handleExportWebM() {
    const canvas = canvasRef.current;
    if (!canvas || typeof MediaRecorder === "undefined") {
      setErrorMsg("Browser does not support MediaRecorder WebM export.");
      return;
    }
    setErrorMsg("");
    setExporting(true);
    try {
      const stream = canvas.captureStream(30);
      const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
        ? "video/webm;codecs=vp9"
        : "video/webm";
      const recorder = new MediaRecorder(stream, { mimeType });
      const chunks: Blob[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: "video/webm" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `alphy-studio-${config.templateId}-${Date.now()}.webm`;
        a.click();
        URL.revokeObjectURL(url);
        setExporting(false);
      };
      recorder.start();
      setTimeout(() => {
        if (recorder.state === "recording") recorder.stop();
      }, 6000);
    } catch {
      setErrorMsg("Canvas recording failed (CORS image or unsupported codec). Upload local images to export.");
      setExporting(false);
    }
  }

  async function handleShareToFeed(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      setErrorMsg("Akışta paylaşmak için giriş yapmalısınız.");
      return;
    }
    setErrorMsg("");
    setSharing(true);
    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: config.templateId === "split-wipe" ? "BEFORE_AFTER" : "SHOWCASE",
          title: postTitle,
          content: postCaption,
          vehicleId: vehicleId || null,
          branchId: branchId || null,
          mediaType: "STUDIO_TEMPLATE",
          beforeImageUrl: beforeUrl,
          afterImageUrl: afterUrl,
          mediaUrl: midUrl,
          templateConfig: config,
        }),
      });
      if (!res.ok) {
        const d = await res.json();
        setErrorMsg(d.error || t.common.error);
        return;
      }
      setSharedOk(true);
      setTimeout(() => router.push("/forum"), 1200);
    } finally {
      setSharing(false);
    }
  }

  const templateCards: {
    id: StudioTemplateConfig["templateId"];
    name: string;
    desc: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      id: "split-wipe",
      name: t.studio.templates.splitWipe.name,
      desc: t.studio.templates.splitWipe.desc,
      icon: Layers,
    },
    {
      id: "cinematic-reel",
      name: t.studio.templates.cinematicReel.name,
      desc: t.studio.templates.cinematicReel.desc,
      icon: Film,
    },
    {
      id: "three-step",
      name: t.studio.templates.threeStep.name,
      desc: t.studio.templates.threeStep.desc,
      icon: Sparkles,
    },
    {
      id: "showroom-gloss",
      name: t.studio.templates.showroomGloss.name,
      desc: t.studio.templates.showroomGloss.desc,
      icon: Wand2,
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E1DED9]/15 pb-6">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/40 bg-[#141726] px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-[#F3DE9E]">
            <Sparkles className="h-3.5 w-3.5" />
            ALPHY STUDIO • CAPCUT-STYLE ENGINE
          </span>
          <h1 className="mt-3 font-display text-5xl uppercase tracking-wider text-[#F8F5F0]">
            {t.studio.title}
          </h1>
          <p className="mt-1 text-sm text-[#DAD7D3]/80 max-w-2xl">{t.studio.subtitle}</p>
        </div>
        <Link
          href="/forum"
          className="rounded-lg border border-[#D4AF37]/40 px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#F3DE9E] hover:bg-[#D4AF37]/15"
        >
          {t.nav.forum} →
        </Link>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left: Template & Controls */}
        <div className="lg:col-span-5 space-y-6">
          {/* 1. Template Picker */}
          <div className="alphy-card rounded-xl p-5 space-y-3">
            <h2 className="font-display text-2xl uppercase text-[#F3DE9E]">
              {t.studio.chooseTemplate}
            </h2>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {templateCards.map((tpl) => {
                const active = config.templateId === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setConfig((c) => ({ ...c, templateId: tpl.id }))}
                    className={`rounded-xl border p-3.5 text-left transition ${
                      active
                        ? "alphy-card-navy border-[#D4AF37] ring-1 ring-[#D4AF37]/60"
                        : "border-[#E1DED9]/15 bg-[#151515]/60 hover:border-[#D4AF37]/40"
                    }`}
                  >
                    <tpl.icon className="h-5 w-5 text-[#D4AF37] mb-1.5" />
                    <p className="text-xs font-bold uppercase text-[#F8F5F0]">{tpl.name}</p>
                    <p className="mt-1 text-[11px] text-[#DAD7D3]/70 leading-snug">{tpl.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Media Inputs */}
          <div className="alphy-card rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl uppercase text-[#F3DE9E]">
                {t.studio.mediaInputs}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setBeforeUrl(SAMPLE_BEFORE);
                  setMidUrl(SAMPLE_MID);
                  setAfterUrl(SAMPLE_AFTER);
                }}
                className="text-[11px] font-semibold text-[#F3DE9E] hover:underline"
              >
                {t.studio.useSamplePhotos}
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex cursor-pointer flex-col items-center gap-1.5 rounded-lg border border-dashed border-[#E1DED9]/30 bg-[#151515]/60 p-3 text-center hover:border-[#D4AF37]">
                <img src={beforeUrl} alt="Before" className="h-20 w-full rounded object-cover" />
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#E1DED9]">
                  <Upload className="h-3 w-3 text-[#D4AF37]" />
                  {t.studio.beforePhoto}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => uploadStudioImage(e, setBeforeUrl)}
                  className="hidden"
                />
              </label>

              <label className="flex cursor-pointer flex-col items-center gap-1.5 rounded-lg border border-dashed border-[#D4AF37]/50 bg-[#151515]/60 p-3 text-center hover:border-[#D4AF37]">
                <img src={afterUrl} alt="After" className="h-20 w-full rounded object-cover" />
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#F3DE9E]">
                  <Upload className="h-3 w-3 text-[#D4AF37]" />
                  {t.studio.afterPhoto}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => uploadStudioImage(e, setAfterUrl)}
                  className="hidden"
                />
              </label>
            </div>

            {config.templateId === "three-step" && (
              <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-dashed border-[#E1DED9]/25 bg-[#151515]/60 p-2.5 hover:border-[#D4AF37]">
                <img src={midUrl} alt="Mid" className="h-14 w-20 rounded object-cover" />
                <span className="inline-flex items-center gap-1.5 text-xs text-[#E1DED9]">
                  <Upload className="h-3.5 w-3.5 text-[#D4AF37]" />
                  {t.studio.midPhoto}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => uploadStudioImage(e, setMidUrl)}
                  className="hidden"
                />
              </label>
            )}
          </div>

          {/* 3. Customize Text & Style */}
          <div className="alphy-card rounded-xl p-5 space-y-3">
            <h2 className="font-display text-2xl uppercase text-[#F3DE9E]">
              {t.studio.customize}
            </h2>
            <div>
              <label className="mb-1 block text-xs text-[#E1DED9]/80">{t.studio.headline}</label>
              <input
                value={config.headline}
                onChange={(e) => setConfig((c) => ({ ...c, headline: e.target.value }))}
                className="alphy-input text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#E1DED9]/80">{t.studio.subheadline}</label>
              <input
                value={config.subheadline}
                onChange={(e) => setConfig((c) => ({ ...c, subheadline: e.target.value }))}
                className="alphy-input text-sm"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="mb-1 block text-[11px] text-[#E1DED9]/80">
                  {t.studio.aspectRatio}
                </label>
                <select
                  value={config.aspectRatio}
                  onChange={(e) =>
                    setConfig((c) => ({
                      ...c,
                      aspectRatio: e.target.value as StudioTemplateConfig["aspectRatio"],
                    }))
                  }
                  className="alphy-input text-xs"
                >
                  <option value="16:9">16:9 Wide</option>
                  <option value="1:1">1:1 Square</option>
                  <option value="9:16">9:16 Reels</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-[#E1DED9]/80">
                  {t.studio.colorGrade}
                </label>
                <select
                  value={config.filter}
                  onChange={(e) =>
                    setConfig((c) => ({
                      ...c,
                      filter: e.target.value as StudioTemplateConfig["filter"],
                    }))
                  }
                  className="alphy-input text-xs"
                >
                  <option value="gold-luxury">Gold Luxury</option>
                  <option value="navy-cool">Navy Cool</option>
                  <option value="high-contrast">Showroom Pop</option>
                  <option value="natural">Natural</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-[#E1DED9]/80">
                  {t.studio.speed}
                </label>
                <select
                  value={config.speed ?? 1}
                  onChange={(e) => setConfig((c) => ({ ...c, speed: Number(e.target.value) }))}
                  className="alphy-input text-xs"
                >
                  <option value={0.7}>0.7x Slow</option>
                  <option value={1}>1.0x Normal</option>
                  <option value={1.5}>1.5x Fast</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Live Canvas Preview + Export + Publish to Feed */}
        <div className="lg:col-span-7 space-y-6">
          <StudioTemplatePlayer
            beforeUrl={beforeUrl}
            afterUrl={afterUrl}
            midUrl={midUrl}
            config={config}
            canvasRefExternal={canvasRef}
          />

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={exporting}
              onClick={handleExportWebM}
              className="inline-flex items-center gap-2 rounded-lg border border-[#D4AF37]/50 bg-[#141726] px-5 py-3 text-xs font-bold uppercase tracking-wider text-[#F3DE9E] hover:bg-[#D4AF37]/15"
            >
              <Download className="h-4 w-4" />
              {exporting ? t.studio.exporting : t.studio.exportVideo}
            </button>
          </div>

          {/* Publish to Community Feed Form */}
          <form onSubmit={handleShareToFeed} className="alphy-card-navy rounded-2xl p-6 space-y-4">
            <h3 className="font-display text-2xl uppercase text-[#F3DE9E] flex items-center gap-2">
              <Share2 className="h-5 w-5 text-[#D4AF37]" />
              {t.studio.shareToForum}
            </h3>

            {errorMsg && (
              <p className="rounded border border-red-400/40 bg-red-950/50 px-3 py-2 text-xs text-red-200">
                {errorMsg}
              </p>
            )}
            {sharedOk && (
              <p className="flex items-center gap-2 rounded border border-emerald-400/40 bg-emerald-950/50 px-3 py-2 text-xs text-emerald-200">
                <CheckCircle2 className="h-4 w-4" />
                {t.studio.sharedSuccess}
              </p>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-[#E1DED9]/80">{t.studio.tagVehicle}</label>
                <select
                  value={vehicleId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setVehicleId(id);
                    const found = vehicles.find((v) => v.id === id);
                    if (found) {
                      setConfig((c) => ({
                        ...c,
                        headline: `${found.brand} ${found.model}`.toUpperCase(),
                      }));
                    }
                  }}
                  className="alphy-input text-xs"
                >
                  <option value="">—</option>
                  {vehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.brand} {v.model}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#E1DED9]/80">{t.studio.tagBranch}</label>
                <select
                  value={branchId}
                  onChange={(e) => setBranchId(e.target.value)}
                  className="alphy-input text-xs"
                >
                  <option value="">—</option>
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {localized(b as unknown as Record<string, unknown>, "name", locale)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs text-[#E1DED9]/80">{t.studio.postTitle}</label>
              <input
                required
                value={postTitle}
                onChange={(e) => setPostTitle(e.target.value)}
                className="alphy-input text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-[#E1DED9]/80">{t.studio.postCaption}</label>
              <textarea
                required
                rows={2}
                value={postCaption}
                onChange={(e) => setPostCaption(e.target.value)}
                className="alphy-input text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={sharing}
              className="alphy-btn-gold inline-flex items-center gap-2 rounded-lg px-6 py-3 text-xs"
            >
              <Share2 className="h-4 w-4" />
              {sharing ? t.studio.sharing : t.studio.shareToForum}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
