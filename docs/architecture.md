---
name: architecture
description: Why this layout exists and how files compose at runtime across tools.
last_reviewed: 2026-12-08
---

# Architecture

This repo is a reusable knowledge base for AI assistants plus a small
TypeScript installer. The model-facing content lives in markdown files;
the CLI in [../cli/](../cli/) installs selected rules, instructions,
skills, and settings into consumer projects from [../manifest.json](../manifest.json).

## The single source of truth

[AGENTS.md](../AGENTS.md) is this repo's shared instruction entry
point. Native discovery varies by tool and configuration; see
[tool-matrix.md](tool-matrix.md).

Everything that should apply to **all tools** is composed into
AGENTS.md by reference:

- [instructions/interaction-style.md](../instructions/interaction-style.md)
- [instructions/adversarial-default.md](../instructions/adversarial-default.md)
- [instructions/tone-and-style.md](../instructions/tone-and-style.md)
- [instructions/commit-conventions.md](../instructions/commit-conventions.md)
- [instructions/pr-conventions.md](../instructions/pr-conventions.md)
- [instructions/secrets-and-safety.md](../instructions/secrets-and-safety.md)
- [instructions/code-quality-bar.md](../instructions/code-quality-bar.md)
- [instructions/context-and-token-discipline.md](../instructions/context-and-token-discipline.md)

## Tool-native shims

Tools that don't read AGENTS.md natively get a thin shim file at the
path they expect. Some files import AGENTS.md; others reference it or mirror selected
rules. A reference alone does not guarantee inclusion.

| Tool | Native path | Strategy |
|---|---|---|
| Claude Code | [CLAUDE.md](../CLAUDE.md) | References AGENTS.md + lists `skills/` |
| Gemini CLI | [GEMINI.md](../GEMINI.md) | `@AGENTS.md` import + per-tool context |
| Cursor | [.cursor/rules/000-index.mdc](../.cursor/rules/000-index.mdc) | `alwaysApply: true`, references AGENTS.md |
| Copilot | [.github/copilot-instructions.md](../.github/copilot-instructions.md) | Mirrors AGENTS.md core verbatim (no import) |
| Codex | [AGENTS.md](../AGENTS.md) | Native — no shim needed |
| Windsurf | [AGENTS.md](../AGENTS.md) | Native — no shim needed |

The full mapping (including per-tool context files) lives in
[tool-matrix.md](tool-matrix.md).

## Per-tool tactics

Universal token & context discipline lives in
[instructions/context-and-token-discipline.md](../instructions/context-and-token-discipline.md).
Tactics that genuinely differ between tools live in their own files
under [instructions/context/](../instructions/context/), one per tool:
`claude.md`, `codex.md`, `gemini.md`, `copilot.md`, `cursor.md`,
`windsurf.md`. Some entry files reference a context file; whether the
referenced content loads depends on the tool and configuration.

## Composition order at runtime

When an agent boots inside a project that has imported this repo:

1. The tool discovers supported native instruction files.
2. Explicit imports may include other files; plain references may
   require an agent to read them.
3. Supported skill locations expose skill metadata; bodies load on
   activation. See [tool-matrix.md](tool-matrix.md) for locations.
4. Project-level config in the **consumer** repo takes precedence
   under this repo's policy. (See *Project wins*, below.)

## Canonical-file rule

Same content lives in **exactly one** canonical file. Other files
reference it. The one accepted exception is the manual mirror between
[AGENTS.md](../AGENTS.md) and
[.github/copilot-instructions.md](../.github/copilot-instructions.md)
— we duplicate the core rules for compatibility and document the sync requirement in
[contributing.md](contributing.md).

## Project wins

Consumer-project config always wins. AGENTS.md, CLAUDE.md, and the
Copilot mirror state this explicitly so that a project that imports
this repo can override any rule without forking.

## Three buckets, one rule each

| Bucket | When it applies | How it loads |
|---|---|---|
| `instructions/` | **Always.** Unconditional rules. | Composed into AGENTS.md / CLAUDE.md. |
| `prompts/` | **On user trigger.** Task templates. | Copy-pasted into the chat. |
| `skills/` | **On match.** Source skills can be installed into a tool's supported location. | Discovered and activated according to the host. |

Decision rule: see
[style-guide.md](style-guide.md#instructions-vs-prompts-vs-skills).

## Decay model

Every content file carries `last_reviewed: YYYY-MM-DD` frontmatter.
Files older than 6 months render with a "may be stale" banner — a
documented convention the AI surfaces when it reads a file; CI does not
automate this check.

## Continuous integration

The [CLI workflow](../.github/workflows/ci.yml) runs on pushes and pull
requests. It installs the lockfile and checks lint, types, a fixed
Prettier baseline, tests, and build on Node 18, 20, 22, 24, and 26.
It has read-only repository permissions and does not publish. See
[contributing.md](contributing.md#continuous-integration) for local
commands and formatting coverage.

## What is deliberately NOT here

- No symlinks (every file is a real file at its tool-native path).
- No initial stack-file content beyond domain READMEs.

If/when those become necessary, they go in their own follow-up.
