/**
 * Life activities, re-exported.
 *
 * The list itself lives in `shared/life-activities.ts` because Content
 * Studio needs it too: Studio generates its Life slots and its built-in
 * defaults from this one list, so adding an activity is a single edit in a
 * single file rather than the same photographs written out twice.
 *
 * This file stays so the app's existing imports keep working.
 */
export * from "../../../../shared/life-activities";
