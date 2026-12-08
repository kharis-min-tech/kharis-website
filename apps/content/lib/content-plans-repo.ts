import { studioData } from "@/lib/studio-data";
import {
  CONTENT_PLANS_KEY,
  emptyContentPlansStore,
  normalizeContentPlan,
  parseContentPlansStore,
  type ContentPlan,
  type ContentPlansStore,
} from "./content-plans";

/**
 * Every plan lives in one `app_config` row, so a save is read, change, write
 * back the lot. Done plainly, two editors on entirely different plans overwrite
 * each other: whoever saves second writes the copy they read before the first
 * one existed, and the first plan is gone with no error anywhere.
 *
 * So each write is conditional on the `updatedAt` it just read, which the API
 * matches against the timestamp inside the stored document in a single UPDATE.
 * If someone slipped in between, this re-reads and re-applies the same change
 * onto the newer store, so no concurrent save is lost. Site contents does the
 * same thing for the same reason.
 *
 * Two editors on the *same* plan still cannot both win. `overwrote` says when
 * that has happened so the editor can tell them.
 */
const SAVE_ATTEMPTS = 4;

export type SavedContentPlan = { plan: ContentPlan; overwrote: boolean };

async function readStore(): Promise<{ store: ContentPlansStore; exists: boolean }> {
  const [row] = await studioData.list<{ value: unknown }>("app_config", {
    where: { key: CONTENT_PLANS_KEY },
    limit: 1,
  });
  if (!row) return { store: emptyContentPlansStore(), exists: false };
  return { store: parseContentPlansStore(row.value), exists: true };
}

/**
 * Applies `change` to the stored plans and writes the result back, retrying
 * against a fresh read if someone saved in between.
 */
async function writeStore(change: (stored: ContentPlansStore) => ContentPlan[]) {
  for (let attempt = 0; attempt < SAVE_ATTEMPTS; attempt += 1) {
    const { store, exists } = await readStore();
    const next: ContentPlansStore = {
      plans: change(store),
      updatedAt: new Date().toISOString(),
    };
    const value = { plans: next.plans, updatedAt: next.updatedAt };

    // No row yet, or one written before saves were stamped: nothing to compare
    // against, so write it plainly. That write stamps the timestamp every save
    // after this one is guarded by.
    if (!exists || !store.updatedAt) {
      await studioData.upsert("app_config", { key: CONTENT_PLANS_KEY, value });
      return next;
    }

    const changed = await studioData.updateWhere(
      "app_config",
      { key: CONTENT_PLANS_KEY, updatedAt: store.updatedAt },
      { value },
    );
    if (changed) return next;
  }

  throw new Error("Plans are being saved by someone else. Try again in a moment.");
}

export async function listContentPlans() {
  const { store } = await readStore();
  return store.plans;
}

/**
 * `baseline` is the plan the editor was opened from. When the stored copy has
 * moved on since, this save still wins, and `overwrote` reports it.
 */
export async function saveContentPlan(
  plan: ContentPlan,
  baseline: ContentPlan | null = null,
): Promise<SavedContentPlan> {
  const normalized = normalizeContentPlan(plan);
  let overwrote = false;

  const next = await writeStore((stored) => {
    const index = stored.plans.findIndex((item) => item.id === normalized.id);
    overwrote = Boolean(baseline && index >= 0 && !samePlan(stored.plans[index]!, baseline));
    return index >= 0
      ? stored.plans.map((item, at) => (at === index ? normalized : item))
      : [...stored.plans, normalized];
  });

  return {
    plan: next.plans.find((item) => item.id === normalized.id) ?? normalized,
    overwrote,
  };
}

export async function deleteContentPlan(id: string) {
  await writeStore((stored) => stored.plans.filter((plan) => plan.id !== id));
}

/**
 * Whether two copies of a plan hold the same thing. `updatedAt` is left out:
 * it changes on every save, so comparing it would call every save a clash.
 */
function samePlan(left: ContentPlan, right: ContentPlan) {
  const strip = (plan: ContentPlan) => ({ ...plan, updatedAt: "" });
  return JSON.stringify(strip(left)) === JSON.stringify(strip(right));
}
