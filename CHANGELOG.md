# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/), and from 2.0.0 this project adheres to [Semantic Versioning 2.0.0](https://semver.org/spec/v2.0.0.html). Earlier versions were numbered by the size of each change rather than by SemVer, so some numbers between releases were never used. The version is the one in `package.json`; the release tag is that version prefixed with `v`.

From 2.0.0, skill content is ported from [roblox-optimum](https://github.com/andrian-syh/roblox-optimum), and each release names the roblox-optimum version it was ported from.

## [Unreleased]

## [3.0.0] - 2026-12-27

Ported from roblox-optimum 2.2.0, with corrections that follow there in the next release. The references match engine 751 and Luau 0.751, and the rules for saved data and purchases are stricter. This is a major version because the invariant card changed.

### Added

- Added `open-cloud-workflows.md`: live errors, sessions, and logs, test servers without Studio, releases, localization, and API keys.
- Added a short path from a request to a proven feature to `SKILL.md`, with at most three questions and a playtest at the end.
- Added two evaluation scenarios, for a developer product and for a player action on every device.
- Added pre-roll ads to the round flow, the "Use hitbox" detection mode, Animation Graphs, and the limits of text submissions.
- Added the deprecated members and changed facts that roblox-optimum recorded for engine 751 and Luau 0.751.

### Changed

- Changed the invariant card: `BindToClose` waits until every save has finished, and a purchase and its `PurchaseId` are saved in the same write.
- Changed `tick()` in the invariant card from deprecated to discouraged.
- Changed the input guidance: every player action gets touch, keyboard, and gamepad, and an on/off action ends in the right state.
- Changed the purchase guidance to check the receipt against the stored data, so that a grant on another server counts.
- Changed the save guidance to keep one writer for each key when a new module replaces an old script.
- Changed the inventory guidance to give saved tools back on rejoin and on each respawn.
- Changed the daily reward guidance to cover an `UpdateAsync` callback that runs twice.
- Changed `team-workflow.md` to Roblox's file-based workflows, with a separate game for each environment.
- Changed place publishing to `PATCH /assets/v1/assets/{placeId}` with the `universe:publish` scope.
- Changed `SKILL.md` to about 4,100 tokens, from about 5,200, with one line for each reference.
- Split five long references: `luau-runtime.md`, `performance-profiling.md`, `studio-mcp-safety.md`, `false-positives-regression.md`, and the API baseline.

### Removed

- Removed `api-currency.md`. Its content is now in four pages under `references/currency/`, by subject.

### Fixed

- Fixed the save template, which let a server close while a save from `PlayerRemoving` was still running.
- Fixed `BatchGetAsync`: only `OrderedDataStore` supports it, and a standard `DataStore` throws.
- Fixed joint offsets: write `Transform` after the Animator, and never in `BindToAnimation`.
- Fixed text filtering at display time, which throws when the author has left the server.
- Fixed `RemoteEvent` overload: excess events are delayed, not discarded.
- Fixed the user restriction limit, `AudioEmitter` falloff, frustum streaming, and which models SLIM skips.
- Fixed the port script, which did not work with roblox-optimum 2.x.
- Fixed the weekly staleness check for the new currency pages.

## [2.8.0] - 2026-12-10

Ported from roblox-optimum 1.22.0. The references now match engine 750 and Luau 0.749, and an agent unsure whether an Open Cloud endpoint exists checks Roblox's docs before it tells you so or asks you anything.

### Added

- Added an endpoint lookup to `open-cloud.md`. An agent that is unsure of an endpoint or its scope reads the feature page with `http_get`, then `openapi.json` (`x-roblox-scopes`, `x-roblox-stability`, `firstPartyOAuthOnly`), and asks the user only for a grant. `SKILL.md` points to it.
- Added pass free trials. Code checks `UserOwnsGamePassAsync` each time access matters, never caches or saves the answer, and grants anything permanent only when `GetPassOwnershipAsync(...).Owned` is true.
- Added the Avatar Joint Upgrade. Upgraded R15 rigs use `AnimationConstraint` joints, so procedural offsets set `AnimationConstraint.Transform` in `BindToSimulation`, and code finds joints by class instead of assuming `Motor6D`.
- Added the Studio MCP place tools (`list_place`, `open_place`, `save_place`, and `close_place`, which can change `studio_id`), `get_best_practices`, and the plugin window tools.
- Added the members engine API dump 750 newly tags Deprecated, among them the old `PhysicsService` collision group functions, pre-Async names such as `GetProductInfo`, `PlayerOwnsAsset`, `IsFriendsWith`, and `PlayEmote`, and `FindPartsInRegion3*`.
- Added the `PolicyService` fields the table lacked, and `CanViewBrandProjectAsync`.
- Added the Transaction Refunded webhook, which is how a refund or chargeback reaches the creator, so a durable grant can be revoked.
- Added Open Cloud memory store hash maps, and the `GameServerThrottled` and `ExperienceThrottled` data store errors.
- Added the Playtest and Public publish states with early testers, the one-question path to 16+, IARC ratings for Kids and Select games in Australia, cross-game ban lists, and the Roblox Plus limit of one free private server per game.

### Changed

- Changed `tick()` from deprecated to discouraged. Roblox documents its problems but does not tag it, so a review reports it as Advisory.
- Changed `if local` and `while local` to generally available, and `export` values with cyclic requires to the Luau Modularity Studio Beta.
- Changed the evaluation threshold for under-16 audiences to 100 plays and the expedited review fee to 50,000 Robux.
- Changed the date the advertising integrations revenue share takes effect to 1 March 2027, when the Viewability Tracking API also becomes required.
- Changed the native codegen guidance. Roblox has disabled native code generation until it fixes known issues, so keep `@native` and `--!native` in code but claim no speedup.

### Fixed

- Fixed the weekly Staleness workflow, which had failed every run since 9 November. It looked for a "Snapshot basis" line that the 2.5.0 port renamed, and the empty match ended the step under `pipefail` with no message. It now reads the current snapshot line and names any value it cannot read.
- Fixed `curl ... | bash` installing nothing when Node.js is present. The npx menu read the piped script as its input and cancelled; the installer now hands it the terminal.
- Fixed a reinstall deleting the existing skill when the downloaded copy had no `SKILL.md`. The installer now keeps the old copy and reports the failure.
- Fixed the installer menu hanging when GitHub stalls: the 3-second timeout now ends the request.
- Fixed the installers reading only the first 30 release tags.
- Fixed the shell fallback ignoring `--all` and `--tag` without saying so, and exiting with no message when `git clone` failed.
- Fixed `npm test` on systems that have `python3` or `py` but no `python`.
- Fixed the port script deleting `references/` before checking the roblox-optimum checkout has one.
- Fixed the README reference map, which counted 43 files and left out `ui-design` and `instances`.
- Fixed the Open Cloud preflight, which read the universe from a dead endpoint. It now takes `universeId` from `list_roblox_studios`.
- Fixed the OpenAPI link in `open-cloud.md`, which now points to `https://create.roblox.com/docs/cloud/openapi.json`.
- Fixed the Studio MCP guide contradicting itself on what MCP Permissions gate.
- Fixed the shared `self` type guidance: RFC #193 rejected it, so per-method annotations are permanent.
- Fixed Device Trust guidance: it is live on Android, and web browsers report `None`.

## [2.7.0] - 2026-11-23

Ported from roblox-optimum 1.21.0. Agents get a design system and a proof loop for UI, and a reference for the parts, meshes, and lights a game is built from.

### Added

- Added `ui-design.md`, read when building or restyling a screen: a token system held in a `StyleSheet`, the patterns that make UI look generated and what to do instead, contrast, touch-size, and text-size numbers from WCAG and the Xbox Accessibility Guidelines, and a build and verify loop with a read-back snippet run in Studio 748.
- Added `instances.md` for non-script Instances: collision and query flags, meshes and `Content` assets, welds and pivots, lights, effects, audio, mesh segmentation names, and a build and read-back recipe proven in Studio 748.
- Added guidance for Roblox's built-in Studio skills: call `list_roblox_skills` once per session, load a matching `rbx-` skill before work in its area, and probe its claims.
- Added a Spacing section to the Luau layout rules and restyled every snippet to match.

### Changed

- Changed the Rojo guidance to 7.7.1: a `MeshPart` or union whose mesh changes is resynced by deleting and recreating it, which breaks every `Ref` pointing at it, and `syncback` should run with `--dry-run` first.
- Changed the Azul guidance to 2.5.0: `azul build --destructive` wipes the whole Studio state, `deleteOrphansOnConnect` can delete local files, and Rojo mode now reads `init.luau` and nested projects.
- Changed `UIShadow` and the `UIGradient` upgrades from settled to [Verify], and the text guidance to prefer `TextSize` from a type scale, since `TextScaled` ignores the player's text-size setting.

### Fixed

- Fixed the Studio MCP guidance describing video as part of `screen_capture`; video is the separate `video_capture` tool.
- Fixed the streaming guidance saying `Destroying` fires when an instance streams out; streamed-out instances are parented to `nil`.
- Fixed the currency baseline calling ten fidelity and lighting properties script-writable, and listing the removed `StarterGui.ClipsDescendantsSupportsRotation` as current.

## [2.6.0] - 2026-11-21

Ported from roblox-optimum 1.20.0, which takes in 1.19.0 and 1.19.1. The references now match engine 748 and Luau 0.748.

### Added

- Added the Studio MCP tools `save_place` (saves with a version note, never publishes), `submit_feedback`, and `generate_animation`, video recording in `screen_capture`, and playtests that follow a teleport, with when to use each.
- Added `game.ServerRegion`, the Studio Performance Simulator, and Copy as JSON to the currency baseline and the low-end device guidance.

### Changed

- Changed the currency baseline to engine 748 and Luau 0.748: the removed `PlayerDataService` record API is marked do-not-write, new members from 747 and 748 are listed as undocumented, `buffer` vector reads await a Studio check, and the 64-bit integer code is confirmed removed.
- Changed the currency baseline to fold twenty settled rows into its one-line Settled lists, keeping it under the 40 KB agents load whole.

### Fixed

- Fixed the currency baseline still calling the `PlayerCharacterDestroyBehavior` change scheduled; Roblox staff confirmed it is rolling out to every game.

## [2.5.0] - 2026-11-08

Ported from roblox-optimum 1.18.1, which takes in 1.16.0 and 1.17.0. The skill now covers Open Cloud through the Studio MCP server, and every reference was audited against current Roblox documentation, the engine 746 API dump, and `openapi.json`.

### Added

- Added `open-cloud.md` for the Studio MCP tool `open_cloud_invoke`: MCP Permissions and its access levels, which calls are reads, reversible writes, irreversible, or never sent, data stores through `execute_luau`, recipes, rollback points, and errors.
- Added journey events to the analytics reference, search ads to the live-ops reference, regional content availability to the publishing reference, Roblox's rewarded video playbooks, and a WCAG text contrast check with `Color3:GetContrastRatio`.
- Added engine 746 and Luau 0.746 to the currency file, including `PlayerCharacterDestroyBehavior` becoming the default and Rojo 7.7.1 or later for `*Content` properties.

### Changed

- Changed the invariant card to the twelve-item card roblox-optimum uses: it now omits empty sections, lists the common deprecated APIs, and requires facts to be cited.
- Rewrote `external-editors.md` from 40 KB to 20 KB, keeping what changes a decision and leaving install steps to each tool's docs.
- Replaced every em dash in the skill with plain punctuation.

### Removed

- Removed `patterns.md`, which only repeated the index's list of the four pattern pages.

### Fixed

- Fixed the Luau Execution limit, `Workspace.AuthorityMode` readability, `StreamingAdaptiveRadius` access, the Input Action Manager and frustum streaming status, `UIShadow` text shadows, Local Secrets, the `BanAsync` device block, notification sending from Luau, and Ads Manager keyword targeting, each checked against Roblox's own pages.
- Fixed references that contradicted each other: hiding loot tables against odds disclosure, serial saves in `BindToClose` against the 30-second window, renaming a store for a schema change, supervision precedence, and the severity given to attributes and `SetAsync`.
- Fixed the data template's `SaveAll`, which saved players one after another; it now saves in parallel.

## [2.4.0] - 2026-11-02

Ported from roblox-optimum 1.15.0. The skill now also answers questions about taking a Roblox game public, and the money and analytics references cover the platform rules that touch code.

### Added

- Added `publishing.md`: discovery, the store listing, icons and thumbnails, maturity and age tiers, the marketing Roblox forbids, and a launch checklist with stable IDs.
- Added `live-ops.md`: the analytics dashboard, retention targets, falling impressions, Ads Manager, re-engagement tools, payouts, update cadence, and the first 90 days.
- Added `growth-apis.md`: AnalyticsService events and limits, player segments, experiments, experience notifications, and referrals.
- Added the full paid random items rules, rewarded and immersive ads, and regional price levels for trades and gifts to the monetization reference.
- Added a publishing platform state table to the currency file.

### Changed

- Changed the skill description and index so that launch, store listing, and live-ops questions reach the new references.

### Fixed

- Fixed the advice to show the social links that `AllowedExternalLinkReferences` allows. The list is always empty, because links, handles, and invites inside an experience are banned for every player.

## [2.3.1] - 2026-10-31

Ported from roblox-optimum 1.14.2. The Studio MCP reference now covers how the tools actually behave, so agents with small context windows or weaker reasoning can follow it step by step.

### Added

- Added fixed recipes to the Studio MCP reference for session start, reading, editing, bulk changes, playtests, and asset generation. Each recipe has a stop condition.
- Added a list of Studio MCP calls that report success while nothing changed, such as `multi_edit` with `replace_all` reading `old_string` as a Lua pattern, with the read-back that catches each one.
- Added a table of Studio MCP errors and when to stop, a table of which DataModel each call reaches, rules for running Luau through the tool, and guidance on Roblox Assistant skills over MCP.

### Changed

- Changed the Studio MCP tool snapshot to the live server of Studio 745, which lists 33 tools.
- Changed the Studio CLI notes to the current docs address.

### Fixed

- Fixed the claim that Luau run through Studio MCP has no undo. A probe in Studio 745 showed that each `execute_luau` call is one undo step.
- Fixed the client probe advice for a playtest already running: a LocalScript put in `StarterPlayerScripts` during play never runs.
- Fixed the Open Cloud Luau Execution limit. It allows ten incomplete tasks per place.

## [2.3.0] - 2026-10-31

_Ported from roblox-optimum 1.14.1. Upgrade by running the installer again. No project changes are needed._

### Added

- Added a card rule: tool directives such as `--!strict`, `-- selene:`, and `-- stylua:` are not commentary. The agent never removes one, and never adds a suppression unless asked.
- Added `coroutine.finally` as available in Studio, with its documented contract and the `coroutine.wrap` trap.
- Added the TextChatService migration: code that reads chat message content stops working when a game moves to the updated chat.
- Added the Device Trust API, with the rule that only the server reads it.

### Changed

- Updated the engine and Luau baseline in `api-currency.md` to engine 745 and Luau 0.744. Every change was checked against the engine API dump, the Engine API Reference, or a probe in Studio 745.
- Changed the reserved server guidance to `TeleportAsync` with `TeleportOptions.ReservedServerId`, since `ReserveServerAsync` and `ShouldReserveServer` are deprecated too.
- Changed the price-display rule to `MarketplaceService:GetProductInfoAsync`, and listed more deprecated calls with their replacements, such as `Player:LoadCharacter`, `Player:IsInGroup`, and `WorldRoot:FindPartOnRay`.
- Changed the data store limits to say that per-server request limits are defaults that `SetRateLimitForRequestType` can change, and added the memory store limit of 1,000,000 items and 100 MB for one sorted map or queue.
- Changed several references from undocumented to documented now that the Engine API Reference covers them, including `RunService:BindToAnimation`, `Player.FrustumStreaming`, and the `WorldRoot` collision group methods.
- Moved the README warning into its Security section and removed the executables badge.

### Fixed

- Fixed the `Collection` entry, which listed members the engine does not document, and noted that `CreateCollection` raises "Collections are not enabled" in Studio 745.
- Fixed the advice to run `wally install --locked` in CI. Stable Wally has no such flag.
- Fixed the claim that secrets never work in a local playtest. Local Secrets in Experience Settings provide values for local testing.
- Fixed the 64-bit integer type and exact table types being described as possible future features. Luau has withdrawn both.

## [2.2.0] - 2026-10-18

_Ported from roblox-optimum 1.13.2. Upgrade by running the installer again. No project changes are needed._

### Added

- Added `release-readiness.md`, the checklist before publishing a place: `BindToClose`, `ProcessReceipt` idempotency, `PolicyService` compliance, `TextChatService` migration, `StreamingEnabled` safety, telemetry gates, and Open Cloud rollback.
- Added `SECURITY.md`, which states what the skill and the installer contain, write, and contact, lists the official sources, and explains how to report a vulnerability or a malicious copy.
- Added an acceptable-use and disclaimer section to the README, and a warning that the skill never asks you to download or run an executable.
- Added a skills.sh install badge to the README.
- Added a CI workflow that validates the skill, checks that the installers parse, and fails a pull request that changes shipped files without a version bump. Actions are pinned to commits, and Dependabot keeps those pins and the npm lockfile current.

### Changed

- Changed `npm test` to run the skill validator instead of the npm placeholder that always failed.
- Updated the engine and Luau baseline in `api-currency.md` to engine v742/v743 and Luau 0.743, and adopted a rolling window for its rows.
- Listed `release-readiness.md`, lowercase `:connect`, and `SetPrimaryPartCFrame` in `SKILL.md`.
- Matched the README badge style to roblox-optimum.
- Shared references with roblox-optimum unchanged. They now name the reference file that holds each piece of guidance and mention roblox-optimum only where it is installed, so a port no longer needs local rewrites.
- Renamed the installer's bundled option to say it installs the copy bundled with the installer, since that copy is not always the newest release.

### Fixed

- Fixed `api-currency.md` naming a validator and a sync command that only roblox-optimum has.
- Fixed the one-line installers running the npx installer from `main` while the fallback path installed the newest release tag. Both paths now install the newest tag.
- Fixed the installer's zip fallback on Windows failing when the temporary folder path contains an apostrophe.
- Fixed the validator crashing when a `## Contents` section is the last section in a file.

## [2.1.0] - 2026-10-07

This release is not a port. It aligns the skill with current skill-authoring guidance from the Agent Skills specification and vendor documentation, and corrects the Azul guidance in `external-editors.md` against Azul 2.3.0 and its documentation, as reported in [#1](https://github.com/andrian-syh/roblox-best-practices-skill/issues/1).

### Added

- A trigger test set, `evaluations/triggers.json`: ten queries that must load the skill and ten near-misses that must not.
- Evaluation procedures for comparing each scenario against a run without the skill, for trigger tests, and for testing in other languages.
- A language rule: the agent replies in the user's language, and code and Documentation Comments follow the project's language, with English as the default.
- The `liveFsSync` setting, which turns off the replication of filesystem actions to Studio during a live session, together with its `usePolling` and `pollInterval` options.
- Azul's best practices for distributing a project: when a sourcemap is needed at all, the `*.sourcemap.json` naming, and importing with `--from-sourcemap` and `--destructive`.

### Changed

- The `description` now states what the skill does and when to use it instead of summarizing its rules, says it applies to requests in any language, and names the nearby cases it does not cover.
- `SKILL.md` is within the 5,000-token guideline. The preflight and finishing-gate sections are merged, and wording that repeated the invariant card or a reference file is shortened. No rule was removed.
- Capitalized emphasis outside the invariant card is replaced with plain wording and, where it was missing, the reason for the rule.
- Evaluation queries are written in English.

### Fixed

- The skill no longer says Azul is unsuited to a Git-based workflow. Azul works with Git whether the repository holds only the code or the whole game.
- The skill now warns that Studio always wins over local state on session start, so offline edits on disk are overwritten when the plugin connects.
- `daemonPath` is removed from the list of CLI settings, since Azul does not have it.

## [2.0.0] - 2026-10-07

_Ported from roblox-optimum 1.11.5. Upgrade by running the installer again. No project changes are needed._

### Added

- Add `diagnosis.md`, which narrows a reported symptom to a confirmed cause before any fix.
- Add `team-workflow.md`: git alongside a place file, branch places, tree ownership, and the merge gate.
- Add a table of contents to `community-libraries.md`, with new sections on judging networking libraries and on Jecs.
- Add `INSTALL.md` with requirements, options, install locations, agent-specific notes, update, and uninstall.
- Add `MAINTAINING.md` with the port and release procedure.
- Add `scripts/port-from-optimum.mjs`, which copies references from a roblox-optimum checkout and lists the lines that need a standalone rewrite.
- Add a validator check that `SKILL.md` states the same version as `package.json`.
- Add `license` and `metadata.version` to the `SKILL.md` frontmatter.

### Changed

- **Breaking:** Revise the invariant card. Item 5 exempts cold paths and timer-driven work, item 7 applies only where a yield sits between a check and its use, and item 9 requires a search before any claim about a file.
- Port every reference from roblox-optimum 1.11.5. The largest updates are `api-currency.md` (engine 739 baseline, the three release-note pages, a probe that separates present, gated, and unreadable members, new deprecations), `limits-budgets.md` (MessagingService, HTTP, and remote limits), `patterns/network.md` (per-type remote rate limits, the unreliable payload cap), `minimal-code.md`, `templates.md`, and `luau-language.md` (stricter generic bodies, `if local` bindings in beta).
- Rewrite the `SKILL.md` description so the skill also triggers when a request never names Roblox or Luau, and on a reported symptom with no file named.
- Count runtime rules in `SKILL.md` and `runtime-rules.md` as card items 3 to 7, with network budgeting kept in the file.
- Download the newest release tag in the fallback installers (`install.sh`, `install.ps1`) instead of `main`.
- Apply `--tag` in interactive mode, where it now skips the version menu.
- Install only to detected agents under `--all`.
- Point Kilo Code at `~/.kilo/skills`, and fold Codex and Warp into the Universal global entry (`~/.agents/skills`), which they read.
- Document every script to its language's convention: JSDoc in `bin/cli.js` and `scripts/port-from-optimum.mjs`, comment-based help in `install.ps1` (`Get-Help .\install.ps1`), a usage header in `install.sh`, and docstrings in `scripts/validate-skill.py`.
- Move installation detail from `README.md` to `INSTALL.md`, and rewrite `README.md`, `evaluations/README.md`, and this file to current documentation conventions.

### Removed

- Remove the unused `copyFileSync` helper and `execSync` import from `bin/cli.js`.
- Remove the hard-coded v1.1.7 and v1.0.0 menu entries shown when GitHub is unreachable. Any tag can still be typed.

### Fixed

- Stop the installers from printing `[INSTALLED] (Assumed)` for agents they did not install to.
- Exit with code 1 and print `[FAILED]` in `bin/cli.js` when a file cannot be copied, instead of reporting success.
- Read the `install.sh` confirmation prompt from `/dev/tty`. Under `curl | bash` it read from the script itself.
- Print colours correctly in `install.sh` under bash, whose `echo` does not expand `\033`.
- Correct the `external-editor-environment` evaluation for Azul 2.0, where files created during a live session reach Studio.

## [1.19.2] - 2026-08-28

_A validation pass over the Luau reference on luau.org, and a fix for an installer that wrote the same folder twice._

### Added

- Recommend `unknown` over `any` for untrusted input, so the type checker demands the validation a remote handler owes.
- State that a method's `self` needs its own annotation in every method.
- List what refines a type: truthiness, `type(x) == "..."`, literal equality, `assert`, `IsA`, and their `and`/`or`/`not` compositions.
- Note that a `require` path the checker cannot resolve statically is silently untyped.
- Add a "What the sandbox removes" section: `io`, `package`, `dofile`, `loadfile`, `string.dump`/`load`, most of `os`, `collectgarbage` beyond `"count"`, and the features rejected by design (`goto`, integer types, bitwise operators, ephemeron tables, `__gc`).
- Add a "What the VM rewards" section to `performance.md`: inline caches for constant field names, specialised iteration bytecode, `table.create`, and the deoptimisation caused by `loadstring`, `getfenv`, and `setfenv`.
- Tabulate the linter's 28 warning names.

### Fixed

- Remove `vector.lerp`, which does not exist. Use `math.lerp` for scalars and `a + (b - a) * t` for vectors.
- Describe `issubtypeof` as a method on a type inside a type function, not a built-in type function.
- Write each install destination once. Running from the home directory made the workspace and global `.agents/skills` paths the same folder, and the second write deleted the first.

## [1.19.1] - 2026-08-28

_An audit of every listed agent against its vendor's documentation. Skill content is unchanged._

### Added

- Add `~/.agents/skills/` as an install target. Cline, Dexto, Kimi Code CLI, Loaf, Zed, and Warp read it as their global path, and several other agents read it as an alias.
- Add Antigravity, Antigravity CLI, OpenCode, Warp, Grok Build, Kimchi, MiniMax Code, Posit Assistant, ZCode, Amp and Replit, and Zencoder and Zenflow.

### Removed

- Remove Roo Code, which shut down, and Continue, which was discontinued and never had a skills directory.
- Remove Eve and PromptScript, which have no home-directory skills path.

### Fixed

- Correct 20 global paths that were project paths, including GitHub Copilot (`~/.copilot/skills`), Windsurf (`~/.codeium/windsurf/skills`), Goose, Crush, Devin for Terminal, Cortex Code, Tabnine, Pi, DeepAgents, AstrBot, OpenClaw, and Zenflow.
- List Gemini CLI (`~/.gemini/skills`) and Antigravity (`~/.gemini/config/skills`) as separate products.
- Detect agents by the folder that holds `skills`, so every agent under `~/.config/` is no longer pre-selected when `~/.config` exists.
- Say that the workspace `.agents/skills` path is project scope only, and correct the agent count in `install.sh`.

## [1.19.0] - 2026-08-28

_Coverage of editing outside Studio, read from each sync tool's own documentation._

### Added

- Add `external-editors.md`. It settles which side is the source of truth first, then covers Studio Script Sync, Rojo, Argon, Azul, and Lync, how to detect each from disk, the surrounding toolchain (Rokit, Wally, Luau LSP, StyLua, selene, roblox-ts, darklua, Tarmac, Lune, rbxmk), moving a game out of Studio, and a symptom table.
- Add two standing rules: never assume a disk write reached the place, and never start, stop, or reconfigure a sync session unasked.
- Add Pronghorn to `community-libraries.md`.

### Changed

- Read Roblox release notes from the weekly `/docs/updates/<date>` pages, fetched with a `.md` suffix, instead of from the DevForum.
- Treat a member announced for an engine version the API dump lacks as unconfirmed, not absent.
- Route the `SKILL.md` environment bullet to `external-editors.md`.
- Check in `verification.md` that a change reached the place before a playtest is trusted.
- Read `foreman.toml` and `argon.toml` in `adaptive-mode.md`, and treat a bare `sourcemap.json` as Script Sync or Azul.

### Fixed

- Add nine external-editor shapes to `false-positives.md` that are not defects, including `Script` and `LocalScript` in a Rojo project, `init.luau`, and Lync's `--@` directive comment, whose removal turns a `Script` into a `ModuleScript`.
- Note that Wally thunks drop exported types (fixed by `wally-package-types`), and that Wally's `realm` is a security boundary.
- State Lune's lack of sandboxing and its partial Instance API, and record rbxmk as Lua rather than Luau.

### Security

- Flag `rojo upload --cookie` and Lune's `roblox.getAuthCookie()` as `.ROBLOSECURITY` handlers that must never appear in a command, a config file, a repository, or a log.

## [1.18.2] - 2026-08-26

_The full UI and cloud-services documentation, the official Studio MCP page, and an audit that gathers evidence instead of impressions._

### Added

- Add scoping, evidence gathering, a "Not assessed" cell, and a verdict capped by the lowest dimension to `evaluation-matrix.md`.
- Add an audit workflow to `studio-mcp.md`, and require enumerating the connected tools before the first call in every session.
- Rewrite `ui-crossplatform.md` against 28 UI pages: container lifetimes, layout precedence, clipping limits, the styling system, rich text and filtering, interaction objects, and specialty frames.
- Add real cloud limits to `limits-budgets.md`: DataStore budgets at both ceilings, per-key throughput, MemoryStore quota formulas, HTTP, secrets, and Extended Services.
- State that an `UpdateAsync` transform may not yield, that `GetAsync` serves a four-second cache, and how version history overwrites same-hour writes.
- Add right-to-be-forgotten obligations, MemoryStore structure selection, and the secrets store.
- Add Cloud calls and UI sections to `edge-cases.md`, six near-miss pairs to `false-positives.md`, and matching gates to `review-checklist.md`.

### Fixed

- Stop treating absence from a documentation page as proof that a Studio MCP tool does not exist.
- Target one of several Studio instances with a `studio_id` argument per call, not a "set active studio" tool.
- Remove `UIFlexLayout`, which does not exist. Flex lives on `UIListLayout` plus `UIFlexItem`.

## [1.18.1] - 2026-08-26

_Every claim now names a source. Read against the Creator Hub performance guides, the `Workspace` reference, the Luau reference, and the Coding Fundamentals series._

### Added

- Document the MicroProfiler in full: shortcuts, dump locations, capture limits, modes, threads, custom scopes, and the network view.
- Document Scene Analysis (six views) and the six `SceneAnalysisService` methods.
- Add task scheduler phases, join time as a metric, post-ship monitoring, and non-scriptable Studio settings.
- Add Parallel Luau constraints and its four safety levels.
- Separate Roblox's published performance figures from the skill's heuristics in `api-currency.md`.
- Add language fundamentals to `luau-language.md`: truthiness and coercion, table copy semantics, and per-context `require` caching.
- Document what survives a remote call in `patterns/network.md`.
- Add to `security.md`: designing exploits out, `NaN` in range checks, payload shape spoofing, the consequence ladder, script capabilities for third-party assets, decompilable client code, and network ownership as authority.
- Add where code lives and `Script.RunContext` to `style-rules.md`, the full script-directive set, and bindable marshalling.
- Add a table of where the official tutorials differ from shipping code.

### Changed

- Scope `evaluation-matrix.md` to audits the user asks for.
- Add server-heartbeat, ping, low-end crash, and join-time rows to the `performance.md` symptom table.
- Trim `SKILL.md` back under 5,000 tokens.

### Removed

- Remove the per-tag MicroProfiler millisecond budgets added in 1.18.0, which Roblox publishes nowhere.

### Fixed

- Correct the `SignalBehavior` default: `Default` resolves to Immediate, not Deferred.
- Fix a stale StyleQuery claim, the `Model.ModelStreamingMode` spelling, and five mislabelled cross-references.
- Class the `Instance.new` parent argument as Advisory everywhere.
- Promote `SceneAnalysisService`, `Workspace.PlayerCharacterDestroyBehavior`, and `Workspace.ImprovedPhysicsReplication` to [GA].

## [1.18.0] - 2026-08-26

_Studio diagnostic scopes, Scene Analysis, and low-end hardware budgets._

### Added

- Map six MicroProfiler engine scopes to their mitigations in `performance.md`.
- Add Scene Analysis and `SceneAnalysisService` procedures for leak detection.
- Add low-end device budgets for draw calls, triangles, and client memory to `device-performance.md`.
- Note that texture GPU memory depends on pixel dimensions, and that deduplicated assets instance automatically.
- Require client-side tweening of part movement in `performance.md` and `review-checklist.md`.
- Add four performance test gates to `verification.md`.

## [1.17.2] - 2026-08-26

_A system health evaluation matrix, combat origin checks, and Parallel Luau patterns._

### Added

- Add `evaluation-matrix.md`, a 1 to 5 rubric across six dimensions.
- Add the Parallel Luau parallel-compute, serial-write pattern to `performance.md`.
- Validate shot origins against the attacker's server-side position in `cases/combat.md` and `security.md`.
- Add `--!optimize 2` guidance and optional dictionary typing to `luau-language.md`.

### Changed

- Separate staggered loops from Actor coordinators in the NPC recipe.
- Rename evaluation fixtures from `.lua` to `.luau`.

## [1.17.1] - 2026-08-26

_The 1.17.0 verification procedure read absence from a reference page as proof a member did not exist, and nine rows were wrong as a result._

### Added

- Add the `[Undocumented]` maturity tag for members in the API dump with no reference page.
- Add conditional styling with `StyleQuery` to `ui-crossplatform.md`.
- Add an "In the dump but not yours to call" section to `api-currency.md`.
- Add new engine rows and Luau 0.735.

### Changed

- Record in `api-currency.md` how the 1.17.0 error happened, and forbid demoting a row on documentation absence.
- Restructure the README and complete its reference map.
- Move the snapshot to Luau 0.735 and engine 735.

### Fixed

- Settle existence with the API dump or a probe, and semantics with the Engine API Reference.
- Stop flagging `GuiService:GetUIScaleMultiplier`, `UIShadow.Mode`, and `UIShadow.Inset` as unshipped. All three shipped.
- Promote five rows held at [Verify] that the dump already confirmed, and `StyleQuery` to [GA].
- Correct the `WorldRoot` collision-group method names and the `CollectionService` tag events.
- Replace `TeleportService:ReserveServer`, deprecated since engine 702, with `TeleportAsync` and `ShouldReserveServer`.
- Quote the `SKILL.md` description so the frontmatter parses as YAML.
- Fix two README links to files that did not exist.

## [1.17.0] - 2026-08-22

_Comments move out of function bodies, and every engine fact names its source._

### Added

- Add "How to verify (the toolbox)" to `api-currency.md`.
- Add a misremembered-API table to `style-rules.md`.
- Add severity calibration and cold-path carve-outs to `false-positives.md`.
- Add an invocation argument for the supervision level (`argument-hint: "[ask|bal|go]"`).
- Add `workflow.md` and `runtime-rules.md`, which hold session setup and the runtime rules in full.

### Changed

- **Breaking:** Ban in-body comments in code the skill writes. Existing comments stay, and their removal is only proposed.
- Cap Documentation Comment descriptions at 3 lines as well as 250 characters.
- Require every engine fact to name its basis, or be labelled unverified.
- Document the Studio CLI flags, and match `studio-mcp.md` to the shipped tool set.
- Record that Knit is archived, BridgeNet unmaintained, and Roact superseded by React-lua.
- Bring `SKILL.md` from about 7,170 to about 4,984 tokens without dropping a rule.

### Fixed

- Correct ten claims stated as fact in 1.16.1, including the `math` constants, the `vector` library members, require-by-string, and the Input Action System status. Three of these corrections were themselves reversed in 1.17.1.
- Move the snapshot to engine release notes 735.

## [1.16.1] - 2026-08-18

_Dates live in one file, enforced by the validator._

### Added

- Add a validator check that fails on any four-digit year outside `api-currency.md`.

### Changed

- Remove 16 dates from eight files and replace each with a maturity tag linked to its evidence.

## [1.16.0] - 2026-08-18

_One session-setup procedure, and two bundled references split by domain._

### Added

- Add grep hints for the table-style references.
- Add validator checks for table-of-contents accuracy and frontmatter limits.
- Add a version marker to `SKILL.md`.

### Changed

- Merge the supervision and mode sections into one Session Setup table.
- Split `ui-ux-testing.md` into `ui-crossplatform.md` and `verification.md`.
- Split `security-monetization.md` into `security.md` and `monetization-policy.md`.
- Add an anti-trigger clause to the description.

### Fixed

- Keep the function-ordering rule only in `section-layout.md`.

## [1.15.0] - 2026-08-18

_Restructured to match Anthropic's Agent Skills authoring guidance._

### Added

- Add `evaluations/` with five scenarios and their fixtures.
- Add `scripts/validate-skill.py`.
- Split the pattern set into `patterns/data.md`, `network.md`, `lifecycle.md`, and `world.md`.
- Add `section-layout.md`, `style-rules.md`, and `review-checklist.md`.
- Add tables of contents to every reference over 100 lines.

### Changed

- Cut `SKILL.md` from about 12,300 to about 7,100 tokens by moving detail into references.

### Fixed

- Remove a duplicated confidence gate from `false-positives.md`, and correct link labels in 18 files.

## [1.14.0] - 2026-08-18

_Object reuse, navigable performance guidance, and three design rules the recipes assumed._

### Added

- Add pool ceilings, a full reset table, and pooled-object edge cases.
- Add a symptom-to-cause triage table, physics query guidance, relative costs, and a measurement discipline to `performance.md`.
- Add One Owner Per Fact, Failure Policy, and Serialized Operations to the patterns, with matching false-positive carve-outs.
- Add five review checklist items.

### Changed

- Ask who owns each fact in System Design Preflight step 3.

### Fixed

- State that Parallel Luau needs the script to be a descendant of an `Actor`.
- Bound attributes to public state; per-player private state uses a targeted remote.

## [1.13.1] - 2026-08-18

_API baseline refreshed to Luau 0.734 and engine 734._

### Added

- Add `pcall` and `xpcall` inside user-defined type functions, and eight engine rows at [Verify].
- Add the distributed counter for cross-server totals, and frustum streaming.

### Deprecated

- Record `AdGui.OnAdEvent` as deprecated.

## [1.13.0] - 2026-08-11

_Documentation Comments use official terminology and Moonwave tags, and adapt to the project again._

### Changed

- Rename "UDD" to Luau Comments and Documentation Comments.
- Let comment style follow the project's own.
- Adopt Moonwave tag syntax: `@param <name> <type> -- <description>` and `@return <type> -- <description>`.
- Accept `--[=[ ]=]` and `---` blocks where they are the project's style.
- Raise the description limit from 100 to 250 characters.

### Removed

- Remove the in-body comment prohibition and the two-permitted-outcomes rule from 1.12.2.

## [1.12.2] - 2026-07-29

_Writing less code without delivering less, fitting a frame budget, and walking edge cases before calling a function done._

### Added

- Add `minimal-code.md` with a reuse ladder, a catalogue of commonly hand-rolled helpers, and three precedence rules that brevity never breaks.
- Document Ponytail as an optional agent-side overlay.
- Add `device-performance.md`: frame budgets, time-slicing, device tiers, a degradation ladder, and per-player bandwidth.
- Add `edge-cases.md` with a six-question finishing pass.

### Changed

- **Breaking:** Make Documentation Comment rules mandatory, with no project adaptation.
- Cap descriptions at one sentence and 100 characters.
- Broaden System Design Preflight step 4 to "Does this already exist?".

### Removed

- Remove in-body comments except for constraints the code cannot show.

### Fixed

- Resolve four contradictions between `SKILL.md`, `adaptive-mode.md`, and `cases/combat.md`.
- Correct the character-lifetime entry: body parts exist at `CharacterAdded`, appearance does not.
- Verify frame, draw-call, and triangle figures against Roblox's own documentation.

## [1.10.6] - 2026-07-29

_Rules that survive a summarised session, and the late-July Luau refresh._

### Added

- Add the Session Invariants card to `SKILL.md`.
- Add `const` bindings, `export` value semantics, read-only table members, yielding iterators, `declare extern type`, and the `@native` and `@deprecated` attributes.
- Add an upstream-versus-Studio state model to `api-currency.md`.

### Changed

- Restructure description rules into implementation-agnostic and no-volatile-content tests.
- Cap in-body comments at 75 characters and 25 words.
- Move the snapshot to 29 July 2026.

### Fixed

- Record engine release notes 731 as current.
- Fix doc comments in the skill's own examples that broke its rules.
- Record 64-bit integers, `math` constants, and `class` syntax as RFC only.

## [1.9.9] - 2026-07-25

_A 2026 engine refresh, implementation blueprints, and Studio MCP safety._

### Added

- Add 22 system blueprints in `references/cases/`.
- Add `server-authority.md`, `studio-mcp.md`, and `limits-budgets.md`.
- Add a Server Authority confirmation gate and the System Design Preflight.
- Add maturity tags ([GA], [Beta], [Verify], [UNVERIFIED]).

### Changed

- Regroup reference routing, and expand project environments to Studio-native, Rojo, and Script Sync.
- Rewrite `api-currency.md` to a July 2026 baseline.

### Fixed

- Allow Instance references in attributes through `InstanceHandle` [Beta].
- Make `BindToSimulation` guidance conditional on Server Authority.
- Update DataStore limits for the unified request budget.

## [1.7.7] - 2026-07-22

_False-positive hardening, an API baseline, and installer hardening._

### Added

- Add `false-positives.md` with the Blocker, Correctness, and Advisory severities and a four-step confidence gate.
- Add `api-currency.md`, a dated baseline of confirmed engine and Luau APIs.
- Add streaming and DataStore version history to `patterns.md`, Server Authority to `security-monetization.md`, and Parallel Luau to `performance.md`.
- Add `bin/agents.txt` as the single agent list for all three installers.
- Limit the version menu to the bundled release and the five newest tags, with manual entry for older ones.

### Changed

- **Breaking:** Make type safety opt-in. `--!strict` is no longer added unasked.
- Read the bundled version from `package.json`, and clear the destination before each install.

### Deprecated

- Record `Player:GetRankInGroupAsync` and `GetRoleInGroupAsync` as deprecated in favour of `GroupService:GetRolesInGroupAsync`.

### Fixed

- Class `Instance.new(class, parent)` as discouraged (Advisory), not deprecated.
- Pass printf data as an argument in `install.sh`, not as the format string.

### Security

- Validate `--tag` and call git, curl, unzip, and PowerShell with argument arrays, so a crafted tag cannot run as a shell command.

## [1.5.1] - 2026-07-18

_Two new references and broader guidance._

### Added

- Add `luau-language.md`: typing, task scheduling, deferred events, error handling, time APIs, and native codegen.
- Add `verification.md`: proving a change works, and tracing before flagging in review.
- Add runtime rule 7: re-validate after every yield.
- Add Tower Defense and Battlegrounds to `genres.md`.
- Add serializable DataStore shapes, attribute limits, character lifecycle, and cross-server communication to `patterns.md`.
- Add memory attribution with `debug.setmemorycategory`, text filtering, and PolicyService.
- Detect agent folders in the home directory, and add Gemini CLI and Codex targets.

## [1.1.7] - 2026-07-09

_Rule scoping and an installer with version selection._

### Added

- Read toolchain files (`stylua.toml` and others) first in Adaptive mode.
- Add a version selection menu and `--tag` to the installer.

### Changed

- Scope runtime rules 3 and 4 to avoidable garbage and to polling state that has a signal.
- Rewrite the purchase rate limiter in the templates as a time window.

### Fixed

- Pass `--allow-git=all` to npx on npm 12 and later.

## [1.0.0] - 2026-07-09

_First release._

### Added

- Add the `roblox-best-practices` skill: the three-section script layout, naming and style rules, the runtime rules, supervision levels, Default and Adaptive modes, and a review checklist.
- Add references for templates, patterns, performance, security and monetisation, UI and testing, genres, adaptive mode, and community libraries.
- Add an npx installer (`bin/cli.js`) and PowerShell and shell installers, with an always-included Universal path and a searchable list of additional agents.

[Unreleased]: https://github.com/andrian-syh/roblox-best-practices-skill/compare/v3.0.0...HEAD
[3.0.0]: https://github.com/andrian-syh/roblox-best-practices-skill/compare/v2.8.0...v3.0.0
[2.8.0]: https://github.com/andrian-syh/roblox-best-practices-skill/compare/v2.7.0...v2.8.0
[2.7.0]: https://github.com/andrian-syh/roblox-best-practices-skill/compare/v2.6.0...v2.7.0
[2.6.0]: https://github.com/andrian-syh/roblox-best-practices-skill/compare/v2.5.0...v2.6.0
[2.5.0]: https://github.com/andrian-syh/roblox-best-practices-skill/compare/v2.4.0...v2.5.0
[2.4.0]: https://github.com/andrian-syh/roblox-best-practices-skill/compare/v2.3.1...v2.4.0
[2.3.1]: https://github.com/andrian-syh/roblox-best-practices-skill/compare/v2.3.0...v2.3.1
[2.3.0]: https://github.com/andrian-syh/roblox-best-practices-skill/compare/v2.2.0...v2.3.0
[2.2.0]: https://github.com/andrian-syh/roblox-best-practices-skill/compare/v2.1.0...v2.2.0
[2.1.0]: https://github.com/andrian-syh/roblox-best-practices-skill/compare/v2.0.0...v2.1.0
[2.0.0]: https://github.com/andrian-syh/roblox-best-practices-skill/compare/v1.19.2...v2.0.0
[1.19.2]: https://github.com/andrian-syh/roblox-best-practices-skill/compare/v1.19.1...v1.19.2
[1.19.1]: https://github.com/andrian-syh/roblox-best-practices-skill/compare/v1.19.0...v1.19.1
[1.19.0]: https://github.com/andrian-syh/roblox-best-practices-skill/compare/v1.18.2...v1.19.0
[1.18.2]: https://github.com/andrian-syh/roblox-best-practices-skill/compare/v1.18.1...v1.18.2
[1.18.1]: https://github.com/andrian-syh/roblox-best-practices-skill/compare/v1.18.0...v1.18.1
[1.18.0]: https://github.com/andrian-syh/roblox-best-practices-skill/compare/v1.17.2...v1.18.0
[1.17.2]: https://github.com/andrian-syh/roblox-best-practices-skill/compare/v1.17.1...v1.17.2
[1.17.1]: https://github.com/andrian-syh/roblox-best-practices-skill/compare/v1.17.0...v1.17.1
[1.17.0]: https://github.com/andrian-syh/roblox-best-practices-skill/compare/v1.16.1...v1.17.0
[1.16.1]: https://github.com/andrian-syh/roblox-best-practices-skill/compare/v1.16.0...v1.16.1
[1.16.0]: https://github.com/andrian-syh/roblox-best-practices-skill/compare/v1.15.0...v1.16.0
[1.15.0]: https://github.com/andrian-syh/roblox-best-practices-skill/compare/v1.14.0...v1.15.0
[1.14.0]: https://github.com/andrian-syh/roblox-best-practices-skill/compare/v1.13.1...v1.14.0
[1.13.1]: https://github.com/andrian-syh/roblox-best-practices-skill/compare/v1.13.0...v1.13.1
[1.13.0]: https://github.com/andrian-syh/roblox-best-practices-skill/compare/v1.12.2...v1.13.0
[1.12.2]: https://github.com/andrian-syh/roblox-best-practices-skill/compare/v1.10.6...v1.12.2
[1.10.6]: https://github.com/andrian-syh/roblox-best-practices-skill/compare/v1.9.9...v1.10.6
[1.9.9]: https://github.com/andrian-syh/roblox-best-practices-skill/compare/v1.7.7...v1.9.9
[1.7.7]: https://github.com/andrian-syh/roblox-best-practices-skill/compare/v1.5.1...v1.7.7
[1.5.1]: https://github.com/andrian-syh/roblox-best-practices-skill/compare/v1.1.7...v1.5.1
[1.1.7]: https://github.com/andrian-syh/roblox-best-practices-skill/compare/v1.0.0...v1.1.7
[1.0.0]: https://github.com/andrian-syh/roblox-best-practices-skill/releases/tag/v1.0.0
