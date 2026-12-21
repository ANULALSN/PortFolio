"use client";

import {
  ArrowDown,
  ArrowUp,
  Compass,
  FolderTree,
  Image as ImageIcon,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Wrench,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import {
  createCategoryDraftAction,
  createExplorationDraftAction,
  createTechnologyDraftAction,
  discardCategoryDraftAction,
  discardExplorationDraftAction,
  discardTechnologyDraftAction,
  publishCategoryAction,
  publishExplorationAction,
  publishTechnologyAction,
  reorderCategoriesDraftAction,
  reorderTechnologiesDraftAction,
  saveCategoryDraftAction,
  saveExplorationDraftAction,
  saveTechnologyDraftAction,
} from "@/app/admin/(studio)/toolkit/actions";
import { MediaAssetPicker } from "@/components/admin/MediaAssetPicker";
import { PublishControlBar } from "@/components/admin/PublishControlBar";
import {
  GlassSurface,
  PrimaryButton,
  SecondaryButton,
} from "@/components/primitives";
import type { MediaAssetItem } from "@/lib/studio/media";
import type { ToolkitEditorInitialData } from "@/lib/studio/toolkit";
import {
  ALLOWED_TOOLKIT_ICONS,
  slugifyCategoryTitle,
  type ExplorationDraftPayload,
  type ExplorationEditorItem,
  type ToolkitAccentPlacement,
  type ToolkitCategoryDraftPayload,
  type ToolkitCategoryEditorItem,
  type ToolkitIconKey,
  type ToolkitItemDraftPayload,
  type ToolkitItemEditorItem,
} from "@/lib/studio/toolkit-validation";

type ToolkitTab = "categories" | "technologies" | "explorations";

interface ToolkitEditorClientProps {
  initialData: ToolkitEditorInitialData;
  imageAssets: MediaAssetItem[];
}

const INPUT_CLASS =
  "w-full rounded-[12px] border border-[var(--color-divider)] bg-white/65 px-3.5 py-2.5 font-sans text-[14px] text-[var(--color-ink)] placeholder:text-[var(--color-graphite)]/60 transition-colors focus:border-[var(--color-ink)] focus:outline-none disabled:opacity-60";

const LABEL_CLASS =
  "block font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--color-graphite)]";

function emptyCategory(nextOrder: number): ToolkitCategoryDraftPayload {
  return {
    title: "",
    slug: "",
    indexLabel: String(nextOrder).padStart(2, "0"),
    iconKey: "development",
    accentPlacement: "top-left",
    displayOrder: nextOrder,
    isVisible: true,
  };
}

function emptyTechnology(
  defaultCategoryId: string,
  nextOrder: number
): ToolkitItemDraftPayload {
  return {
    categoryId: defaultCategoryId,
    name: "",
    iconUrl: ALLOWED_TOOLKIT_ICONS[0].url,
    shortUsageDescription: "",
    externalUrl: "",
    displayOrder: nextOrder,
    isVisible: true,
  };
}

function emptyExploration(nextOrder: number): ExplorationDraftPayload {
  return {
    eyebrow: "IN PRACTICE",
    title: "",
    description: "",
    illustrationMediaId: null,
    illustrationUrl: "/assets/study-assistant-sketch.png",
    illustrationAlt: "",
    isActive: true,
    displayOrder: nextOrder,
  };
}

export function ToolkitEditorClient({
  initialData,
  imageAssets,
}: ToolkitEditorClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<ToolkitTab>("categories");
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Categories state
  const [categories, setCategories] = useState<ToolkitCategoryEditorItem[]>(
    initialData.categories
  );
  const [selectedCatId, setSelectedCatId] = useState<string | "new">(
    initialData.categories[0]?.id ?? "new"
  );
  const [catBaseline, setCatBaseline] = useState<ToolkitCategoryDraftPayload>(
    initialData.categories[0]?.data ?? emptyCategory(1)
  );
  const [catForm, setCatForm] = useState<ToolkitCategoryDraftPayload>(
    initialData.categories[0]?.data ?? emptyCategory(1)
  );
  const [catSlugTouched, setCatSlugTouched] = useState<boolean>(
    Boolean(initialData.categories[0])
  );
  const [confirmCatDiscard, setConfirmCatDiscard] = useState(false);

  // Technologies state
  const [technologies, setTechnologies] = useState<ToolkitItemEditorItem[]>(
    initialData.technologies
  );
  const [selectedTechId, setSelectedTechId] = useState<string | "new">(
    initialData.technologies[0]?.id ?? "new"
  );
  const [techBaseline, setTechBaseline] = useState<ToolkitItemDraftPayload>(
    initialData.technologies[0]?.data ??
      emptyTechnology(initialData.categories[0]?.id ?? "", 1)
  );
  const [techForm, setTechForm] = useState<ToolkitItemDraftPayload>(
    initialData.technologies[0]?.data ??
      emptyTechnology(initialData.categories[0]?.id ?? "", 1)
  );
  const [techSearch, setTechSearch] = useState("");
  const [techCatFilter, setTechCatFilter] = useState<string>("all");
  const [confirmTechDiscard, setConfirmTechDiscard] = useState(false);

  // Explorations state
  const [explorations, setExplorations] = useState<ExplorationEditorItem[]>(
    initialData.explorations
  );
  const [selectedExpId, setSelectedExpId] = useState<string | "new">(
    initialData.explorations[0]?.id ?? "new"
  );
  const [expBaseline, setExpBaseline] = useState<ExplorationDraftPayload>(
    initialData.explorations[0]?.data ?? emptyExploration(1)
  );
  const [expForm, setExpForm] = useState<ExplorationDraftPayload>(
    initialData.explorations[0]?.data ?? emptyExploration(1)
  );
  const [showExpPicker, setShowExpPicker] = useState(false);
  const [confirmExpDiscard, setConfirmExpDiscard] = useState(false);

  const categoriesById = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const imageAssetsById = useMemo(
    () => new Map(imageAssets.map((a) => [a.id, a])),
    [imageAssets]
  );

  const techCountByCategory = useMemo(() => {
    const counts = new Map<string, number>();
    for (const t of technologies) {
      counts.set(t.data.categoryId, (counts.get(t.data.categoryId) ?? 0) + 1);
    }
    return counts;
  }, [technologies]);

  const catDirty = JSON.stringify(catForm) !== JSON.stringify(catBaseline);
  const techDirty = JSON.stringify(techForm) !== JSON.stringify(techBaseline);
  const expDirty = JSON.stringify(expForm) !== JSON.stringify(expBaseline);

  const selectedCat =
    selectedCatId === "new"
      ? null
      : (categories.find((c) => c.id === selectedCatId) ?? null);
  const selectedTech =
    selectedTechId === "new"
      ? null
      : (technologies.find((t) => t.id === selectedTechId) ?? null);
  const selectedExp =
    selectedExpId === "new"
      ? null
      : (explorations.find((e) => e.id === selectedExpId) ?? null);

  const filteredTechnologies = useMemo(() => {
    const q = techSearch.trim().toLowerCase();
    return technologies.filter((t) => {
      if (techCatFilter !== "all" && t.data.categoryId !== techCatFilter) {
        return false;
      }
      if (!q) return true;
      return (
        t.data.name.toLowerCase().includes(q) ||
        t.data.shortUsageDescription.toLowerCase().includes(q)
      );
    });
  }, [technologies, techSearch, techCatFilter]);

  const canReorderTech = techSearch.trim() === "" && techCatFilter === "all";

  // -------------------------------------------------------------------------
  // Category Handlers
  // -------------------------------------------------------------------------
  const selectCategory = (item: ToolkitCategoryEditorItem) => {
    setSelectedCatId(item.id);
    setCatBaseline(item.data);
    setCatForm(item.data);
    setCatSlugTouched(true);
    setConfirmCatDiscard(false);
    setFeedback(null);
  };

  const startNewCategory = () => {
    const nextOrder =
      categories.reduce((m, c) => Math.max(m, c.data.displayOrder), 0) + 1;
    const empty = emptyCategory(nextOrder);
    setSelectedCatId("new");
    setCatBaseline(empty);
    setCatForm(empty);
    setCatSlugTouched(false);
    setConfirmCatDiscard(false);
    setFeedback(null);
  };

  const handleSaveCategory = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setConfirmCatDiscard(false);
    startTransition(async () => {
      if (selectedCatId === "new") {
        const res = await createCategoryDraftAction(catForm);
        if (!res.ok || !res.id) {
          setFeedback({
            type: "error",
            text: res.error ?? "Failed to create category draft.",
          });
          return;
        }
        const normalizedSlug =
          catForm.slug.trim().toLowerCase() ||
          slugifyCategoryTitle(catForm.title);
        const created: ToolkitCategoryEditorItem = {
          id: res.id,
          isPublished: false,
          hasDraft: true,
          updatedAt: res.updatedAt ?? new Date().toISOString(),
          data: { ...catForm, slug: normalizedSlug },
        };
        setCategories((prev) =>
          [...prev, created].sort(
            (a, b) => a.data.displayOrder - b.data.displayOrder
          )
        );
        setSelectedCatId(created.id);
        setCatBaseline(created.data);
        setCatForm(created.data);
        setCatSlugTouched(true);
        setFeedback({
          type: "success",
          text: "Category draft created privately.",
        });
        router.refresh();
        return;
      }

      if (!selectedCat) return;
      const res = await saveCategoryDraftAction({
        id: selectedCat.id,
        data: catForm,
      });
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: res.error ?? "Failed to save category draft.",
        });
        return;
      }
      const normalizedSlug =
        catForm.slug.trim().toLowerCase() ||
        slugifyCategoryTitle(catForm.title);
      const updatedData = { ...catForm, slug: normalizedSlug };
      setCategories((prev) =>
        prev
          .map((c) =>
            c.id === selectedCat.id
              ? {
                  ...c,
                  hasDraft: true,
                  updatedAt: res.updatedAt ?? new Date().toISOString(),
                  data: updatedData,
                }
              : c
          )
          .sort((a, b) => a.data.displayOrder - b.data.displayOrder)
      );
      setCatBaseline(updatedData);
      setCatForm(updatedData);
      setFeedback({
        type: "success",
        text: "Category draft saved privately.",
      });
      router.refresh();
    });
  };

  const handleDiscardCategory = () => {
    if (!selectedCat) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await discardCategoryDraftAction(selectedCat.id);
      setConfirmCatDiscard(false);
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: res.error ?? "Failed to discard category draft.",
        });
        return;
      }
      if (!selectedCat.isPublished) {
        const remaining = categories.filter((c) => c.id !== selectedCat.id);
        setCategories(remaining);
        if (remaining[0]) selectCategory(remaining[0]);
        else startNewCategory();
        setFeedback({
          type: "success",
          text: "Unpublished category draft deleted.",
        });
      } else {
        if (res.revertedData) {
          const rev = res.revertedData;
          setCategories((prev) =>
            prev
              .map((c) =>
                c.id === selectedCat.id
                  ? { ...c, hasDraft: false, data: rev }
                  : c
              )
              .sort((a, b) => a.data.displayOrder - b.data.displayOrder)
          );
          setCatBaseline(rev);
          setCatForm(rev);
        }
        setFeedback({
          type: "success",
          text: "Category draft discarded. Reverted to published values.",
        });
        router.refresh();
      }
    });
  };

  const handleMoveCategory = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= categories.length) return;
    const prevCats = categories;
    const prevBase = catBaseline;
    const prevOrder = catForm.displayOrder;

    const copy = [...categories];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    const updated = copy.map((c, idx) => ({
      ...c,
      hasDraft: true,
      data: { ...c.data, displayOrder: idx + 1 },
    }));
    setCategories(updated);
    if (selectedCat) {
      const active = updated.find((c) => c.id === selectedCat.id);
      if (active) {
        setCatBaseline(active.data);
        setCatForm((p) => ({ ...p, displayOrder: active.data.displayOrder }));
      }
    }
    startTransition(async () => {
      const res = await reorderCategoriesDraftAction(updated.map((c) => c.id));
      if (!res.ok) {
        setCategories(prevCats);
        setCatBaseline(prevBase);
        setCatForm((p) => ({ ...p, displayOrder: prevOrder }));
        setFeedback({
          type: "error",
          text: res.error ?? "Failed to reorder categories.",
        });
        return;
      }
      setFeedback({ type: "success", text: "Category order saved to drafts." });
      router.refresh();
    });
  };

  // -------------------------------------------------------------------------
  // Technology Handlers
  // -------------------------------------------------------------------------
  const selectTechnology = (item: ToolkitItemEditorItem) => {
    setSelectedTechId(item.id);
    setTechBaseline(item.data);
    setTechForm(item.data);
    setConfirmTechDiscard(false);
    setFeedback(null);
  };

  const startNewTechnology = () => {
    const nextOrder =
      technologies.reduce((m, t) => Math.max(m, t.data.displayOrder), 0) + 1;
    const defaultCat =
      (techCatFilter !== "all" ? techCatFilter : categories[0]?.id) ?? "";
    const empty = emptyTechnology(defaultCat, nextOrder);
    setSelectedTechId("new");
    setTechBaseline(empty);
    setTechForm(empty);
    setConfirmTechDiscard(false);
    setFeedback(null);
  };

  const handleSaveTechnology = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setConfirmTechDiscard(false);
    startTransition(async () => {
      if (selectedTechId === "new") {
        const res = await createTechnologyDraftAction(techForm);
        if (!res.ok || !res.id) {
          setFeedback({
            type: "error",
            text: res.error ?? "Failed to create technology draft.",
          });
          return;
        }
        const created: ToolkitItemEditorItem = {
          id: res.id,
          isPublished: false,
          hasDraft: true,
          updatedAt: res.updatedAt ?? new Date().toISOString(),
          data: { ...techForm },
        };
        setTechnologies((prev) =>
          [...prev, created].sort(
            (a, b) => a.data.displayOrder - b.data.displayOrder
          )
        );
        setSelectedTechId(created.id);
        setTechBaseline(created.data);
        setTechForm(created.data);
        setFeedback({
          type: "success",
          text: "Technology draft created privately.",
        });
        router.refresh();
        return;
      }

      if (!selectedTech) return;
      const res = await saveTechnologyDraftAction({
        id: selectedTech.id,
        data: techForm,
      });
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: res.error ?? "Failed to save technology draft.",
        });
        return;
      }
      setTechnologies((prev) =>
        prev
          .map((t) =>
            t.id === selectedTech.id
              ? {
                  ...t,
                  hasDraft: true,
                  updatedAt: res.updatedAt ?? new Date().toISOString(),
                  data: { ...techForm },
                }
              : t
          )
          .sort((a, b) => a.data.displayOrder - b.data.displayOrder)
      );
      setTechBaseline(techForm);
      setFeedback({
        type: "success",
        text: "Technology draft saved privately.",
      });
      router.refresh();
    });
  };

  const handleDiscardTechnology = () => {
    if (!selectedTech) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await discardTechnologyDraftAction(selectedTech.id);
      setConfirmTechDiscard(false);
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: res.error ?? "Failed to discard technology draft.",
        });
        return;
      }
      if (!selectedTech.isPublished) {
        const remaining = technologies.filter((t) => t.id !== selectedTech.id);
        setTechnologies(remaining);
        if (remaining[0]) selectTechnology(remaining[0]);
        else startNewTechnology();
        setFeedback({
          type: "success",
          text: "Unpublished technology draft deleted.",
        });
      } else {
        if (res.revertedData) {
          const rev = res.revertedData;
          setTechnologies((prev) =>
            prev
              .map((t) =>
                t.id === selectedTech.id
                  ? { ...t, hasDraft: false, data: rev }
                  : t
              )
              .sort((a, b) => a.data.displayOrder - b.data.displayOrder)
          );
          setTechBaseline(rev);
          setTechForm(rev);
        }
        setFeedback({
          type: "success",
          text: "Technology draft discarded. Reverted to published values.",
        });
        router.refresh();
      }
    });
  };

  const handleMoveTechnology = (index: number, direction: -1 | 1) => {
    if (!canReorderTech) return;
    const target = index + direction;
    if (target < 0 || target >= technologies.length) return;
    const prevTech = technologies;
    const prevBase = techBaseline;
    const prevOrder = techForm.displayOrder;

    const copy = [...technologies];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    const updated = copy.map((t, idx) => ({
      ...t,
      hasDraft: true,
      data: { ...t.data, displayOrder: idx + 1 },
    }));
    setTechnologies(updated);
    if (selectedTech) {
      const active = updated.find((t) => t.id === selectedTech.id);
      if (active) {
        setTechBaseline(active.data);
        setTechForm((p) => ({ ...p, displayOrder: active.data.displayOrder }));
      }
    }
    startTransition(async () => {
      const res = await reorderTechnologiesDraftAction(updated.map((t) => t.id));
      if (!res.ok) {
        setTechnologies(prevTech);
        setTechBaseline(prevBase);
        setTechForm((p) => ({ ...p, displayOrder: prevOrder }));
        setFeedback({
          type: "error",
          text: res.error ?? "Failed to reorder technologies.",
        });
        return;
      }
      setFeedback({
        type: "success",
        text: "Technology order saved to drafts.",
      });
      router.refresh();
    });
  };

  // -------------------------------------------------------------------------
  // Exploration Handlers
  // -------------------------------------------------------------------------
  const selectExploration = (item: ExplorationEditorItem) => {
    setSelectedExpId(item.id);
    setExpBaseline(item.data);
    setExpForm(item.data);
    setConfirmExpDiscard(false);
    setFeedback(null);
  };

  const startNewExploration = () => {
    const nextOrder =
      explorations.reduce((m, e) => Math.max(m, e.data.displayOrder), 0) + 1;
    const empty = emptyExploration(nextOrder);
    setSelectedExpId("new");
    setExpBaseline(empty);
    setExpForm(empty);
    setConfirmExpDiscard(false);
    setFeedback(null);
  };

  const handleSaveExploration = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setConfirmExpDiscard(false);
    startTransition(async () => {
      if (selectedExpId === "new") {
        const res = await createExplorationDraftAction(expForm);
        if (!res.ok || !res.id) {
          setFeedback({
            type: "error",
            text: res.error ?? "Failed to create exploration draft.",
          });
          return;
        }
        const created: ExplorationEditorItem = {
          id: res.id,
          isPublished: false,
          hasDraft: true,
          updatedAt: res.updatedAt ?? new Date().toISOString(),
          data: { ...expForm },
        };
        setExplorations((prev) =>
          [...prev, created].sort(
            (a, b) => a.data.displayOrder - b.data.displayOrder
          )
        );
        setSelectedExpId(created.id);
        setExpBaseline(created.data);
        setExpForm(created.data);
        setFeedback({
          type: "success",
          text: "Exploration draft created privately.",
        });
        router.refresh();
        return;
      }

      if (!selectedExp) return;
      const res = await saveExplorationDraftAction({
        id: selectedExp.id,
        data: expForm,
      });
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: res.error ?? "Failed to save exploration draft.",
        });
        return;
      }
      setExplorations((prev) =>
        prev
          .map((item) =>
            item.id === selectedExp.id
              ? {
                  ...item,
                  hasDraft: true,
                  updatedAt: res.updatedAt ?? new Date().toISOString(),
                  data: { ...expForm },
                }
              : item
          )
          .sort((a, b) => a.data.displayOrder - b.data.displayOrder)
      );
      setExpBaseline(expForm);
      setFeedback({
        type: "success",
        text: "Exploration draft saved privately.",
      });
      router.refresh();
    });
  };

  const handleDiscardExploration = () => {
    if (!selectedExp) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await discardExplorationDraftAction(selectedExp.id);
      setConfirmExpDiscard(false);
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: res.error ?? "Failed to discard exploration draft.",
        });
        return;
      }
      if (!selectedExp.isPublished) {
        const remaining = explorations.filter((e) => e.id !== selectedExp.id);
        setExplorations(remaining);
        if (remaining[0]) selectExploration(remaining[0]);
        else startNewExploration();
        setFeedback({
          type: "success",
          text: "Unpublished exploration draft deleted.",
        });
      } else {
        if (res.revertedData) {
          const rev = res.revertedData;
          setExplorations((prev) =>
            prev
              .map((e) =>
                e.id === selectedExp.id
                  ? { ...e, hasDraft: false, data: rev }
                  : e
              )
              .sort((a, b) => a.data.displayOrder - b.data.displayOrder)
          );
          setExpBaseline(rev);
          setExpForm(rev);
        }
        setFeedback({
          type: "success",
          text: "Exploration draft discarded. Reverted to published values.",
        });
        router.refresh();
      }
    });
  };

  const selectedExpAsset = expForm.illustrationMediaId
    ? imageAssetsById.get(expForm.illustrationMediaId)
    : undefined;

  const handlePublishCategory = () => {
    if (!selectedCat || catDirty) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await publishCategoryAction({
        id: selectedCat.id,
        expectedUpdatedAt: selectedCat.updatedAt,
      });
      if (!res.ok) {
        setFeedback({ type: "error", text: res.error ?? "Failed to publish category." });
        return;
      }
      setCategories((prev) =>
        prev.map((c) =>
          c.id === selectedCat.id ? { ...c, isPublished: true, hasDraft: false } : c
        )
      );
      setFeedback({ type: "success", text: "Category draft published to the live database." });
      router.refresh();
    });
  };

  const handlePublishTechnology = () => {
    if (!selectedTech || techDirty) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await publishTechnologyAction({
        id: selectedTech.id,
        expectedUpdatedAt: selectedTech.updatedAt,
      });
      if (!res.ok) {
        setFeedback({ type: "error", text: res.error ?? "Failed to publish technology." });
        return;
      }
      setTechnologies((prev) =>
        prev.map((t) =>
          t.id === selectedTech.id ? { ...t, isPublished: true, hasDraft: false } : t
        )
      );
      setFeedback({ type: "success", text: "Technology draft published to the live database." });
      router.refresh();
    });
  };

  const handlePublishExploration = () => {
    if (!selectedExp || expDirty) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await publishExplorationAction({
        id: selectedExp.id,
        expectedUpdatedAt: selectedExp.updatedAt,
      });
      if (!res.ok) {
        setFeedback({ type: "error", text: res.error ?? "Failed to publish exploration." });
        return;
      }
      setExplorations((prev) =>
        prev.map((e) =>
          e.id === selectedExp.id ? { ...e, isPublished: true, hasDraft: false } : e
        )
      );
      setFeedback({
        type: "success",
        text: res.warning
          ? `Exploration published. Note: ${res.warning}`
          : "Exploration draft published to the live database.",
      });
      router.refresh();
    });
  };

  return (
    <div className="space-y-4">
      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            {
              id: "categories",
              label: "Categories",
              count: categories.length,
              dirty: catDirty,
              icon: FolderTree,
            },
            {
              id: "technologies",
              label: "Technologies",
              count: technologies.length,
              dirty: techDirty,
              icon: Wrench,
            },
            {
              id: "explorations",
              label: "Current Explorations",
              count: explorations.length,
              dirty: expDirty,
              icon: Compass,
            },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setFeedback(null);
              }}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 font-sans text-[13px] transition-colors ${
                active
                  ? "border-[var(--color-ink)] bg-[var(--color-ink)] font-medium text-white"
                  : "border-[var(--color-divider)] bg-white/60 text-[var(--color-ink)] hover:bg-white"
              }`}
            >
              <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                  active
                    ? "bg-white/20 text-white"
                    : "bg-[var(--color-canvas)] text-[var(--color-graphite)]"
                }`}
              >
                {tab.count}
              </span>
              {tab.dirty ? (
                <span
                  aria-label="Unsaved changes"
                  className="h-2 w-2 rounded-full bg-[var(--color-vermilion)]"
                />
              ) : null}
            </button>
          );
        })}
      </div>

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

      {/* ================================================================= */}
      {/* TAB 1: CATEGORIES                                                 */}
      {/* ================================================================= */}
      {activeTab === "categories" ? (
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[320px_1fr]">
          <GlassSurface
            variant="frosted"
            radius="lg"
            surfaceClassName="!p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-[22px] text-[var(--color-ink)]">
                Categories
              </h2>
              <button
                type="button"
                onClick={startNewCategory}
                disabled={isPending}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--color-ink)] px-3.5 py-1.5 font-sans text-[13px] font-medium text-white hover:bg-[var(--color-vermilion)] disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                <span>New</span>
              </button>
            </div>

            {categories.length === 0 ? (
              <div className="rounded-[16px] border border-dashed border-[var(--color-divider)] bg-white/35 p-5 text-center">
                <p className="font-sans text-[13px] text-[var(--color-graphite)]">
                  No categories yet. Create your first toolkit category on the
                  right.
                </p>
              </div>
            ) : (
              <ul className="space-y-2">
                {categories.map((cat, idx) => (
                  <li
                    key={cat.id}
                    className={`rounded-[16px] border transition-colors ${
                      selectedCatId === cat.id
                        ? "border-[var(--color-ink)] bg-white/85"
                        : "border-[var(--color-divider)] bg-white/50 hover:bg-white/75"
                    }`}
                  >
                    <div className="flex items-start gap-2 p-2.5">
                      <button
                        type="button"
                        onClick={() => selectCategory(cat)}
                        className="min-w-0 flex-1 cursor-pointer text-left"
                      >
                        <p className="truncate font-sans text-[13px] font-medium text-[var(--color-ink)]">
                          {cat.data.indexLabel} · {cat.data.title}
                        </p>
                        <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--color-graphite)]">
                          #{cat.data.displayOrder} · {cat.data.iconKey} ·{" "}
                          {techCountByCategory.get(cat.id) ?? 0} items
                        </p>
                        <div className="mt-1 flex flex-wrap gap-1">
                          <span
                            className={`rounded-full px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.06em] ${
                              cat.isPublished
                                ? "bg-[var(--color-sage)]/25 text-[var(--color-ink)]"
                                : "border border-[var(--color-divider)] bg-white/70 text-[var(--color-graphite)]"
                            }`}
                          >
                            {cat.isPublished ? "Published" : "Draft only"}
                          </span>
                          {!cat.data.isVisible ? (
                            <span className="rounded-full bg-black/10 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.06em] text-[var(--color-graphite)]">
                              Hidden
                            </span>
                          ) : null}
                          {cat.hasDraft && cat.isPublished ? (
                            <span className="rounded-full bg-[var(--color-vermilion)]/15 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.06em] text-[var(--color-vermilion)]">
                              Draft changes
                            </span>
                          ) : null}
                        </div>
                      </button>

                      {categories.length > 1 ? (
                        <div className="flex flex-col gap-1">
                          <button
                            type="button"
                            onClick={() => handleMoveCategory(idx, -1)}
                            disabled={idx === 0 || isPending}
                            aria-label={`Move ${cat.data.title} up`}
                            className="cursor-pointer rounded-[6px] border border-[var(--color-divider)] bg-white/70 p-1 text-[var(--color-graphite)] hover:text-[var(--color-ink)] disabled:opacity-35"
                          >
                            <ArrowUp className="h-3 w-3" strokeWidth={1.75} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveCategory(idx, 1)}
                            disabled={
                              idx === categories.length - 1 || isPending
                            }
                            aria-label={`Move ${cat.data.title} down`}
                            className="cursor-pointer rounded-[6px] border border-[var(--color-divider)] bg-white/70 p-1 text-[var(--color-graphite)] hover:text-[var(--color-ink)] disabled:opacity-35"
                          >
                            <ArrowDown className="h-3 w-3" strokeWidth={1.75} />
                          </button>
                        </div>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </GlassSurface>

          <GlassSurface
            variant="frosted"
            radius="lg"
            surfaceClassName="!p-6 sm:!p-7"
          >
            <form onSubmit={handleSaveCategory} className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-divider)] pb-4">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--color-graphite)]">
                    {selectedCatId === "new"
                      ? "New Unpublished Category Draft"
                      : selectedCat?.isPublished
                        ? "Editing Published Category (Draft Isolation)"
                        : "Editing Unpublished Category Draft"}
                  </p>
                  <h2 className="font-serif text-[26px] leading-tight text-[var(--color-ink)]">
                    {catForm.title.trim() || "Category"}
                  </h2>
                </div>
                {catDirty ? (
                  <span className="rounded-full bg-[var(--color-vermilion)]/15 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--color-vermilion)]">
                    Unsaved changes
                  </span>
                ) : null}
              </div>

              {selectedCat ? (
                <PublishControlBar
                  isPublished={selectedCat.isPublished}
                  hasDraft={selectedCat.hasDraft}
                  isDirty={catDirty}
                  isPending={isPending}
                  onPublish={handlePublishCategory}
                />
              ) : null}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="space-y-1.5 sm:col-span-2">
                  <label htmlFor="cat-title" className={LABEL_CLASS}>
                    Category Title *
                  </label>
                  <input
                    id="cat-title"
                    type="text"
                    required
                    value={catForm.title}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCatForm((p) => ({
                        ...p,
                        title: val,
                        slug:
                          !catSlugTouched && selectedCatId === "new"
                            ? slugifyCategoryTitle(val)
                            : p.slug,
                      }));
                    }}
                    placeholder="e.g. Development"
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="cat-index" className={LABEL_CLASS}>
                    Index Label *
                  </label>
                  <input
                    id="cat-index"
                    type="text"
                    required
                    value={catForm.indexLabel}
                    onChange={(e) =>
                      setCatForm((p) => ({ ...p, indexLabel: e.target.value }))
                    }
                    placeholder="01"
                    className={`${INPUT_CLASS} font-mono`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="cat-slug" className={LABEL_CLASS}>
                    Slug *
                  </label>
                  <input
                    id="cat-slug"
                    type="text"
                    required
                    value={catForm.slug}
                    onChange={(e) => {
                      setCatSlugTouched(true);
                      setCatForm((p) => ({ ...p, slug: e.target.value }));
                    }}
                    placeholder="development"
                    className={`${INPUT_CLASS} font-mono text-[13px]`}
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="cat-order" className={LABEL_CLASS}>
                    Display Order *
                  </label>
                  <input
                    id="cat-order"
                    type="number"
                    min={1}
                    max={9999}
                    required
                    value={catForm.displayOrder}
                    onChange={(e) =>
                      setCatForm((p) => ({
                        ...p,
                        displayOrder: Number(e.target.value) || 1,
                      }))
                    }
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="cat-icon" className={LABEL_CLASS}>
                    Category Icon Key
                  </label>
                  <select
                    id="cat-icon"
                    value={catForm.iconKey}
                    onChange={(e) =>
                      setCatForm((p) => ({
                        ...p,
                        iconKey: e.target.value as ToolkitIconKey,
                      }))
                    }
                    className={INPUT_CLASS}
                  >
                    <option value="development">Development</option>
                    <option value="data">Data & Backend</option>
                    <option value="ai">AI & Systems</option>
                    <option value="creative">Creative</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="cat-accent" className={LABEL_CLASS}>
                    Card Accent Corner
                  </label>
                  <select
                    id="cat-accent"
                    value={catForm.accentPlacement}
                    onChange={(e) =>
                      setCatForm((p) => ({
                        ...p,
                        accentPlacement: e.target
                          .value as ToolkitAccentPlacement,
                      }))
                    }
                    className={INPUT_CLASS}
                  >
                    <option value="top-left">Top Left</option>
                    <option value="top-right">Top Right</option>
                    <option value="bottom-left">Bottom Left</option>
                    <option value="bottom-right">Bottom Right</option>
                  </select>
                </div>
              </div>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-[16px] border border-[var(--color-divider)] bg-white/40 p-4">
                <input
                  type="checkbox"
                  checked={catForm.isVisible}
                  onChange={(e) =>
                    setCatForm((p) => ({ ...p, isVisible: e.target.checked }))
                  }
                  className="mt-1 h-4 w-4 accent-[var(--color-vermilion)]"
                />
                <span>
                  <span className="block font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--color-ink)]">
                    Category Visible
                  </span>
                  <span className="block font-sans text-[12px] text-[var(--color-graphite)]">
                    When hidden, all child technologies in this category are
                    automatically hidden on the public portfolio by RLS.
                  </span>
                </span>
              </label>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-divider)] pt-4">
                <div>
                  {selectedCat ? (
                    confirmCatDiscard ? (
                      <div className="flex items-center gap-2">
                        <span className="font-sans text-[13px] text-[var(--color-vermilion)]">
                          {selectedCat.isPublished
                            ? "Discard pending draft?"
                            : "Delete this draft category?"}
                        </span>
                        <button
                          type="button"
                          onClick={handleDiscardCategory}
                          disabled={isPending}
                          className="cursor-pointer rounded-full bg-[var(--color-vermilion)] px-3 py-1 font-mono text-[11px] uppercase tracking-[0.06em] text-white"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmCatDiscard(false)}
                          className="cursor-pointer font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--color-graphite)]"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmCatDiscard(true)}
                        disabled={
                          isPending ||
                          (selectedCat.isPublished && !selectedCat.hasDraft)
                        }
                        className="inline-flex cursor-pointer items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--color-graphite)] hover:text-[var(--color-vermilion)] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                        <span>
                          {selectedCat.isPublished
                            ? "Discard Draft"
                            : "Delete Draft Category"}
                        </span>
                      </button>
                    )
                  ) : null}
                </div>

                <div className="flex items-center gap-2.5">
                  {catDirty ? (
                    <SecondaryButton
                      type="button"
                      disabled={isPending}
                      onClick={() => setCatForm(catBaseline)}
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
                      : selectedCatId === "new"
                        ? "Create Category Draft"
                        : "Save Category Draft"}
                  </PrimaryButton>
                </div>
              </div>
            </form>
          </GlassSurface>
        </div>
      ) : null}

      {/* ================================================================= */}
      {/* TAB 2: TECHNOLOGIES                                               */}
      {/* ================================================================= */}
      {activeTab === "technologies" ? (
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[340px_1fr]">
          <GlassSurface
            variant="frosted"
            radius="lg"
            surfaceClassName="!p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-[22px] text-[var(--color-ink)]">
                Technologies
              </h2>
              <button
                type="button"
                onClick={startNewTechnology}
                disabled={isPending || categories.length === 0}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--color-ink)] px-3.5 py-1.5 font-sans text-[13px] font-medium text-white hover:bg-[var(--color-vermilion)] disabled:opacity-50"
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
                value={techSearch}
                onChange={(e) => setTechSearch(e.target.value)}
                placeholder="Search technology..."
                className="w-full rounded-[12px] border border-[var(--color-divider)] bg-white/65 py-2 pl-8 pr-3 font-sans text-[13px] text-[var(--color-ink)] placeholder:text-[var(--color-graphite)]/60 focus:border-[var(--color-ink)] focus:outline-none"
              />
            </div>

            <select
              aria-label="Filter by category"
              value={techCatFilter}
              onChange={(e) => setTechCatFilter(e.target.value)}
              className="w-full rounded-[12px] border border-[var(--color-divider)] bg-white/65 px-3 py-2 font-sans text-[13px] text-[var(--color-ink)] focus:border-[var(--color-ink)] focus:outline-none"
            >
              <option value="all">All categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.data.indexLabel} · {c.data.title}
                </option>
              ))}
            </select>

            {categories.length === 0 ? (
              <div className="rounded-[16px] border border-dashed border-[var(--color-divider)] bg-white/35 p-5 text-center">
                <p className="font-sans text-[13px] text-[var(--color-graphite)]">
                  Create a category first before adding technologies.
                </p>
              </div>
            ) : filteredTechnologies.length === 0 ? (
              <div className="rounded-[16px] border border-dashed border-[var(--color-divider)] bg-white/35 p-5 text-center">
                <p className="font-sans text-[13px] text-[var(--color-graphite)]">
                  No technologies match your current filter.
                </p>
              </div>
            ) : (
              <ul className="space-y-2">
                {filteredTechnologies.map((tech, idx) => {
                  const parentCat = categoriesById.get(tech.data.categoryId);
                  return (
                    <li
                      key={tech.id}
                      className={`rounded-[16px] border transition-colors ${
                        selectedTechId === tech.id
                          ? "border-[var(--color-ink)] bg-white/85"
                          : "border-[var(--color-divider)] bg-white/50 hover:bg-white/75"
                      }`}
                    >
                      <div className="flex items-start gap-2.5 p-2.5">
                        <button
                          type="button"
                          onClick={() => selectTechnology(tech)}
                          className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left"
                        >
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[var(--color-divider)] bg-white/75 p-1.5">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={tech.data.iconUrl}
                              alt=""
                              className="h-5 w-5 object-contain"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-sans text-[13px] font-medium text-[var(--color-ink)]">
                              {tech.data.name}
                            </p>
                            <p className="truncate font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--color-graphite)]">
                              #{tech.data.displayOrder} ·{" "}
                              {parentCat?.data.title ?? "Unassigned"}
                            </p>
                            <div className="mt-1 flex flex-wrap gap-1">
                              <span
                                className={`rounded-full px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.06em] ${
                                  tech.isPublished
                                    ? "bg-[var(--color-sage)]/25 text-[var(--color-ink)]"
                                    : "border border-[var(--color-divider)] bg-white/70 text-[var(--color-graphite)]"
                                }`}
                              >
                                {tech.isPublished ? "Published" : "Draft only"}
                              </span>
                              {parentCat && !parentCat.data.isVisible ? (
                                <span className="rounded-full bg-[var(--color-vermilion)]/15 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.06em] text-[var(--color-vermilion)]">
                                  Parent hidden
                                </span>
                              ) : null}
                            </div>
                          </div>
                        </button>

                        {canReorderTech && technologies.length > 1 ? (
                          <div className="flex flex-col gap-1">
                            <button
                              type="button"
                              onClick={() => handleMoveTechnology(idx, -1)}
                              disabled={idx === 0 || isPending}
                              aria-label={`Move ${tech.data.name} up`}
                              className="cursor-pointer rounded-[6px] border border-[var(--color-divider)] bg-white/70 p-1 text-[var(--color-graphite)] hover:text-[var(--color-ink)] disabled:opacity-35"
                            >
                              <ArrowUp className="h-3 w-3" strokeWidth={1.75} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveTechnology(idx, 1)}
                              disabled={
                                idx === technologies.length - 1 || isPending
                              }
                              aria-label={`Move ${tech.data.name} down`}
                              className="cursor-pointer rounded-[6px] border border-[var(--color-divider)] bg-white/70 p-1 text-[var(--color-graphite)] hover:text-[var(--color-ink)] disabled:opacity-35"
                            >
                              <ArrowDown
                                className="h-3 w-3"
                                strokeWidth={1.75}
                              />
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

          <GlassSurface
            variant="frosted"
            radius="lg"
            surfaceClassName="!p-6 sm:!p-7"
          >
            <form onSubmit={handleSaveTechnology} className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-divider)] pb-4">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--color-graphite)]">
                    {selectedTechId === "new"
                      ? "New Unpublished Technology Draft"
                      : selectedTech?.isPublished
                        ? "Editing Published Technology (Draft Isolation)"
                        : "Editing Unpublished Technology Draft"}
                  </p>
                  <h2 className="font-serif text-[26px] leading-tight text-[var(--color-ink)]">
                    {techForm.name.trim() || "Technology"}
                  </h2>
                </div>
                {techDirty ? (
                  <span className="rounded-full bg-[var(--color-vermilion)]/15 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--color-vermilion)]">
                    Unsaved changes
                  </span>
                ) : null}
              </div>

              {selectedTech ? (
                <PublishControlBar
                  isPublished={selectedTech.isPublished}
                  hasDraft={selectedTech.hasDraft}
                  isDirty={techDirty}
                  isPending={isPending}
                  scopeNotice="Requires its parent category to be published first."
                  onPublish={handlePublishTechnology}
                />
              ) : null}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <label htmlFor="tech-name" className={LABEL_CLASS}>
                    Technology Name *
                  </label>
                  <input
                    id="tech-name"
                    type="text"
                    required
                    value={techForm.name}
                    onChange={(e) =>
                      setTechForm((p) => ({ ...p, name: e.target.value }))
                    }
                    placeholder="e.g. Next.js"
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="tech-category" className={LABEL_CLASS}>
                    Parent Category *
                  </label>
                  <select
                    id="tech-category"
                    required
                    value={techForm.categoryId}
                    onChange={(e) =>
                      setTechForm((p) => ({ ...p, categoryId: e.target.value }))
                    }
                    className={INPUT_CLASS}
                  >
                    <option value="" disabled>
                      Select category...
                    </option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.data.indexLabel} · {c.data.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="tech-order" className={LABEL_CLASS}>
                    Display Order *
                  </label>
                  <input
                    id="tech-order"
                    type="number"
                    min={1}
                    max={9999}
                    required
                    value={techForm.displayOrder}
                    onChange={(e) =>
                      setTechForm((p) => ({
                        ...p,
                        displayOrder: Number(e.target.value) || 1,
                      }))
                    }
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              {/* Controlled Icon Picker */}
              <div className="space-y-2">
                <span className={LABEL_CLASS}>
                  Controlled Icon Selector (16 Verified SVGs)
                </span>
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
                  {ALLOWED_TOOLKIT_ICONS.map((icon) => {
                    const selected = techForm.iconUrl === icon.url;
                    return (
                      <button
                        key={icon.url}
                        type="button"
                        onClick={() =>
                          setTechForm((p) => ({ ...p, iconUrl: icon.url }))
                        }
                        title={icon.label}
                        className={`flex cursor-pointer flex-col items-center gap-1 rounded-[12px] border p-2 transition-colors ${
                          selected
                            ? "border-[var(--color-vermilion)] bg-white"
                            : "border-[var(--color-divider)] bg-white/55 hover:bg-white"
                        }`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={icon.url}
                          alt={icon.label}
                          className="h-5 w-5 object-contain"
                        />
                        <span className="w-full truncate text-center font-mono text-[9px] text-[var(--color-graphite)]">
                          {icon.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="tech-desc" className={LABEL_CLASS}>
                    Short Usage Description
                  </label>
                  <input
                    id="tech-desc"
                    type="text"
                    maxLength={200}
                    value={techForm.shortUsageDescription}
                    onChange={(e) =>
                      setTechForm((p) => ({
                        ...p,
                        shortUsageDescription: e.target.value,
                      }))
                    }
                    placeholder="Optional note on how you use it"
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="tech-url" className={LABEL_CLASS}>
                    Documentation / External URL
                  </label>
                  <input
                    id="tech-url"
                    type="url"
                    value={techForm.externalUrl}
                    onChange={(e) =>
                      setTechForm((p) => ({
                        ...p,
                        externalUrl: e.target.value,
                      }))
                    }
                    placeholder="https://..."
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-[16px] border border-[var(--color-divider)] bg-white/40 p-4">
                <input
                  type="checkbox"
                  checked={techForm.isVisible}
                  onChange={(e) =>
                    setTechForm((p) => ({ ...p, isVisible: e.target.checked }))
                  }
                  className="mt-1 h-4 w-4 accent-[var(--color-vermilion)]"
                />
                <span>
                  <span className="block font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--color-ink)]">
                    Item Visible
                  </span>
                  <span className="block font-sans text-[12px] text-[var(--color-graphite)]">
                    Requires its parent category to also be visible and
                    published to appear publicly.
                  </span>
                </span>
              </label>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-divider)] pt-4">
                <div>
                  {selectedTech ? (
                    confirmTechDiscard ? (
                      <div className="flex items-center gap-2">
                        <span className="font-sans text-[13px] text-[var(--color-vermilion)]">
                          {selectedTech.isPublished
                            ? "Discard pending draft?"
                            : "Delete this draft technology?"}
                        </span>
                        <button
                          type="button"
                          onClick={handleDiscardTechnology}
                          disabled={isPending}
                          className="cursor-pointer rounded-full bg-[var(--color-vermilion)] px-3 py-1 font-mono text-[11px] uppercase tracking-[0.06em] text-white"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmTechDiscard(false)}
                          className="cursor-pointer font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--color-graphite)]"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmTechDiscard(true)}
                        disabled={
                          isPending ||
                          (selectedTech.isPublished && !selectedTech.hasDraft)
                        }
                        className="inline-flex cursor-pointer items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--color-graphite)] hover:text-[var(--color-vermilion)] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                        <span>
                          {selectedTech.isPublished
                            ? "Discard Draft"
                            : "Delete Draft Technology"}
                        </span>
                      </button>
                    )
                  ) : null}
                </div>

                <div className="flex items-center gap-2.5">
                  {techDirty ? (
                    <SecondaryButton
                      type="button"
                      disabled={isPending}
                      onClick={() => setTechForm(techBaseline)}
                      className="!px-4 !py-2 !text-[13px]"
                    >
                      Reset
                    </SecondaryButton>
                  ) : null}
                  <PrimaryButton
                    type="submit"
                    disabled={isPending || categories.length === 0}
                    className="!px-5 !py-2.5 !text-[14px]"
                  >
                    {isPending
                      ? "Saving..."
                      : selectedTechId === "new"
                        ? "Create Technology Draft"
                        : "Save Technology Draft"}
                  </PrimaryButton>
                </div>
              </div>
            </form>
          </GlassSurface>
        </div>
      ) : null}

      {/* ================================================================= */}
      {/* TAB 3: CURRENT EXPLORATIONS                                       */}
      {/* ================================================================= */}
      {activeTab === "explorations" ? (
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[320px_1fr]">
          <GlassSurface
            variant="frosted"
            radius="lg"
            surfaceClassName="!p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-[22px] text-[var(--color-ink)]">
                In Practice
              </h2>
              <button
                type="button"
                onClick={startNewExploration}
                disabled={isPending}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--color-ink)] px-3.5 py-1.5 font-sans text-[13px] font-medium text-white hover:bg-[var(--color-vermilion)] disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                <span>New</span>
              </button>
            </div>

            {explorations.length === 0 ? (
              <div className="space-y-2 rounded-[16px] border border-dashed border-[var(--color-divider)] bg-white/35 p-5 text-center">
                <Sparkles
                  className="mx-auto h-5 w-5 text-[var(--color-graphite)]"
                  strokeWidth={1.5}
                />
                <p className="font-sans text-[13px] text-[var(--color-graphite)]">
                  No exploration spotlights yet. Create one on the right.
                </p>
              </div>
            ) : (
              <ul className="space-y-2">
                {explorations.map((exp) => (
                  <li
                    key={exp.id}
                    className={`rounded-[16px] border transition-colors ${
                      selectedExpId === exp.id
                        ? "border-[var(--color-ink)] bg-white/85"
                        : "border-[var(--color-divider)] bg-white/50 hover:bg-white/75"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => selectExploration(exp)}
                      className="w-full cursor-pointer p-2.5 text-left"
                    >
                      <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--color-vermilion)]">
                        {exp.data.eyebrow}
                      </p>
                      <p className="truncate font-sans text-[13px] font-medium text-[var(--color-ink)]">
                        {exp.data.title}
                      </p>
                      <div className="mt-1 flex flex-wrap gap-1">
                        <span
                          className={`rounded-full px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.06em] ${
                            exp.isPublished
                              ? "bg-[var(--color-sage)]/25 text-[var(--color-ink)]"
                              : "border border-[var(--color-divider)] bg-white/70 text-[var(--color-graphite)]"
                          }`}
                        >
                          {exp.isPublished ? "Published" : "Draft only"}
                        </span>
                        {exp.data.isActive ? (
                          <span className="rounded-full bg-white/80 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.06em] text-[var(--color-ink)]">
                            Active
                          </span>
                        ) : null}
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </GlassSurface>

          <GlassSurface
            variant="frosted"
            radius="lg"
            surfaceClassName="!p-6 sm:!p-7"
          >
            <form onSubmit={handleSaveExploration} className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-divider)] pb-4">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--color-graphite)]">
                    {selectedExpId === "new"
                      ? "New Unpublished Exploration Draft"
                      : selectedExp?.isPublished
                        ? "Editing Published Exploration (Draft Isolation)"
                        : "Editing Unpublished Exploration Draft"}
                  </p>
                  <h2 className="font-serif text-[26px] leading-tight text-[var(--color-ink)]">
                    {expForm.title.trim() || "Current Exploration"}
                  </h2>
                </div>
                {expDirty ? (
                  <span className="rounded-full bg-[var(--color-vermilion)]/15 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--color-vermilion)]">
                    Unsaved changes
                  </span>
                ) : null}
              </div>

              {selectedExp ? (
                <PublishControlBar
                  isPublished={selectedExp.isPublished}
                  hasDraft={selectedExp.hasDraft}
                  isDirty={expDirty}
                  isPending={isPending}
                  onPublish={handlePublishExploration}
                />
              ) : null}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <label htmlFor="exp-eyebrow" className={LABEL_CLASS}>
                    Eyebrow *
                  </label>
                  <input
                    id="exp-eyebrow"
                    type="text"
                    required
                    value={expForm.eyebrow}
                    onChange={(e) =>
                      setExpForm((p) => ({ ...p, eyebrow: e.target.value }))
                    }
                    placeholder="IN PRACTICE"
                    className={`${INPUT_CLASS} font-mono uppercase`}
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <label htmlFor="exp-title" className={LABEL_CLASS}>
                    Spotlight Title *
                  </label>
                  <input
                    id="exp-title"
                    type="text"
                    required
                    value={expForm.title}
                    onChange={(e) =>
                      setExpForm((p) => ({ ...p, title: e.target.value }))
                    }
                    placeholder="e.g. A local study assistant"
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="exp-desc" className={LABEL_CLASS}>
                  Description *
                </label>
                <textarea
                  id="exp-desc"
                  rows={3}
                  required
                  maxLength={600}
                  value={expForm.description}
                  onChange={(e) =>
                    setExpForm((p) => ({ ...p, description: e.target.value }))
                  }
                  className={INPUT_CLASS}
                />
              </div>

              {/* Illustration Picker */}
              <div className="space-y-2 rounded-[18px] border border-[var(--color-divider)] bg-white/40 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className={LABEL_CLASS}>Spotlight Illustration</span>
                  <div className="flex items-center gap-2">
                    <SecondaryButton
                      type="button"
                      onClick={() => setShowExpPicker(true)}
                      className="!px-3.5 !py-1.5 !text-[12px]"
                    >
                      Select Staged Image
                    </SecondaryButton>
                    {expForm.illustrationMediaId ? (
                      <button
                        type="button"
                        onClick={() =>
                          setExpForm((p) => ({
                            ...p,
                            illustrationMediaId: null,
                          }))
                        }
                        className="cursor-pointer font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--color-graphite)] hover:text-[var(--color-vermilion)]"
                      >
                        Clear Staged
                      </button>
                    ) : null}
                  </div>
                </div>

                {selectedExpAsset ? (
                  <div className="flex items-center gap-3">
                    <div className="h-16 w-24 shrink-0 overflow-hidden rounded-[10px] border border-[var(--color-divider)] bg-white">
                      {selectedExpAsset.previewUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={selectedExpAsset.previewUrl}
                          alt={
                            expForm.illustrationAlt ||
                            selectedExpAsset.fileName
                          }
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <ImageIcon className="m-auto h-5 w-5 text-[var(--color-graphite)]" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-sans text-[13px] font-medium text-[var(--color-ink)]">
                        {selectedExpAsset.fileName}
                      </p>
                      <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--color-graphite)]">
                        {selectedExpAsset.assetKind} · {selectedExpAsset.status}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="font-sans text-[13px] text-[var(--color-graphite)]">
                    Fallback asset: <code className="font-mono text-[12px]">{expForm.illustrationUrl}</code>
                  </p>
                )}

                <input
                  type="text"
                  value={expForm.illustrationAlt}
                  onChange={(e) =>
                    setExpForm((p) => ({
                      ...p,
                      illustrationAlt: e.target.value,
                    }))
                  }
                  placeholder="Illustration alt text"
                  className={INPUT_CLASS}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="exp-order" className={LABEL_CLASS}>
                    Display Order *
                  </label>
                  <input
                    id="exp-order"
                    type="number"
                    min={1}
                    max={9999}
                    required
                    value={expForm.displayOrder}
                    onChange={(e) =>
                      setExpForm((p) => ({
                        ...p,
                        displayOrder: Number(e.target.value) || 1,
                      }))
                    }
                    className={INPUT_CLASS}
                  />
                </div>

                <label className="flex cursor-pointer items-start gap-2.5 rounded-[16px] border border-[var(--color-divider)] bg-white/40 p-3.5">
                  <input
                    type="checkbox"
                    checked={expForm.isActive}
                    onChange={(e) =>
                      setExpForm((p) => ({ ...p, isActive: e.target.checked }))
                    }
                    className="mt-1 h-4 w-4 accent-[var(--color-vermilion)]"
                  />
                  <span>
                    <span className="block font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--color-ink)]">
                      Active Spotlight
                    </span>
                    <span className="block font-sans text-[12px] text-[var(--color-graphite)]">
                      Eligible to display in &quot;In Practice&quot;.
                    </span>
                  </span>
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-divider)] pt-4">
                <div>
                  {selectedExp ? (
                    confirmExpDiscard ? (
                      <div className="flex items-center gap-2">
                        <span className="font-sans text-[13px] text-[var(--color-vermilion)]">
                          {selectedExp.isPublished
                            ? "Discard pending draft?"
                            : "Delete this draft exploration?"}
                        </span>
                        <button
                          type="button"
                          onClick={handleDiscardExploration}
                          disabled={isPending}
                          className="cursor-pointer rounded-full bg-[var(--color-vermilion)] px-3 py-1 font-mono text-[11px] uppercase tracking-[0.06em] text-white"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmExpDiscard(false)}
                          className="cursor-pointer font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--color-graphite)]"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmExpDiscard(true)}
                        disabled={
                          isPending ||
                          (selectedExp.isPublished && !selectedExp.hasDraft)
                        }
                        className="inline-flex cursor-pointer items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--color-graphite)] hover:text-[var(--color-vermilion)] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                        <span>
                          {selectedExp.isPublished
                            ? "Discard Draft"
                            : "Delete Draft Exploration"}
                        </span>
                      </button>
                    )
                  ) : null}
                </div>

                <div className="flex items-center gap-2.5">
                  {expDirty ? (
                    <SecondaryButton
                      type="button"
                      disabled={isPending}
                      onClick={() => setExpForm(expBaseline)}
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
                      : selectedExpId === "new"
                        ? "Create Exploration Draft"
                        : "Save Exploration Draft"}
                  </PrimaryButton>
                </div>
              </div>
            </form>
          </GlassSurface>
        </div>
      ) : null}

      {showExpPicker ? (
        <MediaAssetPicker
          assets={imageAssets}
          acceptMimePrefix="image/"
          selectedId={expForm.illustrationMediaId}
          title="Select Exploration Illustration"
          onSelect={(asset) => {
            setExpForm((p) => ({
              ...p,
              illustrationMediaId: asset.id,
              illustrationAlt:
                p.illustrationAlt || asset.altText || asset.fileName,
            }));
            setShowExpPicker(false);
          }}
          onClose={() => setShowExpPicker(false)}
        />
      ) : null}
    </div>
  );
}
