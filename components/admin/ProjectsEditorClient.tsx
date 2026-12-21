"use client";

import {
  ArrowDown,
  ArrowUp,
  FolderKanban,
  Image as ImageIcon,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import {
  createProjectDraftAction,
  discardProjectDraftAction,
  publishProjectAction,
  reorderProjectsDraftAction,
  saveProjectDraftAction,
} from "@/app/admin/(studio)/projects/actions";
import { MediaAssetPicker } from "@/components/admin/MediaAssetPicker";
import { PublishControlBar } from "@/components/admin/PublishControlBar";
import {
  GlassSurface,
  PrimaryButton,
  SecondaryButton,
} from "@/components/primitives";
import type { MediaAssetItem } from "@/lib/studio/media";
import {
  slugifyProjectTitle,
  type ProjectAccentTone,
  type ProjectDraftPayload,
  type ProjectEditorItem,
  type ProjectPlaceholderTheme,
} from "@/lib/studio/projects-validation";

type ProjectFilter = "all" | "published" | "drafts" | "featured";

interface ProjectsEditorClientProps {
  initialProjects: ProjectEditorItem[];
  mediaAssets: MediaAssetItem[];
}

const INPUT_CLASS =
  "w-full rounded-[12px] border border-[var(--color-divider)] bg-white/65 px-3.5 py-2.5 font-sans text-[14px] text-[var(--color-ink)] placeholder:text-[var(--color-graphite)]/60 transition-colors focus:border-[var(--color-ink)] focus:outline-none disabled:opacity-60";

const LABEL_CLASS =
  "block font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--color-graphite)]";

const CATEGORY_SUGGESTIONS = ["SYSTEMS", "AI/ML", "WEB", "VIDEO", "DESIGN"];

function createEmptyDraft(nextOrder: number): ProjectDraftPayload {
  return {
    title: "",
    slug: "",
    category: "WEB",
    shortDescription: "",
    fullDescription: "",
    technologies: [],
    thumbnailMediaId: null,
    thumbnailAlt: "",
    projectYear: String(new Date().getFullYear()),
    sourceCodeUrl: "",
    externalUrl: "",
    displayOrder: nextOrder,
    isFeatured: false,
    accentTone: "none",
    placeholderTheme: "dark",
  };
}

export function ProjectsEditorClient({
  initialProjects,
  mediaAssets,
}: ProjectsEditorClientProps) {
  const router = useRouter();
  const [projects, setProjects] = useState<ProjectEditorItem[]>(initialProjects);
  const [selectedId, setSelectedId] = useState<string | "new">(
    initialProjects[0]?.id ?? "new"
  );

  const initialForm =
    initialProjects[0]?.data ?? createEmptyDraft(initialProjects.length + 1);

  const [savedBaseline, setSavedBaseline] =
    useState<ProjectDraftPayload>(initialForm);
  const [form, setForm] = useState<ProjectDraftPayload>(initialForm);
  const [slugTouched, setSlugTouched] = useState<boolean>(
    Boolean(initialProjects[0])
  );
  const [techInput, setTechInput] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<ProjectFilter>("all");
  const [showCoverPicker, setShowCoverPicker] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  const isCreating = selectedId === "new";
  const selectedProject = isCreating
    ? null
    : (projects.find((p) => p.id === selectedId) ?? null);

  const isDirty = useMemo(
    () => JSON.stringify(form) !== JSON.stringify(savedBaseline),
    [form, savedBaseline]
  );

  const imageAssetsById = useMemo(() => {
    return new Map(mediaAssets.map((a) => [a.id, a]));
  }, [mediaAssets]);

  const selectedCoverAsset = form.thumbnailMediaId
    ? imageAssetsById.get(form.thumbnailMediaId)
    : undefined;

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      if (filter === "published" && !p.isPublished) return false;
      if (filter === "drafts" && !p.hasDraft && p.isPublished) return false;
      if (filter === "featured" && !p.data.isFeatured) return false;
      if (!q) return true;
      return (
        p.data.title.toLowerCase().includes(q) ||
        p.data.category.toLowerCase().includes(q) ||
        p.data.shortDescription.toLowerCase().includes(q) ||
        p.data.technologies.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [projects, search, filter]);

  const canReorder = search.trim() === "" && filter === "all";

  const selectProject = (project: ProjectEditorItem) => {
    setSelectedId(project.id);
    setSavedBaseline(project.data);
    setForm(project.data);
    setSlugTouched(true);
    setTechInput("");
    setConfirmDiscard(false);
    setFeedback(null);
  };

  const startNewProject = () => {
    const nextOrder =
      projects.reduce((max, p) => Math.max(max, p.data.displayOrder), 0) + 1;
    const empty = createEmptyDraft(nextOrder);
    setSelectedId("new");
    setSavedBaseline(empty);
    setForm(empty);
    setSlugTouched(false);
    setTechInput("");
    setConfirmDiscard(false);
    setFeedback(null);
  };

  const handleTitleChange = (value: string) => {
    setForm((prev) => ({
      ...prev,
      title: value,
      slug: !slugTouched && isCreating ? slugifyProjectTitle(value) : prev.slug,
    }));
  };

  const addTechTag = () => {
    const parts = techInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length === 0) return;

    setForm((prev) => {
      const existing = new Set(prev.technologies.map((t) => t.toLowerCase()));
      const next = [...prev.technologies];
      for (const part of parts) {
        if (!existing.has(part.toLowerCase()) && next.length < 20) {
          existing.add(part.toLowerCase());
          next.push(part);
        }
      }
      return { ...prev, technologies: next };
    });
    setTechInput("");
  };

  const removeTechTag = (tag: string) => {
    setForm((prev) => ({
      ...prev,
      technologies: prev.technologies.filter((t) => t !== tag),
    }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setConfirmDiscard(false);

    startTransition(async () => {
      if (isCreating) {
        const res = await createProjectDraftAction(form);
        if (!res.ok || !res.projectId) {
          setFeedback({
            type: "error",
            text: res.error ?? "Failed to create project draft.",
          });
          return;
        }
        const normalizedSlug =
          form.slug.trim().toLowerCase() || slugifyProjectTitle(form.title);
        const createdItem: ProjectEditorItem = {
          id: res.projectId,
          isPublished: false,
          hasDraft: true,
          updatedAt: res.updatedAt ?? new Date().toISOString(),
          data: {
            ...form,
            slug: normalizedSlug,
            category: form.category.trim().toUpperCase(),
          },
        };
        const nextList = [...projects, createdItem].sort(
          (a, b) => a.data.displayOrder - b.data.displayOrder
        );
        setProjects(nextList);
        setSelectedId(createdItem.id);
        setSavedBaseline(createdItem.data);
        setForm(createdItem.data);
        setSlugTouched(true);
        setFeedback({
          type: "success",
          text: "New project draft created privately. Live portfolio remains unchanged.",
        });
        router.refresh();
        return;
      }

      if (!selectedProject) return;

      const res = await saveProjectDraftAction({
        id: selectedProject.id,
        data: form,
      });
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: res.error ?? "Failed to save project draft.",
        });
        return;
      }

      const updatedData: ProjectDraftPayload = {
        ...form,
        slug: form.slug.trim().toLowerCase() || slugifyProjectTitle(form.title),
        category: form.category.trim().toUpperCase(),
      };
      const nextList = projects
        .map((p) =>
          p.id === selectedProject.id
            ? {
                ...p,
                hasDraft: true,
                updatedAt: res.updatedAt ?? new Date().toISOString(),
                data: updatedData,
              }
            : p
        )
        .sort((a, b) => a.data.displayOrder - b.data.displayOrder);

      setProjects(nextList);
      setSavedBaseline(updatedData);
      setForm(updatedData);
      setFeedback({
        type: "success",
        text: "Project draft saved privately. Published content remains untouched.",
      });
      router.refresh();
    });
  };

  const handleDiscard = () => {
    if (!selectedProject) return;
    setFeedback(null);

    startTransition(async () => {
      const res = await discardProjectDraftAction(selectedProject.id);
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: res.error ?? "Failed to discard draft.",
        });
        setConfirmDiscard(false);
        return;
      }

      setConfirmDiscard(false);
      if (!selectedProject.isPublished) {
        const remaining = projects.filter((p) => p.id !== selectedProject.id);
        setProjects(remaining);
        if (remaining[0]) {
          selectProject(remaining[0]);
        } else {
          startNewProject();
        }
        setFeedback({
          type: "success",
          text: "Unpublished project draft deleted.",
        });
      } else {
        if (res.revertedData) {
          const reverted = res.revertedData;
          setProjects((prev) =>
            prev
              .map((p) =>
                p.id === selectedProject.id
                  ? { ...p, hasDraft: false, data: reverted }
                  : p
              )
              .sort((a, b) => a.data.displayOrder - b.data.displayOrder)
          );
          setSavedBaseline(reverted);
          setForm(reverted);
        }
        setFeedback({
          type: "success",
          text: "Pending draft discarded. Reverted to published project values.",
        });
        router.refresh();
      }
    });
  };

  const handleMove = (index: number, direction: -1 | 1) => {
    if (!canReorder) return;
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= projects.length) return;

    const previousProjects = projects;
    const previousBaseline = savedBaseline;
    const previousOrder = form.displayOrder;

    const reordered = [...projects];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);

    const updated = reordered.map((item, idx) => ({
      ...item,
      hasDraft: true,
      data: { ...item.data, displayOrder: idx + 1 },
    }));

    setProjects(updated);
    if (selectedProject) {
      const activeUpdated = updated.find((p) => p.id === selectedProject.id);
      if (activeUpdated) {
        setSavedBaseline(activeUpdated.data);
        setForm((prev) => ({
          ...prev,
          displayOrder: activeUpdated.data.displayOrder,
        }));
      }
    }

    startTransition(async () => {
      const res = await reorderProjectsDraftAction(updated.map((p) => p.id));
      if (!res.ok) {
        setProjects(previousProjects);
        setSavedBaseline(previousBaseline);
        setForm((prev) => ({ ...prev, displayOrder: previousOrder }));
        setFeedback({
          type: "error",
          text: res.error ?? "Failed to save project order.",
        });
        return;
      }
      setFeedback({
        type: "success",
        text: "Project order saved to drafts.",
      });
      router.refresh();
    });
  };

  const handlePublish = () => {
    if (!selectedProject || isDirty) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await publishProjectAction({
        id: selectedProject.id,
        expectedUpdatedAt: selectedProject.updatedAt,
      });
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: res.error ?? "Failed to publish project.",
        });
        return;
      }
      setProjects((prev) =>
        prev.map((p) =>
          p.id === selectedProject.id
            ? { ...p, isPublished: true, hasDraft: false }
            : p
        )
      );
      setFeedback({
        type: "success",
        text: res.warning
          ? `Project published. Note: ${res.warning}`
          : "Project draft published to the live database.",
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
        {/* Left Pane: Project List */}
        <GlassSurface
          variant="frosted"
          radius="lg"
          surfaceClassName="!p-4 space-y-3.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--color-graphite)]">
                Chapter 03 · {projects.length} total
              </p>
              <h2 className="font-serif text-[22px] leading-tight text-[var(--color-ink)]">
                Projects
              </h2>
            </div>
            <button
              type="button"
              onClick={startNewProject}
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
              placeholder="Search title, category, tech..."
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

          {!canReorder && projects.length > 1 ? (
            <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--color-graphite)]">
              Clear search & filter to reorder projects.
            </p>
          ) : null}

          {projects.length === 0 ? (
            <div className="rounded-[16px] border border-dashed border-[var(--color-divider)] bg-white/35 p-5 text-center space-y-2">
              <FolderKanban
                className="mx-auto h-6 w-6 text-[var(--color-graphite)]"
                strokeWidth={1.5}
              />
              <p className="font-sans text-[13px] text-[var(--color-graphite)]">
                No projects in the database yet. Create your first project draft
                on the right.
              </p>
            </div>
          ) : filteredProjects.length === 0 ? (
            <div className="rounded-[16px] border border-dashed border-[var(--color-divider)] bg-white/35 p-5 text-center">
              <p className="font-sans text-[13px] text-[var(--color-graphite)]">
                No projects match your current search or filter.
              </p>
            </div>
          ) : (
            <ul className="space-y-2">
              {filteredProjects.map((item, idx) => {
                const isSelected = selectedId === item.id;
                const cover = item.data.thumbnailMediaId
                  ? imageAssetsById.get(item.data.thumbnailMediaId)
                  : undefined;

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
                        onClick={() => selectProject(item)}
                        className="flex min-w-0 flex-1 cursor-pointer items-start gap-2.5 text-left"
                      >
                        <div className="flex h-11 w-14 shrink-0 items-center justify-center overflow-hidden rounded-[8px] border border-[var(--color-divider)] bg-[var(--color-canvas)]/70">
                          {cover?.previewUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={cover.previewUrl}
                              alt={item.data.thumbnailAlt || item.data.title}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <ImageIcon
                              className="h-4 w-4 text-[var(--color-graphite)]"
                              strokeWidth={1.5}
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

                      {canReorder && projects.length > 1 ? (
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
                            disabled={idx === projects.length - 1 || isPending}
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

        {/* Right Pane: Project Editor */}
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
                    ? "New Unpublished Project Draft"
                    : selectedProject?.isPublished
                      ? "Editing Published Project (Draft Isolation)"
                      : "Editing Unpublished Project Draft"}
                </p>
                <h2 className="font-serif text-[26px] leading-tight text-[var(--color-ink)]">
                  {form.title.trim() || (isCreating ? "Untitled Project" : "Project")}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {isDirty ? (
                  <span className="rounded-full bg-[var(--color-vermilion)]/15 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--color-vermilion)]">
                    Unsaved changes
                  </span>
                ) : selectedProject?.hasDraft ? (
                  <span className="rounded-full bg-[var(--color-sage)]/25 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--color-ink)]">
                    Draft saved
                  </span>
                ) : null}
              </div>
            </div>

            {selectedProject ? (
              <PublishControlBar
                isPublished={selectedProject.isPublished}
                hasDraft={selectedProject.hasDraft}
                isDirty={isDirty}
                isPending={isPending}
                onPublish={handlePublish}
              />
            ) : null}

            {/* Title & Slug */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="proj-title" className={LABEL_CLASS}>
                  Project Title *
                </label>
                <input
                  id="proj-title"
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  placeholder="e.g. SubZero"
                  className={INPUT_CLASS}
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="proj-slug" className={LABEL_CLASS}>
                  URL Slug *
                </label>
                <input
                  id="proj-slug"
                  type="text"
                  required
                  value={form.slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setForm((prev) => ({ ...prev, slug: e.target.value }));
                  }}
                  placeholder="subzero"
                  className={`${INPUT_CLASS} font-mono text-[13px]`}
                />
              </div>
            </div>

            {/* Category, Year, Display Order */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label htmlFor="proj-category" className={LABEL_CLASS}>
                  Category *
                </label>
                <input
                  id="proj-category"
                  type="text"
                  required
                  value={form.category}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, category: e.target.value }))
                  }
                  placeholder="SYSTEMS"
                  className={`${INPUT_CLASS} font-mono text-[13px] uppercase`}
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
                <label htmlFor="proj-year" className={LABEL_CLASS}>
                  Project Year
                </label>
                <input
                  id="proj-year"
                  type="text"
                  value={form.projectYear}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, projectYear: e.target.value }))
                  }
                  placeholder="2025"
                  className={INPUT_CLASS}
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="proj-order" className={LABEL_CLASS}>
                  Display Order *
                </label>
                <input
                  id="proj-order"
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

            {/* Short & Detailed Descriptions */}
            <div className="space-y-1.5">
              <label htmlFor="proj-short" className={LABEL_CLASS}>
                Short Description * (shown on Work card)
              </label>
              <input
                id="proj-short"
                type="text"
                required
                maxLength={240}
                value={form.shortDescription}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    shortDescription: e.target.value,
                  }))
                }
                placeholder="One-line summary of what the project does"
                className={INPUT_CLASS}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="proj-full" className={LABEL_CLASS}>
                Detailed Description
              </label>
              <textarea
                id="proj-full"
                rows={4}
                maxLength={4000}
                value={form.fullDescription}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    fullDescription: e.target.value,
                  }))
                }
                placeholder="Architecture notes, outcomes, or case study details..."
                className={INPUT_CLASS}
              />
            </div>

            {/* Technology Stack */}
            <div className="space-y-2">
              <label htmlFor="proj-tech" className={LABEL_CLASS}>
                Technology Stack ({form.technologies.length}/20)
              </label>
              <div className="flex gap-2">
                <input
                  id="proj-tech"
                  type="text"
                  value={techInput}
                  onChange={(e) => setTechInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addTechTag();
                    }
                  }}
                  placeholder="Add technology (e.g. Next.js, TypeScript) and press Enter"
                  className={INPUT_CLASS}
                />
                <SecondaryButton
                  type="button"
                  onClick={addTechTag}
                  className="!px-4 !py-2 shrink-0"
                >
                  Add
                </SecondaryButton>
              </div>
              {form.technologies.length > 0 ? (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {form.technologies.map((tech) => (
                    <span
                      key={tech}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-divider)] bg-white/75 px-3 py-1 font-mono text-[11px] text-[var(--color-ink)]"
                    >
                      {tech}
                      <button
                        type="button"
                        onClick={() => removeTechTag(tech)}
                        aria-label={`Remove ${tech}`}
                        className="cursor-pointer text-[var(--color-graphite)] hover:text-[var(--color-vermilion)]"
                      >
                        <X className="h-3 w-3" strokeWidth={2} />
                      </button>
                    </span>
                  ))}
                </div>
              ) : null}
            </div>

            {/* Cover Image via MediaAssetPicker */}
            <div className="space-y-2 rounded-[18px] border border-[var(--color-divider)] bg-white/40 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className={LABEL_CLASS}>
                  Cover Image (Staged via Media Library)
                </span>
                <div className="flex items-center gap-2">
                  <SecondaryButton
                    type="button"
                    onClick={() => setShowCoverPicker(true)}
                    className="!px-3.5 !py-1.5 !text-[12px]"
                  >
                    {selectedCoverAsset ? "Change Image" : "Select Image"}
                  </SecondaryButton>
                  {form.thumbnailMediaId ? (
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          thumbnailMediaId: null,
                        }))
                      }
                      className="cursor-pointer font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--color-graphite)] hover:text-[var(--color-vermilion)]"
                    >
                      Clear
                    </button>
                  ) : null}
                </div>
              </div>

              {selectedCoverAsset ? (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <div className="h-20 w-32 shrink-0 overflow-hidden rounded-[12px] border border-[var(--color-divider)] bg-[var(--color-canvas)]">
                    {selectedCoverAsset.previewUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={selectedCoverAsset.previewUrl}
                        alt={
                          form.thumbnailAlt ||
                          selectedCoverAsset.altText ||
                          selectedCoverAsset.fileName
                        }
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <ImageIcon className="h-5 w-5 text-[var(--color-graphite)]" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <p className="truncate font-sans text-[13px] font-medium text-[var(--color-ink)]">
                      {selectedCoverAsset.fileName}
                    </p>
                    <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--color-graphite)]">
                      {selectedCoverAsset.assetKind} · {selectedCoverAsset.status}
                    </p>
                    <input
                      type="text"
                      value={form.thumbnailAlt}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          thumbnailAlt: e.target.value,
                        }))
                      }
                      placeholder="Cover image alt text (for accessibility)"
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>
              ) : (
                <p className="font-sans text-[13px] text-[var(--color-graphite)]">
                  No cover image selected. The public Work card will render an
                  editorial placeholder until an image is staged and published.
                </p>
              )}
            </div>

            {/* URLs */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="proj-repo" className={LABEL_CLASS}>
                  GitHub / Repository URL
                </label>
                <input
                  id="proj-repo"
                  type="url"
                  value={form.sourceCodeUrl}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      sourceCodeUrl: e.target.value,
                    }))
                  }
                  placeholder="https://github.com/..."
                  className={INPUT_CLASS}
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="proj-demo" className={LABEL_CLASS}>
                  Live Demo URL
                </label>
                <input
                  id="proj-demo"
                  type="url"
                  value={form.externalUrl}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, externalUrl: e.target.value }))
                  }
                  placeholder="https://..."
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            {/* Layout & Card Presentation */}
            <div className="grid grid-cols-1 gap-4 rounded-[18px] border border-[var(--color-divider)] bg-white/40 p-4 sm:grid-cols-3">
              <label className="flex cursor-pointer items-start gap-2.5 sm:col-span-1">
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
                    Featured Card
                  </span>
                  <span className="block font-sans text-[12px] text-[var(--color-graphite)]">
                    Full-width top card in Work section.
                  </span>
                </span>
              </label>

              <div className="space-y-1.5">
                <label htmlFor="proj-accent" className={LABEL_CLASS}>
                  Card Accent Tone
                </label>
                <select
                  id="proj-accent"
                  value={form.accentTone}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      accentTone: e.target.value as ProjectAccentTone,
                    }))
                  }
                  className={INPUT_CLASS}
                >
                  <option value="none">None</option>
                  <option value="vermilion">Vermilion Glow</option>
                  <option value="leaf">Pressed Leaf</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="proj-theme" className={LABEL_CLASS}>
                  Placeholder Theme
                </label>
                <select
                  id="proj-theme"
                  value={form.placeholderTheme}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      placeholderTheme: e.target
                        .value as ProjectPlaceholderTheme,
                    }))
                  }
                  className={INPUT_CLASS}
                >
                  <option value="dark">Dark Ink</option>
                  <option value="paper">Warm Paper</option>
                </select>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-divider)] pt-4">
              <div>
                {!isCreating && selectedProject ? (
                  confirmDiscard ? (
                    <div className="flex items-center gap-2">
                      <span className="font-sans text-[13px] text-[var(--color-vermilion)]">
                        {selectedProject.isPublished
                          ? "Discard pending draft?"
                          : "Delete this draft project?"}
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
                        (selectedProject.isPublished && !selectedProject.hasDraft)
                      }
                      className="inline-flex cursor-pointer items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--color-graphite)] transition-colors hover:text-[var(--color-vermilion)] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span>
                        {selectedProject.isPublished
                          ? "Discard Draft"
                          : "Delete Draft Project"}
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
                      ? "Create Project Draft"
                      : "Save Project Draft"}
                </PrimaryButton>
              </div>
            </div>
          </form>
        </GlassSurface>
      </div>

      {showCoverPicker ? (
        <MediaAssetPicker
          assets={mediaAssets}
          acceptMimePrefix="image/"
          selectedId={form.thumbnailMediaId}
          title="Select Project Cover Image"
          onSelect={(asset) => {
            setForm((prev) => ({
              ...prev,
              thumbnailMediaId: asset.id,
              thumbnailAlt: prev.thumbnailAlt || asset.altText || asset.fileName,
            }));
            setShowCoverPicker(false);
          }}
          onClose={() => setShowCoverPicker(false)}
        />
      ) : null}
    </div>
  );
}
