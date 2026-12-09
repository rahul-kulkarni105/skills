# ai-skills CLI

Selective installer for AI coding-assistant skills, rules, prompts, and
instructions.

Requires Node.js 18 or newer.

## Installation trust

**npm package `0.1.2` warns and continues when cosign is missing or
signature verification fails.** Do not rely on that version for
verified remote installs. The behavior described below applies to the
`0.1.4` source and to npm package `0.1.4` once published.

In version `0.1.4`, remote `--ref` operations resolve a release tag
to a commit, then use [cosign](https://docs.sigstore.dev/cosign/system_config/installation/)
to verify the exact downloaded `manifest.json` against that release's
`manifest.sigstore.json` bundle. The expected GitHub Actions workflow,
tag and OIDC issuer must match; downloaded components must also match
the manifest hashes. For a commit SHA, a release tag with that exact
SHA as its name must resolve to that commit. Custom registries must
use the same workflow path and require explicit `--registry-trust`.

The signing identity alone does not protect a repository from someone
who can change its release workflow or move its release tags. Protect
both before relying on signed releases.

GitHub release `v0.1.2` has no assets, so its remote signature check
cannot succeed. Do not describe a verified remote install from that
release as available or treat skipped signature verification as an
equivalent. A local `--manifest` source does not perform remote
signature verification; use it only when you trust the local checkout.

## Install

After npm version `0.1.4` is published, use a pinned tag or full commit
SHA for a remote source. A verified remote install requires the matching
signed release artifact described above:

```sh
npx --yes @rahulkulkarniskills/ai-skills@0.1.4 init --ref <tag-or-commit> --install-root <project>
```

For local development against a trusted source checkout:

```sh
npm --prefix cli install
npm --prefix cli run build
node cli/bin/ai-skills.js init --manifest ./manifest.json
```

`init` prompts for targets and how to handle existing files. Use
`--target <id>` to select targets (repeat it for multiple targets), or
`--user` to install user-scoped targets and skip project-scoped targets.
Existing files can be adopted, overwritten, or skipped; `--yes` is
non-interactive and overwrites existing files while accepting defaults.
Use it only when that behavior is intended. A non-default `--registry`
also requires `--registry-trust`.

## Lifecycle commands

Run commands from the project you intend to manage. The install root
defaults to the current directory; use `--install-root <path>` to
choose another directory.

| Command                                                                | Behavior and safety                                                                                                                                                                                                                                                                                                                                   |
| ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ai-skills doctor [--install-root <path>]`                             | Checks Node.js version, write permission, GitHub reachability, cosign availability, and lockfile compatibility. Network and missing-cosign checks warn; hard failures return non-zero.                                                                                                                                                                |
| `ai-skills list [--manifest <path> \| --ref <tag-or-commit>] [--json]` | Shows tracked components. A manifest or ref also shows available/outdated components; `--json` emits JSON. Remote refs use the signature checks above.                                                                                                                                                                                                |
| `ai-skills add <id...> --manifest <path>`                              | Adds component IDs, globs, or bundle IDs. Remote source uses `--ref <tag-or-commit>` instead. Already-installed items are skipped unless `--force`; existing destination files use the same adopt/overwrite/skip behavior as `init`. `--target <id>` is repeatable and `--user` skips project-scoped targets.                                         |
| `ai-skills remove <id...> [--manifest <path>]`                         | Removes exact component IDs. Unmodified copied files are deleted; modified files prompt before deletion; settings-merge files remain on disk and only lose tracking. Pass a manifest to detect dependents; `--cascade` removes dependents too. `--yes` deletes modified files without prompting; `--force` does that and may leave dependents broken. |
| `ai-skills eject`                                                      | Stops tracking all installed entries and deletes the lockfile. Copy and settings-merge files remain untouched; inline-shim files have the CLI header stripped.                                                                                                                                                                                        |
| `ai-skills verify`                                                     | Compares installed files with the lockfile. Returns 0 when clean, 1 for missing/modified files, and 2 when the lockfile is missing or corrupt. Settings-merge verification checks upstream-contributed values, not user-only changes.                                                                                                                 |

The examples above use `--manifest` only for local development. For
remote `add` and `list`, use `--ref <tag-or-commit>`; the verified
signature requirements still apply. Avoid `--yes` on installs unless
overwriting existing files is intended.

## Signed-release smoke test

Run this only when you have a tag whose release publishes a matching
`manifest.sigstore.json`, and `cosign` is installed and available on `PATH`.
Replace `vX.Y.Z` with that signed tag. The empty temporary directory is
the install root; `--yes` is safe here because it starts empty.

```sh
npm --prefix cli install
npm --prefix cli run build

SIGNED_TAG=vX.Y.Z
CLI="$PWD/cli/bin/ai-skills.js"
tmpdir="$(mktemp -d)"
printf 'Test project: %s\n' "$tmpdir"
(
  cd "$tmpdir"
  DO_NOT_TRACK=1 AI_SKILLS_CONFIG_DIR="$tmpdir/config" node "$CLI" init --ref "$SIGNED_TAG" --target claude --yes &&
  DO_NOT_TRACK=1 AI_SKILLS_CONFIG_DIR="$tmpdir/config" node "$CLI" verify
)
```

The init must report successful cosign verification; `verify` must exit 0. Both commands operate on the temporary project, and `DO_NOT_TRACK=1`
disables telemetry. GitHub release `v0.1.2` has no assets, so this test
cannot pass against that release: it has no signing bundle asset. A
source-checkout smoke test passed against the `v0.1.3` GitHub prerelease
with cosign 3.1.6; this does not verify a future `v0.1.4` release.
After inspecting the printed test directory, remove it when finished.

## Telemetry

Anonymous telemetry is opt-in. Interactive `init` asks once; `--yes`, CI, and
non-TTY runs stay disabled unless `AI_SKILLS_TELEMETRY=1` is set. Telemetry is
sent only when a PostHog project key is configured.

```sh
ai-skills telemetry status
ai-skills telemetry enable
ai-skills telemetry disable
```

`DO_NOT_TRACK=1` and `AI_SKILLS_TELEMETRY=0` are respected. Telemetry never
sends secrets, absolute paths, file contents, registry URLs, Git remotes, raw
command arguments, user names, host names, raw error messages, or stack traces.

## Checks

From `cli/`, run `npm test` for the CLI test suite, or from the repo
root run `npm --prefix cli test`. Other available checks are
`npm --prefix cli run build`, `npm --prefix cli run lint`, and
`npm --prefix cli run typecheck`.

Full source and documentation:
https://github.com/rahul-kulkarni105/skills
