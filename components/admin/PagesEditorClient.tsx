"use client";

import { FileText, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  discardPageSectionDraftAction,
  publishPageSectionAction,
  saveAboutDraftAction,
  saveContactDraftAction,
  saveFooterDraftAction,
  saveHeroDraftAction,
} from "@/app/admin/(studio)/pages/actions";
import { MediaAssetPicker } from "@/components/admin/MediaAssetPicker";
import { PublishControlBar } from "@/components/admin/PublishControlBar";
import {
  GlassSurface,
  PrimaryButton,
  SecondaryButton,
} from "@/components/primitives";
import type { MediaAssetItem } from "@/lib/studio/media";
import type { PagesEditorInitialData } from "@/lib/studio/pages";
import type {
  AboutDraftPayload,
  ContactDraftPayload,
  FooterDraftPayload,
  HeroDraftPayload,
} from "@/lib/studio/pages-validation";

type EditorTab = "hero" | "about" | "contact" | "footer";

interface PagesEditorClientProps {
  initialData: PagesEditorInitialData;
  mediaAssets: MediaAssetItem[];
}

const INPUT_CLASS =
  "w-full rounded-[12px] border border-[var(--color-divider)] bg-white/65 px-3.5 py-2.5 font-sans text-[14px] text-[var(--color-ink)] placeholder:text-[var(--color-graphite)]/60 transition-colors focus:border-[var(--color-ink)] focus:outline-none disabled:opacity-60";

const LABEL_CLASS =
  "block font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--color-graphite)]";

export function PagesEditorClient({
  initialData,
  mediaAssets,
}: PagesEditorClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<EditorTab>("hero");

  // Saved baselines (updated when Save Draft succeeds)
  const [savedHero, setSavedHero] = useState<HeroDraftPayload>(
    initialData.hero.data
  );
  const [savedAbout, setSavedAbout] = useState<AboutDraftPayload>(
    initialData.about.data
  );
  const [savedContact, setSavedContact] = useState<ContactDraftPayload>(
    initialData.contact.data
  );
  const [savedFooter, setSavedFooter] = useState<FooterDraftPayload>(
    initialData.footer.data
  );

  // Editable form states
  const [hero, setHero] = useState<HeroDraftPayload>(initialData.hero.data);
  const [about, setAbout] = useState<AboutDraftPayload>(initialData.about.data);
  const [contact, setContact] = useState<ContactDraftPayload>(
    initialData.contact.data
  );
  const [footer, setFooter] = useState<FooterDraftPayload>(
    initialData.footer.data
  );

  const [hasDraftMap, setHasDraftMap] = useState<Record<EditorTab, boolean>>({
    hero: initialData.hero.hasDraft,
    about: initialData.about.hasDraft,
    contact: initialData.contact.hasDraft,
    footer: initialData.footer.hasDraft,
  });

  const [isPublishedMap, setIsPublishedMap] = useState<Record<EditorTab, boolean>>({
    hero: initialData.hero.isPublished,
    about: initialData.about.isPublished,
    contact: initialData.contact.isPublished,
    footer: initialData.footer.isPublished,
  });

  const [updatedAtMap, setUpdatedAtMap] = useState<Record<EditorTab, string | null>>({
    hero: initialData.hero.updatedAt,
    about: initialData.about.updatedAt,
    contact: initialData.contact.updatedAt,
    footer: initialData.footer.updatedAt,
  });

  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const [showResumePicker, setShowResumePicker] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  const dirtyMap: Record<EditorTab, boolean> = {
    hero: JSON.stringify(hero) !== JSON.stringify(savedHero),
    about: JSON.stringify(about) !== JSON.stringify(savedAbout),
    contact: JSON.stringify(contact) !== JSON.stringify(savedContact),
    footer: JSON.stringify(footer) !== JSON.stringify(savedFooter),
  };

  const selectedResumeAsset = mediaAssets.find(
    (a) => a.id === about.resumeMediaId
  );

  const handleSaveHero = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await saveHeroDraftAction(hero);
      if (!res.ok) {
        setFeedback({ type: "error", text: res.error ?? "Save failed." });
        return;
      }
      setSavedHero(hero);
      setHasDraftMap((prev) => ({ ...prev, hero: true }));
      if (res.updatedAt) {
        setUpdatedAtMap((prev) => ({ ...prev, hero: res.updatedAt ?? null }));
      }
      setFeedback({
        type: "success",
        text: "Hero draft saved privately. Live portfolio remains unchanged.",
      });
    });
  };

  const handleSaveAbout = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await saveAboutDraftAction(about);
      if (!res.ok) {
        setFeedback({ type: "error", text: res.error ?? "Save failed." });
        return;
      }
      setSavedAbout(about);
      setHasDraftMap((prev) => ({ ...prev, about: true }));
      if (res.updatedAt) {
        setUpdatedAtMap((prev) => ({ ...prev, about: res.updatedAt ?? null }));
      }
      setFeedback({
        type: "success",
        text: "About draft saved privately. Live portfolio remains unchanged.",
      });
    });
  };

  const handleSaveContact = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await saveContactDraftAction(contact);
      if (!res.ok) {
        setFeedback({ type: "error", text: res.error ?? "Save failed." });
        return;
      }
      setSavedContact(contact);
      setHasDraftMap((prev) => ({ ...prev, contact: true, footer: true }));
      if (res.updatedAt) {
        setUpdatedAtMap((prev) => ({
          ...prev,
          contact: res.updatedAt ?? null,
          footer: res.updatedAt ?? null,
        }));
      }
      setFeedback({
        type: "success",
        text: "Contact draft saved privately. Live portfolio remains unchanged.",
      });
    });
  };

  const handleSaveFooter = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await saveFooterDraftAction(footer);
      if (!res.ok) {
        setFeedback({ type: "error", text: res.error ?? "Save failed." });
        return;
      }
      setSavedFooter(footer);
      setHasDraftMap((prev) => ({ ...prev, footer: true }));
      if (res.updatedAt) {
        setUpdatedAtMap((prev) => ({ ...prev, footer: res.updatedAt ?? null }));
      }
      setFeedback({
        type: "success",
        text: "Footer draft saved privately. Live portfolio remains unchanged.",
      });
    });
  };

  const handlePublishActive = () => {
    if (dirtyMap[activeTab]) return;
    setFeedback(null);
    setConfirmDiscard(false);
    startTransition(async () => {
      const res = await publishPageSectionAction({
        section: activeTab,
        expectedUpdatedAt:
          activeTab === "hero" || activeTab === "about" || activeTab === "footer"
            ? updatedAtMap[activeTab]
            : undefined,
      });
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: res.error ?? "Failed to publish section.",
        });
        return;
      }
      if (activeTab === "contact" || activeTab === "footer") {
        setHasDraftMap((prev) => ({ ...prev, contact: false, footer: false }));
        setIsPublishedMap((prev) => ({
          ...prev,
          contact: activeTab === "contact" ? true : prev.contact,
          footer: true,
        }));
      } else {
        setHasDraftMap((prev) => ({ ...prev, [activeTab]: false }));
        setIsPublishedMap((prev) => ({ ...prev, [activeTab]: true }));
      }
      setFeedback({
        type: "success",
        text: res.warning
          ? `Published. Note: ${res.warning}`
          : "Saved draft published to the live database.",
      });
      router.refresh();
    });
  };

  const handleDiscardActive = () => {
    setFeedback(null);
    startTransition(async () => {
      const res = await discardPageSectionDraftAction(activeTab);
      setConfirmDiscard(false);
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: res.error ?? "Failed to discard draft.",
        });
        return;
      }
      if (activeTab === "contact" || activeTab === "footer") {
        setHasDraftMap((prev) => ({ ...prev, contact: false, footer: false }));
      } else {
        setHasDraftMap((prev) => ({ ...prev, [activeTab]: false }));
      }
      setFeedback({
        type: "success",
        text: "Draft discarded. Published values preserved.",
      });
      router.refresh();
    });
  };

  const TABS: { id: EditorTab; index: string; label: string }[] = [
    { id: "hero", index: "01", label: "Hero" },
    { id: "about", index: "02", label: "About" },
    { id: "contact", index: "06", label: "Contact" },
    { id: "footer", index: "—", label: "Footer" },
  ];

  return (
    <div className="space-y-5">
      {/* Section Tabs */}
      <GlassSurface
        variant="frosted"
        radius="lg"
        surfaceClassName="!p-3 flex flex-wrap items-center justify-between gap-3"
      >
        <div className="flex flex-wrap items-center gap-2">
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            const isDirty = dirtyMap[tab.id];
            const hasDraft = hasDraftMap[tab.id];
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setFeedback(null);
                }}
                className={`flex cursor-pointer items-center gap-2 rounded-[var(--radius-pill)] px-4 py-2 font-mono text-[11px] uppercase tracking-[0.08em] transition-colors ${
                  active
                    ? "bg-[var(--color-ink)] text-white"
                    : "bg-white/50 text-[var(--color-graphite)] hover:bg-white/80 hover:text-[var(--color-ink)]"
                }`}
              >
                <span className="opacity-70">{tab.index}</span>
                <span>{tab.label}</span>
                {isDirty ? (
                  <span
                    title="Unsaved changes"
                    className="h-1.5 w-1.5 rounded-full bg-[var(--color-vermilion)]"
                  />
                ) : hasDraft ? (
                  <span
                    title="Draft saved"
                    className="h-1.5 w-1.5 rounded-full bg-[var(--color-sage)]"
                  />
                ) : null}
              </button>
            );
          })}
        </div>

        <p className="px-2 font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--color-graphite)]">
          {dirtyMap[activeTab]
            ? "Unsaved edits"
            : hasDraftMap[activeTab]
              ? "Draft saved"
              : "Using baseline copy"}
        </p>
      </GlassSurface>

      {/* Individual Section Publication & Discard Controls */}
      <div className="space-y-2">
        <PublishControlBar
          isPublished={isPublishedMap[activeTab]}
          hasDraft={hasDraftMap[activeTab]}
          isDirty={dirtyMap[activeTab]}
          isPending={isPending}
          scopeNotice={
            activeTab === "contact"
              ? "Publishing Contact publishes both the Contact section and shared Site Settings (email, availability, social links, and any pending Footer draft)."
              : activeTab === "footer"
                ? "Publishing Footer publishes shared Site Settings (including any pending Contact email or social link changes)."
                : undefined
          }
          onPublish={handlePublishActive}
        />

        {hasDraftMap[activeTab] ? (
          <div className="flex justify-end px-1">
            {confirmDiscard ? (
              <div className="flex items-center gap-2">
                <span className="font-sans text-[12px] text-[var(--color-vermilion)]">
                  Discard saved {activeTab} draft?
                </span>
                <button
                  type="button"
                  onClick={handleDiscardActive}
                  disabled={isPending}
                  className="cursor-pointer rounded-full bg-[var(--color-vermilion)] px-3 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] text-white"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDiscard(false)}
                  className="cursor-pointer font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--color-graphite)]"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDiscard(true)}
                disabled={isPending}
                className="cursor-pointer font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--color-graphite)] hover:text-[var(--color-vermilion)]"
              >
                Discard saved {activeTab} draft
              </button>
            )}
          </div>
        ) : null}
      </div>

      {/* Feedback Banner */}
      {feedback ? (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`flex items-center justify-between rounded-[14px] border px-4 py-3 font-sans text-[14px] ${
            feedback.type === "error"
              ? "border-[var(--color-vermilion)]/35 bg-[var(--color-vermilion)]/10 text-[var(--color-ink)]"
              : "border-[var(--color-sage)]/50 bg-[var(--color-sage)]/20 text-[var(--color-ink)]"
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss"
            className="cursor-pointer p-1 text-[var(--color-graphite)] hover:text-[var(--color-ink)]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}

      {/* HERO EDITOR */}
      {activeTab === "hero" ? (
        <GlassSurface
          variant="frosted"
          radius="lg"
          glow="sage"
          surfaceClassName="!p-6 sm:!p-7"
        >
          <form onSubmit={handleSaveHero} className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className={LABEL_CLASS}>Chapter Label</label>
                <input
                  type="text"
                  required
                  disabled={isPending}
                  value={hero.chapterLabel}
                  onChange={(e) =>
                    setHero({ ...hero, chapterLabel: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div className="space-y-1.5">
                <label className={LABEL_CLASS}>Heading Prefix</label>
                <input
                  type="text"
                  disabled={isPending}
                  value={hero.headingLine1Prefix}
                  onChange={(e) =>
                    setHero({ ...hero, headingLine1Prefix: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div className="space-y-1.5">
                <label className={LABEL_CLASS}>
                  Heading Italic (Vermilion)
                </label>
                <input
                  type="text"
                  required
                  disabled={isPending}
                  value={hero.headingItalic}
                  onChange={(e) =>
                    setHero({ ...hero, headingItalic: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div className="space-y-1.5">
                <label className={LABEL_CLASS}>Heading Line 2</label>
                <input
                  type="text"
                  required
                  disabled={isPending}
                  value={hero.headingLine2}
                  onChange={(e) =>
                    setHero({ ...hero, headingLine2: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className={LABEL_CLASS}>Introduction Body</label>
              <textarea
                rows={3}
                required
                disabled={isPending}
                value={hero.body}
                onChange={(e) => setHero({ ...hero, body: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 border-t border-[var(--color-divider)] pt-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className={LABEL_CLASS}>Primary CTA Label</label>
                <input
                  type="text"
                  required
                  disabled={isPending}
                  value={hero.primaryCtaLabel}
                  onChange={(e) =>
                    setHero({ ...hero, primaryCtaLabel: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div className="space-y-1.5">
                <label className={LABEL_CLASS}>Primary CTA Target</label>
                <input
                  type="text"
                  required
                  disabled={isPending}
                  value={hero.primaryCtaHref}
                  onChange={(e) =>
                    setHero({ ...hero, primaryCtaHref: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div className="space-y-1.5">
                <label className={LABEL_CLASS}>Secondary CTA Label</label>
                <input
                  type="text"
                  required
                  disabled={isPending}
                  value={hero.secondaryCtaLabel}
                  onChange={(e) =>
                    setHero({ ...hero, secondaryCtaLabel: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div className="space-y-1.5">
                <label className={LABEL_CLASS}>Secondary CTA Target</label>
                <input
                  type="text"
                  required
                  disabled={isPending}
                  value={hero.secondaryCtaHref}
                  onChange={(e) =>
                    setHero({ ...hero, secondaryCtaHref: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-[var(--color-divider)] pt-4">
              {dirtyMap.hero ? (
                <SecondaryButton
                  type="button"
                  disabled={isPending}
                  onClick={() => setHero(savedHero)}
                  className="!px-4 !py-2.5 !text-[14px]"
                >
                  Reset
                </SecondaryButton>
              ) : null}
              <PrimaryButton
                type="submit"
                disabled={isPending}
                className="!px-6 !py-2.5 !text-[14px] disabled:opacity-60"
              >
                {isPending ? "Saving..." : "Save Hero Draft"}
              </PrimaryButton>
            </div>
          </form>
        </GlassSurface>
      ) : null}

      {/* ABOUT EDITOR */}
      {activeTab === "about" ? (
        <GlassSurface
          variant="frosted"
          radius="lg"
          glow="sage"
          surfaceClassName="!p-6 sm:!p-7"
        >
          <form onSubmit={handleSaveAbout} className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className={LABEL_CLASS}>Chapter Label</label>
                <input
                  type="text"
                  required
                  disabled={isPending}
                  value={about.chapterLabel}
                  onChange={(e) =>
                    setAbout({ ...about, chapterLabel: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div className="space-y-1.5">
                <label className={LABEL_CLASS}>Margin Note (Caveat)</label>
                <input
                  type="text"
                  required
                  disabled={isPending}
                  value={about.marginNote}
                  onChange={(e) =>
                    setAbout({ ...about, marginNote: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label className={LABEL_CLASS}>Heading Prefix</label>
                <input
                  type="text"
                  disabled={isPending}
                  value={about.headingPrefix}
                  onChange={(e) =>
                    setAbout({ ...about, headingPrefix: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div className="space-y-1.5">
                <label className={LABEL_CLASS}>Heading Italic</label>
                <input
                  type="text"
                  required
                  disabled={isPending}
                  value={about.headingItalic}
                  onChange={(e) =>
                    setAbout({ ...about, headingItalic: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div className="space-y-1.5">
                <label className={LABEL_CLASS}>Heading Suffix</label>
                <input
                  type="text"
                  disabled={isPending}
                  value={about.headingSuffix}
                  onChange={(e) =>
                    setAbout({ ...about, headingSuffix: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className={LABEL_CLASS}>Story Body</label>
              <textarea
                rows={3}
                required
                disabled={isPending}
                value={about.body}
                onChange={(e) => setAbout({ ...about, body: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>

            <div className="space-y-2 border-t border-[var(--color-divider)] pt-4">
              <label className={LABEL_CLASS}>Editorial Stats (3 Columns)</label>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {about.stats.map((stat, idx) => (
                  <div
                    key={idx}
                    className="space-y-2 rounded-[14px] border border-[var(--color-divider)] bg-white/40 p-3"
                  >
                    <input
                      type="text"
                      disabled={isPending}
                      placeholder={stat.icon === "map-pin" ? "Map pin icon" : "Value (e.g. 2+)"}
                      value={stat.value}
                      onChange={(e) => {
                        const next = [...about.stats];
                        next[idx] = { ...stat, value: e.target.value };
                        setAbout({ ...about, stats: next });
                      }}
                      className={INPUT_CLASS}
                    />
                    <input
                      type="text"
                      required
                      disabled={isPending}
                      placeholder="Label"
                      value={stat.label}
                      onChange={(e) => {
                        const next = [...about.stats];
                        next[idx] = { ...stat, label: e.target.value };
                        setAbout({ ...about, stats: next });
                      }}
                      className={INPUT_CLASS}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 border-t border-[var(--color-divider)] pt-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className={LABEL_CLASS}>Résumé Button Label</label>
                <input
                  type="text"
                  required
                  disabled={isPending}
                  value={about.resumeButtonLabel}
                  onChange={(e) =>
                    setAbout({ ...about, resumeButtonLabel: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div className="space-y-1.5">
                <label className={LABEL_CLASS}>Résumé Document (Media Library)</label>
                <div className="flex items-center gap-2">
                  <div className="flex min-w-0 flex-1 items-center gap-2 rounded-[12px] border border-[var(--color-divider)] bg-white/60 px-3 py-2.5 text-[13px] text-[var(--color-ink)]">
                    <FileText className="h-4 w-4 shrink-0 text-[var(--color-vermilion)]" />
                    <span className="truncate">
                      {selectedResumeAsset
                        ? selectedResumeAsset.fileName
                        : about.resumeMediaId
                          ? "Selected asset"
                          : "No document selected"}
                    </span>
                  </div>
                  <SecondaryButton
                    type="button"
                    disabled={isPending}
                    onClick={() => setShowResumePicker(true)}
                    className="!px-3.5 !py-2.5 !text-[13px]"
                  >
                    Choose
                  </SecondaryButton>
                  {about.resumeMediaId ? (
                    <button
                      type="button"
                      onClick={() =>
                        setAbout({ ...about, resumeMediaId: null })
                      }
                      aria-label="Clear selected document"
                      className="cursor-pointer rounded-[10px] border border-[var(--color-divider)] bg-white/55 p-2.5 text-[var(--color-graphite)] hover:text-[var(--color-ink)]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  ) : null}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-[var(--color-divider)] pt-4">
              {dirtyMap.about ? (
                <SecondaryButton
                  type="button"
                  disabled={isPending}
                  onClick={() => setAbout(savedAbout)}
                  className="!px-4 !py-2.5 !text-[14px]"
                >
                  Reset
                </SecondaryButton>
              ) : null}
              <PrimaryButton
                type="submit"
                disabled={isPending}
                className="!px-6 !py-2.5 !text-[14px] disabled:opacity-60"
              >
                {isPending ? "Saving..." : "Save About Draft"}
              </PrimaryButton>
            </div>
          </form>
        </GlassSurface>
      ) : null}

      {/* CONTACT EDITOR */}
      {activeTab === "contact" ? (
        <GlassSurface
          variant="frosted"
          radius="lg"
          glow="sage"
          surfaceClassName="!p-6 sm:!p-7"
        >
          <form onSubmit={handleSaveContact} className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className={LABEL_CLASS}>Chapter Label</label>
                <input
                  type="text"
                  required
                  disabled={isPending}
                  value={contact.chapterLabel}
                  onChange={(e) =>
                    setContact({ ...contact, chapterLabel: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div className="space-y-1.5">
                <label className={LABEL_CLASS}>Margin Note (Caveat)</label>
                <input
                  type="text"
                  required
                  disabled={isPending}
                  value={contact.marginNote}
                  onChange={(e) =>
                    setContact({ ...contact, marginNote: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label className={LABEL_CLASS}>Heading Prefix</label>
                <input
                  type="text"
                  disabled={isPending}
                  value={contact.headingPrefix}
                  onChange={(e) =>
                    setContact({ ...contact, headingPrefix: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div className="space-y-1.5">
                <label className={LABEL_CLASS}>Heading Italic</label>
                <input
                  type="text"
                  required
                  disabled={isPending}
                  value={contact.headingItalic}
                  onChange={(e) =>
                    setContact({ ...contact, headingItalic: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div className="space-y-1.5">
                <label className={LABEL_CLASS}>Heading Suffix</label>
                <input
                  type="text"
                  disabled={isPending}
                  value={contact.headingSuffix}
                  onChange={(e) =>
                    setContact({ ...contact, headingSuffix: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className={LABEL_CLASS}>Supporting Copy</label>
              <textarea
                rows={2}
                required
                disabled={isPending}
                value={contact.supportingText}
                onChange={(e) =>
                  setContact({ ...contact, supportingText: e.target.value })
                }
                className={INPUT_CLASS}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 border-t border-[var(--color-divider)] pt-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className={LABEL_CLASS}>Direct Email (Optional)</label>
                <input
                  type="email"
                  disabled={isPending}
                  value={contact.email}
                  onChange={(e) =>
                    setContact({ ...contact, email: e.target.value })
                  }
                  placeholder="you@example.com"
                  className={INPUT_CLASS}
                />
              </div>
              <div className="space-y-1.5">
                <label className={LABEL_CLASS}>Availability Note</label>
                <input
                  type="text"
                  required
                  disabled={isPending}
                  value={contact.availabilityNote}
                  onChange={(e) =>
                    setContact({ ...contact, availabilityNote: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 border-t border-[var(--color-divider)] pt-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label className={LABEL_CLASS}>GitHub URL (Optional)</label>
                <input
                  type="url"
                  disabled={isPending}
                  value={contact.githubUrl}
                  onChange={(e) =>
                    setContact({ ...contact, githubUrl: e.target.value })
                  }
                  placeholder="https://github.com/..."
                  className={INPUT_CLASS}
                />
              </div>
              <div className="space-y-1.5">
                <label className={LABEL_CLASS}>LinkedIn URL (Optional)</label>
                <input
                  type="url"
                  disabled={isPending}
                  value={contact.linkedinUrl}
                  onChange={(e) =>
                    setContact({ ...contact, linkedinUrl: e.target.value })
                  }
                  placeholder="https://linkedin.com/in/..."
                  className={INPUT_CLASS}
                />
              </div>
              <div className="space-y-1.5">
                <label className={LABEL_CLASS}>Instagram URL (Optional)</label>
                <input
                  type="url"
                  disabled={isPending}
                  value={contact.instagramUrl}
                  onChange={(e) =>
                    setContact({ ...contact, instagramUrl: e.target.value })
                  }
                  placeholder="https://instagram.com/..."
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-[var(--color-divider)] pt-4">
              {dirtyMap.contact ? (
                <SecondaryButton
                  type="button"
                  disabled={isPending}
                  onClick={() => setContact(savedContact)}
                  className="!px-4 !py-2.5 !text-[14px]"
                >
                  Reset
                </SecondaryButton>
              ) : null}
              <PrimaryButton
                type="submit"
                disabled={isPending}
                className="!px-6 !py-2.5 !text-[14px] disabled:opacity-60"
              >
                {isPending ? "Saving..." : "Save Contact Draft"}
              </PrimaryButton>
            </div>
          </form>
        </GlassSurface>
      ) : null}

      {/* FOOTER EDITOR */}
      {activeTab === "footer" ? (
        <GlassSurface
          variant="frosted"
          radius="lg"
          glow="sage"
          surfaceClassName="!p-6 sm:!p-7"
        >
          <form onSubmit={handleSaveFooter} className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label className={LABEL_CLASS}>Credit Text</label>
                <input
                  type="text"
                  required
                  disabled={isPending}
                  value={footer.creditText}
                  onChange={(e) =>
                    setFooter({ ...footer, creditText: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div className="space-y-1.5">
                <label className={LABEL_CLASS}>Editorial Tagline</label>
                <input
                  type="text"
                  required
                  disabled={isPending}
                  value={footer.tagline}
                  onChange={(e) =>
                    setFooter({ ...footer, tagline: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div className="space-y-1.5">
                <label className={LABEL_CLASS}>Back to Top Label</label>
                <input
                  type="text"
                  required
                  disabled={isPending}
                  value={footer.backToTopLabel}
                  onChange={(e) =>
                    setFooter({ ...footer, backToTopLabel: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-[var(--color-divider)] pt-4">
              {dirtyMap.footer ? (
                <SecondaryButton
                  type="button"
                  disabled={isPending}
                  onClick={() => setFooter(savedFooter)}
                  className="!px-4 !py-2.5 !text-[14px]"
                >
                  Reset
                </SecondaryButton>
              ) : null}
              <PrimaryButton
                type="submit"
                disabled={isPending}
                className="!px-6 !py-2.5 !text-[14px] disabled:opacity-60"
              >
                {isPending ? "Saving..." : "Save Footer Draft"}
              </PrimaryButton>
            </div>
          </form>
        </GlassSurface>
      ) : null}

      {showResumePicker ? (
        <MediaAssetPicker
          assets={mediaAssets}
          acceptKinds={["resume", "document"]}
          selectedId={about.resumeMediaId}
          title="Select Résumé Document"
          onSelect={(asset) => {
            setAbout({ ...about, resumeMediaId: asset.id });
            setShowResumePicker(false);
          }}
          onClose={() => setShowResumePicker(false)}
        />
      ) : null}
    </div>
  );
}
