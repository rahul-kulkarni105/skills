import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { check, resolveConfig } from "prettier";

const repoRoot = execFileSync("git", ["rev-parse", "--show-toplevel"], {
  encoding: "utf8",
}).trim();
const stagedOutput = execFileSync("git", ["diff", "--cached", "--name-only", "--diff-filter=ACMR", "-z"], {
  encoding: "buffer",
}).toString("utf8");
const supportedExtension = /\.(?:[cm]?[jt]s|json|md|ya?ml)$/u;
const stagedFiles = stagedOutput.split("\0").filter((path) => path.startsWith("cli/") && supportedExtension.test(path));

if (stagedFiles.length === 0) {
  process.stdout.write("No staged CLI files to check with Prettier.\n");
  process.exit(0);
}

const unformatted = [];
const legacy = [];
for (const path of stagedFiles) {
  const absolutePath = resolve(repoRoot, path);
  const config = (await resolveConfig(absolutePath)) ?? {};
  const prettierOptions = { ...config, filepath: absolutePath };

  let baseline;
  try {
    baseline = execFileSync("git", ["show", `HEAD:${path}`], { encoding: "utf8" });
  } catch {
    baseline = null;
  }
  if (baseline !== null && !(await check(baseline, prettierOptions))) {
    legacy.push(path);
    continue;
  }

  const stagedSource = execFileSync("git", ["show", `:${path}`], { encoding: "utf8" });
  if (!(await check(stagedSource, prettierOptions))) {
    unformatted.push(path);
  }
}

if (legacy.length > 0) {
  process.stdout.write(`Skipped ${legacy.length} legacy file(s) without a formatted baseline.\n`);
}

if (unformatted.length > 0) {
  process.stderr.write(`Prettier found unformatted staged files:\n${unformatted.join("\n")}\n`);
  process.stderr.write("Format the files above with Prettier, then stage the results.\n");
  process.exit(1);
}

process.stdout.write(`Prettier verified ${stagedFiles.length} staged file(s).\n`);
