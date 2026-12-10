import { NextResponse } from "next/server";
import { fetchPastorMessages } from "@/lib/youtube";

export async function GET() {
  return NextResponse.json(
    { messages: await fetchPastorMessages(120) },
    {
      headers: { "Cache-Control": "public, max-age=60, s-maxage=300" },
    },
  );
}
