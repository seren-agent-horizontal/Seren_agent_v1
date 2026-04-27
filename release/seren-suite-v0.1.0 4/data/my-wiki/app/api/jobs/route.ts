import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createJob, listJobs } from "@/lib/jobs";

const schema = z.object({
  type: z.enum(["ingest", "query", "lint"]),
  payload: z.record(z.unknown()).default({})
});

export async function GET() {
  return NextResponse.json(await listJobs());
}

export async function POST(request: NextRequest) {
  try {
    const body = schema.parse(await request.json());
    const job = await createJob(body.type, body.payload);
    return NextResponse.json(job, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 400 }
    );
  }
}
