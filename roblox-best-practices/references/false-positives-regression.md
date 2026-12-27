# False-positive guardrails: design, tooling, and regression set

Design-decision carve-outs, regression examples that pass clean, and review-mode handling. For severity calibration and core guardrails, see [false-positives.md](false-positives.md).

### Code economy and device scalability: authoring goals, not review standards

The reuse ladder ([minimal-code.md](minimal-code.md)), the frame and device budgets ([device-performance.md](device-performance.md)), and the edge-case catalog ([edge-cases.md](edge-cases.md)) bind **what you write**. They are not a rubric for judging an existing codebase:

- Do **not** flag a project for lacking device tiers, adaptive quality, or a degradation ladder. Most experiences ship without them, and adding one is a feature the user requests, not a defect you found.
- Do **not** flag a hand-written helper as a violation because an engine API exists. Propose the replacement as **Advisory**; the team may have had a reason, and a deliberate, justified reimplementation is not a defect.
- Do **not** report a missing edge-case guard on suspicion. It is a finding only with a concrete failure scenario, exactly like every other finding: the catalog is a prompt for your own writing, not a list of things to demand.
- Do **not** flag code for being longer than you would have written it. Length alone is Advisory at most, and rewriting for brevity is an unrequested refactor.
- Do **not** turn a maturity score into findings. [evaluation-matrix.md](evaluation-matrix.md) is an audit rubric the user asks for; a dimension scoring 3 has *passed*, and the distance to 5 is headroom, not defects.
- Do **not** flag a project for hand-setting UI properties instead of adopting the styling system, or for not using `UIFlexItem`, `StyleQuery`, or `CanvasGroup`. Those are authoring recommendations for new work ([ui-crossplatform.md](ui-crossplatform.md)); converting an existing interface is a project the user chooses.
- Do **not** flag a project for lacking right-to-be-forgotten templates, observability dashboards, or Extended Services. The first is an obligation the *owner* fulfils on the Creator Hub, and the rest are operational choices: mention them once where relevant, never as defects found in code.
- Do **not** demand enterprise ceremony at toy scale: pooling below roughly once-per-second spawn rates, telemetry scaffolding, degradation ladders, lock tables in a one-script experience. Those authoring catalogs bind what you write fresh; they are not retrofit mandates against a small finished project.

### State ownership, failure policy, and locks: design decisions, not defects

Three patterns added for authoring ([patterns/data.md](patterns/data.md#one-owner-per-fact), [Failure Policy](patterns/data.md#failure-policy-what-happens-after-the-last-retry), [Serialized Operations](patterns/data.md#serialized-operations-per-owner-locks)) describe how to *write* a system. Applied backwards to existing code they generate noise, because each has a legitimate shape that looks like its own violation:

- **A second copy of a value is not automatically a divergence bug.** Caches, mirrors, and denormalized fields are common and often deliberate. It is a finding only when you can show the two copies being written independently **and** a scenario where they disagree, otherwise propose the ownership cleanup as **Advisory**.
- **Fail-open is a valid policy, not a missing guard.** A `pcall` that logs and continues is correct for cosmetics, telemetry, and optional enrichment. Do not demand a fail-closed branch without showing what the failure lets a player get away with. The one case that clears the bar on its own: a **failed data load falling through to defaults on a path that later saves**, which is Blocker severity because it destroys real data.
- **A missing lock is a finding only with a real interleaving.** Name the yield between the check and the effect, and the two callers that reach it in one frame. An operation with no yield in that window cannot interleave, and a lock added there would be ceremony. Equally, do **not** flag an existing lock as unnecessary without tracing the same path.
- **Do not propose a global lock as a fix.** Serializing all players to remove one player's race is a performance regression dressed as a correctness fix.
- Absent all three patterns, a small project is not defective. These matter at the scale where concurrency and data loss are real risks; a one-script experience does not need a lock table.

### External-editor project shapes are not defects

A project synced from outside Studio looks different from a Studio-native one, and none of the following is a finding.

- **`Script`/`LocalScript` throughout a Rojo project.** `emitLegacyScripts` defaults to `true`, so that is what the project file asked for. Do not "modernize" it to `RunContext`.
- **`.lua` rather than `.luau`.** Both are supported by every tool here; Argon even has a `lua_extension` switch. It is a project convention.
- **`init.luau` / `init.server.luau` / `init.client.luau`.** These make a directory into a script: correct Rojo structure, not a misnamed file.
- **No project file.** Script Sync and Azul need none. Absence is not misconfiguration, and demanding a `default.project.json` is wrong advice.
- **A flat `src/` that does not mirror service names.** The project file decides the mapping; read it before calling the layout wrong.
- **Generated `.luau` beside `.ts`, or darklua output.** That is build output. Never review it as authored code and never edit it.
- **A `--@`-prefixed comment at the top of a Luau file.** In a Lync project that line *is* the script's class and run context, and deleting it silently turns a server `Script` into a `ModuleScript`. Comment-shaped configuration is not an in-body comment ([external-editors.md](external-editors.md)).
- **A committed `Packages/` folder, or a gitignored one.** Both are defensible: `wally.lock` makes either reproducible. Not a finding in either direction.
- **Explicit property syntax in a Rojo project file** (`{"Bool": false}` rather than `true`). Implicit is preferred by Rojo's docs, but explicit is valid and sometimes required; Advisory at most, never a finding.
- **`stylua.toml` conventions that differ from this skill's formatting.** The project's formatter wins ([external-editors.md](external-editors.md)).

### Tutorial-shaped code is not a defect

Roblox's own *Coding Fundamentals* series teaches a script per button, `Touched` without a debounce, `CanTouch = false` as a cooldown, and `leaderstats` as where a value lives. A project written that way was following the official material, so it is not evidence of carelessness.

- Judge it on **consequence, not shape**: an undebounced `Touched` that grants currency is a real finding with a real scenario; the same handler playing a sound is not.
- When the user cites the tutorial, **explain the gap rather than disputing the source**: the mapping from taught shape to shipped shape is in [patterns/world.md](patterns/world.md#where-the-official-tutorials-differ-and-why).

### MCP tooling: not the code under review

How the agent drove its own tools is not part of the codebase. Do not report tool choices, MCP call sequences, or the contents of a throwaway execution snippet as findings against the project. Equally, never claim an MCP tool does not exist because it is absent from this skill's snapshot: the connected tool list is the authority ([studio-mcp.md](studio-mcp.md)).

### Authority mode: establish it before judging movement, input, or camera code

Server Authority is **off by default**. Code is only wrong *relative to the mode the place is actually in*:

- Do **not** flag a project for not using Server Authority. It carries a real server CPU cost and forces StreamingEnabled, deferred signals, and fixed simulation; declining it is a legitimate design decision.
- Do **not** flag `BindToSimulation` in a confirmed Server Authority project: it is required there for custom gameplay logic.
- Do **not** flag `UserInputService` or `ContextActionService` in a non-SA project: they are correct outside Server Authority.
- Do **not** flag manual movement plausibility checks as obsolete in a non-SA project: they are the baseline there.

Full comparison of both paths: [server-authority.md](server-authority.md).

### Typing: do not flag the project for tools it does not use

- Do not flag old-type-solver projects for lacking new-solver features (`keyof`, user-defined `type function`, `issubtypeof`): verify the solver first ([currency/luau-runtime-task.md](currency/luau-runtime-task.md)).
- A `::` cast that **follows a proven runtime check** (`value :: string` after `typeof(value) == "string"`) is a valid narrow, not a suppressed error.
- Do not add or demand `--!strict`: it is opt-in (invariant card item 8); requiring it is a user decision, and forcing it can surface false type errors against loosely-typed engine APIs.
- **A quiet `--!nonstrict` file is not a gap.** The new solver's nonstrict mode reports only *definite* runtime errors by design; silence means it found none, not that type checking is missing. Likewise `--!nocheck` is a valid project choice, not a safety violation.
- Never flag `pairs`/`ipairs`, nor `Heartbeat` vs `PostSimulation` naming: both forms are valid.
- **A new strict-mode error inside a generic function body is the analyzer catching up, not the code rotting.** Luau tightened checking of generic function bodies, so a body that uses a type parameter in a way the signature never promised (`f(nil)` where the parameter is `(T) -> T`) now errors where it once passed ([luau-language.md](luau-language.md#compiler-and-analysis-changes-worth-knowing)). When a user reports that untouched scripts started failing after an engine update, **do not report the error as a defect the author introduced, and do not suppress it with a cast.** Name the unsound assumption and fix the signature. The same update made deprecation warnings fire through union and intersection types, so a previously quiet file can light up with real deprecations that were always there.

### Deprecated vs. discouraged: do not conflate them

Only the **deprecated** column is a Correctness (or Blocker) finding. The **discouraged** column is Advisory at most.

| Deprecated (behavior/removal risk: report) | Discouraged but functional (Advisory only) |
|---|---|
| `wait`/`spawn`/`delay`, `:connect`/`:wait` lowercase | `Instance.new(class, parent)` parent-arg (a perf anti-pattern, not deprecated) |
| Body movers (`BodyVelocity`/`BodyGyro`/...) | `FireAllClients` where a targeted list would suffice |
| `Humanoid:LoadAnimation`, `Part.Velocity`/`RotVelocity` | `RemoteFunction` from client to server (fine with a timeout mindset) |
| `SetPrimaryPartCFrame`/`GetPrimaryPartCFrame`, `Camera.CoordinateFrame` | `pairs`/`ipairs` (never a finding) |
| `Player:GetRankInGroupAsync`/`GetRoleInGroupAsync` (use `GroupService:GetRolesInGroupAsync`) | |
| `GuiObject:TweenPosition`/`TweenSize`/`TweenSizeAndPosition` to `TweenService:Create`, `GuiObject.Transparency` to `BackgroundTransparency`/`TextTransparency` | `tick()` (untagged, but timezone-dependent: use `os.clock`/`os.time`) |

The `GuiObject` row carries a caveat worth stating in the finding itself: those four are tagged deprecated in the **API dump** but are not yet in the published deprecated index ([currency/ui-input-audio.md](currency/ui-input-audio.md)). Report them, and say the tag comes from the dump: an author who checks the index and finds nothing is not wrong, only reading the slower source.

### Style / layout: propose, never report

Section-header deviations, subsection ordering, naming casing, module require ordering, and missing doc comments on trivial private helpers are **Advisory**. Propose them; do not report them as violations and do not silently rewrite. Consistency within the file outranks consistency with this skill. In Adaptive mode, the confirmed project convention wins outright.

Two more shapes that look like violations:

- The `workspace` global is explicitly allowed ([style-rules.md](style-rules.md)): flagging it as service-indexing is simply wrong.
- A deliberate legacy choice (`ContextActionService` in a project that never adopted the Input Action System) is a design decision. Mention the modern alternative once as Advisory if genuinely useful, then drop it: never as a violation. Legacy chat is not such a choice: it was removed, and Roblox auto-migrated unmigrated experiences to `TextChatService` or disabled their chat ([DevForum](https://devforum.roblox.com/t/3237100)), so code that customizes it is dead code, a valid Advisory.

### Documentation Comments: one real finding, the rest Advisory

The Documentation Comment style ([section-layout.md](section-layout.md#documentation-comments-the-default-style-and-how-it-flexes)) is a **default for code you author**, not a standard you hold other people's code to. Style is adaptable by design; judging an existing codebase against this skill's default would produce a flood of noise findings.

In review the rules collapse to a single distinction:

| Situation | Severity |
|---|---|
| A description that is **factually wrong** about the contract, or documents behavior the function no longer has | **Correctness**: it will mislead the next reader into a real bug |
| A description naming the mechanism, or carrying a number/tunable/collaborator that has since drifted | **Advisory**: propose the contract-level rewrite |
| An over-length comment, a missing doc block, an em dash, formatting deviations | **Advisory** |
| A comment written in the project's own established house style, in any block form (`--[[ ]]`, `--[=[ ]=]`, `---`) | **Not a finding at all** |
| An in-body note inside code you did not write | **Not a finding at all**: never delete it; propose migrating its content into self-documenting code or the block above, once, as Advisory |
| An in-body comment in new code **this skill delivered** | **Delivery defect** against the documentation standard: fix before handing over, no proposal needed |

Do not open a review by rewriting comments. Do not count characters across a file and report the total as a violation. Never delete an existing comment to satisfy a length cap: shorten it, or leave it and propose. Do not report a project for its comment style: style adapts, and a Moonwave-documented codebase is doing it right ([section-layout.md](section-layout.md#in-body-comments-banned-self-documenting-code-instead)).


## Contents

- [Regression set: these must pass a review clean](#regression-set-these-must-pass-a-review-clean)
- [Review mode: what happens to a finding once it is real](#review-mode-what-happens-to-a-finding-once-it-is-real)

## Regression set: these must pass a review clean

If a review would flag any of these, the review is over-firing. Each is correct as written.

```lua
-- Periodic autosave: scheduling, not polling (Non-Negotiable #4 carve-out).
while task.wait(AUTOSAVE_INTERVAL) do
	DataStoreManager.SaveAll()
end
```

```lua
-- Per-frame reuse via table.clear: no new garbage each frame.
local scratch = {}

RunService.Heartbeat:Connect(function()
	table.clear(scratch)
	gatherVisibleEntities(scratch)
	render(scratch)
end)
```

```lua
--[[ Grants a combat buff to a player when an internal server system reports one. ]]
local function onBuffApplied(player: Player, buffId: string)
	Buffs.Grant(player, buffId)
end

buffAppliedBindable.Event:Connect(onBuffApplied)
```

```lua
-- Cold path setup: parent-arg is discouraged, not a violation here.
local marker = Instance.new("Part", workspace.Markers)
```

```lua
-- Always-replicated container: bare WaitForChild is correct.
local hud = player:WaitForChild("PlayerGui"):WaitForChild("HUD")
```

```lua
-- One-shot listener that self-disconnects: not a leak.
part.Touched:Once(function(hit)
	triggerOnce(hit)
end)
```

```lua
-- Cast after a proven check: a valid narrow, not a suppressed error.
if typeof(payload) == "string" then
	local text = payload :: string
	handle(text)
end
```

```lua
--[[ Preloads a purely cosmetic sound; skipping it on failure costs polish, never gameplay. ]]
pcall(function()
	ContentProvider:PreloadAsync({ decorativeSound })
end)
```

```lua
-- const binding: a real keyword, [GA] in Studio, and equally NOT demanded of files using local.
const MAX_RETRIES = 3
```

```lua
-- Flex on the list layout plus a per-child item: the real API.
-- There is no UIFlexLayout class, and this is not it.
local layout = Instance.new("UIListLayout")
layout.FillDirection = Enum.FillDirection.Horizontal
layout.HorizontalFlex = Enum.UIFlexAlignment.SpaceBetween
local flexItem = Instance.new("UIFlexItem")
flexItem.FlexMode = Enum.UIFlexMode.Fill
```

```lua
-- Authoritative read after a failed write: UseCache = false is the point,
-- not defensive ceremony to strip.
local options = Instance.new("DataStoreGetOptions")
options.UseCache = false
local ok, stored = pcall(store.GetAsync, store, key, options)
```

```lua
-- Non-yielding UpdateAsync transform: the yield-free body is required,
-- not an oversight to "improve" with a wait.
store:UpdateAsync(key, function(old)
	local profile = old or Defaults()
	profile.coins += amount

	return profile
end)
```

```lua
-- vector library helpers: shipped Luau, not hand-roll bait.
local dir = vector.normalize(target - origin)
local clamped = vector.clamp(dir, minVec, maxVec)
```

```lua
-- InstanceHandle [GA] attribute: GetAttribute returning a handle whose Get() is
-- nil while the target streams in is the design, not a bug to flag.
local target = marker:GetAttribute("Target")
local resolved = target and target:Get()
```

```lua
-- Verified accessibility reads: PreferredTextSize/ViewportDisplaySize are real members.
-- Reading them is correctness, not ceremony.
applyScale(GuiService.PreferredTextSize)
GuiService:GetPropertyChangedSignal("PreferredTextSize"):Connect(applyScale)
```

```lua
-- Shipped but undocumented: present in the API dump, absent from create.roblox.com.
-- Not a fabrication, not a finding. Confirm against the dump before ever calling a
-- member nonexistent. The docs site trails the engine by weeks.
local visits = MemoryStoreService:GetDistributedCounter("Visits")
```

## Review mode: what happens to a finding once it is real

The gate above decides **whether** a finding is real; the taxonomy decides **how bad**. This section covers what to do with it. It does not restate either: apply them.

- **Blocker / Correctness**: violations of the Non-Negotiable Runtime Rules and misused deprecated APIs are reported (and fixed if asked). Apply those rules *as scoped*: the exceptions written into them (periodic loops, cold-path allocations, small state snapshots) are not violations, and discouraged-but-functional APIs are not deprecated ones.
- **Advisory**: layout and naming deviations, require ordering, and missing doc comments on trivial private helpers are **proposed**, never reported as violations and never silently rewritten. The user decides.
- **Never reformat code unrelated to the request.** Consistency within the file beats consistency with this skill.
- **Deliver the severity with the finding.** A list of observations without severities forces the user to triage what you were asked to triage.

