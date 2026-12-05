import { DEPARTMENT_PAGES } from "@/data/department-pages";
import { localImage } from "@/lib/local-image";
import { keyedSlot, type SiteContents } from "@/lib/site-contents";

/** What the cards need of a department. DEPARTMENT_PAGES satisfies it. */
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
 * This fed two surfaces until /departments/<slug> was removed: those five
 * pages had carried no inbound link since 19 November, so the hero an edit
 * also moved was on a page no visitor could reach. The cards on
 * /life/departments are the one surface now.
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
