---
name: context-codex
description: Codex CLI-specific context tactics. AGENTS.md hierarchy, instruction-chain budget, config.toml.
last_reviewed: 2026-05-09
---

# Codex CLI — context tactics

Universal rules in
[../context-and-token-discipline.md](../context-and-token-discipline.md)
apply first. The points below are Codex-specific.

## AGENTS.md hierarchy

Codex composes AGENTS.md from three layers, in order:

1. **Global** — `~/.codex/AGENTS.md` (personal defaults).
2. **Project** — `<repo>/AGENTS.md` (this repo).
3. **Sub-tree** — `<repo>/<sub>/AGENTS.md` (per-package overrides).

Lower layers override higher ones. Keep this repo's `AGENTS.md` to the
shareable/objective rules; put personal preferences in `~/.codex/`.

## Instruction-chain budget

Codex sends the entire AGENTS.md chain on every turn. Keep the total
chain under **~3k tokens**. Push detail into linked files —
`instructions/*.md`, `stacks/*/README.md` — that Codex pulls only when
relevant.

If `AGENTS.md` starts repeating itself, split rules into the matching
`instructions/<topic>.md` and reference instead of inline.

## Configuration

Codex reads personal and trusted project configuration. Consult the
[official configuration guide](https://developers.openai.com/codex/config-basic)
for current approval policies and sandbox settings.

## Tool use

- `rg` (ripgrep) is Codex's grep. Use it before `cat`/`Read`.
- Codex respects `.gitignore` for searches. Add build artefacts to
  `.gitignore` if Codex starts surfacing them.
- For "agent-mode" runs, Codex iterates until the task is done. Cap
  with explicit acceptance criteria in the prompt.

## This repo

- Treat `cli/scripts/build-manifest.ts` as the source for
  `manifest.json`; rebuild the manifest after changing install
  composition.
- For Codex install issues, inspect `AGENTS.md`,
  `instructions/context/codex.md`, and the `codex` entries in
  `manifest.json` together.
- Run focused CLI tests from the repo root with
  `npm --prefix cli test -- --run <test-file>`.

## Memory

Codex doesn't have a persistent memory store like Claude. Cross-session
state lives in:

- `AGENTS.md` (durable).
- Git-tracked plan/notes files.
- `~/.codex/AGENTS.md` (personal, persistent).
