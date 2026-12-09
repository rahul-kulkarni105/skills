---
name: using-with-codex
description: Wiring this repo into OpenAI Codex CLI — AGENTS.md hierarchy, config, verification.
last_reviewed: 2026-12-08
---

# Using with OpenAI Codex CLI

Codex builds an instruction chain from global guidance and files from
the repository root to the current working directory. More specific
instructions come later. See the [Codex instruction guide](https://developers.openai.com/codex/guides/agents-md).

## Entry file

[../AGENTS.md](../AGENTS.md) is the repo entry point. Referenced
files are not a guarantee of automatic inclusion.

When installed through `ai-skills`, the Codex target also receives the
top-level files under `instructions/` that AGENTS.md references, plus
[../instructions/context/codex.md](../instructions/context/codex.md).

## Hierarchy

| Layer | Path | Use for |
|---|---|---|
| Global | `~/.codex/AGENTS.md` | Personal prefs across all projects |
| Repo | `<repo>/AGENTS.md` | This repo or the consumer project |
| Subtree | `<repo>/<subtree>/AGENTS.md` | Per-package overrides in monorepos |

Project wins over global. The subtree, if present, wins over the
repo root when they conflict. The documented search runs to the
session's current working directory.

Codex also supports project skills in `.agents/skills/`; see the
[skills guide](https://developers.openai.com/codex/skills). This CLI
does not currently install skills for the Codex target.

## Config

`~/.codex/config.toml` controls model selection, approval mode, and
shell preferences. Sample sections live in
[../instructions/context/codex.md](../instructions/context/codex.md).
For current approval policies and sandbox settings, consult the
[Codex configuration guide](https://developers.openai.com/codex/config-basic).
Check the effective settings before working in an unfamiliar repo.

## Per-tool tactics

[../instructions/context/codex.md](../instructions/context/codex.md)
covers the AGENTS.md hierarchy, the ~3k token chain budget, and
config highlights. Keep repo-specific Codex workflow notes there rather
than growing AGENTS.md.

## Verification

1. Run `codex` in the repo root.
2. Confirm `AGENTS.md` is loaded in the startup instruction chain.
3. Pitch a deliberately-flawed plan — confirm the adversarial
   default surfaces before agreement.
4. Ask a clarification-worthy question — confirm Codex uses its
   approval/inline-question UI rather than plain prose.

## See also

- [tool-matrix.md](tool-matrix.md)
- [../instructions/context/codex.md](../instructions/context/codex.md)
- [../AGENTS.md](../AGENTS.md)
