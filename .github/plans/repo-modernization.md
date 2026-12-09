# Repo Modernization Plan
Goal: Refresh project and tool guidance, add CI, and make installer usage and release verification clear and testable.
Status: 3/4 sessions done | Updated: 2026-12-09

## Context
- CLI: Node/TypeScript/Vitest; scripts and dependencies are in `cli/package.json`; root `manifest.json` tracks installed content hashes.
- `.github/SECURITY.md` and `docs/working-with-ai.md` incorrectly describe a documentation-only repository; `docs/architecture.md` says there is no CI.
- `docs/tool-matrix.md` and tool guides are dated 2026-05; verify external claims against current primary vendor documentation and distinguish documentation from actual VS Code tests.
- The previous `cli/src/fetch.ts` verifier used a `manifest.sig` asset; the prepared implementation uses a Sigstore bundle. Release `v0.1.2` has no assets. Cosign 3.1.6 is installed.
- npm's latest published version is `0.1.2`; its actual package warns and continues when cosign is missing or verification fails, unlike current source.
- The owner approved GitHub Actions keyless signing and tests through `init`, `verify`, `add` and `list`; publication and push still require separate approval. No company configuration changes or bypassing signature checks. Do not claim a real signed release passed without evidence.
- Owner request traceability: stale security/project docs → S1; CI → S2; current tool guidance → S3; signed-install documentation and test → S1/S4; lifecycle CLI guidance → S1.
- Completion protocol: set each completed session to `Status: DONE <ISO-8601 timestamp>`, update the header count and priority index, and record at most five handoff bullets.

## Sessions
<a id="s1"></a>
### S1: Refresh project and CLI documentation
Status: DONE 2026-12-08T22:22:15-06:00
Depends: none
Touches: `.github/SECURITY.md`, `docs/working-with-ai.md`, `README.md`, `cli/README.md`
Goal: Correct the repo description and document actual CLI lifecycle commands and safety behavior.
Changes:
- Describe executable code, dependencies and security scope; retain the reporting process.
- Document prerequisites and commands from `cli/src/index.ts`, including `doctor`, `list`, `add`, `remove`, `eject`, and `verify`, with accurate source and overwrite requirements.
- Clearly disclose current signed-release availability; do not recommend unverified installs as equivalent.
Steps:
1. Confirm command flags and behavior in `cli/src/index.ts` and command implementations.
2. Update the named documentation and directly affected references.
Verify:
- `cd cli && npm test` → passing tests.
- Command examples agree with `node cli/bin/ai-skills.js <command> --help` after build; links resolve.
Handoff:
- Updated the project, security and CLI docs; documented remote-signing prerequisites and an unrun smoke test.
- Corrected the published-version warning after inspecting the npm `0.1.2` artifact: it does not fail closed.
- CLI build and help succeeded; telemetry-docs tests and local link checks passed.

<a id="s2"></a>
### S2: Add continuous integration
Status: DONE 2026-12-08T22:22:15-06:00
Depends: none
Touches: `.github/workflows/`, `docs/architecture.md`, `docs/contributing.md`
Goal: Run meaningful CLI checks for pull requests and pushes without publishing.
Changes:
- Add a GitHub Actions workflow for supported Node versions using the checked-in lockfile, tests, lint, typecheck and build; use read-only permissions, no publishing credentials, and full-commit-pinned third-party actions.
- Cover formatting meaningfully: `format:check` checks only staged files and is not a full-tree CI check; select a baseline-compatible check and document its scope.
- Update outdated CI and contributor guidance.
Steps:
1. Check Node compatibility and existing formatting baseline; select workflow and formatting strategy.
2. Add workflow and documentation, without configuring publishing or repository settings.
Verify:
- Run the workflow's local `npm` checks from `cli/`; verify workflow syntax.
- CI format check must not silently pass solely because nothing is staged.
Handoff:
- Added read-only Node 18/20/22/24/26 CI with pinned actions and a 13-file Prettier baseline; actual GitHub matrix is untested.
- Worker reports lint, types, 179 tests, build and formatting PASS on Node 26; npm reported 13 dependency vulnerabilities.

<a id="s3"></a>
### S3: Verify tool loading guidance
Status: DONE 2026-12-08T22:24:18-06:00
Depends: S2
Touches: `docs/tool-matrix.md`, `docs/architecture.md`, `docs/using-with-copilot.md`, `docs/using-with-claude-code.md`, `docs/using-with-codex.md`, `docs/using-with-gemini-cli.md`, `docs/using-with-cursor.md`, `CLAUDE.md`, `GEMINI.md`, `instructions/context/codex.md`, `instructions/context/gemini.md`, `instructions/context-and-token-discipline.md`, `manifest.json`
Goal: Correct tool support and document sources and any unverified loading claims.
Changes:
- Compare skills and project instruction loading with current official primary docs; correct stale Claude-only statements and cite sources.
- Correct directly conflicting architecture or tool-guide statements; distinguish documented support from tested VS Code behavior.
- Correct stale Claude skill discovery, Codex approvals and Gemini memory commands in agent entries and linked instructions; update their manifest hashes.
Steps:
1. Gather and verify primary vendor references for relevant tools.
2. Update only supported claims, noting uncertainty and last-reviewed dates.
Verify:
- Vendor links and documented discovery paths are checked against cited official pages.
- Check modified local Markdown links and report any VS Code loading scenarios not actually exercised.
- Verify changed manifest component hashes using the CLI's canonical hashing and run `npm --prefix cli test`.
Handoff:
- Updated the tool matrix, affected guides and agent entries using official VS Code, Claude, Codex and Gemini documentation; Cursor and Windsurf remain unverified.
- Removed invalid Codex approval settings and corrected stale claims that the repo has no CI.
- Gemini's official command reference and context guide disagree on `/memory refresh` versus `/memory reload`; the docs direct users to their installed version's help.
- Rebuilt manifest with prior release metadata; manifest-based end-to-end tests, telemetry documentation tests and local link checks passed. No multi-extension VS Code loading test was performed.

<a id="s4"></a>
### S4: Exercise signed-release installation
Status: TODO
Depends: S1, S2
Touches: `cli/src/fetch.ts`, `cli/src/ref-validator.ts`, `cli/src/commands/init.ts`, `cli/src/commands/add.ts`, `cli/src/commands/list.ts`, `cli/src/version.ts`, `cli/package.json`, `cli/package-lock.json`, `cli/test/`, `.github/workflows/`, `docs/contributing.md`, `cli/README.md`, `README.md`
Goal: Prepare identity-bound signing and verification and test the installer before npm publication.
Changes:
- Prepare a pinned, least-privilege GitHub Actions workflow to sign the committed manifest as a Sigstore bundle using GitHub OIDC. Publish release assets only with separate approval.
- Verify the exact downloaded manifest bytes with cosign's bundle format, the GitHub issuer and exact `https://github.com/<registry>/.github/workflows/sign-release.yml@refs/tags/<ref>` identity. Custom registries require explicit trust and their own exact identity.
- Resolve lightweight and annotated tags to their peeled commit once; fetch manifest and archive by that commit. For a SHA ref, require a same-named release tag resolving to that SHA and fetch the bundle from that release; otherwise fail explicitly.
- Validate the entire release ref strictly; test success and failures at the approved `init`/`verify`/`add`/`list` CLI seams, including tampering, identity mismatch, missing cosign and no writes on failure. Distinguish real cryptographic checks from mocked fixtures.
- Pass explicit custom-registry trust through remote `add` and `list`; verify that missing trust and wrong signer identity still fail.
- Record the requested remote ref in the lockfile, not the manifest's informational `dev` value. Prepare patch version `0.1.4` consistently; leave `v0.1.3` unchanged.
- Correct stale claims in `README.md` and `cli/README.md` using the verified `v0.1.3` prerelease smoke-test evidence; preserve the npm `0.1.2` warning without implying `0.1.4` is already published or verified. Make packaged CLI examples usable outside a checkout.
- Document build, signing, release-asset and smoke-test steps, and the historical npm `0.1.2` behavior.
Steps:
1. Verify supported Sigstore bundle and GitHub workflow identity behavior, tag resolution and current CLI contracts; get peer plan approval before code changes.
2. Use red-green tests at the approved CLI seam while implementing fail-closed verification and ref handling.
3. Prepare consistent `0.1.4` version metadata and correct release documentation. Do not push, publish or alter repository protection settings without separate approval.
4. After review and separately approved commit, obtain explicit branch-push and PR-publication approvals, merge through the protected default branch, and recheck the merged commit and tag absence.
5. Push the `v0.1.4` tag only with explicit approval; stop if the tag already exists rather than moving it. Obtain separate approvals for signing dispatch and GitHub release publication before attaching its bundle.
6. Run the authentic signed `v0.1.4` install and verification, then seek separate npm publication approval; otherwise leave the session open with evidence.
Verify:
- `cd cli && npm test` and the configured lint, typecheck, build and format checks → PASS.
- CLI package metadata, lockfile root and `CLI_VERSION` agree; `npm pack --dry-run` includes the CLI executable and built source.
- Install the built tarball into an empty test project and exercise its executable and signed install; packaged README commands must work outside a source checkout.
- README claims distinguish the successful `v0.1.3` prerelease test from the not-yet-tested `v0.1.4` release and the historical npm `0.1.2` behavior.
- CLI installs verified components from an authentic signed artifact and rejects modified manifest, bundle, component, wrong identity and missing cosign before writing. State which cases use actual cryptography.
- Reject malformed semver suffixes, mismatched SHA-named tags and unexpected signer identities.
- A GitHub Actions run, GitHub OIDC identity or real published-release success are not claimed without evidence; local-key fixtures do not prove GitHub identity.
Risks: Tag rules permit administrator bypass; the default-branch ruleset requires pull requests but zero approvals, so it does not ensure independent review. Do not change repository settings here. Tag moves, custom registries, annotated tags, commit refs and action dependencies must not weaken authentication. Publishing requires explicit approval.
Handoff:
- Release `v0.1.2` has no assets; npm `0.1.2` remains published. `v0.1.3` is a public GitHub prerelease.
- The previous `cosign verify-blob --signature` invocation did not provide the required certificate or bundle. npm `0.1.2` warns and continues after signature failure; current source fails closed.
- Trusted custom-registry `add` and `list` pass their trust flag to the fetcher; 198 tests pass, using simulated cosign for signed-install cases. Final reviewer approved the fix.
- GitHub Actions run 48408626908 signed and verified `v0.1.3`; its published bundle matches the workflow artifact. Cosign 3.1.6 verified a real `init`, and `verify` passed for 17 installed files.
- The owner chose corrected `0.1.4` rather than publishing `0.1.3` with stale README claims; `v0.1.4` signing, installation and publication remain pending.

## Open Questions
- Tag restrictions and a pull-request rule are active, but administrators can bypass tag rules and `main` requires no independent approval.
- Can actual tool loading be exercised in each supported VS Code extension in this environment? Default: cite vendor docs and report untested tools.
