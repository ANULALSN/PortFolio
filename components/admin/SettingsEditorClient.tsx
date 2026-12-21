"use client";

import { ExternalLink, FileText, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import {
  discardSettingsDraftAction,
  publishSettingsAction,
  saveSettingsDraftAction,
} from "@/app/admin/(studio)/settings/actions";
import { MediaAssetPicker } from "@/components/admin/MediaAssetPicker";
import { PublishControlBar } from "@/components/admin/PublishControlBar";
import {
  GlassSurface,
  PrimaryButton,
  SecondaryButton,
} from "@/components/primitives";
import type { MediaAssetItem } from "@/lib/studio/media";
import type {
  SettingsDraftPayload,
  SettingsEditorInitialData,
} from "@/lib/studio/settings";

interface SettingsEditorClientProps {
  initialData: SettingsEditorInitialData;
  documentAssets: MediaAssetItem[];
}

const INPUT_CLASS =
  "w-full rounded-[12px] border border-[var(--color-divider)] bg-white/65 px-3.5 py-2.5 font-sans text-[14px] text-[var(--color-ink)] placeholder:text-[var(--color-graphite)]/60 transition-colors focus:border-[var(--color-ink)] focus:outline-none disabled:opacity-60";

const LABEL_CLASS =
  "block font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--color-graphite)]";

export function SettingsEditorClient({
  initialData,
  documentAssets,
}: SettingsEditorClientProps) {
  const router = useRouter();
  const [savedBaseline, setSavedBaseline] = useState<SettingsDraftPayload>(
    initialData.data
  );
  const [form, setForm] = useState<SettingsDraftPayload>(initialData.data);
  const [hasDraft, setHasDraft] = useState(initialData.hasDraft);
  const [isPublished, setIsPublished] = useState(initialData.isPublished);
  const [updatedAt, setUpdatedAt] = useState<string | null>(
    initialData.updatedAt
  );
  const [showResumePicker, setShowResumePicker] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  const isDirty = useMemo(
    () => JSON.stringify(form) !== JSON.stringify(savedBaseline),
    [form, savedBaseline]
  );

  const selectedResume = useMemo(
    () => documentAssets.find((a) => a.id === form.resumeMediaId),
    [documentAssets, form.resumeMediaId]
  );

  const handlePreviewResume = async () => {
    if (!form.resumeMediaId) return;
    setPreviewLoading(true);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/admin/media/${form.resumeMediaId}/preview`,
        { cache: "no-store" }
      );
      const body = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !body.url) {
        setFeedback({
          type: "error",
          text: body.error ?? "Failed to open résumé preview.",
        });
        return;
      }
      window.open(body.url, "_blank", "noopener,noreferrer");
    } catch {
      setFeedback({
        type: "error",
        text: "Failed to request signed résumé preview URL.",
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
      const res = await saveSettingsDraftAction(form);
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: res.error ?? "Failed to save settings draft.",
        });
        return;
      }
      setSavedBaseline(form);
      setHasDraft(true);
      if (res.updatedAt) setUpdatedAt(res.updatedAt);
      setFeedback({
        type: "success",
        text: "Site settings draft saved privately.",
      });
      router.refresh();
    });
  };

  const handlePublish = () => {
    if (isDirty) return;
    setFeedback(null);
    setConfirmDiscard(false);
    startTransition(async () => {
      const res = await publishSettingsAction({ expectedUpdatedAt: updatedAt });
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: res.error ?? "Failed to publish settings.",
        });
        return;
      }
      setHasDraft(false);
      setIsPublished(true);
      setFeedback({
        type: "success",
        text: res.warning
          ? `Settings published. Note: ${res.warning}`
          : "Site settings published to the live database.",
      });
      router.refresh();
    });
  };

  const handleDiscard = () => {
    setFeedback(null);
    startTransition(async () => {
      const res = await discardSettingsDraftAction();
      setConfirmDiscard(false);
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: res.error ?? "Failed to discard draft.",
        });
        return;
      }
      setHasDraft(false);
      if (res.revertedData) {
        setSavedBaseline(res.revertedData);
        setForm(res.revertedData);
      }
      setFeedback({
        type: "success",
        text: "Site settings draft discarded.",
      });
      router.refresh();
    });
  };

  return (
    <div className="space-y-4">
      <PublishControlBar
        isPublished={isPublished}
        hasDraft={hasDraft}
        isDirty={isDirty}
        isPending={isPending}
        scopeNotice="Publishing Site Settings updates navigation availability, global résumé attachment, and any pending Contact or Footer drafts."
        onPublish={handlePublish}
      />

      {feedback ? (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`rounded-[16px] border px-4 py-3 font-sans text-[14px] ${
            feedback.type === "error"
              ? "border-[var(--color-vermilion)]/40 bg-[var(--color-vermilion)]/10 text-[var(--color-vermilion)]"
              : "border-[var(--color-sage)]/50 bg-[var(--color-sage)]/15 text-[var(--color-ink)]"
          }`}
        >
          {feedback.text}
        </div>
      ) : null}

      <GlassSurface
        variant="frosted"
        radius="lg"
        surfaceClassName="!p-6 sm:!p-7"
      >
        <form onSubmit={handleSave} className="space-y-6">
          {/* Availability Pill */}
          <div className="space-y-3">
            <h2 className="font-serif text-[22px] text-[var(--color-ink)]">
              Navigation Availability
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="flex cursor-pointer items-start gap-2.5 rounded-[16px] border border-[var(--color-divider)] bg-white/40 p-4">
                <input
                  type="checkbox"
                  checked={form.isAvailable}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, isAvailable: e.target.checked }))
                  }
                  className="mt-1 h-4 w-4 accent-[var(--color-vermilion)]"
                />
                <span>
                  <span className="block font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--color-ink)]">
                    Show Availability Pill
                  </span>
                  <span className="block font-sans text-[12px] text-[var(--color-graphite)]">
                    Displays the status pill in the floating navbar.
                  </span>
                </span>
              </label>

              <div className="space-y-1.5">
                <label htmlFor="set-avail-label" className={LABEL_CLASS}>
                  Availability Pill Label *
                </label>
                <input
                  id="set-avail-label"
                  type="text"
                  required
                  maxLength={30}
                  value={form.availabilityLabel}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      availabilityLabel: e.target.value,
                    }))
                  }
                  placeholder="Available"
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          </div>

          {/* Global Résumé PDF */}
          <div className="space-y-2.5 rounded-[18px] border border-[var(--color-divider)] bg-white/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={LABEL_CLASS}>
                Global Résumé PDF (Contact & Site Settings)
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <SecondaryButton
                  type="button"
                  onClick={() => setShowResumePicker(true)}
                  className="!px-3.5 !py-1.5 !text-[12px]"
                >
                  {selectedResume ? "Change PDF" : "Select PDF"}
                </SecondaryButton>
                {form.resumeMediaId ? (
                  <>
                    <SecondaryButton
                      type="button"
                      disabled={previewLoading}
                      onClick={handlePreviewResume}
                      className="!px-3.5 !py-1.5 !text-[12px]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span>{previewLoading ? "Opening..." : "Preview PDF"}</span>
                    </SecondaryButton>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((p) => ({ ...p, resumeMediaId: null }))
                      }
                      className="cursor-pointer font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--color-graphite)] hover:text-[var(--color-vermilion)]"
                    >
                      Clear
                    </button>
                  </>
                ) : null}
              </div>
            </div>

            {selectedResume ? (
              <div className="flex items-center gap-3 rounded-[12px] border border-[var(--color-divider)] bg-white/65 px-3.5 py-2.5">
                <FileText
                  className="h-5 w-5 shrink-0 text-[var(--color-vermilion)]"
                  strokeWidth={1.65}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-sans text-[13px] font-medium text-[var(--color-ink)]">
                    {selectedResume.fileName}
                  </p>
                  <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--color-graphite)]">
                    {selectedResume.assetKind} · {selectedResume.status}
                  </p>
                </div>
              </div>
            ) : (
              <p className="font-sans text-[13px] text-[var(--color-graphite)]">
                No global résumé PDF linked in Site Settings.
              </p>
            )}
          </div>

          {/* Navigation Links */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-serif text-[22px] text-[var(--color-ink)]">
                  Navbar Anchors
                </h2>
                <p className="font-sans text-[12px] text-[var(--color-graphite)]">
                  Up to 5 section links in the floating pill navigation.
                </p>
              </div>
              <SecondaryButton
                type="button"
                disabled={form.navLinks.length >= 5}
                onClick={() =>
                  setForm((p) => ({
                    ...p,
                    navLinks: [
                      ...p.navLinks,
                      { label: "Section", href: "#section", sectionId: "section" },
                    ],
                  }))
                }
                className="!px-3.5 !py-1.5 !text-[12px] disabled:opacity-45"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                <span>Add Link</span>
              </SecondaryButton>
            </div>

            <div className="space-y-2">
              {form.navLinks.map((link, idx) => (
                <div
                  key={`${idx}-${link.sectionId}`}
                  className="grid grid-cols-1 gap-2 rounded-[14px] border border-[var(--color-divider)] bg-white/45 p-3 sm:grid-cols-[1fr_1fr_auto]"
                >
                  <input
                    type="text"
                    required
                    maxLength={24}
                    value={link.label}
                    onChange={(e) => {
                      const val = e.target.value;
                      setForm((p) => ({
                        ...p,
                        navLinks: p.navLinks.map((item, i) =>
                          i === idx ? { ...item, label: val } : item
                        ),
                      }));
                    }}
                    placeholder="Label (e.g. Work)"
                    className={INPUT_CLASS}
                  />
                  <input
                    type="text"
                    required
                    maxLength={40}
                    value={link.sectionId}
                    onChange={(e) => {
                      const val = e.target.value.toLowerCase();
                      setForm((p) => ({
                        ...p,
                        navLinks: p.navLinks.map((item, i) =>
                          i === idx
                            ? { ...item, sectionId: val, href: `#${val}` }
                            : item
                        ),
                      }));
                    }}
                    placeholder="Section ID (e.g. work)"
                    className={`${INPUT_CLASS} font-mono text-[13px]`}
                  />
                  <button
                    type="button"
                    disabled={form.navLinks.length <= 1}
                    onClick={() =>
                      setForm((p) => ({
                        ...p,
                        navLinks: p.navLinks.filter((_, i) => i !== idx),
                      }))
                    }
                    aria-label={`Remove ${link.label}`}
                    className="cursor-pointer rounded-[10px] border border-[var(--color-divider)] bg-white/60 px-3 py-2 text-[var(--color-graphite)] hover:text-[var(--color-vermilion)] disabled:opacity-35"
                  >
                    <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <p className="font-sans text-[12px] text-[var(--color-graphite)]">
            Contact email, social URLs, and Footer copy are managed in{" "}
            <a
              href="/admin/pages"
              className="underline decoration-[var(--color-divider)] hover:text-[var(--color-ink)]"
            >
              Pages
            </a>
            .
          </p>

          {/* Footer Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-divider)] pt-4">
            <div>
              {hasDraft ? (
                confirmDiscard ? (
                  <div className="flex items-center gap-2">
                    <span className="font-sans text-[13px] text-[var(--color-vermilion)]">
                      Discard saved settings draft?
                    </span>
                    <button
                      type="button"
                      onClick={handleDiscard}
                      disabled={isPending}
                      className="cursor-pointer rounded-full bg-[var(--color-vermilion)] px-3 py-1 font-mono text-[11px] uppercase tracking-[0.06em] text-white"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDiscard(false)}
                      className="cursor-pointer font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--color-graphite)]"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDiscard(true)}
                    disabled={isPending}
                    className="inline-flex cursor-pointer items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--color-graphite)] hover:text-[var(--color-vermilion)]"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Discard Draft</span>
                  </button>
                )
              ) : null}
            </div>

            <div className="flex items-center gap-2.5">
              {isDirty ? (
                <SecondaryButton
                  type="button"
                  disabled={isPending}
                  onClick={() => setForm(savedBaseline)}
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
                {isPending ? "Saving..." : "Save Settings Draft"}
              </PrimaryButton>
            </div>
          </div>
        </form>
      </GlassSurface>

      {showResumePicker ? (
        <MediaAssetPicker
          assets={documentAssets}
          acceptMimePrefix="application/pdf"
          selectedId={form.resumeMediaId}
          title="Select Global Résumé PDF"
          onSelect={(asset) => {
            setForm((p) => ({ ...p, resumeMediaId: asset.id }));
            setShowResumePicker(false);
          }}
          onClose={() => setShowResumePicker(false)}
        />
      ) : null}
    </div>
  );
}
