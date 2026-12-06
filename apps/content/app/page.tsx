"use client";

import { ChevronRight, Lock } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { EmptyState } from "@/components/studio/blocks";
import { SECTION_HINTS, sectionIcon } from "@/components/studio/nav-meta";
import { getSiteContents } from "@/lib/site-contents";
import { isSiteContentsWorkspace, pagesForWorkspace } from "@/lib/site-contents-schema";
import { pageFill } from "@/lib/site-contents-fill";
import { displayName, greeting } from "@/lib/studio-dashboard";
import { useStudioRole } from "@/lib/studio-role";
import {
  hrefWithWorkspace,
  workspacesForRole,
  type StudioWorkspace,
  type WorkspaceId,
} from "@/lib/workspaces";

/** Empty picture slots per website, or null while they are still being counted. */
type Gaps = Partial<Record<WorkspaceId, number>>;

/**
 * Where to start work.
 *
 * This was a dashboard: branch and visitor totals, an unread-message count, a
 * recent-messages panel, a daily verse and a list of quick actions. Almost
 * nobody signs in to read a number - they sign in to change a sentence or
 * swap a photo - so none of it survived. What is left is the one useful
 * answer: here is what you look after, and here is what is waiting in it.
 *
 * Messages and visitors have not gone anywhere; they are a section of the
 * General workspace, which is where they belong.
 */
export default function OverviewPage() {
  const access = useStudioRole();
  const workspaces = workspacesForRole(access.role, access.reach);
  const [now] = useState(() => new Date());
  const [gaps, setGaps] = useState<Gaps>({});

  const sites = useMemo(
    () => workspaces.map((workspace) => workspace.id).filter(isSiteContentsWorkspace),
    [workspaces],
  );

  useEffect(() => {
    let cancelled = false;
    for (const site of sites) {
      getSiteContents(site)
        .then((contents) => {
          if (cancelled) return;
          const empty = pagesForWorkspace(site).reduce(
            (total, page) => total + pageFill(site, page, contents.pages[page.id] ?? null).empty,
            0,
          );
          setGaps((current) => ({ ...current, [site]: empty }));
        })
        // Not every account can read every website's contents, and a count is
        // not worth an error screen: the row simply does not claim one.
        .catch(() => undefined);
    }
    return () => {
      cancelled = true;
    };
  }, [sites]);

  // Nothing granted: say so plainly rather than render an overview of zeroes
  // linking to pages that bounce straight back here.
  if (!workspaces.length && !access.isSuperAdmin) return <NoAccess email={access.email} />;

  return (
    <div className="max-w-5xl">
      <p className="studio-eyebrow">
        {now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}
      </p>
      <h1 className="mt-1.5 font-heading text-[2rem] font-extrabold md:text-[2.375rem]">
        {greeting(now.getHours())}, {displayName(access.email)}
      </h1>
      <p className="mt-3 max-w-[62ch] text-[15px] leading-relaxed text-muted-foreground">
        {workspaces.length === 1
          ? `What you look after on ${workspaces[0]!.name}.`
          : "Pick what you want to change."}
      </p>

      <h2 className="studio-eyebrow mt-9">
        {workspaces.length === 1 ? "Your workspace" : "Your workspaces"}
      </h2>
      <ul className="mt-0.5">
        {workspaces.map((workspace) => (
          <li key={workspace.id}>
            <WorkspaceRow workspace={workspace} gaps={gaps[workspace.id]} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function WorkspaceRow({ workspace, gaps }: { workspace: StudioWorkspace; gaps?: number }) {
  const pages = isSiteContentsWorkspace(workspace.id) ? pagesForWorkspace(workspace.id).length : 0;

  return (
    <div className="border-t border-border py-4">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1.5">
        <h3 className="font-heading text-lg font-extrabold">
          <Link href={`/workspace/${workspace.id}`} className="hover:underline">
            {workspace.name}
          </Link>
        </h3>
        {pages ? (
          <span className="text-[13px] text-muted-foreground">
            {pages} page{pages === 1 ? "" : "s"}
          </span>
        ) : null}
        {gaps ? (
          <Link
            href={hrefWithWorkspace("/site-contents", workspace.id)}
            className="inline-flex h-[1.375rem] items-center rounded-md bg-gold-soft px-2 text-[11px] font-bold text-gold hover:underline"
          >
            {gaps} empty slot{gaps === 1 ? "" : "s"}
          </Link>
        ) : null}
        <Link
          href={`/workspace/${workspace.id}`}
          className="ml-auto inline-flex items-center gap-1 text-sm font-extrabold text-brand hover:underline"
        >
          Open
          <ChevronRight className="h-4 w-4" />
        </Link>
      </div>
      <p className="mt-1.5 max-w-[68ch] text-[15px] leading-relaxed text-muted-foreground">
        {workspace.description}
      </p>
      <ul className="mt-3 flex flex-wrap gap-2">
        {workspace.nav.map((item) => {
          const Icon = sectionIcon(item.href);
          return (
            <li key={item.href}>
              <Link
                href={hrefWithWorkspace(item.href, workspace.id)}
                title={SECTION_HINTS[item.href]}
                className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1 text-[12px] font-bold text-muted-foreground transition-colors hover:border-brand-line hover:bg-brand-soft hover:text-foreground"
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * Signed in with nothing granted. The old overview still rendered its cards
 * and links here, all of which bounced straight back, so it read as broken
 * rather than as "ask someone for access".
 */
function NoAccess({ email }: { email: string }) {
  return (
    <EmptyState icon={Lock} title="No access yet">
      {email ? `${email} is signed in, but ` : "You are signed in, but "}
      nothing has been assigned to this account. A super admin can give it a branch or a website
      under Users.
    </EmptyState>
  );
}
