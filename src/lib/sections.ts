import type { PostSection } from "@prisma/client";

export type SectionInfo = {
  label: string;
  path: string;
  eyebrow: string;
  description: string;
};

/**
 * Article sections. Their paths match the old adhvaacademy.in site
 * (/blog, /current-affairs, /resources) so links redirected from there land
 * on the same path here.
 */
export const SECTIONS: Record<PostSection, SectionInfo> = {
  BLOG: {
    label: "Blog",
    path: "/blog",
    eyebrow: "Journal",
    description: "Exam strategy, study guides, and notes from the Adhva Academy faculty.",
  },
  CURRENT_AFFAIRS: {
    label: "Current affairs",
    path: "/current-affairs",
    eyebrow: "Daily & monthly",
    description: "Current affairs for UPSC, KPSC KAS, and PSI aspirants, explained for the exam.",
  },
  RESOURCES: {
    label: "Resources",
    path: "/resources",
    eyebrow: "Study material",
    description: "MCQs, previous-year questions, SCERT notes, and preparation strategy.",
  },
};

export const SECTION_ORDER: PostSection[] = ["BLOG", "CURRENT_AFFAIRS", "RESOURCES"];

/** Resource types. Each has its own page at /resources/<slug>, as on the .in site. */
export const RESOURCE_TYPES = [
  { slug: "mcqs", label: "MCQs" },
  { slug: "pyqs", label: "PYQs" },
  { slug: "scert-notes", label: "SCERT notes" },
  { slug: "strategy", label: "Strategy" },
] as const;

/** Slugs articles cannot take, because they are listing pages. */
export const RESERVED_SLUGS = new Set<string>([
  ...RESOURCE_TYPES.map((type) => type.slug),
  "current-affairs",
]);

export function resourceTypeBySlug(slug: string) {
  return RESOURCE_TYPES.find((type) => type.slug === slug) ?? null;
}

export function resourceTypeByLabel(label: string) {
  return RESOURCE_TYPES.find((type) => type.label === label) ?? null;
}

export function isPostSection(value: unknown): value is PostSection {
  return typeof value === "string" && value in SECTIONS;
}

export function postPath(post: { section: PostSection; slug: string }) {
  return `${SECTIONS[post.section].path}/${post.slug}`;
}
