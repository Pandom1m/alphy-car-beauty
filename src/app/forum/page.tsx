"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Heart,
  MessageSquare,
  Sparkles,
  Plus,
  Search,
  Pin,
  Trash2,
  Edit3,
  Car,
  Upload,
  X,
  Send,
} from "lucide-react";
import { useLocale } from "@/i18n/LocaleContext";
import { formatDateTime, localized } from "@/i18n/helpers";
import { useAuth } from "@/components/AuthContext";
import { BeforeAfterSlider } from "@/components/BeforeAfterSlider";
import {
  StudioTemplatePlayer,
  type StudioTemplateConfig,
} from "@/components/StudioTemplatePlayer";

interface CommentItem {
  id: string;
  content: string;
  createdAt: string;
  user: { id: string; name: string; role: string };
}

interface PostItem {
  id: string;
  category: "BEFORE_AFTER" | "SHOWCASE" | "DETAILING_TIPS" | "SELF_WASH" | "QA";
  title: string;
  content: string;
  mediaType: "NONE" | "IMAGE" | "BEFORE_AFTER" | "STUDIO_TEMPLATE" | "VIDEO";
  mediaUrl?: string | null;
  beforeImageUrl?: string | null;
  afterImageUrl?: string | null;
  templateConfig?: StudioTemplateConfig | null;
  isPinned: boolean;
  createdAt: string;
  likeCount: number;
  likedByMe: boolean;
  user: { id: string; name: string; role: string };
  vehicle?: { id: string; brand: string; model: string; year: number; color: string } | null;
  branch?: { id: string; nameTr: string; nameEn: string; nameDe: string; slug: string } | null;
  comments: CommentItem[];
}

export default function ForumPage() {
  const { locale, t } = useLocale();
  const { user } = useAuth();

  const [posts, setPosts] = useState<PostItem[]>([]);
  const [category, setCategory] = useState("ALL");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  // Create / Edit Post Modal
  const [showForm, setShowForm] = useState(false);
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [pCategory, setPCategory] = useState<PostItem["category"]>("SHOWCASE");
  const [pTitle, setPTitle] = useState("");
  const [pContent, setPContent] = useState("");
  const [pMediaType, setPMediaType] = useState<PostItem["mediaType"]>("NONE");
  const [pMediaUrl, setPMediaUrl] = useState("");
  const [pBeforeUrl, setPBeforeUrl] = useState("");
  const [pAfterUrl, setPAfterUrl] = useState("");
  const [pVehicleId, setPVehicleId] = useState("");
  const [vehicles, setVehicles] = useState<{ id: string; brand: string; model: string }[]>([]);

  // Per-post comment drafts & editing
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editCommentText, setEditCommentText] = useState("");

  async function loadPosts(cat = category, q = query) {
    setLoading(true);
    const qs = new URLSearchParams();
    if (cat !== "ALL") qs.set("category", cat);
    if (q.trim()) qs.set("q", q.trim());
    const res = await fetch(`/api/posts?${qs.toString()}`, { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setPosts(data.posts ?? []);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadPosts();
  }, [category]);

  useEffect(() => {
    if (user) {
      fetch("/api/vehicles")
        .then((r) => r.json())
        .then((d) => setVehicles(d.vehicles ?? []))
        .catch(() => {});
    }
  }, [user]);

  async function uploadFile(
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (url: string) => void
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    fd.append("folder", "forum");
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    if (res.ok) {
      const data = await res.json();
      setter(data.url);
    }
  }

  function openNewPost() {
    setEditingPostId(null);
    setPCategory("SHOWCASE");
    setPTitle("");
    setPContent("");
    setPMediaType("NONE");
    setPMediaUrl("");
    setPBeforeUrl("");
    setPAfterUrl("");
    setPVehicleId("");
    setShowForm(true);
  }

  function openEditPost(post: PostItem) {
    setEditingPostId(post.id);
    setPCategory(post.category);
    setPTitle(post.title);
    setPContent(post.content);
    setPMediaType(post.mediaType);
    setShowForm(true);
  }

  async function handleSavePost(e: React.FormEvent) {
    e.preventDefault();
    const url = editingPostId ? `/api/posts/${editingPostId}` : "/api/posts";
    const method = editingPostId ? "PATCH" : "POST";
    const payload = editingPostId
      ? { category: pCategory, title: pTitle, content: pContent }
      : {
          category: pCategory,
          title: pTitle,
          content: pContent,
          mediaType: pMediaType,
          mediaUrl: pMediaUrl || null,
          beforeImageUrl: pBeforeUrl || null,
          afterImageUrl: pAfterUrl || null,
          vehicleId: pVehicleId || null,
        };

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      setShowForm(false);
      await loadPosts();
    }
  }

  async function handleDeletePost(id: string) {
    if (!confirm(t.common.confirmDelete)) return;
    const res = await fetch(`/api/posts/${id}`, { method: "DELETE" });
    if (res.ok) await loadPosts();
  }

  async function handleToggleLike(postId: string) {
    if (!user) return;
    const res = await fetch(`/api/posts/${postId}/like`, { method: "POST" });
    if (res.ok) {
      const data = await res.json();
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId ? { ...p, likedByMe: data.liked, likeCount: data.likeCount } : p
        )
      );
    }
  }

  async function handleAddComment(postId: string) {
    const text = (commentDrafts[postId] || "").trim();
    if (!text) return;
    const res = await fetch(`/api/posts/${postId}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: text }),
    });
    if (res.ok) {
      setCommentDrafts((d) => ({ ...d, [postId]: "" }));
      await loadPosts();
    }
  }

  async function handleUpdateComment(commentId: string) {
    const res = await fetch(`/api/comments/${commentId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: editCommentText }),
    });
    if (res.ok) {
      setEditingCommentId(null);
      await loadPosts();
    }
  }

  async function handleDeleteComment(commentId: string) {
    if (!confirm(t.common.confirmDelete)) return;
    const res = await fetch(`/api/comments/${commentId}`, { method: "DELETE" });
    if (res.ok) await loadPosts();
  }

  const categories: { key: string; label: string }[] = [
    { key: "ALL", label: t.forum.allCategories },
    { key: "BEFORE_AFTER", label: t.forum.categories.BEFORE_AFTER },
    { key: "SHOWCASE", label: t.forum.categories.SHOWCASE },
    { key: "DETAILING_TIPS", label: t.forum.categories.DETAILING_TIPS },
    { key: "SELF_WASH", label: t.forum.categories.SELF_WASH },
    { key: "QA", label: t.forum.categories.QA },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E1DED9]/15 pb-6">
        <div>
          <h1 className="font-display text-5xl uppercase tracking-wider text-[#F8F5F0]">
            {t.forum.title}
          </h1>
          <p className="mt-1 text-sm text-[#DAD7D3]/80">{t.forum.subtitle}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/studio"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/50 bg-[#141726] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-[#F3DE9E] hover:bg-[#D4AF37]/15"
          >
            <Sparkles className="h-4 w-4" />
            {t.forum.openStudio}
          </Link>
          {user ? (
            <button
              type="button"
              onClick={openNewPost}
              className="alphy-btn-gold inline-flex items-center gap-1.5 rounded-lg px-4 py-2.5 text-xs"
            >
              <Plus className="h-4 w-4" />
              {t.forum.newPost}
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/auth/login"
                className="rounded-lg border border-[#E1DED9]/30 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-[#F8F5F0] hover:border-[#D4AF37]"
              >
                {t.nav.login}
              </Link>
              <Link href="/auth/register" className="alphy-btn-gold rounded-lg px-4 py-2.5 text-xs">
                {t.nav.register}
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row gap-3 justify-between">
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => setCategory(c.key)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider transition ${
                category === c.key
                  ? "bg-gold-gradient text-[#151515]"
                  : "border border-[#E1DED9]/20 text-[#E1DED9] hover:border-[#D4AF37]"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadPosts(category, query);
          }}
          className="flex gap-2"
        >
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.forum.searchPlaceholder}
            className="alphy-input text-xs sm:w-56"
          />
          <button
            type="submit"
            className="rounded-lg border border-[#D4AF37]/40 px-3 text-[#F3DE9E] hover:bg-[#D4AF37]/15"
          >
            <Search className="h-4 w-4" />
          </button>
        </form>
      </div>

      {/* Create / Edit Post Form */}
      {showForm && (
        <form onSubmit={handleSavePost} className="alphy-card-navy rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl uppercase text-[#F3DE9E]">
              {editingPostId ? t.forum.editPostTitle : t.forum.createPostTitle}
            </h2>
            <button type="button" onClick={() => setShowForm(false)}>
              <X className="h-5 w-5 text-[#DAD7D3]" />
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs text-[#E1DED9]/80">{t.forum.categoryLabel}</label>
              <select
                value={pCategory}
                onChange={(e) => setPCategory(e.target.value as PostItem["category"])}
                className="alphy-input text-xs"
              >
                <option value="BEFORE_AFTER">{t.forum.categories.BEFORE_AFTER}</option>
                <option value="SHOWCASE">{t.forum.categories.SHOWCASE}</option>
                <option value="DETAILING_TIPS">{t.forum.categories.DETAILING_TIPS}</option>
                <option value="SELF_WASH">{t.forum.categories.SELF_WASH}</option>
                <option value="QA">{t.forum.categories.QA}</option>
              </select>
            </div>
            {!editingPostId && (
              <>
                <div>
                  <label className="mb-1 block text-xs text-[#E1DED9]/80">
                    {t.forum.mediaTypeLabel}
                  </label>
                  <select
                    value={pMediaType}
                    onChange={(e) => setPMediaType(e.target.value as PostItem["mediaType"])}
                    className="alphy-input text-xs"
                  >
                    <option value="NONE">{t.forum.mediaTextOnly}</option>
                    <option value="IMAGE">{t.forum.mediaImage}</option>
                    <option value="BEFORE_AFTER">{t.forum.mediaBeforeAfter}</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#E1DED9]/80">
                    {t.studio.tagVehicle}
                  </label>
                  <select
                    value={pVehicleId}
                    onChange={(e) => setPVehicleId(e.target.value)}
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
              </>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs text-[#E1DED9]/80">{t.forum.titleLabel}</label>
            <input
              required
              minLength={3}
              value={pTitle}
              onChange={(e) => setPTitle(e.target.value)}
              className="alphy-input text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-[#E1DED9]/80">{t.forum.contentLabel}</label>
            <textarea
              required
              minLength={3}
              rows={3}
              value={pContent}
              onChange={(e) => setPContent(e.target.value)}
              className="alphy-input text-sm"
            />
          </div>

          {!editingPostId && pMediaType === "IMAGE" && (
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-[#D4AF37]/50 px-4 py-2 text-xs text-[#F3DE9E]">
              <Upload className="h-4 w-4" />
              {pMediaUrl ? t.forum.photoUploaded : t.forum.choosePhoto}
              <input
                type="file"
                accept="image/*"
                onChange={(e) => uploadFile(e, setPMediaUrl)}
                className="hidden"
              />
            </label>
          )}

          {!editingPostId && pMediaType === "BEFORE_AFTER" && (
            <div className="flex flex-wrap gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-[#E1DED9]/30 px-4 py-2 text-xs">
                <Upload className="h-4 w-4 text-[#D4AF37]" />
                {pBeforeUrl ? t.forum.beforeUploaded : t.forum.beforePhotoLabel}
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => uploadFile(e, setPBeforeUrl)}
                  className="hidden"
                />
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-[#D4AF37]/50 px-4 py-2 text-xs text-[#F3DE9E]">
                <Upload className="h-4 w-4" />
                {pAfterUrl ? t.forum.afterUploaded : t.forum.afterPhotoLabel}
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => uploadFile(e, setPAfterUrl)}
                  className="hidden"
                />
              </label>
            </div>
          )}

          <div className="flex gap-3">
            <button type="submit" className="alphy-btn-gold rounded-lg px-6 py-2.5 text-xs">
              {t.forum.publish}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-[#E1DED9]/25 px-4 py-2.5 text-xs"
            >
              {t.profile.cancel}
            </button>
          </div>
        </form>
      )}

      {/* Feed List */}
      {loading ? (
        <p className="py-16 text-center text-[#DAD7D3]/70">{t.common.loading}</p>
      ) : posts.length === 0 ? (
        <div className="alphy-card rounded-xl p-12 text-center text-sm text-[#DAD7D3]/75">
          {t.forum.noPosts}
        </div>
      ) : (
        <div className="space-y-6">
          {posts.map((post) => {
            const canManage = user && (user.id === post.user.id || user.role === "ADMIN");
            return (
              <article key={post.id} className="alphy-card rounded-2xl p-6 space-y-4">
                {/* Post Meta */}
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {post.isPinned && (
                        <span className="inline-flex items-center gap-1 rounded bg-gold-gradient px-2 py-0.5 text-[10px] font-bold uppercase text-[#151515]">
                          <Pin className="h-3 w-3" />
                          {t.forum.pinned}
                        </span>
                      )}
                      <span className="rounded bg-[#141726] border border-[#D4AF37]/30 px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#F3DE9E]">
                        {t.forum.categories[post.category]}
                      </span>
                      {post.vehicle && (
                        <span className="inline-flex items-center gap-1 rounded bg-[#2B2A2A] px-2.5 py-0.5 text-[11px] text-[#E1DED9]">
                          <Car className="h-3 w-3 text-[#D4AF37]" />
                          {post.vehicle.brand} {post.vehicle.model} ({post.vehicle.year})
                        </span>
                      )}
                      {post.branch && (
                        <Link
                          href={`/branches/${post.branch.slug}`}
                          className="text-[11px] text-[#F3DE9E] hover:underline"
                        >
                          @ {localized(post.branch as unknown as Record<string, unknown>, "name", locale)}
                        </Link>
                      )}
                    </div>
                    <h2 className="font-display text-3xl uppercase tracking-wider text-[#F8F5F0]">
                      {post.title}
                    </h2>
                    <p className="text-xs text-[#DAD7D3]/65">
                      {post.user.name} • {formatDateTime(post.createdAt, locale)}
                    </p>
                  </div>

                  {canManage && (
                    <div className="flex gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditPost(post)}
                        className="rounded-lg border border-[#E1DED9]/20 p-1.5 text-[#DAD7D3] hover:border-[#D4AF37] hover:text-[#F3DE9E]"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePost(post.id)}
                        className="rounded-lg border border-[#E1DED9]/20 p-1.5 text-[#DAD7D3] hover:border-red-400 hover:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Content */}
                <p className="text-sm text-[#E1DED9]/90 leading-relaxed whitespace-pre-line">
                  {post.content}
                </p>

                {/* Rich Media Rendering */}
                {post.mediaType === "BEFORE_AFTER" &&
                  post.beforeImageUrl &&
                  post.afterImageUrl && (
                    <BeforeAfterSlider
                      beforeUrl={post.beforeImageUrl}
                      afterUrl={post.afterImageUrl}
                      hint={t.forum.dragSliderHint}
                    />
                  )}

                {post.mediaType === "STUDIO_TEMPLATE" &&
                  post.beforeImageUrl &&
                  post.afterImageUrl &&
                  post.templateConfig && (
                    <StudioTemplatePlayer
                      beforeUrl={post.beforeImageUrl}
                      afterUrl={post.afterImageUrl}
                      midUrl={post.mediaUrl || undefined}
                      config={post.templateConfig}
                    />
                  )}

                {post.mediaType === "IMAGE" && post.mediaUrl && (
                  <img
                    src={post.mediaUrl}
                    alt={post.title}
                    className="max-h-[460px] w-full rounded-xl object-cover border border-[#E1DED9]/15"
                  />
                )}

                {/* Actions Bar */}
                <div className="flex items-center gap-4 border-t border-[#E1DED9]/10 pt-3 text-xs">
                  <button
                    type="button"
                    onClick={() => handleToggleLike(post.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold transition ${
                      post.likedByMe
                        ? "bg-[#D4AF37]/20 text-[#F3DE9E]"
                        : "bg-[#2B2A2A]/70 text-[#DAD7D3] hover:text-[#F3DE9E]"
                    }`}
                  >
                    <Heart
                      className={`h-4 w-4 ${
                        post.likedByMe ? "fill-[#D4AF37] text-[#D4AF37]" : ""
                      }`}
                    />
                    {post.likeCount} {t.forum.likes}
                  </button>
                  <span className="inline-flex items-center gap-1.5 text-[#DAD7D3]/80">
                    <MessageSquare className="h-4 w-4 text-[#D4AF37]" />
                    {post.comments.length} {t.forum.comments}
                  </span>
                </div>

                {/* Comments Section (Full CRUD) */}
                <div className="space-y-2.5 border-t border-[#E1DED9]/10 pt-3">
                  {post.comments.map((c) => {
                    const canManageComment =
                      user && (user.id === c.user.id || user.role === "ADMIN");
                    return (
                      <div
                        key={c.id}
                        className="rounded-lg bg-[#151515]/70 border border-[#E1DED9]/10 px-3.5 py-2.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#F3DE9E]">
                            {c.user.name}
                            <span className="ml-2 font-normal text-[10px] text-[#DAD7D3]/60">
                              {formatDateTime(c.createdAt, locale)}
                            </span>
                          </span>
                          {canManageComment && (
                            <div className="flex gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingCommentId(c.id);
                                  setEditCommentText(c.content);
                                }}
                                className="text-[#DAD7D3]/70 hover:text-[#F3DE9E]"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteComment(c.id)}
                                className="text-[#DAD7D3]/70 hover:text-red-400"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                        {editingCommentId === c.id ? (
                          <div className="mt-2 flex gap-2">
                            <input
                              value={editCommentText}
                              onChange={(e) => setEditCommentText(e.target.value)}
                              className="alphy-input text-xs py-1"
                            />
                            <button
                              type="button"
                              onClick={() => handleUpdateComment(c.id)}
                              className="alphy-btn-gold rounded px-3 text-[11px]"
                            >
                              {t.profile.save}
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingCommentId(null)}
                              className="rounded border border-[#E1DED9]/20 px-2 text-[11px]"
                            >
                              {t.profile.cancel}
                            </button>
                          </div>
                        ) : (
                          <p className="mt-1 text-[#E1DED9]/85">{c.content}</p>
                        )}
                      </div>
                    );
                  })}

                  {user && (
                    <div className="flex gap-2 pt-1">
                      <input
                        value={commentDrafts[post.id] || ""}
                        onChange={(e) =>
                          setCommentDrafts((d) => ({ ...d, [post.id]: e.target.value }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleAddComment(post.id);
                          }
                        }}
                        placeholder={t.forum.writeComment}
                        className="alphy-input text-xs py-2"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddComment(post.id)}
                        className="alphy-btn-gold inline-flex items-center gap-1 rounded-lg px-4 text-xs shrink-0"
                      >
                        <Send className="h-3.5 w-3.5" />
                        {t.forum.postComment}
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
