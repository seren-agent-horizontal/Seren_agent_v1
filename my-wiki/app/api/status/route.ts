import { NextResponse } from "next/server";
import { getWikiSummary } from "@/lib/wiki";

export async function GET() {
  const summary = await getWikiSummary();
  return NextResponse.json(summary);
}
