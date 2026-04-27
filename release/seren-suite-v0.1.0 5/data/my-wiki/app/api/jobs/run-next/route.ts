import { NextResponse } from "next/server";
import { processJob } from "@/lib/agent-service";
import { findPendingJob } from "@/lib/jobs";

export async function POST() {
  const job = await findPendingJob();

  if (!job) {
    return NextResponse.json({ status: "idle" });
  }

  const finished = await processJob(job);
  return NextResponse.json(finished);
}
