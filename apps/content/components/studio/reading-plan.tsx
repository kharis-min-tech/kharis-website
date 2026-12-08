"use client";

import { CalendarRange, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { useMemo, useState } from "react";
import { Panel } from "@/components/studio/panel";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";

import { bibleBooks } from "@/lib/bible-reference";
import { duplicateDayMessage, saveDaily } from "@/lib/content-repo";
import {
  buildPlan,
  chaptersIn,
  describePlan,
  planLength,
  tidySegment,
  wholeBook,
  type PlanSegment,
} from "@/lib/daily-plan";
import type { DailyEntryRow } from "@/lib/types";
import type { WorkspaceId } from "@/lib/workspaces";

/** How many days of the plan to show before folding the rest away. */
const PREVIEW = 6;

function today() {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Schedules a stretch of daily readings in one go.
 *
 * The church reads a chapter a day, sometimes a whole book for a month and
 * sometimes a few stitched together, so this takes a list of books rather than
 * one. Nothing is written until **Schedule** is pressed, and days that already
 * have a reading are left exactly as they are.
 */
export function ReadingPlan({
  workspace,
  existing,
  onDone,
}: {
  workspace: WorkspaceId;
  existing: DailyEntryRow[] | null;
  onDone: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [start, setStart] = useState(today());
  const [segments, setSegments] = useState<PlanSegment[]>([wholeBook("Luke")]);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(0);

  const books = useMemo(() => bibleBooks(), []);
  const taken = useMemo(
    () => new Set((existing ?? []).map((row) => (row.date ?? "").slice(0, 10)).filter(Boolean)),
    [existing],
  );
  const plan = useMemo(() => buildPlan(start, segments, taken), [start, segments, taken]);

  function patch(index: number, next: Partial<PlanSegment>) {
    setSegments((current) =>
      current.map((segment, position) =>
        position === index ? tidySegment({ ...segment, ...next }) : segment,
      ),
    );
  }

  function changeBook(index: number, book: string) {
    // A new book means a new range: the old chapter numbers rarely carry over.
    setSegments((current) =>
      current.map((segment, position) => (position === index ? wholeBook(book) : segment)),
    );
  }

  async function schedule() {
    if (!plan.days.length) return;
    setSaving(true);
    setDone(0);
    let created = 0;
    let clashed = 0;
    try {
      for (const day of plan.days) {
        try {
          await saveDaily({
            workspace,
            kind: "reading",
            date: day.date,
            title: day.title,
            reference: day.reference,
            body: "",
          });
          created += 1;
        } catch (caught) {
          // A day that was taken since this list loaded, by someone else or in
          // another tab. Leave it as it is and carry on: abandoning the run
          // halfway would leave the month half scheduled with no way to tell
          // where it stopped.
          const message = caught instanceof Error ? caught.message : "";
          if (message !== duplicateDayMessage("reading")) throw caught;
          clashed += 1;
        }
        setDone((value) => value + 1);
      }
      toast.success(
        clashed
          ? `Scheduled ${created} ${created === 1 ? "reading" : "readings"}, left ${clashed} ${
              clashed === 1 ? "day" : "days"
            } that already had one`
          : `Scheduled ${created} ${created === 1 ? "reading" : "readings"}`,
      );
      setOpen(false);
      setSegments([wholeBook("Luke")]);
      onDone();
    } catch (caught) {
      toast.error(caught instanceof Error ? caught.message : "Could not schedule the readings.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        <CalendarRange className="h-4 w-4" />
        Schedule a run
      </Button>

      {open ? (
        <Panel title="Schedule a run of readings" onClose={() => (saving ? null : setOpen(false))}>
          <div className="space-y-5">
            <p className="text-sm text-muted-foreground">
              A chapter a day, in the order you list the books. Days that already have a reading are
              left alone and the run carries on the next day.
            </p>

            <div>
              <Label htmlFor="plan-start">Starts</Label>
              <Input
                id="plan-start"
                type="date"
                value={start}
                onChange={(event) => setStart(event.target.value)}
              />
            </div>

            <div>
              <Label>Books, in order</Label>
              <div className="space-y-2">
                {segments.map((segment, index) => {
                  const chapters = chaptersIn(segment.book);
                  return (
                    <div
                      key={index}
                      className="flex flex-wrap items-end gap-2 rounded-lg border border-border p-2"
                    >
                      <div className="min-w-[10rem] flex-1">
                        <Select
                          aria-label="Book"
                          value={segment.book}
                          onChange={(event) => changeBook(index, event.target.value)}
                        >
                          <optgroup label="Old Testament">
                            {books
                              .filter((book) => book.testament === "Old Testament")
                              .map((book) => (
                                <option key={book.name} value={book.name}>
                                  {book.name}
                                </option>
                              ))}
                          </optgroup>
                          <optgroup label="New Testament">
                            {books
                              .filter((book) => book.testament === "New Testament")
                              .map((book) => (
                                <option key={book.name} value={book.name}>
                                  {book.name}
                                </option>
                              ))}
                          </optgroup>
                        </Select>
                      </div>
                      <div className="w-20">
                        <Label htmlFor={`plan-from-${index}`}>Chapters</Label>
                        <Input
                          id={`plan-from-${index}`}
                          type="number"
                          min={1}
                          max={chapters}
                          value={segment.from}
                          onChange={(event) => patch(index, { from: Number(event.target.value) })}
                        />
                      </div>
                      <div className="w-20">
                        <Label htmlFor={`plan-to-${index}`}>to</Label>
                        <Input
                          id={`plan-to-${index}`}
                          type="number"
                          min={1}
                          max={chapters}
                          value={segment.to}
                          onChange={(event) => patch(index, { to: Number(event.target.value) })}
                        />
                      </div>
                      {segments.length > 1 ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          aria-label={`Remove ${segment.book}`}
                          onClick={() =>
                            setSegments((current) =>
                              current.filter((_, position) => position !== index),
                            )
                          }
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      ) : null}
                    </div>
                  );
                })}
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="mt-2"
                onClick={() => setSegments((current) => [...current, wholeBook("John")])}
              >
                <Plus className="h-4 w-4" />
                Add a book
              </Button>
            </div>

            <div className="rounded-lg border border-border bg-muted/40 p-3">
              <p className="text-sm font-medium text-foreground">{describePlan(plan)}</p>
              {plan.days.length ? (
                <ul className="mt-2 space-y-0.5 text-xs text-muted-foreground">
                  {plan.days.slice(0, PREVIEW).map((day) => (
                    <li key={day.date}>
                      {day.date} · {day.reference}
                    </li>
                  ))}
                  {plan.days.length > PREVIEW ? (
                    <li>
                      and {plan.days.length - PREVIEW} more, ending {plan.endsOn} with{" "}
                      {plan.days[plan.days.length - 1]!.reference}
                    </li>
                  ) : null}
                </ul>
              ) : null}
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="ghost" disabled={saving} onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button disabled={saving || !plan.days.length} onClick={() => void schedule()}>
                {saving
                  ? `Scheduling ${done} of ${plan.days.length}…`
                  : `Schedule ${planLength(segments) ? plan.days.length : 0} ${
                      plan.days.length === 1 ? "reading" : "readings"
                    }`}
              </Button>
            </div>
          </div>
        </Panel>
      ) : null}
    </>
  );
}
