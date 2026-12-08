"use client";

import { CrudPage } from "@/components/studio/crud-page";
import { ReadingPlan } from "@/components/studio/reading-plan";
import { PickWorkspace } from "@/components/studio/pick-workspace";
import { deleteDaily, listDaily, saveDaily } from "@/lib/content-repo";
import type { DailyEntryRow, DailyKind } from "@/lib/types";
import { useWorkspaceId } from "@/lib/workspace-context";

export function DailyList({
  kind,
  title,
  description,
}: {
  kind: DailyKind;
  title: string;
  description: string;
}) {
  const workspace = useWorkspaceId();
  if (!workspace) return <PickWorkspace />;

  return (
    <CrudPage<DailyEntryRow>
      title={title}
      description={description}
      loadKey={`${workspace}-${kind}`}
      fields={[
        { key: "date", label: "Date", kind: "date" },
        { key: "title", label: "Title", kind: "text" },
        kind === "reading"
          ? { key: "reference", label: "Passage", kind: "passage" as const }
          : {
              key: "reference",
              label: "Reference",
              kind: "text" as const,
              placeholder: "John 3:16",
            },
        { key: "body", label: "Body", kind: "textarea" },
      ]}
      load={() => listDaily(workspace, kind)}
      extraAction={
        kind === "reading"
          ? ({ rows, refresh }) => (
              <ReadingPlan workspace={workspace} existing={rows} onDone={refresh} />
            )
          : undefined
      }
      blank={() => ({
        date: "",
        title: "",
        reference: kind === "reading" ? "John 1" : "",
        body: "",
      })}
      toDraft={(row) => ({
        date: (row.date ?? "").slice(0, 10),
        title: row.title ?? "",
        reference: row.reference ?? "",
        body: row.body ?? "",
      })}
      titleOf={(row) => row.title || "Untitled"}
      metaOf={(row) => [row.date?.slice(0, 10), row.reference].filter(Boolean).join(" · ")}
      searchOf={(row) => `${row.title ?? ""} ${row.reference ?? ""} ${row.body ?? ""}`}
      save={(draft, id, version) =>
        saveDaily({
          id,
          version,
          workspace,
          kind,
          date: draft.date || null,
          title: draft.title ?? "",
          reference: draft.reference ?? "",
          body: draft.body ?? "",
        })
      }
      remove={deleteDaily}
    />
  );
}
