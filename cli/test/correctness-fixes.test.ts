import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { SignatureVerificationError, verifyCosignSignature } from "../src/fetch.js";
import { runInstall, type FileInstallSpec } from "../src/installer.js";
import { runInit } from "../src/commands/init.js";
import { runAdd } from "../src/commands/add.js";
import { runRemove } from "../src/commands/remove.js";
import { LOCKFILE_NAME, readLockfile } from "../src/lockfile.js";
import { canonicalSha256 } from "../src/sha.js";

interface TestComponent {
  id: string;
  content: string;
  dependsOn?: string[];
}

let tempDir: string;

beforeEach(() => {
  tempDir = mkdtempSync(join(tmpdir(), "ai-skills-correctness-"));
});

afterEach(async () => {
  await rm(tempDir, { recursive: true, force: true });
});

function makeManifest(repoDir: string, components: TestComponent[]): string {
  const manifest = {
    manifestVersion: 1,
    release: {
      tag: "v1.0.0",
      commit: "a".repeat(40),
      builtAt: "2026-01-01T00:00:00Z",
    },
    targets: [{ id: "claude", label: "Claude Code", installRoot: ".", projectScoped: true }],
    shimTemplates: [],
    bundles: [],
    components: components.map((component) => {
      const source = `rules/${component.id}.md`;
      const sourcePath = join(repoDir, source);
      writeFileSync(sourcePath, component.content, "utf8");
      return {
        id: component.id,
        type: "rule",
        source,
        sha256: canonicalSha256(component.content),
        installs: { claude: { dest: `${component.id}.md` } },
        ...(component.dependsOn ? { dependsOn: component.dependsOn } : {}),
      };
    }),
  };
  const manifestPath = join(repoDir, "manifest.json");
  writeFileSync(manifestPath, JSON.stringify(manifest), "utf8");
  return manifestPath;
}

describe("fail-closed signature verification", () => {
  it("rejects unverified non-interactive add before fetching", async () => {
    await expect(
      runAdd({
        installRoot: tempDir,
        ids: ["base"],
        ref: "v1.0.0",
        noVerify: true,
        yes: true,
      }),
    ).rejects.toThrow(/--no-verify.*--yes/i);
  });

  it("rejects when cosign is unavailable", async () => {
    await expect(
      verifyCosignSignature("owner/repo", "v1.0.0", "manifest.json", "bundle.json", async () => {
        throw new Error("ENOENT");
      }),
    ).rejects.toThrow(SignatureVerificationError);
  });

  it("rejects a failed signature check", async () => {
    let calls = 0;
    await expect(
      verifyCosignSignature("owner/repo", "v1.0.0", "manifest.json", "bundle.json", async () => {
        calls++;
        if (calls === 2) throw new Error("invalid signature");
      }),
    ).rejects.toThrow(/verification failed.*invalid signature/i);
  });

  it("returns a verification timestamp after both cosign calls succeed", async () => {
    let calls = 0;
    const verifiedAt = await verifyCosignSignature("owner/repo", "v1.0.0", "manifest.json", "bundle.json", async () => {
      calls++;
    });
    expect(calls).toBe(2);
    expect(Number.isNaN(Date.parse(verifiedAt))).toBe(false);
  });
});

describe("transactional installation", () => {
  it("restores promoted files when the durable commit fails", async () => {
    const sourceDir = join(tempDir, "source");
    const installDir = join(tempDir, "install");
    await mkdir(sourceDir, { recursive: true });
    await mkdir(installDir, { recursive: true });
    await writeFile(join(sourceDir, "a.md"), "new-a", "utf8");
    await writeFile(join(sourceDir, "b.md"), "new-b", "utf8");
    await writeFile(join(installDir, "a.md"), "old-a", "utf8");

    const specs: FileInstallSpec[] = ["a.md", "b.md"].map((dest) => ({
      componentId: dest,
      target: "claude",
      repoRelativeSource: dest,
      sourceAbsPath: join(sourceDir, dest),
      dest,
      manifestSha256: canonicalSha256(`new-${dest[0]}`),
    }));

    await expect(
      runInstall(installDir, specs, async () => {
        throw new Error("lockfile commit failed");
      }),
    ).rejects.toThrow("lockfile commit failed");

    expect(await readFile(join(installDir, "a.md"), "utf8")).toBe("old-a");
    expect(existsSync(join(installDir, "b.md"))).toBe(false);
  });
});

describe("corrupt lockfile handling", () => {
  it("rejects init without replacing the lockfile or writing destinations", async () => {
    const repoDir = join(tempDir, "repo");
    const installDir = join(tempDir, "install");
    await mkdir(join(repoDir, "rules"), { recursive: true });
    await mkdir(installDir, { recursive: true });
    const manifestPath = makeManifest(repoDir, [{ id: "base", content: "base" }]);
    const lockPath = join(installDir, LOCKFILE_NAME);
    writeFileSync(lockPath, "{broken", "utf8");

    await expect(
      runInit({
        manifestPath,
        installRoot: installDir,
        yes: true,
        targets: ["claude"],
      }),
    ).rejects.toThrow(/lockfile.*not valid JSON/i);

    expect(readFileSync(lockPath, "utf8")).toBe("{broken");
    expect(existsSync(join(installDir, "base.md"))).toBe(false);
  });
});

describe("transitive cascade removal", () => {
  const components: TestComponent[] = [
    { id: "base", content: "base" },
    { id: "middle", content: "middle", dependsOn: ["base"] },
    { id: "leaf", content: "leaf", dependsOn: ["middle"] },
  ];

  async function installChain(): Promise<{ installDir: string; manifestPath: string }> {
    const repoDir = join(tempDir, "repo");
    const installDir = join(tempDir, "install");
    await mkdir(join(repoDir, "rules"), { recursive: true });
    await mkdir(installDir, { recursive: true });
    const manifestPath = makeManifest(repoDir, components);
    await runInit({
      manifestPath,
      installRoot: installDir,
      yes: true,
      targets: ["claude"],
    });
    return { installDir, manifestPath };
  }

  it("blocks removal when any transitive dependent would be orphaned", async () => {
    const { installDir, manifestPath } = await installChain();
    await expect(runRemove({ installRoot: installDir, manifestPath, ids: ["base"] })).rejects.toThrow(/middle.*leaf/);
    expect(readLockfile(installDir)?.entries).toHaveLength(3);
  });

  it("removes the complete dependent closure with cascade", async () => {
    const { installDir, manifestPath } = await installChain();
    const result = await runRemove({
      installRoot: installDir,
      manifestPath,
      ids: ["base"],
      cascade: true,
      yes: true,
    });
    expect(result.entries.map((entry) => entry.id).sort()).toEqual(["base", "leaf", "middle"]);
    expect(readLockfile(installDir)?.entries).toHaveLength(0);
    for (const component of components) {
      expect(existsSync(join(installDir, `${component.id}.md`))).toBe(false);
    }
  });
});
