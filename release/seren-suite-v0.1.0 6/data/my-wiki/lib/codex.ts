import { promises as fs } from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { codexModel, repoRoot, tempDir } from "@/lib/config";
import { ensureDir } from "@/lib/fs-utils";

type RunCodexOptions = {
  prompt: string;
};

export async function runCodex({ prompt }: RunCodexOptions) {
  await ensureDir(tempDir);

  const outputFile = path.join(tempDir, `codex-output-${Date.now()}.txt`);

  const args = [
    "exec",
    "--skip-git-repo-check",
    "--dangerously-bypass-approvals-and-sandbox",
    "-C",
    repoRoot,
    "-o",
    outputFile,
    "-"
  ];

  if (codexModel) {
    args.splice(1, 0, "-m", codexModel);
  }

  const child = spawn("codex", args, {
    cwd: repoRoot,
    env: process.env,
    stdio: ["pipe", "pipe", "pipe"]
  });

  let stdout = "";
  let stderr = "";

  child.stdout.on("data", (chunk) => {
    stdout += String(chunk);
  });

  child.stderr.on("data", (chunk) => {
    stderr += String(chunk);
  });

  child.stdin.write(prompt);
  child.stdin.end();

  const exitCode: number = await new Promise((resolve, reject) => {
    child.on("error", reject);
    child.on("close", resolve);
  });

  const lastMessage = await fs.readFile(outputFile, "utf8").catch(() => "");
  await fs.unlink(outputFile).catch(() => undefined);

  if (exitCode !== 0) {
    throw new Error(`Codex exited with code ${exitCode}\n${stderr || stdout}`.trim());
  }

  return {
    stdout: stdout.trim(),
    stderr: stderr.trim(),
    lastMessage: lastMessage.trim()
  };
}
