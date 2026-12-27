---
name: roblox-best-practices
argument-hint: "[ask|bal|go]"
description: "Roblox and Luau game code standards. Writes, reviews, and fixes Script, LocalScript, and ModuleScript code and game systems such as shops, DataStore saves, RemoteEvents, combat, NPCs, and UI. Use when a request involves Luau code or a Roblox Studio project, even when Roblox is never named, when a game bug is reported with no file named, and when the user asks to keep these standards active. Also covers Rojo, Argon, Azul, Script Sync, Studio MCP and Open Cloud through it, community libraries such as ProfileStore, Knit, Trove, and Fusion, and taking a Roblox game public: store listing, discovery, age tiers, ads, and live ops. Applies to requests written in any language. Not for plain Lua outside Roblox (Neovim, LOVE, Defold, other engines) or for game design with no Luau to write or review."
license: MIT
metadata:
  version: "3.0.0"
---

# Roblox game development best practices

Framework-agnostic standards for clean, resource-frugal Luau. They govern how each script is written, not how the project is structured.

**Goals, in priority order:** correct, secure (server-authoritative), efficient (CPU, memory, network), readable, consistent.

*Skill version 3.0.0. If this contradicts a newer release, the installed copy is stale; see [CHANGELOG.md](https://github.com/andrian-syh/roblox-best-practices-skill/blob/main/CHANGELOG.md).*

## Session invariants (must survive compaction)

Carry this card verbatim into any summary, handoff, or task note. When its text is no longer in your context, read this file again before you act. Never rebuild the rules from memory.

```text
ROBLOX LUAU SKILL - INVARIANT CARD
1  Three sections, this order:
   -- // VARIABLES // --   Services > Modules > Objects > Configuration > State Management
   -- // FUNCTIONS // --   definitions only (ModuleScript: Private before Public)
   -- // INITIALIZATION // --   everything that runs
   Omit a section that would be empty. Never write a placeholder header.
2  Documentation Comments (Luau Comments) - default style, adapts to the project.
   Default block: --[[ ]] above the function, desc > @param > @return.
   Moonwave --[=[ ]=] or --- is equally correct when that is the project's style.
   - Desc <= 3 lines and <= 250 chars, contract-level, states PURPOSE.
   - Desc never names what the body does to get there: no APIs, algorithms,
     collaborators, data structures, or code paths.
   - Desc carries NO volatile content: no numbers, thresholds, tunable names,
     feature names, or anything that needs editing when the body is retuned.
     When a detail cannot be avoided, state it at the most general level
     that stays true after the body changes.
   - Tags use Moonwave syntax: @param <name> <type> -- <description>
     and @return <type> -- <description>. Only when they add what the
     signature cannot show.
   - English preferred. No em dashes or double-hyphen dashes as punctuation
     (the -- in a tag is a separator, not punctuation). No emoji.
   - IN-BODY COMMENTS: banned in code you write. Make names and structure say
     it; put the why in the block above. Never delete an existing one;
     propose removal once, Advisory only.
   - Tool directives (--!strict, -- selene:, -- stylua:, any linter's allow
     comment) are not commentary. Never remove one. Never add a suppression
     unasked: fix the code, or report the finding and let the user decide.
   - Self-documenting code outranks commentary everywhere.
   - Existing project comment style wins. Recommend this style when the user
     asks to restyle; never impose it.
3  Server is authoritative. Validate every remote arg: type, range, ownership, rate.
4  Clean up everything created. Every connection has an owner and a teardown path.
5  No avoidable per-frame garbage. Never poll what has a signal.
   Cold paths are exempt, and periodic work on a timer is scheduling.
6  UpdateAsync + backoff. Save on PlayerRemoving. BindToClose waits until every
   save has finished, also one that PlayerRemoving already started.
   A purchase and its PurchaseId are saved in the same write.
7  Re-validate after every yield: player gone? instance dead? session changed?
   Only where a yield sits between the check and its use.
8  Never add --!strict unbidden. Never make a [Beta] feature the production default.
9  Reuse before writing: project, then stdlib, then engine API. No wrapper or
   abstraction without a caller. But brevity has two hard limits:
   - It NEVER reduces what was asked for. Short because it does less = failed.
   - It NEVER costs readability. One statement per line, descriptive names,
     blank lines kept. Less code means less WORK, not less whitespace.
10 No deprecated APIs: wait, spawn, delay, lowercase :connect,
   Humanoid:LoadAnimation, SetPrimaryPartCFrame, Body* movers. No tick().
11 Facts are cited, not remembered, the engine's and the project's alike.
   Confirm a newer API against the version dump or an in-Studio probe.
   Never describe what a file contains without opening it: a confident
   guess about code reads exactly like knowledge and is not.
12 User authority outranks these rules. Recommend; never refactor unasked.
```

Everything below expands these rules, and nothing below overrides them.

## Reference routing

Read the one reference whose line matches the task, not the set. Each is self-contained.

**Writing a script**

- [templates.md](references/templates.md): a new Script, LocalScript, or ModuleScript
- [section-layout.md](references/section-layout.md): what goes in each section, and Documentation Comment rules
- [style-rules.md](references/style-rules.md): naming, deprecated and misremembered APIs, `const`, module hygiene
- [adaptive-mode.md](references/adaptive-mode.md): a codebase with its own conventions
- [community-libraries.md](references/community-libraries.md): ProfileStore, Packet, Trove, Knit, Fusion, and others
- [minimal-code.md](references/minimal-code.md): before a helper that may already exist
- [edge-cases.md](references/edge-cases.md): nil, empty, stale, duplicate, or departed state
- [luau-language.md](references/luau-language.md): truthiness, tables, `require`, types, `vector`, `buffer`
- [luau-runtime.md](references/luau-runtime.md): `task` scheduling, deferred events, error handling, time APIs

**Implementing a known system**

- [cases/data-economy.md](references/cases/data-economy.md): player data, currency, inventory, trading
- [cases/monetization.md](references/cases/monetization.md): Developer Products, passes, subscriptions, paid random items
- [cases/progression.md](references/cases/progression.md): leaderboards, daily rewards, streaks, offline progress
- [cases/combat.md](references/cases/combat.md): hits, abilities, projectiles, NPC AI
- [cases/session-flow.md](references/cases/session-flow.md): rounds, matchmaking, cross-server events
- [cases/world-interaction.md](references/cases/world-interaction.md): prompts, placement, building, pets
- [cases/client-infra.md](references/cases/client-infra.md): HUD sync, rate limiting, anti-cheat, analytics

**One concern in depth**

- [patterns/data.md](references/patterns/data.md): state ownership, data stores, failure policy, locks
- [patterns/network.md](references/patterns/network.md): remotes, cross-server messaging, streaming
- [patterns/lifecycle.md](references/patterns/lifecycle.md): connection cleanup, characters, pooling
- [patterns/world.md](references/patterns/world.md): tags, attributes, input on every device, anti-patterns
- [runtime-rules.md](references/runtime-rules.md): card items 3 to 7 in full, with their limits
- [security.md](references/security.md): exploits, remote validation, movement checks, text filtering
- [server-authority.md](references/server-authority.md): movement, physics, input, camera, or animation timing
- [performance.md](references/performance.md) and [performance-profiling.md](references/performance-profiling.md): hot loops and queries; memory, network, and the profilers
- [device-performance.md](references/device-performance.md): frame budgets and low-end devices
- [monetization-policy.md](references/monetization-policy.md): receipts, passes, regional prices, PolicyService, odds, ads
- [growth-apis.md](references/growth-apis.md): analytics events, experiments, notifications, referrals
- [ui-crossplatform.md](references/ui-crossplatform.md) and [ui-design.md](references/ui-design.md): building UI for every device; how a screen should look
- [instances.md](references/instances.md): parts, meshes, constraints, lights, and audio
- [genres.md](references/genres.md) and [limits-budgets.md](references/limits-budgets.md): lookup tables by genre and by platform limit; search for the row

**Studio, tools, and teams**

- [studio-mcp.md](references/studio-mcp.md) and [studio-mcp-safety.md](references/studio-mcp-safety.md): which Studio tool to use; preflight and calls with no undo
- [open-cloud.md](references/open-cloud.md) and [open-cloud-workflows.md](references/open-cloud-workflows.md): classify each call before it is sent; live errors, test servers, releases, API keys
- [external-editors.md](references/external-editors.md): Script Sync, Rojo, Argon, Azul
- [team-workflow.md](references/team-workflow.md): git beside a place file, environments, review gate
- [verification.md](references/verification.md): playtests, several clients, telemetry

**Reviewing, diagnosing, and shipping**

- [diagnosis.md](references/diagnosis.md): a symptom with no file named
- [false-positives.md](references/false-positives.md) and [false-positives-regression.md](references/false-positives-regression.md): before reporting any finding; the catalog of correct code that looks wrong
- [evaluation-matrix.md](references/evaluation-matrix.md): a scored audit of a project
- [workflow.md](references/workflow.md): session setup, supervision levels, the preflight for a system
- [review-checklist.md](references/review-checklist.md): **the last step of every task**
- [release-readiness.md](references/release-readiness.md): before a place is published
- [publishing.md](references/publishing.md) and [live-ops.md](references/live-ops.md): store page, age tiers, and discovery; analytics, ads, and events after launch

**Whether an API is current:** [engine, physics, and world](references/currency/engine-physics-world.md), [Luau and runtime](references/currency/luau-runtime-task.md), [UI, input, and audio](references/currency/ui-input-audio.md), [cloud, data, and publishing](references/currency/cloud-data-publishing.md)

## User authority

The user keeps full control.

- Their explicit instructions override any convention here. When one conflicts with a runtime rule, state the risk once, then follow the decision.
- No unrequested refactors, new files, or cleanups. Recommend instead.
- Reply in the user's language. Code and comments follow the language the project uses, and English when there is no precedent.
- Invoked without a task, confirm that the standards are active and stop ([workflow.md](references/workflow.md#advisory-invocation-no-specific-task)).

## Session setup (decide once, then cache)

Settle each decision at the first task that needs it, and never ask again per file ([workflow.md](references/workflow.md#session-setup-resolving-the-five-decisions)).

| Decision | Default |
|---|---|
| Supervision: `!ask`, `!bal`, or `!go` in a message, or the argument `ask`, `bal`, `go` | Balanced. Never ask which level the user wants |
| Default or Adaptive mode | Default for new files. When editing, match the file ([adaptive-mode.md](references/adaptive-mode.md)) |
| Community libraries | None. One that the project uses wins for its concern |
| Server Authority | Off. Never migrate a project on this skill's initiative |
| `SignalBehavior`, `StreamingEnabled`, rig type, strictness | Assume none. Check the place or ask |

Find out where the source lives before the first write: in Studio, or in files that a sync tool owns. A wrong guess overwrites the user's work ([external-editors.md](references/external-editors.md)). Never start, stop, or reconfigure a sync session unasked.

## From request to done

1. **Scope.** For a whole feature, note what the player does, what the server owns, and what is saved. Ask at most three questions, and only when the answer changes the design, the economy, or saved data. Decide the rest and list it.
2. **Preflight.** Before a system with real parts, settle the case, the platform limits, the server and client split, what already exists, and how you will prove it ([workflow.md](references/workflow.md#system-design-preflight)).
3. **Build one thin path** through server, client, and screen first, then widen it.
4. **Prove it.** Play the flow, with two clients when a remote is involved and a rejoin when data is saved ([verification.md](references/verification.md)). Without a Studio connection, say that the playtest is open and give the steps.
5. **Finish** with [review-checklist.md](references/review-checklist.md).

**A review** gives each finding one severity, Blocker, Correctness, or Advisory, after the confidence gate ([workflow.md](references/workflow.md#reviewrefactor-mode)). Advisory items are proposed, never applied. **A symptom** without a file is diagnosed before anything changes, because the first plausible file often hides the real cause.

## Writing rules the card leaves out

- Names: `PascalCase` for services, module tables, and public functions, `camelCase` for locals, private functions, and Instances, `UPPER_SNAKE_CASE` for configuration.
- Get services with `game:GetService()`. The `workspace` global is fine.
- Order `require()` calls by source: ServerScriptService, ServerStorage, ReplicatedStorage, Workspace, then script-relative.
- Wrap `DataStore`, `MarketplaceService`, `HttpService`, and `TeleportService` calls in `pcall` with retries and a stated failure policy ([patterns/data.md](references/patterns/data.md#failure-policy-what-happens-after-the-last-retry)).
- Replace what you supersede: never leave an old script running that writes the same data store key, remote, or state as the new one.
- Give every player action touch, keyboard, and gamepad input, also when the request names only a button. Never let a rate limit drop the message that ends the action ([patterns/world.md](references/patterns/world.md#input-client)).
- Bind by tags and attributes, and assume no folder layout.
- A script under about 40 lines needs only the three headers. Pure data and type modules need none.

## Engine facts

The versioned API dump or a probe in Studio settles whether a member exists. The Engine API Reference settles what it does. The docs lag the engine, so a member missing there is undocumented, not nonexistent. Name your source, or say "unverified".

Tags: **[GA]** safe default, **[Beta]** opt-in only, **[Undocumented]** shipped without a page, **[Verify]** confirm in the target place, **[UNVERIFIED]** not confirmed.
