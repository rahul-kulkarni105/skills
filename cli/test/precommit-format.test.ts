import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { mkdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const SCRIPT_PATH = resolve(dirname(fileURLToPath(import.meta.url)), "../scripts/check-staged-format.mjs");

let repoDir: string;

beforeEach(async () => {
  repoDir = mkdtempSync(join(tmpdir(), "ai-skills-format-hook-"));
  await mkdir(join(repoDir, "cli"));
  execFileSync("git", ["init", "--quiet"], { cwd: repoDir });
  execFileSync("git", ["config", "user.email", "test@example.com"], { cwd: repoDir });
  execFileSync("git", ["config", "user.name", "Test"], { cwd: repoDir });
});

afterEach(async () => {
  await rm(repoDir, { recursive: true, force: true });
});

function runFormatCheck() {
  return spawnSync(process.execPath, [SCRIPT_PATH], {
    cwd: repoDir,
    encoding: "utf8",
  });
}

describe("staged Prettier check", () => {
  it("rejects an unformatted new CLI file", () => {
    writeFileSync(join(repoDir, "cli/new.ts"), "const value={answer:42}\n");
    execFileSync("git", ["add", "cli/new.ts"], { cwd: repoDir });

    const result = runFormatCheck();

    expect(result.status).toBe(1);
    expect(result.stderr).toContain("cli/new.ts");
  });

  it("allows changes to a legacy file without a formatted baseline", () => {
    const filePath = join(repoDir, "cli/legacy.ts");
    writeFileSync(filePath, "const value={answer:1}\n");
    execFileSync("git", ["add", "cli/legacy.ts"], { cwd: repoDir });
    execFileSync("git", ["commit", "--quiet", "-m", "baseline"], { cwd: repoDir });
    writeFileSync(filePath, "const value={answer:2}\n");
    execFileSync("git", ["add", "cli/legacy.ts"], { cwd: repoDir });

    const result = runFormatCheck();

    expect(result.status).toBe(0);
    expect(result.stdout).toContain("Skipped 1 legacy file");
  });
});
