import { DEPARTMENT_PAGES } from "@/data/department-pages";
import { localImage } from "@/lib/local-image";
import { keyedSlot, type SiteContents } from "@/lib/site-contents";

/** What both surfaces need of a department. DEPARTMENT_PAGES satisfies it. */
export type Department = {
  slug: string;
  title: string;
  image: string;
  body: string;
};

/**
 * Lay Content Studio's photographs over the department list.
 *
 * Matched on slug rather than position, for the reason the Life tunnel is:
 * the list decides which departments exist, and adding one above another
 * would otherwise hand its photograph to the wrong department.
 *
 * Both surfaces call this, so an edit lands on the card at /life/departments
 * and on the hero at /departments/<slug> at once - they were always one
 * photograph in the data, and they stay one in Studio.
 *
 * An empty slot keeps what the list carries, so a department nobody has
 * touched looks exactly as it does now.
 */
export function withStudioMedia(contents: SiteContents): Department[] {
  return DEPARTMENT_PAGES.map((department) => {
    const slot = keyedSlot(contents, "life", "departments", department.slug);
    return { ...department, image: localImage(slot?.url, department.image) };
  });
}

/** The one department, or undefined when the slug is not ours. */
export function departmentBySlug(slug: string, contents: SiteContents) {
  return withStudioMedia(contents).find((department) => department.slug === slug);
}
