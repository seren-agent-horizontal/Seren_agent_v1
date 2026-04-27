#!/usr/bin/env node
const { spawnSync } = require("node:child_process");
const { join } = require("node:path");
const { homedir } = require("node:os");

const DEFAULT_BUN = join(homedir(), ".bun", "bin", "bun");

function resolveBunBinary() {
  const directCheck = spawnSync("bun", ["--version"], { stdio: "ignore" });
  if (directCheck.status === 0) {
    return "bun";
  }
  const fallbackCheck = spawnSync(DEFAULT_BUN, ["--version"], { stdio: "ignore" });
  if (fallbackCheck.status === 0) {
    return DEFAULT_BUN;
  }
  return null;
}

const args = process.argv.slice(2);
const bunBin = resolveBunBinary();
if (!bunBin) {
  console.log("Skipping seren-framework workspace script because Bun is not installed.");
  process.exit(0);
}

const bunxArgs = ["x"];

if (args[0] === "--tsc") {
  process.exit(
    spawnSync(bunBin, [...bunxArgs, "tsc", "--noEmit"], {
      stdio: "inherit",
      cwd: process.cwd(),
    }).status ?? 1,
  );
}

if (args[0] === "--biome") {
  process.exit(
    spawnSync(bunBin, [...bunxArgs, "@biomejs/biome", ...args.slice(1)], {
      stdio: "inherit",
      cwd: process.cwd(),
    }).status ?? 1,
  );
}

if (args[0] === "--vitest") {
  process.exit(
    spawnSync(bunBin, [...bunxArgs, "vitest", ...args.slice(1)], {
      stdio: "inherit",
      cwd: process.cwd(),
    }).status ?? 1,
  );
}

if (args[0] === "--check") {
  const biome = spawnSync(bunBin, [...bunxArgs, "@biomejs/biome", "check", "src/"], {
    stdio: "inherit",
    cwd: process.cwd(),
  });
  if ((biome.status ?? 1) !== 0) {
    process.exit(biome.status ?? 1);
  }
  process.exit(
    spawnSync(bunBin, [...bunxArgs, "tsc", "--noEmit"], {
      stdio: "inherit",
      cwd: process.cwd(),
    }).status ?? 1,
  );
}

const scriptName = args[0];
if (!scriptName) {
  console.error("Expected a Bun script target.");
  process.exit(1);
}

process.exit(
  spawnSync(bunBin, [join("scripts", scriptName), ...args.slice(1)], {
    stdio: "inherit",
    cwd: process.cwd(),
  }).status ?? 1,
);
