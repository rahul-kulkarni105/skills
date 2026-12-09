---
name: using-with-copilot
description: Wiring this repo into GitHub Copilot — instructions file, VS Code settings, verification.
last_reviewed: 2026-12-08
---

# Using with GitHub Copilot

The Copilot harness in VS Code supports both
`.github/copilot-instructions.md` and `AGENTS.md` as project
instructions. This repo mirrors core rules in the former; a Markdown
reference alone does not guarantee that the linked file is included.
See the [VS Code instruction reference](https://code.visualstudio.com/docs/agents/reference/custom-instructions-reference).

## Entry file

[../.github/copilot-instructions.md](../.github/copilot-instructions.md)
mirrors AGENTS.md's core including the token & context discipline.
The mirror is manual — when you change AGENTS.md, mirror the change
here. Documented in [contributing.md](contributing.md).

Keep instructions concise, and verify inclusion in a new chat.

The Copilot harness also discovers project skills in `.github/skills/`
([VS Code skill reference](https://code.visualstudio.com/docs/agents/reference/agent-skills-reference)).
This repo's CLI does not currently install skills for the Copilot target.

## VS Code settings

[../.vscode/settings.json](../.vscode/settings.json) configures:

- `github.copilot.chat.codeGeneration.useInstructionFiles: true` —
  makes Copilot pick up the instructions file.
- `github.copilot.chat.codeGeneration.instructions[]` — additional
  inline instructions (kept short).
- `github.copilot.chat.commitMessageGeneration.instructions[]` —
  references [../instructions/commit-conventions.md](../instructions/commit-conventions.md).
- `github.copilot.chat.pullRequestDescriptionGeneration.instructions[]`
  — references [../instructions/pr-conventions.md](../instructions/pr-conventions.md).
- Search and watcher exclusions for generated files. These are editor
  exclusions, not a guarantee that files are excluded from AI context.

Inline-completion (ghost text) does **not** read the instructions
file. The file applies to Chat and agent mode.

## Per-tool tactics

[../instructions/context/copilot.md](../instructions/context/copilot.md)
covers the size cap, the settings keys, content exclusions, agent
mode behavior, and the References panel.

## Verification

1. Open the repo in VS Code with Copilot installed.
2. Open Copilot Chat, ask any project question.
3. Expand the **References** panel in the response — confirm
   `.github/copilot-instructions.md` is listed.
4. Ask Copilot to draft a commit message — confirm it follows
   Conventional Commits per
   [../instructions/commit-conventions.md](../instructions/commit-conventions.md).
5. In **Chat: Open Customizations**, inspect the selected harness's
   instructions and skills. Discovery alone does not guarantee compliance.

## See also

- [tool-matrix.md](tool-matrix.md)
- [../instructions/context/copilot.md](../instructions/context/copilot.md)
- [../.github/copilot-instructions.md](../.github/copilot-instructions.md)
