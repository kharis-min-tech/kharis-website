import { NextResponse } from "next/server";
import { studioUserFromRequest } from "@/lib/studio-auth";
import { fetchPastorMessages } from "../../../../../kp2/lib/youtube";
import { publicSiteOrigin } from "@/lib/site-contents-defaults";

export async function GET(request: Request) {
  if (!(await studioUserFromRequest(request))) {
    return NextResponse.json({ error: "Sign in again to see messages." }, { status: 401 });
  }
  try {
    const response = await fetch(`${publicSiteOrigin("kp2")}/api/message-feed`, {
      signal: AbortSignal.timeout(5000),
      next: { revalidate: 300 },
    });
    if (response.ok) {
      const data = (await response.json()) as { messages?: unknown };
      if (Array.isArray(data.messages)) return NextResponse.json({ messages: data.messages });
    }
  } catch {
    // Manual YouTube links remain usable if the website is unavailable.
  }
  return NextResponse.json({ messages: await fetchPastorMessages(120) });
}
