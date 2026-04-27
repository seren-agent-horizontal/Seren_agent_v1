import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { executeAgentTask } from "@/lib/agent-service";

const schema = z.object({
  mode: z.enum(["custom", "ingest", "query", "lint"]),
  prompt: z.string().optional(),
  payload: z.record(z.unknown()).optional()
});

export async function POST(request: NextRequest) {
  try {
    const body = schema.parse(await request.json());
    const result = await executeAgentTask(body);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 400 }
    );
  }
}
