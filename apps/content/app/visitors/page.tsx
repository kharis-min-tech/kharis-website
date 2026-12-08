"use client";

import { useEffect, useState } from "react";
import { CrudPage } from "@/components/studio/crud-page";
import { branchOptionLabel, listBranchOptions } from "@/lib/branches-repo";
import { deleteVisitor, listVisitors, saveVisitor } from "@/lib/content-repo";
import { useStudioRole } from "@/lib/studio-role";
import type { BranchOption, VisitorRow } from "@/lib/types";
import { visitorListNotes, visitorToDraft } from "@/lib/visitors";

function branchChoices(branches: BranchOption[]) {
  const seen = new Set<string>();
  const options = [{ value: "", label: "Choose a branch" }];
  for (const branch of branches) {
    const name = branch.name.trim();
    if (!name || seen.has(name)) continue;
    seen.add(name);
    options.push({ value: name, label: branchOptionLabel({ ...branch, name }) });
  }
  return options;
}

export default function VisitorsPage() {
  const { isSuperAdmin, canEdit } = useStudioRole();
  const [branches, setBranches] = useState<BranchOption[]>([]);

  useEffect(() => {
    listBranchOptions()
      .then(setBranches)
      .catch(() => setBranches([]));
  }, []);

  return (
    <CrudPage<VisitorRow>
      title="Visitors"
      description="People who planned a visit on the main site or KP2. The message records the site, the gathering, and that they agreed to be contacted."
      loadKey="visitors"
      emptyText={
        isSuperAdmin
          ? undefined
          : "No visitors have planned a visit to your branches yet. New plans will show up here."
      }
      fields={[
        { key: "name", label: "Name", kind: "text" },
        { key: "email", label: "Email", kind: "text" },
        { key: "phone", label: "Phone", kind: "text" },
        {
          key: "branch_name",
          label: "Branch",
          kind: "select",
          options: branchChoices(
            branches.filter((branch) =>
              canEdit({ branchId: branch.id, workspace: branch.workspace }),
            ),
          ),
        },
        { key: "message", label: "Message", kind: "textarea" },
      ]}
      load={listVisitors}
      blank={() => visitorToDraft({})}
      toDraft={visitorToDraft}
      titleOf={(row) => row.name?.trim() || "Unnamed"}
      metaOf={(row) =>
        [row.branch_name, ...visitorListNotes(row.message), row.email].filter(Boolean).join(" · ")
      }
      searchOf={(row) =>
        `${row.name ?? ""} ${row.email ?? ""} ${row.branch_name ?? ""} ${row.message ?? ""}`
      }
      save={(draft, id, version) => saveVisitor(visitorToDraft(draft), id, version)}
      remove={deleteVisitor}
    />
  );
}
