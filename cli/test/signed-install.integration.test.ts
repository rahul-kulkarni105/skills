/**
 * Installer seam tests: GitHub is stubbed and cosign is a temporary test double.
 * The double checks fixture bytes and identity constraints, NOT Sigstore
 * signatures, certificates, transparency logs, or real GitHub OIDC identity.
 */
import { createHash } from "node:crypto";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import * as tar from "tar";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { runAdd } from "../src/commands/add.js";
import { runInit } from "../src/commands/init.js";
import { runList } from "../src/commands/list.js";
import { runVerify } from "../src/commands/verify.js";
import { DEFAULT_REGISTRY } from "../src/fetch.js";
import { readLockfile } from "../src/lockfile.js";

const TAG = "v1.2.3";
const COMMIT = "a".repeat(40);
const TAG_OBJECT = "b".repeat(40);
const ISSUER = "https://token.actions.githubusercontent.com";
const CONTENT = "# fixture component\n";
const digest = (data: string | Buffer) => createHash("sha256").update(data).digest("hex");
const identity = (registry: string, ref: string) =>
  `https://github.com/${registry}/.github/workflows/sign-release.yml@refs/tags/${ref}`;

let root: string;
let project: string;
let manifest: Buffer;
let archive: Buffer;
let capture: string;

beforeEach(async () => {
  root = mkdtempSync(join(tmpdir(), "signed-install-test-"));
  project = join(root, "project");
  capture = join(root, "cosign-capture.json");
  const bin = join(root, "bin");
  const fixture = join(root, "fixture");
  mkdirSync(project);
  mkdirSync(bin);
  mkdirSync(join(fixture, "repo"), { recursive: true });
  writeFileSync(join(project, "existing.txt"), "preserve me\n");
  writeFileSync(join(fixture, "repo", "source.md"), CONTENT);
  const tarPath = join(root, "archive.tar.gz");
  await tar.c({ cwd: fixture, gzip: true, file: tarPath }, ["repo"]);
  archive = readFileSync(tarPath);
  // Non-canonical whitespace ensures comparison is byte-for-byte, not JSON equivalence.
  manifest = Buffer.from(
    JSON.stringify(
      {
        manifestVersion: 1,
        release: { tag: TAG, commit: COMMIT, builtAt: "2026-01-01T00:00:00Z" },
        targets: [{ id: "claude", label: "Claude", installRoot: ".", projectScoped: true }],
        shimTemplates: [],
        bundles: [],
        components: [
          {
            id: "rule.fixture",
            type: "rule",
            source: "source.md",
            sha256: digest(CONTENT),
            installs: { claude: { dest: "INSTALLED.md" } },
          },
        ],
      },
      null,
      2,
    ) + "\n\n",
  );

  // No key or signature: this executable simulates accept/reject decisions only.
  const fake = join(bin, "cosign");
  writeFileSync(
    fake,
    `#!${process.execPath}
const fs = require("node:fs");
const crypto = require("node:crypto");
const args = process.argv.slice(2);
if (args[0] === "version") process.exit(0);
try {
  const bundleIndex = args.indexOf("--bundle");
  const bundle = JSON.parse(fs.readFileSync(args[bundleIndex + 1], "utf8"));
  const bytes = fs.readFileSync(args[args.length - 1]);
  fs.writeFileSync(process.env.TEST_COSIGN_CAPTURE, JSON.stringify({
    args, manifest: bytes.toString("base64"),
    bundle: fs.readFileSync(args[bundleIndex + 1], "base64")
  }));
  const hash = crypto.createHash("sha256").update(bytes).digest("hex");
  if (args[0] !== "verify-blob" ||
      args[args.indexOf("--certificate-oidc-issuer") + 1] !== bundle.issuer ||
      args[args.indexOf("--certificate-identity") + 1] !== bundle.identity ||
      hash !== bundle.manifestDigest) throw new Error("fixture verification rejected");
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
`,
  );
  chmodSync(fake, 0o755);
  vi.stubEnv("PATH", bin);
  vi.stubEnv("HOME", join(root, "home"));
  vi.stubEnv("XDG_CONFIG_HOME", join(root, "config"));
  vi.stubEnv("AI_SKILLS_CONFIG_DIR", join(root, "config"));
  vi.stubEnv("DO_NOT_TRACK", "1");
  vi.stubEnv("TEST_COSIGN_CAPTURE", capture);
});

afterEach(async () => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  await rm(root, { recursive: true, force: true });
});

type FixtureOptions = {
  registry?: string;
  ref?: string;
  annotated?: boolean;
  resolvedCommit?: string;
  downloadedManifest?: Buffer;
  downloadedArchive?: Buffer;
  bundleIdentity?: string;
  bundleDigest?: string;
};

function github(options: FixtureOptions = {}) {
  const registry = options.registry ?? DEFAULT_REGISTRY;
  const ref = options.ref ?? TAG;
  const commit = options.resolvedCommit ?? COMMIT;
  const bundle = Buffer.from(
    JSON.stringify({
      issuer: ISSUER,
      identity: options.bundleIdentity ?? identity(registry, ref),
      manifestDigest: options.bundleDigest ?? digest(manifest),
    }),
  );
  const urls: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string | URL | Request) => {
      const url = String(input);
      urls.push(url);
      if (url === `https://api.github.com/repos/${registry}/git/ref/tags/${ref}`) {
        return Response.json({
          object: options.annotated ? { type: "tag", sha: TAG_OBJECT } : { type: "commit", sha: commit },
        });
      }
      if (options.annotated && url === `https://api.github.com/repos/${registry}/git/tags/${TAG_OBJECT}`) {
        return Response.json({ object: { type: "commit", sha: commit } });
      }
      if (url === `https://raw.githubusercontent.com/${registry}/${commit}/manifest.json`) {
        return new Response(new Uint8Array(options.downloadedManifest ?? manifest));
      }
      if (url === `https://github.com/${registry}/releases/download/${ref}/manifest.sigstore.json`) {
        return new Response(new Uint8Array(bundle));
      }
      if (url === `https://github.com/${registry}/archive/${commit}.tar.gz`) {
        return new Response(new Uint8Array(options.downloadedArchive ?? archive));
      }
      return new Response("unexpected URL", { status: 404 });
    }),
  );
  return { urls, bundle };
}

function init(ref = TAG, registry = DEFAULT_REGISTRY) {
  return runInit({
    ref,
    registry,
    registryTrust: registry !== DEFAULT_REGISTRY,
    installRoot: project,
    yes: true,
    targets: ["claude"],
    telemetryConfigPath: join(root, "telemetry.json"),
    telemetryEnv: { DO_NOT_TRACK: "1" },
  });
}

function expectProjectUntouched() {
  expect(readdirSync(project)).toEqual(["existing.txt"]);
  expect(readFileSync(join(project, "existing.txt"), "utf8")).toBe("preserve me\n");
}

describe("remote signed install (simulated cosign, not cryptographic verification)", () => {
  it("adds a component from an explicitly trusted custom registry", async () => {
    const registry = "example/custom";
    github({ registry });
    await runAdd({
      ids: ["rule.fixture"],
      ref: TAG,
      registry,
      registryTrust: true,
      installRoot: project,
      yes: true,
      targets: ["claude"],
    });
    expect(readFileSync(join(project, "INSTALLED.md"), "utf8")).toBe(CONTENT);
    expect((await runVerify({ installRoot: project })).exitCode).toBe(0);
  });

  it("lists available components from an explicitly trusted custom registry", async () => {
    const registry = "example/custom";
    github({ registry });
    const result = await runList({
      ref: TAG,
      registry,
      registryTrust: true,
      installRoot: project,
    });
    expect(result.available.map((component) => component.id)).toEqual(["rule.fixture"]);
    expectProjectUntouched();
  });

  it.each(["add", "list"] as const)("rejects a custom registry without explicit trust for %s", async (command) => {
    const { urls } = github({ registry: "example/custom" });
    const options = { ref: TAG, registry: "example/custom", installRoot: project };
    const operation = command === "add" ? runAdd({ ...options, ids: ["rule.fixture"] }) : runList(options);
    await expect(operation).rejects.toThrow(/Pass --registry-trust/);
    expect(urls).toEqual([]);
    expectProjectUntouched();
  });

  it.each(["add", "list"] as const)(
    "rejects a custom registry bundle with the wrong identity for %s",
    async (command) => {
      const registry = "example/custom";
      github({ registry, bundleIdentity: identity(DEFAULT_REGISTRY, TAG) });
      const options = { ref: TAG, registry, registryTrust: true, installRoot: project };
      const operation = command === "add" ? runAdd({ ...options, ids: ["rule.fixture"] }) : runList(options);
      await expect(operation).rejects.toThrow(/cosign verification failed/);
      expectProjectUntouched();
    },
  );

  it.each([
    { name: "lightweight tag, default registry", annotated: false, registry: DEFAULT_REGISTRY },
    { name: "annotated tag, explicitly trusted registry", annotated: true, registry: "example/custom" },
  ])("installs and verifies using one peeled commit: $name", async ({ annotated, registry }) => {
    const { urls, bundle } = github({ annotated, registry });
    await init(TAG, registry);
    expect(readFileSync(join(project, "INSTALLED.md"), "utf8")).toBe(CONTENT);
    expect(readLockfile(project)?.entries).toHaveLength(1);
    const result = await runVerify({ installRoot: project });
    expect(result.exitCode).toBe(0);
    expect(result.files.map((file) => file.status)).toEqual(["ok"]);

    const observed = JSON.parse(readFileSync(capture, "utf8")) as {
      args: string[];
      manifest: string;
      bundle: string;
    };
    expect(Buffer.from(observed.manifest, "base64")).toEqual(manifest);
    expect(Buffer.from(observed.bundle, "base64")).toEqual(bundle);
    expect(observed.args).toEqual([
      "verify-blob",
      "--certificate-oidc-issuer",
      ISSUER,
      "--certificate-identity",
      identity(registry, TAG),
      "--bundle",
      expect.stringMatching(/manifest\.sigstore\.json$/),
      expect.stringMatching(/manifest\.json$/),
    ]);
    expect(urls).toEqual([
      `https://api.github.com/repos/${registry}/git/ref/tags/${TAG}`,
      ...(annotated ? [`https://api.github.com/repos/${registry}/git/tags/${TAG_OBJECT}`] : []),
      `https://raw.githubusercontent.com/${registry}/${COMMIT}/manifest.json`,
      `https://github.com/${registry}/releases/download/${TAG}/manifest.sigstore.json`,
      `https://github.com/${registry}/archive/${COMMIT}.tar.gz`,
    ]);
  });

  it("records the requested remote ref rather than the manifest's dev tag", async () => {
    const data = JSON.parse(manifest.toString("utf8"));
    data.release.tag = "dev";
    manifest = Buffer.from(JSON.stringify(data));
    github();
    await init();
    expect(readLockfile(project)?.ref).toBe(TAG);
  });

  it("uses the SHA-named release and its exact identity when the tag matches", async () => {
    const { urls } = github({ ref: COMMIT });
    await init(COMMIT);
    const observed = JSON.parse(readFileSync(capture, "utf8")) as { args: string[] };
    expect(observed.args).toContain(identity(DEFAULT_REGISTRY, COMMIT));
    expect(urls).toEqual([
      `https://api.github.com/repos/${DEFAULT_REGISTRY}/git/ref/tags/${COMMIT}`,
      `https://raw.githubusercontent.com/${DEFAULT_REGISTRY}/${COMMIT}/manifest.json`,
      `https://github.com/${DEFAULT_REGISTRY}/releases/download/${COMMIT}/manifest.sigstore.json`,
      `https://github.com/${DEFAULT_REGISTRY}/archive/${COMMIT}.tar.gz`,
    ]);
    expect((await runVerify({ installRoot: project })).exitCode).toBe(0);
  });

  it.each(["modified manifest", "modified bundle", "wrong identity"])(
    "rejects %s before downloading the archive or writing project files",
    async (scenario) => {
      const { urls } = github({
        ...(scenario === "modified manifest"
          ? { downloadedManifest: Buffer.concat([manifest, Buffer.from(" ")]) }
          : {}),
        ...(scenario === "modified bundle" ? { bundleDigest: "0".repeat(64) } : {}),
        ...(scenario === "wrong identity" ? { bundleIdentity: identity(DEFAULT_REGISTRY, "v9.9.9") } : {}),
      });
      await expect(init()).rejects.toThrow(/cosign verification failed.*fixture verification rejected/s);
      expectProjectUntouched();
      expect(urls.some((url) => url.includes("/archive/"))).toBe(false);
    },
  );

  it("rejects a SHA-named tag resolving to a different commit before any download", async () => {
    const requested = "c".repeat(40);
    const { urls } = github({ ref: requested });
    await expect(init(requested)).rejects.toThrow(/does not point to the requested commit/);
    expect(urls).toEqual([`https://api.github.com/repos/${DEFAULT_REGISTRY}/git/ref/tags/${requested}`]);
    expectProjectUntouched();
  });

  it("fails closed when cosign is missing", async () => {
    const emptyBin = join(root, "empty-bin");
    mkdirSync(emptyBin);
    vi.stubEnv("PATH", emptyBin);
    const { urls } = github();
    await expect(init()).rejects.toThrow(/cosign is required/);
    expectProjectUntouched();
    expect(urls.some((url) => url.includes("/archive/"))).toBe(false);
  });

  it("rejects an altered archive component after simulated signature verification", async () => {
    const alteredDir = join(root, "altered");
    mkdirSync(join(alteredDir, "repo"), { recursive: true });
    writeFileSync(join(alteredDir, "repo", "source.md"), "altered\n");
    const tarPath = join(root, "altered.tar.gz");
    await tar.c({ cwd: alteredDir, gzip: true, file: tarPath }, ["repo"]);
    github({ downloadedArchive: readFileSync(tarPath) });
    await expect(init()).rejects.toThrow(/Integrity check failed.*rule\.fixture/);
    expectProjectUntouched();
  });
});
