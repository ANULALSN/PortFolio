#!/usr/bin/env node
/**
 * Idempotent baseline portfolio seeder.
 * Seeds approved baseline content from `data/portfolio.ts` into Supabase as
 * `is_published: true` ONLY for records that do not already exist.
 * Preserves any existing published records (e.g. `hero`) and any unpublished
 * draft records (e.g. test drafts).
 *
 * Usage:
 *   node --env-file=.env.local scripts/seed-baseline.mjs
 */

import { createClient } from "@supabase/supabase-js";

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!URL || !SERVICE_KEY) {
  throw new Error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY."
  );
}

const supabase = createClient(URL, SERVICE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const now = new Date().toISOString();

async function seedSiteSettings() {
  const { data: existing } = await supabase
    .from("site_settings")
    .select("id")
    .eq("singleton_key", "default")
    .maybeSingle();

  if (existing) {
    console.log("SKIP site_settings (already exists)");
    return;
  }

  const { error } = await supabase.from("site_settings").insert({
    singleton_key: "default",
    availability_label: "Available",
    is_available: true,
    contact_email: "anulalsn@gmail.com",
    availability_note: "Currently available for select collaborations & roles",
    github_url: null,
    linkedin_url: null,
    instagram_url: null,
    nav_links: [
      { label: "Work", href: "#work", sectionId: "work" },
      { label: "About", href: "#about", sectionId: "about" },
      { label: "Contact", href: "#contact", sectionId: "contact" },
    ],
    footer_credit_text: "Designed & built by Anu Lal",
    footer_tagline: "Made with curiosity.",
    footer_back_to_top_label: "Back to top",
    resume_media_id: null,
    is_published: true,
    published_at: now,
  });

  if (error) throw new Error(`site_settings: ${error.message}`);
  console.log("SEEDED site_settings");
}

async function seedSections() {
  const sections = [
    {
      block_type: "hero",
      display_order: 1,
      published_content: {
        chapterLabel: "CHAPTER 01 - HELLO",
        headingLine1Prefix: "I build ",
        headingItalic: "beyond",
        headingLine2: "interfaces.",
        body: "I design web interfaces, build backend systems, and create AI tools that run on your own computer.",
        primaryCta: { label: "View my work", href: "#work" },
        secondaryCta: { label: "About me", href: "#about" },
      },
    },
    {
      block_type: "about",
      display_order: 2,
      published_content: {
        chapterLabel: "CHAPTER 02 — WHO I AM",
        headingPrefix: "A quiet ",
        headingItalic: "builder",
        headingSuffix: " from Kerala.",
        marginNote: "I'm a developer",
        body: "MSc Computer Science graduate with a strong foundation in full-stack development, AI, and database management. Passionate about building scalable, user-centric systems and solving real-world problems through code.",
        stats: [
          { value: "4.69", label: "MSc CS CGPA" },
          { value: "93%", label: "DeepReveal Accuracy" },
          { value: "", icon: "map-pin", label: "Kerala, India" },
        ],
        resumeButtonLabel: "View Résumé",
        resumeMediaId: null,
        resumeUrl: "#about",
      },
    },
    {
      block_type: "work",
      display_order: 3,
      published_content: {
        chapterLabel: "CHAPTER 03 — SELECTED WORK",
        headingPrefix: "Things I’ve ",
        headingItalic: "Built",
        headingSuffix: "",
        marginNote: "Still Building",
      },
    },
    {
      block_type: "achievements",
      display_order: 4,
      published_content: {
        chapterLabel: "CHAPTER 04 — RECOGNITION",
        headingPrefix: "Moments that ",
        headingItalic: "Counted",
        headingSuffix: "",
        marginNote: "Still Studying",
        featuredEyebrow: "AWARD 2025",
      },
    },
    {
      block_type: "toolkit",
      display_order: 5,
      published_content: {
        chapterLabel: "CHAPTER 05 — TOOLKIT",
        headingPrefix: "Tools I ",
        headingItalic: "reach",
        headingSuffix: " for",
        marginNote: "Still Exploring",
      },
    },
    {
      block_type: "contact",
      display_order: 6,
      published_content: {
        chapterLabel: "CHAPTER 06 — CONNECTION",
        headingPrefix: "Let’s make something ",
        headingItalic: "matter",
        headingSuffix: ".",
        supportingText:
          "Good things begin with a conversation. I’m open to ideas, opportunities and collaborations.",
        marginNote: "Say hello!",
        availabilityNote: "Currently available for select collaborations & roles",
      },
    },
  ];

  for (const sec of sections) {
    const { data: existing } = await supabase
      .from("portfolio_sections")
      .select("id")
      .eq("block_type", sec.block_type)
      .maybeSingle();

    if (existing) {
      console.log(`SKIP section ${sec.block_type} (already exists)`);
      continue;
    }

    const { error } = await supabase.from("portfolio_sections").insert({
      block_type: sec.block_type,
      published_content: sec.published_content,
      display_order: sec.display_order,
      is_visible: true,
      is_published: true,
      published_at: now,
    });
    if (error) throw new Error(`section ${sec.block_type}: ${error.message}`);
    console.log(`SEEDED section ${sec.block_type}`);
  }
}

async function seedProjects() {
  const projects = [
    {
      slug: "subzero",
      title: "SubZero",
      short_description: "Autonomous Local AI Agent",
      full_description:
        "Editable placeholder: Full case study description to be added via the admin dashboard.",
      thumbnail_url: null,
      thumbnail_alt: "SubZero project preview",
      category: "SYSTEMS",
      technologies: [],
      project_year: "2025",
      is_featured: true,
      accent_tone: "vermilion",
      placeholder_theme: "dark",
      display_order: 1,
    },
    {
      slug: "deepreveal",
      title: "DeepReveal",
      short_description: "Deepfake detection system with XAI , 93% Accuracy",
      full_description:
        "Editable placeholder: Full case study description to be added via the admin dashboard.",
      thumbnail_url: null,
      thumbnail_alt: "DeepReveal project preview",
      category: "AI/ML",
      technologies: [],
      project_year: "2025",
      is_featured: false,
      accent_tone: "none",
      placeholder_theme: "dark",
      display_order: 2,
    },
    {
      slug: "pm-tool",
      title: "PM Tool",
      short_description: "System For Project Management",
      full_description:
        "Editable placeholder: Full case study description to be added via the admin dashboard.",
      thumbnail_url: null,
      thumbnail_alt: "PM Tool project preview",
      category: "WEB",
      technologies: [],
      project_year: "2025",
      is_featured: false,
      accent_tone: "vermilion",
      placeholder_theme: "dark",
      display_order: 3,
    },
    {
      slug: "teasers-and-cuts",
      title: "Teasers & Cuts",
      short_description: "Cinematic Teasers and Cuts",
      full_description:
        "Editable placeholder: Full case study description to be added via the admin dashboard.",
      thumbnail_url: "/assets/courtyard-sketch.png",
      thumbnail_alt: "Cinematic Teasers and Cuts preview",
      category: "VIDEO",
      technologies: [],
      project_year: "2025",
      is_featured: false,
      accent_tone: "leaf",
      placeholder_theme: "paper",
      display_order: 4,
    },
    {
      slug: "this-portfolio",
      title: "This Portfolio",
      short_description: "A space to showcase my achievements",
      full_description:
        "Editable placeholder: Full case study description to be added via the admin dashboard.",
      thumbnail_url: null,
      thumbnail_alt: "This Portfolio design preview",
      category: "DESIGN",
      technologies: [],
      project_year: "2025",
      is_featured: false,
      accent_tone: "vermilion",
      placeholder_theme: "paper",
      display_order: 5,
    },
  ];

  for (const p of projects) {
    const { data: existing } = await supabase
      .from("projects")
      .select("id")
      .eq("slug", p.slug)
      .maybeSingle();

    if (existing) {
      console.log(`SKIP project ${p.slug}`);
      continue;
    }

    const { error } = await supabase.from("projects").insert({
      ...p,
      is_published: true,
      published_at: now,
    });
    if (error) throw new Error(`project ${p.slug}: ${error.message}`);
    console.log(`SEEDED project ${p.slug}`);
  }
}

async function seedAchievements() {
  const achievements = [
    {
      title: "Best Paper Award",
      description:
        "Recognized for our research on deepfake detection using a dual-stream Vision Transformer with explainable AI, achieving 93% accuracy.",
      issuing_organization: "ICCIET - 2025",
      achievement_date: "2025",
      category: "Award",
      is_featured: true,
      accent_tone: "scribble",
      display_order: 1,
    },
    {
      title: "Programming with GenAI",
      description: null,
      issuing_organization: "IISc - Bangalore",
      achievement_date: null,
      category: "Certificate",
      is_featured: false,
      accent_tone: "none",
      display_order: 2,
    },
    {
      title: "MERN Stack",
      description: null,
      issuing_organization: "OneTeam Solutions, Calicut",
      achievement_date: null,
      category: "Certificate",
      is_featured: false,
      accent_tone: "none",
      display_order: 3,
    },
    {
      title: "Python with Data science",
      description: null,
      issuing_organization: "MaiTexa Technologies, Calicut",
      achievement_date: null,
      category: "Certificate",
      is_featured: false,
      accent_tone: "none",
      display_order: 4,
    },
    {
      title: "Project STEPS",
      description: null,
      issuing_organization: "iLAB Community 2022 - 2024",
      achievement_date: "2022 - 2024",
      category: "Academic Mentor",
      is_featured: false,
      accent_tone: "none",
      display_order: 5,
    },
    {
      title: "Robotics Trainer IEDC",
      description: null,
      issuing_organization: "Trained over 50+ Students",
      achievement_date: null,
      category: "Trainer",
      is_featured: false,
      accent_tone: "coral",
      display_order: 6,
    },
    {
      title: "Batch Topper",
      description: null,
      issuing_organization: "MSc. Computer Science CGPA 4.69/5",
      achievement_date: null,
      category: "Topper",
      is_featured: false,
      accent_tone: "none",
      display_order: 7,
    },
    {
      title: "Media Coordinator",
      description: null,
      issuing_organization: "ENVI 7 Tech Fest",
      achievement_date: null,
      category: "Cinematic Teasers",
      is_featured: false,
      accent_tone: "none",
      display_order: 8,
    },
    {
      title: "UGC NET",
      description: null,
      issuing_organization: "Admission To Ph.D June 2026",
      achievement_date: "June 2026",
      category: "Qualified",
      is_featured: false,
      accent_tone: "none",
      display_order: 9,
    },
  ];

  for (const a of achievements) {
    const { data: existing } = await supabase
      .from("achievements")
      .select("id")
      .eq("title", a.title)
      .eq("issuing_organization", a.issuing_organization)
      .maybeSingle();

    if (existing) {
      console.log(`SKIP achievement ${a.title}`);
      continue;
    }

    const { error } = await supabase.from("achievements").insert({
      ...a,
      is_published: true,
      published_at: now,
    });
    if (error) throw new Error(`achievement ${a.title}: ${error.message}`);
    console.log(`SEEDED achievement ${a.title}`);
  }
}

async function seedToolkit() {
  const categories = [
    {
      slug: "development",
      index_label: "01",
      title: "Development",
      icon_key: "development",
      accent_placement: "top-left",
      display_order: 1,
    },
    {
      slug: "data-and-backend",
      index_label: "02",
      title: "Data & Backend",
      icon_key: "data",
      accent_placement: "top-right",
      display_order: 2,
    },
    {
      slug: "ai-and-systems",
      index_label: "03",
      title: "AI & Systems",
      icon_key: "ai",
      accent_placement: "bottom-left",
      display_order: 3,
    },
    {
      slug: "creative",
      index_label: "04",
      title: "Creative",
      icon_key: "creative",
      accent_placement: "bottom-right",
      display_order: 4,
    },
  ];

  const catIdByIconKey = new Map();

  for (const cat of categories) {
    const { data: existing } = await supabase
      .from("toolkit_categories")
      .select("id")
      .eq("slug", cat.slug)
      .maybeSingle();

    if (existing) {
      catIdByIconKey.set(cat.icon_key, existing.id);
      console.log(`SKIP category ${cat.slug}`);
      continue;
    }

    const { data: inserted, error } = await supabase
      .from("toolkit_categories")
      .insert({
        ...cat,
        is_visible: true,
        is_published: true,
        published_at: now,
      })
      .select("id")
      .single();

    if (error) throw new Error(`category ${cat.slug}: ${error.message}`);
    catIdByIconKey.set(cat.icon_key, inserted.id);
    console.log(`SEEDED category ${cat.slug}`);
  }

  const items = [
    { name: "React", cat: "development", icon_url: "/assets/icons/react.svg", display_order: 1 },
    { name: "Next.js", cat: "development", icon_url: "/assets/icons/nextjs.svg", display_order: 2 },
    { name: "Node.js", cat: "development", icon_url: "/assets/icons/nodejs.svg", display_order: 3 },
    { name: "Express", cat: "development", icon_url: "/assets/icons/express.svg", display_order: 4 },
    { name: "PostgreSQL", cat: "data", icon_url: "/assets/icons/postgresql.svg", display_order: 5 },
    { name: "MongoDB", cat: "data", icon_url: "/assets/icons/mongodb.svg", display_order: 6 },
    { name: "Java", cat: "data", icon_url: "/assets/icons/java.svg", display_order: 7 },
    { name: "FastAPI", cat: "data", icon_url: "/assets/icons/fastapi.svg", display_order: 8 },
    { name: "Python", cat: "ai", icon_url: "/assets/icons/python.svg", display_order: 9 },
    { name: "Claude Code", cat: "ai", icon_url: "/assets/icons/claude.svg", display_order: 10 },
    { name: "Ollama", cat: "ai", icon_url: "/assets/icons/ollama.svg", display_order: 11 },
    { name: "Qdrant", cat: "ai", icon_url: "/assets/icons/qdrant.svg", display_order: 12 },
    { name: "Figma", cat: "creative", icon_url: "/assets/icons/figma.svg", display_order: 13 },
    { name: "Premiere Pro", cat: "creative", icon_url: "/assets/icons/premierepro.svg", display_order: 14 },
    { name: "After Effects", cat: "creative", icon_url: "/assets/icons/aftereffects.svg", display_order: 15 },
    { name: "CapCut", cat: "creative", icon_url: "/assets/icons/capcut.svg", display_order: 16 },
  ];

  for (const item of items) {
    const categoryId = catIdByIconKey.get(item.cat);
    const { data: existing } = await supabase
      .from("toolkit_items")
      .select("id")
      .eq("category_id", categoryId)
      .eq("name", item.name)
      .maybeSingle();

    if (existing) {
      console.log(`SKIP tech ${item.name}`);
      continue;
    }

    const { error } = await supabase.from("toolkit_items").insert({
      category_id: categoryId,
      name: item.name,
      icon_url: item.icon_url,
      display_order: item.display_order,
      is_visible: true,
      is_published: true,
      published_at: now,
    });
    if (error) throw new Error(`tech ${item.name}: ${error.message}`);
    console.log(`SEEDED tech ${item.name}`);
  }
}

async function seedExploration() {
  const { data: existing } = await supabase
    .from("current_explorations")
    .select("id")
    .limit(1);

  if (existing && existing.length > 0) {
    console.log("SKIP current_explorations (already exists)");
    return;
  }

  const { error } = await supabase.from("current_explorations").insert({
    eyebrow: "IN PRACTICE",
    title: "A local study assistant",
    description:
      "I use Python to split lecture slides into chunks, Qdrant to find relevant passages, and Ollama to run the model on my laptop.",
    illustration_url: "/assets/study-assistant-sketch.png",
    illustration_alt:
      "Ink sketch of a laptop showing code brackets next to a steaming mug and stacked books",
    is_active: true,
    display_order: 1,
    is_published: true,
    published_at: now,
  });

  if (error) throw new Error(`current_explorations: ${error.message}`);
  console.log("SEEDED current_explorations");
}

await seedSiteSettings();
await seedSections();
await seedProjects();
await seedAchievements();
await seedToolkit();
await seedExploration();
console.log("BASELINE SEED COMPLETE");
