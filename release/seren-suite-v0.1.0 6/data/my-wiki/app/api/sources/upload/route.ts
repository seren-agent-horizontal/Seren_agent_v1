import { promises as fs } from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { rawSourcesDir } from "@/lib/config";
import { ensureDir } from "@/lib/fs-utils";

function sanitizeFilename(name: string) {
  const base = path.basename(name).trim();
  const safe = base.replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "");
  return safe || `upload-${Date.now()}.bin`;
}

export async function POST(request: NextRequest) {
  const formData = await request.formData();
  const file = formData.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Missing file" }, { status: 400 });
  }

  await ensureDir(rawSourcesDir);
  const safeName = sanitizeFilename(file.name);
  const targetPath = path.join(rawSourcesDir, safeName);
  const buffer = Buffer.from(await file.arrayBuffer());
  await fs.writeFile(targetPath, buffer);

  return NextResponse.json({
    ok: true,
    sourceFile: `raw/sources/${safeName}`
  });
}
