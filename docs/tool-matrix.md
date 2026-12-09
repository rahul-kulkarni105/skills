---
name: tool-matrix
description: Canonical table of which file each AI tool reads and how token discipline reaches it.
last_reviewed: 2026-12-08
---

# Tool matrix

Project instruction and skill locations documented by each vendor.
Discovery does not guarantee that instructions are followed, or that a
linked file is automatically included.

> **Verify before relying.** Tool docs change. Re-check each tool's
> current docs at review time and update this table.

## Entry files

| Tool | Native entry | Imports AGENTS.md? | Per-tool context file |
|---|---|---|---|
| Claude Code | [CLAUDE.md](../CLAUDE.md) | Referenced by this repo; [Claude imports](https://code.claude.com/docs/en/memory) are also supported | [instructions/context/claude.md](../instructions/context/claude.md) |
| OpenAI Codex CLI | [AGENTS.md](../AGENTS.md) | Native — root file | [instructions/context/codex.md](../instructions/context/codex.md) |
| Gemini CLI | [GEMINI.md](../GEMINI.md) | `@AGENTS.md` | [instructions/context/gemini.md](../instructions/context/gemini.md) |
| GitHub Copilot in VS Code | [.github/copilot-instructions.md](../.github/copilot-instructions.md) or [AGENTS.md](../AGENTS.md) | Both are supported project instructions | [instructions/context/copilot.md](../instructions/context/copilot.md) |
| Cursor | [.cursor/rules/000-index.mdc](../.cursor/rules/000-index.mdc) | Repo reference; current vendor docs not verified | [instructions/context/cursor.md](../instructions/context/cursor.md) |
| Windsurf | [AGENTS.md](../AGENTS.md) | Repo guidance; current vendor docs not verified | [instructions/context/windsurf.md](../instructions/context/windsurf.md) |
| Ollama | n/a (runtime) | n/a | [stacks/llm/README.md](../stacks/llm/README.md) |

## Discovery surfaces

| Tool | Documented project skill location |
|---|---|
| [Claude Code](https://code.claude.com/docs/en/skills) | `.claude/skills/<name>/SKILL.md` or an enabled plugin |
| [Copilot in VS Code](https://code.visualstudio.com/docs/agents/reference/agent-skills-reference) | `.github/skills/<name>/SKILL.md` for the Copilot harness |
| [Codex](https://developers.openai.com/codex/skills) | `.agents/skills/<name>/SKILL.md` |
| [Gemini CLI](https://geminicli.com/docs/cli/skills/) | `.gemini/skills/<name>/SKILL.md` or `.agents/skills/<name>/SKILL.md` |
| Cursor and Windsurf | Current vendor documentation not verified |

This repo's [skills/](../skills/) holds source skills; that directory
is not itself the documented project discovery path above. The CLI
installs selected skills for Claude and Cursor, while the plugin
provides a separate Claude distribution path. Native support for
other tools does not imply the CLI currently installs skills for them.

The [VS Code instruction reference](https://code.visualstudio.com/docs/agents/reference/custom-instructions-reference),
[Codex instruction guide](https://developers.openai.com/codex/guides/agents-md),
and [Gemini context guide](https://geminicli.com/docs/cli/gemini-md/)
describe loading rules. The selected VS Code harness matters.
These references were checked on 2026-12-08; no multi-extension
loading test was performed.

## Conflict precedence

Highest priority first:

1. Consumer project config (project-level `AGENTS.md`, `CLAUDE.md`,
   `.cursor/rules/`, etc.).
2. This repo (when imported via submodule or bootstrap).
3. User global config (`~/.claude/CLAUDE.md`,
   `~/.codex/AGENTS.md`, etc.).
4. Tool defaults.

The "project wins" rule is asserted in AGENTS.md and CLAUDE.md so
consumers can override without forking.

## See also

- [architecture.md](architecture.md) — why this layout.
- [sync-strategies.md](sync-strategies.md) — submodule vs bootstrap.
- [using-with-*.md](.) — per-tool walkthroughs.
