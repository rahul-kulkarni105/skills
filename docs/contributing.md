---
name: contributing
description: Workflow for adding, changing, or pruning files in this repo.
last_reviewed: 2026-12-08
---

# Contributing

This repo is small on purpose. The goal is to keep it that way.

## Before you add a file

Ask:

1. **Does this rule apply on every prompt?** → `instructions/`.
2. **Is it a task template the user will invoke?** → `prompts/`.
3. **Should Claude discover it by description match?** → `skills/`
   (only after Rule of 3).
4. **Is it stack-specific guidance with real content?** →
   `stacks/<domain>/<tech>.md` (only after Rule of 3 for the tech).
5. **Is it meta documentation about this repo?** → `docs/`.

If the answer is "I'm not sure" — wait. Friction will tell you
where it belongs.

## Frontmatter

Every content file gets:

```yaml
---
name: short-kebab-name
description: One specific sentence — this is what the AI matches on.
last_reviewed: YYYY-MM-DD
---
```

`SKILL.md` files follow the
[anthropics/skills](https://github.com/anthropics/skills) spec.

See [style-guide.md](style-guide.md) for voice, length, and
density rules.

## When you change AGENTS.md

[../AGENTS.md](../AGENTS.md) and
[../.github/copilot-instructions.md](../.github/copilot-instructions.md)
share core content. Copilot has no `@import` support, so the mirror
is manual.

**When you change AGENTS.md, mirror the change in
copilot-instructions.md in the same commit.** No exceptions until
we automate it.

A generator script is explicitly out of scope for v0. If the
mirror starts drifting, that's the signal to add automation.

## When you change instructions

If the rule applies on every prompt, AGENTS.md should reference the
file. Confirm:

- AGENTS.md links to it.
- The Copilot mirror reflects it (if universal).
- The relevant `instructions/context/<tool>.md` is consistent.

## When you change a skill

- Bump `last_reviewed:`.
- Keep the body under ~500 lines.
- Re-read the `description:` — is it still the right match string?

## When you delete

Deleting is good. The kill-switch checkpoint
([working-with-ai.md](working-with-ai.md)) exists so we delete
on a schedule. But you don't need to wait for it: if a file is
wrong, prune it now.

When you delete:

- Remove all references (search the repo for the filename).
- Update the parent README's index.
- If it was referenced from AGENTS.md, update AGENTS.md and the
  Copilot mirror.

## Commit and PR style

See [../instructions/commit-conventions.md](../instructions/commit-conventions.md)
and [../instructions/pr-conventions.md](../instructions/pr-conventions.md).

## Verifying after changes

Walk the directory tree, confirm every README renders cleanly, no
broken cross-links, and `tool-matrix.md` matches each tool's
current docs.

For CLI changes, install the checked-in pre-commit hook once:

```sh
cd cli
npm run hooks:install
```

The hook runs lint, typechecking, staged-file Prettier verification, and the
full test suite. Existing files that predate the Prettier baseline are skipped
until they are formatted once; new and already-formatted files cannot regress.
Run the same checks manually with `npm run precommit` from `cli/`.

## Continuous integration

For each push and pull request, CI runs the following from `cli/` on
Node 18, 20, 22, 24, and 26 (the package declares Node >=18):

```sh
npm ci
npm run lint
npm run typecheck
npx --no-install prettier --check \
  bin/ai-skills.js biome.json package-lock.json package.json \
  prettier.config.mjs scripts/check-staged-format.mjs \
  src/commands/doctor.ts src/manifest.ts src/sha.ts src/version.ts \
  test/correctness-fixes.test.ts test/precommit-format.test.ts tsconfig.json
npm test
npm run build
```

The explicit Prettier list covers selected already-formatted tracked CLI
files, regardless of staging or changed files. Other files (including new
files) are not covered by this CI baseline; expand the list when they are
formatted. The hook's `format:check` separately checks staged CLI files
against their existing baseline.

## Release Checklist

- Run the CLI typecheck and test suite.
- Run `npm pack --dry-run` from `cli/` before publishing.
- Verify [telemetry.md](telemetry.md) and the README privacy section match
  the event names and property allowlist in `cli/src/telemetry.ts`.
- Before trusting signed releases, protect release tags and review access to
  `.github/workflows/sign-release.yml`. These protections have not been verified.
- With separate approval to push a release tag, manually dispatch
  **Prepare signed manifest** on that tag in GitHub Actions. It signs the
  committed manifest using GitHub's short-lived identity and produces a
  `manifest.sigstore.json` Actions artifact; it does not create a release.
- With separate approval to publish, attach that exact bundle as
  `manifest.sigstore.json` to the corresponding GitHub release. Test a
  verified install using the [signed-release smoke test](../cli/README.md#signed-release-smoke-test)
  before considering the release verified. npm publication is a separate action.

## See also

- [architecture.md](architecture.md)
- [style-guide.md](style-guide.md)
- [working-with-ai.md](working-with-ai.md)
