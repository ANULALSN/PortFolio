"use client";

import {
  ArrowDown,
  ArrowUp,
  Award,
  ExternalLink,
  FileText,
  Plus,
  Search,
  Star,
  Trash2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import {
  createAchievementDraftAction,
  discardAchievementDraftAction,
  publishAchievementAction,
  reorderAchievementsDraftAction,
  saveAchievementDraftAction,
} from "@/app/admin/(studio)/achievements/actions";
import { MediaAssetPicker } from "@/components/admin/MediaAssetPicker";
import { PublishControlBar } from "@/components/admin/PublishControlBar";
import {
  GlassSurface,
  PrimaryButton,
  SecondaryButton,
} from "@/components/primitives";
import type {
  AchievementAccentTone,
  AchievementDraftPayload,
  AchievementEditorItem,
} from "@/lib/studio/achievements-validation";
import type { MediaAssetItem } from "@/lib/studio/media";

type AchievementFilter = "all" | "published" | "drafts" | "featured";

interface AchievementsEditorClientProps {
  initialAchievements: AchievementEditorItem[];
  documentAssets: MediaAssetItem[];
}

const INPUT_CLASS =
  "w-full rounded-[12px] border border-[var(--color-divider)] bg-white/65 px-3.5 py-2.5 font-sans text-[14px] text-[var(--color-ink)] placeholder:text-[var(--color-graphite)]/60 transition-colors focus:border-[var(--color-ink)] focus:outline-none disabled:opacity-60";

const LABEL_CLASS =
  "block font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--color-graphite)]";

const CATEGORY_SUGGESTIONS = [
  "Award",
  "Certificate",
  "Academic Mentor",
  "Trainer",
];

function createEmptyDraft(nextOrder: number): AchievementDraftPayload {
  return {
    title: "",
    issuingOrganization: "",
    category: "Certificate",
    achievementDate: String(new Date().getFullYear()),
    description: "",
    certificateMediaId: null,
    verificationUrl: "",
    displayOrder: nextOrder,
    isFeatured: false,
    accentTone: "none",
  };
}

export function AchievementsEditorClient({
  initialAchievements,
  documentAssets,
}: AchievementsEditorClientProps) {
  const router = useRouter();
  const [achievements, setAchievements] =
    useState<AchievementEditorItem[]>(initialAchievements);
  const [selectedId, setSelectedId] = useState<string | "new">(
    initialAchievements[0]?.id ?? "new"
  );

  const initialForm =
    initialAchievements[0]?.data ??
    createEmptyDraft(initialAchievements.length + 1);

  const [savedBaseline, setSavedBaseline] =
    useState<AchievementDraftPayload>(initialForm);
  const [form, setForm] = useState<AchievementDraftPayload>(initialForm);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<AchievementFilter>("all");
  const [showPdfPicker, setShowPdfPicker] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  const isCreating = selectedId === "new";
  const selectedAchievement = isCreating
    ? null
    : (achievements.find((a) => a.id === selectedId) ?? null);

  const isDirty = useMemo(
    () => JSON.stringify(form) !== JSON.stringify(savedBaseline),
    [form, savedBaseline]
  );

  const documentsById = useMemo(
    () => new Map(documentAssets.map((a) => [a.id, a])),
    [documentAssets]
  );

  const selectedCertificate = form.certificateMediaId
    ? documentsById.get(form.certificateMediaId)
    : undefined;

  const filteredAchievements = useMemo(() => {
    const q = search.trim().toLowerCase();
    return achievements.filter((item) => {
      if (filter === "published" && !item.isPublished) return false;
      if (filter === "drafts" && !item.hasDraft && item.isPublished) {
        return false;
      }
      if (filter === "featured" && !item.data.isFeatured) return false;
      if (!q) return true;
      return (
        item.data.title.toLowerCase().includes(q) ||
        item.data.issuingOrganization.toLowerCase().includes(q) ||
        item.data.category.toLowerCase().includes(q) ||
        item.data.description.toLowerCase().includes(q)
      );
    });
  }, [achievements, search, filter]);

  const canReorder = search.trim() === "" && filter === "all";

  const selectAchievement = (item: AchievementEditorItem) => {
    setSelectedId(item.id);
    setSavedBaseline(item.data);
    setForm(item.data);
    setConfirmDiscard(false);
    setFeedback(null);
  };

  const startNewAchievement = () => {
    const nextOrder =
      achievements.reduce((max, a) => Math.max(max, a.data.displayOrder), 0) +
      1;
    const empty = createEmptyDraft(nextOrder);
    setSelectedId("new");
    setSavedBaseline(empty);
    setForm(empty);
    setConfirmDiscard(false);
    setFeedback(null);
  };

  const handlePreviewCertificate = async () => {
    if (!form.certificateMediaId) return;
    setPreviewLoading(true);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/admin/media/${form.certificateMediaId}/preview`,
        { cache: "no-store" }
      );
      const body = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !body.url) {
        setFeedback({
          type: "error",
          text: body.error ?? "Failed to open certificate preview.",
        });
        return;
      }
      window.open(body.url, "_blank", "noopener,noreferrer");
    } catch {
      setFeedback({
        type: "error",
        text: "Failed to request signed certificate preview URL.",
      });
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setConfirmDiscard(false);

    startTransition(async () => {
      if (isCreating) {
        const res = await createAchievementDraftAction(form);
        if (!res.ok || !res.achievementId) {
          setFeedback({
            type: "error",
            text: res.error ?? "Failed to create achievement draft.",
          });
          return;
        }
        const createdItem: AchievementEditorItem = {
          id: res.achievementId,
          isPublished: false,
          hasDraft: true,
          updatedAt: res.updatedAt ?? new Date().toISOString(),
          data: { ...form },
        };
        const nextList = [...achievements, createdItem].sort(
          (a, b) => a.data.displayOrder - b.data.displayOrder
        );
        setAchievements(nextList);
        setSelectedId(createdItem.id);
        setSavedBaseline(createdItem.data);
        setForm(createdItem.data);
        setFeedback({
          type: "success",
          text: "New achievement draft created privately. Live portfolio remains unchanged.",
        });
        router.refresh();
        return;
      }

      if (!selectedAchievement) return;

      const res = await saveAchievementDraftAction({
        id: selectedAchievement.id,
        data: form,
      });
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: res.error ?? "Failed to save achievement draft.",
        });
        return;
      }

      const nextList = achievements
        .map((a) =>
          a.id === selectedAchievement.id
            ? {
                ...a,
                hasDraft: true,
                updatedAt: res.updatedAt ?? new Date().toISOString(),
                data: { ...form },
              }
            : a
        )
        .sort((a, b) => a.data.displayOrder - b.data.displayOrder);

      setAchievements(nextList);
      setSavedBaseline(form);
      setFeedback({
        type: "success",
        text: "Achievement draft saved privately. Published content remains untouched.",
      });
      router.refresh();
    });
  };

  const handleDiscard = () => {
    if (!selectedAchievement) return;
    setFeedback(null);

    startTransition(async () => {
      const res = await discardAchievementDraftAction(selectedAchievement.id);
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: res.error ?? "Failed to discard draft.",
        });
        setConfirmDiscard(false);
        return;
      }

      setConfirmDiscard(false);
      if (!selectedAchievement.isPublished) {
        const remaining = achievements.filter(
          (a) => a.id !== selectedAchievement.id
        );
        setAchievements(remaining);
        if (remaining[0]) {
          selectAchievement(remaining[0]);
        } else {
          startNewAchievement();
        }
        setFeedback({
          type: "success",
          text: "Unpublished achievement draft deleted.",
        });
      } else {
        if (res.revertedData) {
          const reverted = res.revertedData;
          setAchievements((prev) =>
            prev
              .map((a) =>
                a.id === selectedAchievement.id
                  ? { ...a, hasDraft: false, data: reverted }
                  : a
              )
              .sort((a, b) => a.data.displayOrder - b.data.displayOrder)
          );
          setSavedBaseline(reverted);
          setForm(reverted);
        }
        setFeedback({
          type: "success",
          text: "Pending draft discarded. Reverted to published achievement values.",
        });
        router.refresh();
      }
    });
  };

  const handleMove = (index: number, direction: -1 | 1) => {
    if (!canReorder) return;
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= achievements.length) return;

    const previousAchievements = achievements;
    const previousBaseline = savedBaseline;
    const previousOrder = form.displayOrder;

    const reordered = [...achievements];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);

    const updated = reordered.map((item, idx) => ({
      ...item,
      hasDraft: true,
      data: { ...item.data, displayOrder: idx + 1 },
    }));

    setAchievements(updated);
    if (selectedAchievement) {
      const activeUpdated = updated.find(
        (a) => a.id === selectedAchievement.id
      );
      if (activeUpdated) {
        setSavedBaseline(activeUpdated.data);
        setForm((prev) => ({
          ...prev,
          displayOrder: activeUpdated.data.displayOrder,
        }));
      }
    }

    startTransition(async () => {
      const res = await reorderAchievementsDraftAction(updated.map((a) => a.id));
      if (!res.ok) {
        setAchievements(previousAchievements);
        setSavedBaseline(previousBaseline);
        setForm((prev) => ({ ...prev, displayOrder: previousOrder }));
        setFeedback({
          type: "error",
          text: res.error ?? "Failed to save achievement order.",
        });
        return;
      }
      setFeedback({
        type: "success",
        text: "Achievement order saved to drafts.",
      });
      router.refresh();
    });
  };

  const handlePublish = () => {
    if (!selectedAchievement || isDirty) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await publishAchievementAction({
        id: selectedAchievement.id,
        expectedUpdatedAt: selectedAchievement.updatedAt,
      });
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: res.error ?? "Failed to publish achievement.",
        });
        return;
      }
      setAchievements((prev) =>
        prev.map((a) =>
          a.id === selectedAchievement.id
            ? { ...a, isPublished: true, hasDraft: false }
            : a
        )
      );
      setFeedback({
        type: "success",
        text: res.warning
          ? `Achievement published. Note: ${res.warning}`
          : "Achievement draft published to the live database.",
      });
      router.refresh();
    });
  };

  return (
    <div className="space-y-4">
      {feedback ? (
        <div
          role="status"
          className={`rounded-[16px] border px-4 py-3 font-sans text-[14px] ${
            feedback.type === "error"
              ? "border-[var(--color-vermilion)]/40 bg-[var(--color-vermilion)]/10 text-[var(--color-vermilion)]"
              : "border-[var(--color-sage)]/50 bg-[var(--color-sage)]/15 text-[var(--color-ink)]"
          }`}
        >
          {feedback.text}
        </div>
      ) : null}

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[340px_1fr]">
        {/* Left Pane: Achievement List */}
        <GlassSurface
          variant="frosted"
          radius="lg"
          surfaceClassName="!p-4 space-y-3.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--color-graphite)]">
                Chapter 04 · {achievements.length} total
              </p>
              <h2 className="font-serif text-[22px] leading-tight text-[var(--color-ink)]">
                Achievements
              </h2>
            </div>
            <button
              type="button"
              onClick={startNewAchievement}
              disabled={isPending}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--color-ink)] px-3.5 py-1.5 font-sans text-[13px] font-medium text-white transition-colors hover:bg-[var(--color-vermilion)] disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={2} />
              <span>New</span>
            </button>
          </div>

          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--color-graphite)]"
              strokeWidth={1.75}
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, org, category..."
              className="w-full rounded-[12px] border border-[var(--color-divider)] bg-white/65 py-2 pl-8 pr-3 font-sans text-[13px] text-[var(--color-ink)] placeholder:text-[var(--color-graphite)]/60 focus:border-[var(--color-ink)] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "all", label: "All" },
                { id: "published", label: "Published" },
                { id: "drafts", label: "Drafts" },
                { id: "featured", label: "Featured" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`cursor-pointer rounded-full px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.06em] transition-colors ${
                  filter === tab.id
                    ? "bg-[var(--color-ink)] text-white"
                    : "border border-[var(--color-divider)] bg-white/45 text-[var(--color-graphite)] hover:bg-white/80 hover:text-[var(--color-ink)]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {!canReorder && achievements.length > 1 ? (
            <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--color-graphite)]">
              Clear search & filter to reorder achievements.
            </p>
          ) : null}

          {achievements.length === 0 ? (
            <div className="space-y-2 rounded-[16px] border border-dashed border-[var(--color-divider)] bg-white/35 p-5 text-center">
              <Award
                className="mx-auto h-6 w-6 text-[var(--color-graphite)]"
                strokeWidth={1.5}
              />
              <p className="font-sans text-[13px] text-[var(--color-graphite)]">
                No achievements in the database yet. Create your first
                achievement draft on the right.
              </p>
            </div>
          ) : filteredAchievements.length === 0 ? (
            <div className="rounded-[16px] border border-dashed border-[var(--color-divider)] bg-white/35 p-5 text-center">
              <p className="font-sans text-[13px] text-[var(--color-graphite)]">
                No achievements match your current search or filter.
              </p>
            </div>
          ) : (
            <ul className="space-y-2">
              {filteredAchievements.map((item, idx) => {
                const isSelected = selectedId === item.id;
                const hasPdf = Boolean(item.data.certificateMediaId);

                return (
                  <li
                    key={item.id}
                    className={`rounded-[16px] border transition-colors ${
                      isSelected
                        ? "border-[var(--color-ink)] bg-white/85"
                        : "border-[var(--color-divider)] bg-white/50 hover:bg-white/75"
                    }`}
                  >
                    <div className="flex items-start gap-2.5 p-2.5">
                      <button
                        type="button"
                        onClick={() => selectAchievement(item)}
                        className="flex min-w-0 flex-1 cursor-pointer items-start gap-2.5 text-left"
                      >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-[var(--color-divider)] bg-[var(--color-canvas)]/70">
                          {hasPdf ? (
                            <FileText
                              className="h-4 w-4 text-[var(--color-vermilion)]"
                              strokeWidth={1.65}
                            />
                          ) : (
                            <Award
                              className="h-4 w-4 text-[var(--color-graphite)]"
                              strokeWidth={1.65}
                            />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate font-sans text-[13px] font-medium text-[var(--color-ink)]">
                              {item.data.title}
                            </span>
                            {item.data.isFeatured ? (
                              <Star
                                className="h-3 w-3 shrink-0 fill-[var(--color-vermilion)] text-[var(--color-vermilion)]"
                                strokeWidth={1.75}
                              />
                            ) : null}
                          </div>
                          <p className="truncate font-sans text-[12px] text-[var(--color-graphite)]">
                            {item.data.issuingOrganization}
                          </p>
                          <p className="truncate font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--color-graphite)]">
                            #{item.data.displayOrder} · {item.data.category}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-1">
                            {item.isPublished ? (
                              <span className="rounded-full bg-[var(--color-sage)]/25 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.06em] text-[var(--color-ink)]">
                                Published
                              </span>
                            ) : (
                              <span className="rounded-full border border-[var(--color-divider)] bg-white/70 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.06em] text-[var(--color-graphite)]">
                                Draft only
                              </span>
                            )}
                            {item.hasDraft && item.isPublished ? (
                              <span className="rounded-full bg-[var(--color-vermilion)]/15 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.06em] text-[var(--color-vermilion)]">
                                Draft changes
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </button>

                      {canReorder && achievements.length > 1 ? (
                        <div className="flex flex-col gap-1">
                          <button
                            type="button"
                            onClick={() => handleMove(idx, -1)}
                            disabled={idx === 0 || isPending}
                            aria-label={`Move ${item.data.title} up`}
                            className="cursor-pointer rounded-[6px] border border-[var(--color-divider)] bg-white/70 p-1 text-[var(--color-graphite)] hover:text-[var(--color-ink)] disabled:cursor-not-allowed disabled:opacity-35"
                          >
                            <ArrowUp className="h-3 w-3" strokeWidth={1.75} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMove(idx, 1)}
                            disabled={
                              idx === achievements.length - 1 || isPending
                            }
                            aria-label={`Move ${item.data.title} down`}
                            className="cursor-pointer rounded-[6px] border border-[var(--color-divider)] bg-white/70 p-1 text-[var(--color-graphite)] hover:text-[var(--color-ink)] disabled:cursor-not-allowed disabled:opacity-35"
                          >
                            <ArrowDown className="h-3 w-3" strokeWidth={1.75} />
                          </button>
                        </div>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </GlassSurface>

        {/* Right Pane: Achievement Editor */}
        <GlassSurface
          variant="frosted"
          radius="lg"
          surfaceClassName="!p-6 sm:!p-7"
        >
          <form onSubmit={handleSave} className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-divider)] pb-4">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--color-graphite)]">
                  {isCreating
                    ? "New Unpublished Achievement Draft"
                    : selectedAchievement?.isPublished
                      ? "Editing Published Achievement (Draft Isolation)"
                      : "Editing Unpublished Achievement Draft"}
                </p>
                <h2 className="font-serif text-[26px] leading-tight text-[var(--color-ink)]">
                  {form.title.trim() ||
                    (isCreating ? "Untitled Achievement" : "Achievement")}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {isDirty ? (
                  <span className="rounded-full bg-[var(--color-vermilion)]/15 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--color-vermilion)]">
                    Unsaved changes
                  </span>
                ) : selectedAchievement?.hasDraft ? (
                  <span className="rounded-full bg-[var(--color-sage)]/25 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--color-ink)]">
                    Draft saved
                  </span>
                ) : null}
              </div>
            </div>

            {selectedAchievement ? (
              <PublishControlBar
                isPublished={selectedAchievement.isPublished}
                hasDraft={selectedAchievement.hasDraft}
                isDirty={isDirty}
                isPending={isPending}
                onPublish={handlePublish}
              />
            ) : null}

            {/* Title & Issuing Organization */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="ach-title" className={LABEL_CLASS}>
                  Achievement Title *
                </label>
                <input
                  id="ach-title"
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, title: e.target.value }))
                  }
                  placeholder="e.g. Best Paper Award"
                  className={INPUT_CLASS}
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="ach-org" className={LABEL_CLASS}>
                  Issuing Organization *
                </label>
                <input
                  id="ach-org"
                  type="text"
                  required
                  value={form.issuingOrganization}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      issuingOrganization: e.target.value,
                    }))
                  }
                  placeholder="e.g. ICCIET - 2025"
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            {/* Category, Date/Year, Display Order */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label htmlFor="ach-category" className={LABEL_CLASS}>
                  Category *
                </label>
                <input
                  id="ach-category"
                  type="text"
                  required
                  value={form.category}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, category: e.target.value }))
                  }
                  placeholder="Certificate"
                  className={INPUT_CLASS}
                />
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {CATEGORY_SUGGESTIONS.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({ ...prev, category: cat }))
                      }
                      className="cursor-pointer rounded-full border border-[var(--color-divider)] bg-white/50 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.06em] text-[var(--color-graphite)] hover:bg-white hover:text-[var(--color-ink)]"
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="ach-date" className={LABEL_CLASS}>
                  Date or Year
                </label>
                <input
                  id="ach-date"
                  type="text"
                  value={form.achievementDate}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      achievementDate: e.target.value,
                    }))
                  }
                  placeholder="e.g. 2025 or 2022 - 2024"
                  className={INPUT_CLASS}
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="ach-order" className={LABEL_CLASS}>
                  Display Order *
                </label>
                <input
                  id="ach-order"
                  type="number"
                  min={1}
                  max={9999}
                  required
                  value={form.displayOrder}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      displayOrder: Number(e.target.value) || 1,
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <label htmlFor="ach-desc" className={LABEL_CLASS}>
                Description (shown on Featured card)
              </label>
              <textarea
                id="ach-desc"
                rows={3}
                maxLength={1500}
                value={form.description}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, description: e.target.value }))
                }
                placeholder="Context, recognition details, or milestone summary..."
                className={INPUT_CLASS}
              />
            </div>

            {/* Certificate PDF via MediaAssetPicker */}
            <div className="space-y-2 rounded-[18px] border border-[var(--color-divider)] bg-white/40 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className={LABEL_CLASS}>
                  Certificate PDF (Private Storage)
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <SecondaryButton
                    type="button"
                    onClick={() => setShowPdfPicker(true)}
                    className="!px-3.5 !py-1.5 !text-[12px]"
                  >
                    {selectedCertificate ? "Change PDF" : "Select PDF"}
                  </SecondaryButton>
                  {form.certificateMediaId ? (
                    <>
                      <SecondaryButton
                        type="button"
                        disabled={previewLoading}
                        onClick={handlePreviewCertificate}
                        className="!px-3.5 !py-1.5 !text-[12px]"
                      >
                        <ExternalLink
                          className="h-3.5 w-3.5"
                          strokeWidth={1.75}
                        />
                        <span>
                          {previewLoading ? "Opening..." : "Preview PDF"}
                        </span>
                      </SecondaryButton>
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            certificateMediaId: null,
                          }))
                        }
                        className="cursor-pointer font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--color-graphite)] hover:text-[var(--color-vermilion)]"
                      >
                        Clear
                      </button>
                    </>
                  ) : null}
                </div>
              </div>

              {selectedCertificate ? (
                <div className="flex items-center gap-3 rounded-[12px] border border-[var(--color-divider)] bg-white/65 px-3.5 py-2.5">
                  <FileText
                    className="h-5 w-5 shrink-0 text-[var(--color-vermilion)]"
                    strokeWidth={1.65}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-sans text-[13px] font-medium text-[var(--color-ink)]">
                      {selectedCertificate.fileName}
                    </p>
                    <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--color-graphite)]">
                      {selectedCertificate.assetKind} ·{" "}
                      {selectedCertificate.status} · Signed private preview
                    </p>
                  </div>
                </div>
              ) : (
                <p className="font-sans text-[13px] text-[var(--color-graphite)]">
                  No certificate PDF attached. Upload PDFs in Media Library,
                  then attach them privately here.
                </p>
              )}
            </div>

            {/* Credential / Verification URL */}
            <div className="space-y-1.5">
              <label htmlFor="ach-verify" className={LABEL_CLASS}>
                Credential / Verification URL
              </label>
              <input
                id="ach-verify"
                type="url"
                value={form.verificationUrl}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    verificationUrl: e.target.value,
                  }))
                }
                placeholder="https://..."
                className={INPUT_CLASS}
              />
            </div>

            {/* Featured & Card Accent */}
            <div className="grid grid-cols-1 gap-4 rounded-[18px] border border-[var(--color-divider)] bg-white/40 p-4 sm:grid-cols-2">
              <label className="flex cursor-pointer items-start gap-2.5">
                <input
                  type="checkbox"
                  checked={form.isFeatured}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      isFeatured: e.target.checked,
                    }))
                  }
                  className="mt-1 h-4 w-4 accent-[var(--color-vermilion)]"
                />
                <span>
                  <span className="block font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--color-ink)]">
                    Featured Award Card
                  </span>
                  <span className="block font-sans text-[12px] text-[var(--color-graphite)]">
                    Left-column tall spotlight in Chapter 04.
                  </span>
                </span>
              </label>

              <div className="space-y-1.5">
                <label htmlFor="ach-accent" className={LABEL_CLASS}>
                  Card Accent Art
                </label>
                <select
                  id="ach-accent"
                  value={form.accentTone}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      accentTone: e.target.value as AchievementAccentTone,
                    }))
                  }
                  className={INPUT_CLASS}
                >
                  <option value="none">None</option>
                  <option value="scribble">Crayon Scribble</option>
                  <option value="coral">Coral Circle</option>
                </select>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-divider)] pt-4">
              <div>
                {!isCreating && selectedAchievement ? (
                  confirmDiscard ? (
                    <div className="flex items-center gap-2">
                      <span className="font-sans text-[13px] text-[var(--color-vermilion)]">
                        {selectedAchievement.isPublished
                          ? "Discard pending draft?"
                          : "Delete this draft achievement?"}
                      </span>
                      <button
                        type="button"
                        onClick={handleDiscard}
                        disabled={isPending}
                        className="cursor-pointer rounded-full bg-[var(--color-vermilion)] px-3 py-1 font-mono text-[11px] uppercase tracking-[0.06em] text-white hover:opacity-90 disabled:opacity-50"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDiscard(false)}
                        disabled={isPending}
                        className="cursor-pointer font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--color-graphite)] hover:text-[var(--color-ink)]"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDiscard(true)}
                      disabled={
                        isPending ||
                        (selectedAchievement.isPublished &&
                          !selectedAchievement.hasDraft)
                      }
                      className="inline-flex cursor-pointer items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--color-graphite)] transition-colors hover:text-[var(--color-vermilion)] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span>
                        {selectedAchievement.isPublished
                          ? "Discard Draft"
                          : "Delete Draft Achievement"}
                      </span>
                    </button>
                  )
                ) : null}
              </div>

              <div className="flex items-center gap-2.5">
                {isDirty ? (
                  <SecondaryButton
                    type="button"
                    disabled={isPending}
                    onClick={() => {
                      setForm(savedBaseline);
                      setFeedback(null);
                    }}
                    className="!px-4 !py-2 !text-[13px]"
                  >
                    Reset
                  </SecondaryButton>
                ) : null}
                <PrimaryButton
                  type="submit"
                  disabled={isPending}
                  className="!px-5 !py-2.5 !text-[14px]"
                >
                  {isPending
                    ? "Saving..."
                    : isCreating
                      ? "Create Achievement Draft"
                      : "Save Achievement Draft"}
                </PrimaryButton>
              </div>
            </div>
          </form>
        </GlassSurface>
      </div>

      {showPdfPicker ? (
        <MediaAssetPicker
          assets={documentAssets}
          acceptMimePrefix="application/pdf"
          selectedId={form.certificateMediaId}
          title="Select Certificate PDF"
          onSelect={(asset) => {
            setForm((prev) => ({
              ...prev,
              certificateMediaId: asset.id,
            }));
            setShowPdfPicker(false);
          }}
          onClose={() => setShowPdfPicker(false)}
        />
      ) : null}
    </div>
  );
}
