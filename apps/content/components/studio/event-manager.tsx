"use client";

import { ArrowLeft, ArrowRight, CalendarDays, Check, Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  DateTile,
  EmptyState,
  ErrorNotice,
  GridSkeleton,
  IconTile,
  SearchInput,
  Toolbar,
} from "@/components/studio/blocks";
import { EventPageMap } from "@/components/studio/event-page-map";
import { AreaField, SelectField, TextField, ToggleField } from "@/components/studio/fields";
import { ImageDrop } from "@/components/studio/image-drop";
import { PageHeader } from "@/components/studio/page-header";
import { Panel } from "@/components/studio/panel";
import { PickWorkspace } from "@/components/studio/pick-workspace";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { branchOptionLabel, listBranchOptions } from "@/lib/branches-repo";
import { confirmDelete } from "@/lib/confirm";
import { deleteEvent, listEvents, saveEvent } from "@/lib/content-repo";
import { EVENT_STEPS, checkEvent, issuesFor, type EventStep } from "@/lib/event-checks";
import { useRefreshWhenVisible } from "@/lib/refresh-when-visible";
import { isStaleRowError, versionOf } from "@/lib/row-version";
import { useStudioRole } from "@/lib/studio-role";
import type { BranchOption, EventCategory, EventRow, EventSite } from "@/lib/types";
import { cn, formatWhen, splitTimestamp, toTimestamp } from "@/lib/utils";
import { useWorkspaceId } from "@/lib/workspace-context";

const CATEGORIES: EventCategory[] = ["service", "fellowship", "conference", "camp", "general"];
const SITES: { id: EventSite; label: string }[] = [
  { id: "kharis", label: "Kharis website" },
  { id: "kp2", label: "KP2 website" },
  { id: "app", label: "Mobile app" },
];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

type EventDraft = {
  id?: string;
  /** The row's `updated_at` when this draft was made, so a save can refuse to overwrite someone. */
  version?: string | null;
  title: string;
  description: string;
  date: string;
  time: string;
  endTime: string;
  location: string;
  branchId: string;
  category: EventCategory;
  recurrence: "none" | "weekly";
  days: number[];
  until: string;
  sites: EventSite[];
  published: boolean;
  featured: boolean;
  imageUrl: string;
};

function blank(workspace: string, branchId = ""): EventDraft {
  const site = SITES.some((item) => item.id === workspace) ? [workspace as EventSite] : [];
  return {
    title: "",
    description: "",
    date: "",
    time: "10:00",
    endTime: "",
    location: "",
    branchId,
    category: "general",
    recurrence: "none",
    days: [],
    until: "",
    sites: site,
    published: true,
    featured: false,
    imageUrl: "",
  };
}

function fromRow(row: EventRow): EventDraft {
  const start = splitTimestamp(row.start_time);
  const end = splitTimestamp(row.end_time);
  const sites = (row.sites ?? []).filter((site): site is EventSite =>
    SITES.some((item) => item.id === site),
  );
  return {
    id: row.id,
    version: versionOf(row),
    title: row.title ?? "",
    description: row.description ?? "",
    date: start.date,
    time: start.time,
    endTime: end.time,
    location: row.location ?? "",
    branchId: row.branch_id ?? "",
    category: row.category ?? "general",
    recurrence: row.recurrence === "weekly" ? "weekly" : "none",
    days: row.recurrence_days ?? [],
    until: row.recurrence_until ?? "",
    sites,
    published: sites.length > 0,
    featured: Boolean(row.is_featured),
    imageUrl: row.image_url ?? "",
  };
}

export function EventManager() {
  const workspace = useWorkspaceId();
  const { isSuperAdmin, canEdit } = useStudioRole();
  const [rows, setRows] = useState<EventRow[] | null>(null);
  const [branches, setBranches] = useState<BranchOption[]>([]);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState<EventDraft | null>(null);
  const [saving, setSaving] = useState(false);
  const [step, setStep] = useState<EventStep>("basics");
  const [triedSave, setTriedSave] = useState(false);
  const [tick, setTick] = useState(0);
  const refresh = useCallback(() => setTick((value) => value + 1), []);
  const loadedWorkspace = useRef<string | null>(null);
  // Not while the event form is open, or a reload would discard what is in it.
  const markRefreshed = useRefreshWhenVisible(refresh, !draft);

  useEffect(() => {
    if (!workspace) return;
    let cancelled = false;
    setError("");
    // Only a change of website empties the list. Refetching the same one, after
    // a save or because the tab came back to the front, leaves it on screen.
    if (loadedWorkspace.current !== workspace) setRows(null);
    loadedWorkspace.current = workspace;
    listEvents(workspace)
      .then((next) => {
        if (cancelled) return;
        setRows(next);
        markRefreshed();
      })
      .catch((caught) => {
        if (cancelled) return;
        setRows([]);
        setError(caught instanceof Error ? caught.message : "Could not load events.");
      });
    listBranchOptions()
      .then((next) => {
        if (!cancelled) setBranches(next);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
    // `markRefreshed` is stable; listing it would re-run this on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspace, saving, tick]);

  const branchChoices = useMemo(
    () =>
      branches.filter((branch) => canEdit({ branchId: branch.id, workspace: branch.workspace })),
    [branches, canEdit],
  );

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!rows) return [];
    const editable = isSuperAdmin
      ? rows
      : rows.filter((row) => canEdit({ branchId: row.branch_id, workspace: row.workspace }));
    if (!needle) return editable;
    return editable.filter((row) =>
      `${row.title} ${row.location ?? ""} ${row.branch_name ?? ""}`.toLowerCase().includes(needle),
    );
  }, [query, rows, isSuperAdmin, canEdit]);

  const issues = useMemo(
    () => (draft ? checkEvent(draft, { requireBranch: !isSuperAdmin }) : []),
    [draft, isSuperAdmin],
  );

  const stepIndex = EVENT_STEPS.findIndex((item) => item.id === step);

  if (!workspace) return <PickWorkspace />;

  function openNew(scope: string) {
    const onlyBranch = !isSuperAdmin && branchChoices.length === 1 ? branchChoices[0]!.id : "";
    setTriedSave(false);
    setStep("basics");
    setDraft(blank(scope, onlyBranch));
  }

  function openEdit(row: EventRow) {
    setTriedSave(false);
    setStep("basics");
    setDraft(fromRow(row));
  }

  function patch(partial: Partial<EventDraft>) {
    setDraft((current) => (current ? { ...current, ...partial } : current));
  }

  function stepErrors(current: EventStep) {
    if (!triedSave) return null;
    const list = issuesFor(issues, current);
    if (!list.length) return null;
    return (
      <ul className="mb-4 space-y-1 rounded-lg border border-danger-line bg-danger-soft px-3 py-2 text-sm text-danger">
        {list.map((issue) => (
          <li key={issue.message}>{issue.message}</li>
        ))}
      </ul>
    );
  }

  async function onSave(event: React.FormEvent) {
    event.preventDefault();
    if (!draft || !workspace) return;
    setTriedSave(true);
    const nextIssues = checkEvent(draft, { requireBranch: !isSuperAdmin });
    const firstError = nextIssues.find((issue) => issue.level === "error");
    if (firstError) {
      setStep(firstError.step);
      toast.error(firstError.message);
      return;
    }
    if (!isSuperAdmin && !canEdit({ branchId: draft.branchId, workspace })) {
      toast.error("Choose one of your branches.");
      return;
    }
    const startTime = toTimestamp(draft.date, draft.time);
    if (!startTime) {
      toast.error("Choose a date and time.");
      return;
    }
    setSaving(true);
    try {
      const branch = branches.find((item) => item.id === draft.branchId);
      await saveEvent({
        id: draft.id,
        version: draft.version,
        title: draft.title,
        description: draft.description,
        location: draft.location,
        branchId: draft.branchId,
        branchName: branch?.name ?? "",
        startTime,
        endTime: draft.endTime ? toTimestamp(draft.date, draft.endTime) : null,
        category: draft.category,
        recurrence: draft.recurrence,
        recurrenceDays: draft.days,
        recurrenceUntil: draft.until,
        sites: draft.published ? draft.sites : [],
        featured: draft.featured,
        imageUrl: draft.imageUrl,
        workspace,
      });
      toast.success("Event saved");
      setDraft(null);
    } catch (caught) {
      toast.error(caught instanceof Error ? caught.message : "Save failed");
      // Somebody else got there first. Close the form, since it was built on a
      // row that no longer exists, and reload so the list is theirs.
      if (isStaleRowError(caught)) {
        setDraft(null);
        refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  async function onDelete(row: EventRow) {
    const confirmed = await confirmDelete(row.title);
    if (!confirmed) return;
    try {
      await deleteEvent(row.id);
      toast.success("Event deleted");
      setRows((current) => current?.filter((item) => item.id !== row.id) ?? current);
    } catch (caught) {
      toast.error(caught instanceof Error ? caught.message : "Delete failed");
    }
  }

  const branchName =
    branches.find((branch) => branch.id === draft?.branchId)?.name ??
    (draft?.branchId ? "" : "All branches");

  return (
    <div>
      <PageHeader
        title="Events"
        description="Category, which sites show it, and an optional weekly repeat. Unpublished events are hidden because their site list is cleared."
        icon={<IconTile icon={CalendarDays} className="h-12 w-12 rounded-2xl" />}
        action={
          <Button onClick={() => openNew(workspace)}>
            <Plus className="h-4 w-4" />
            New event
          </Button>
        }
      />
      <Toolbar>
        <SearchInput
          value={query}
          placeholder="Search events"
          onChange={(event) => setQuery(event.target.value)}
        />
        {rows && !error ? (
          <span className="text-xs text-muted-foreground">
            {visible.length} event{visible.length === 1 ? "" : "s"}
          </span>
        ) : null}
      </Toolbar>
      {rows === null ? (
        <GridSkeleton />
      ) : error ? (
        <ErrorNotice message={error} />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title={query.trim() ? "No matches" : "No events yet"}
          action={
            query.trim() ? null : (
              <Button onClick={() => openNew(workspace)}>
                <Plus className="h-4 w-4" />
                New event
              </Button>
            )
          }
        >
          {query.trim()
            ? "Try a different search."
            : isSuperAdmin
              ? "No events in this workspace."
              : "No events for your branches in this workspace yet."}
        </EmptyState>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((row) => {
            const start = new Date(row.start_time);
            const hidden = (row.sites ?? []).length === 0;
            return (
              <li
                key={row.id}
                className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-card transition hover:border-brand-line"
              >
                <button
                  type="button"
                  className="flex flex-1 flex-col text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                  onClick={() => openEdit(row)}
                >
                  {row.image_url ? (
                    <img
                      src={row.image_url}
                      alt=""
                      className="h-32 w-full border-b border-border object-cover"
                      loading="lazy"
                    />
                  ) : null}
                  <span className="flex items-start gap-3.5 p-5">
                    {Number.isNaN(start.getTime()) ? null : <DateTile date={start} />}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{row.title}</span>
                      <span className="mt-0.5 block truncate text-sm text-muted-foreground">
                        {formatWhen(row.start_time)}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {row.branch_name || row.location || "All branches"}
                      </span>
                    </span>
                  </span>
                </button>
                <div className="flex flex-wrap items-center gap-1.5 border-t border-border px-4 py-2.5">
                  {row.category ? (
                    <Badge tone="muted" className="capitalize">
                      {row.category}
                    </Badge>
                  ) : null}
                  {row.recurrence === "weekly" ? <Badge>Weekly</Badge> : null}
                  {hidden ? <Badge tone="gold">Hidden</Badge> : null}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="ml-auto text-danger hover:bg-danger-soft"
                    onClick={() => void onDelete(row)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {draft ? (
        <Panel title={draft.id ? "Edit event" : "New event"} onClose={() => setDraft(null)}>
          <form className="space-y-4" onSubmit={onSave}>
            <ol className="grid gap-2 sm:grid-cols-4" aria-label="Steps">
              {EVENT_STEPS.map((item, index) => {
                const stepIssues = issuesFor(issues, item.id);
                const hasError = stepIssues.some((issue) => issue.level === "error");
                const current = item.id === step;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      aria-current={current ? "step" : undefined}
                      onClick={() => setStep(item.id)}
                      className={cn(
                        "flex h-full w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition",
                        current
                          ? "border-brand-line bg-brand-soft shadow-card"
                          : "border-border bg-card hover:border-brand-line",
                      )}
                    >
                      <span
                        className={cn(
                          "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                          hasError && (triedSave || current)
                            ? "bg-danger text-white"
                            : stepIssues.length
                              ? "bg-gold-soft text-gold ring-1 ring-inset ring-gold-line"
                              : "bg-success-soft text-success ring-1 ring-inset ring-success-line",
                        )}
                      >
                        {stepIssues.length ? index + 1 : <Check className="h-3.5 w-3.5" />}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold">{item.label}</span>
                        <span className="block truncate text-[11px] text-muted-foreground">
                          {stepIssues.length
                            ? `${stepIssues.length} to check`
                            : current
                              ? "Looks good"
                              : "Done"}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>

            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_260px]">
              <div className="min-w-0 rounded-xl border border-border bg-card p-5 shadow-card sm:p-6">
                <header className="mb-5">
                  <p className="studio-eyebrow">
                    Step {stepIndex + 1} of {EVENT_STEPS.length}
                  </p>
                  <h2 className="font-heading text-xl font-semibold">
                    {EVENT_STEPS[stepIndex]?.label}
                  </h2>
                  <p className="text-sm text-muted-foreground">{EVENT_STEPS[stepIndex]?.hint}</p>
                </header>

                <section hidden={step !== "basics"} className="space-y-4">
                  {stepErrors("basics")}
                  <TextField
                    label="Title"
                    required
                    value={draft.title}
                    onChange={(event) => patch({ title: event.target.value })}
                  />
                  <AreaField
                    label="Description"
                    value={draft.description}
                    onChange={(event) => patch({ description: event.target.value })}
                  />
                  <SelectField
                    label="Category"
                    value={draft.category}
                    onChange={(event) => patch({ category: event.target.value as EventCategory })}
                  >
                    {CATEGORIES.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </SelectField>
                </section>

                <section hidden={step !== "when"} className="space-y-4">
                  {stepErrors("when")}
                  <div className="grid gap-3 sm:grid-cols-3">
                    <TextField
                      label="Date"
                      type="date"
                      required
                      value={draft.date}
                      onChange={(event) => patch({ date: event.target.value })}
                    />
                    <TextField
                      label="Start"
                      type="time"
                      required
                      value={draft.time}
                      onChange={(event) => patch({ time: event.target.value })}
                    />
                    <TextField
                      label="End"
                      type="time"
                      value={draft.endTime}
                      onChange={(event) => patch({ endTime: event.target.value })}
                    />
                  </div>
                  <TextField
                    label="Location"
                    value={draft.location}
                    onChange={(event) => patch({ location: event.target.value })}
                  />
                  <SelectField
                    label="Branch"
                    required={!isSuperAdmin}
                    value={draft.branchId}
                    onChange={(event) => patch({ branchId: event.target.value })}
                  >
                    {isSuperAdmin ? (
                      <option value="">No branch (all branches)</option>
                    ) : (
                      <option value="" disabled>
                        Choose a branch
                      </option>
                    )}
                    {branchChoices.map((branch) => (
                      <option key={branch.id} value={branch.id}>
                        {branchOptionLabel(branch)}
                      </option>
                    ))}
                  </SelectField>
                </section>

                <section hidden={step !== "repeat"} className="space-y-4">
                  {stepErrors("repeat")}
                  <SelectField
                    label="Repeats"
                    value={draft.recurrence}
                    onChange={(event) =>
                      patch({ recurrence: event.target.value as EventDraft["recurrence"] })
                    }
                  >
                    <option value="none">Does not repeat</option>
                    <option value="weekly">Weekly</option>
                  </SelectField>
                  {draft.recurrence === "weekly" ? (
                    <div className="space-y-3">
                      <p className="text-sm font-medium">Weekdays</p>
                      <div className="flex flex-wrap gap-2">
                        {WEEKDAYS.map((label, index) => {
                          const checked = draft.days.includes(index);
                          return (
                            <label
                              key={label}
                              className={cn(
                                "cursor-pointer rounded-md border border-border px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-brand-line has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                                checked && "border-brand-line bg-brand-soft text-brand",
                              )}
                            >
                              <input
                                type="checkbox"
                                className="sr-only"
                                checked={checked}
                                onChange={() =>
                                  patch({
                                    days: checked
                                      ? draft.days.filter((day) => day !== index)
                                      : [...draft.days, index].sort(),
                                  })
                                }
                              />
                              {label}
                            </label>
                          );
                        })}
                      </div>
                      <TextField
                        label="Repeat until"
                        type="date"
                        value={draft.until}
                        onChange={(event) => patch({ until: event.target.value })}
                      />
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      This event happens once on the date you chose.
                    </p>
                  )}
                </section>

                <section hidden={step !== "publish"} className="space-y-4">
                  {stepErrors("publish")}
                  <fieldset>
                    <legend className="mb-2 text-sm font-medium">Show on</legend>
                    <div className="flex flex-wrap gap-4">
                      {SITES.map((site) => (
                        <label key={site.id} className="flex items-center gap-2 text-sm">
                          <input
                            type="checkbox"
                            className="h-4 w-4 accent-[var(--primary)]"
                            checked={draft.sites.includes(site.id)}
                            onChange={(event) =>
                              patch({
                                sites: event.target.checked
                                  ? [...draft.sites, site.id]
                                  : draft.sites.filter((item) => item !== site.id),
                              })
                            }
                          />
                          {site.label}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <ToggleField
                    label="Published"
                    checked={draft.published}
                    onChange={(published) => patch({ published })}
                  />
                  <ToggleField
                    label="Featured"
                    checked={draft.featured}
                    onChange={(featured) => patch({ featured })}
                  />
                  <ImageDrop
                    label="Cover image"
                    folder="events"
                    mediaBranchId={draft.branchId || null}
                    value={draft.imageUrl}
                    onChange={(imageUrl) => patch({ imageUrl })}
                  />
                </section>

                <footer className="mt-8 flex items-center justify-between gap-3 border-t border-border pt-5">
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={stepIndex === 0}
                      onClick={() => setStep(EVENT_STEPS[stepIndex - 1]!.id)}
                    >
                      <ArrowLeft className="h-4 w-4" />
                      Back
                    </Button>
                    {stepIndex < EVENT_STEPS.length - 1 ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setStep(EVENT_STEPS[stepIndex + 1]!.id)}
                      >
                        Next
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    ) : null}
                  </div>
                  <Button type="submit" size="sm" className="shrink-0" disabled={saving}>
                    {saving ? "Saving…" : "Save event"}
                  </Button>
                </footer>
              </div>

              <aside className="lg:sticky lg:top-4 lg:self-start">
                <EventPageMap
                  draft={{
                    title: draft.title,
                    description: draft.description,
                    date: draft.date,
                    time: draft.time,
                    location: draft.location,
                    branchName,
                    category: draft.category,
                    recurrence: draft.recurrence,
                    days: draft.days,
                    sites: draft.sites,
                    published: draft.published,
                    featured: draft.featured,
                    imageUrl: draft.imageUrl,
                  }}
                  step={step}
                  issues={issues}
                  onStep={setStep}
                />
              </aside>
            </div>
          </form>
        </Panel>
      ) : null}
    </div>
  );
}
