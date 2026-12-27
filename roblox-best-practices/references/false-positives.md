# False-positive guardrails: severity and carve-outs

Anti-false-positive filter for review mode. For regression examples that must pass clean, see [false-positives-regression.md](false-positives-regression.md).

## Contents

- [Severity taxonomy (use these three words everywhere)](#severity-taxonomy-use-these-three-words-everywhere)
- [Confidence gate (all four must pass before reporting)](#confidence-gate-all-four-must-pass-before-reporting)
- [Guardrails by category](#guardrails-by-category)

## Severity taxonomy (use these three words everywhere)

Every finding carries exactly one severity. This is the shared vocabulary for SKILL.md review mode, [verification.md](verification.md), and the Review Checklist.

| Severity | Meaning | What qualifies | Action |
|---|---|---|---|
| **Blocker** | Security hole, data loss, or a guaranteed leak | Unvalidated remote acts on client input; `PlayerAdded` state with no removal path; `SetAsync` overwrite that drops concurrent writes; secret in a client-visible location | Report; fix if asked |
| **Correctness** | A real bug with a concrete failure scenario | Deprecated API that changes behavior; use-after-yield of a departed player; paired writer/reader that genuinely diverge | Report the inputs and the wrong outcome they lead to |
| **Advisory** | Style, layout, or micro-optimization | Section-layout deviation; missing doc comment on a trivial private helper; `FireAllClients` where a targeted list would do; a discouraged-but-functional API | **Propose** as a suggestion; never report as a violation, never silently rewrite |

If a finding cannot be placed above **Advisory**, it is a suggestion the user is free to decline, not a defect. When in doubt about severity, it is Advisory.

### Severity calibration: near-miss pairs

Severity follows the *context*, not the pattern. These pairs decide most mis-severed findings:

| Shape | This context | That context |
|---|---|---|
| Attribute holding player state | Public display state (nameplate, round timer, a balance already on the leaderboard): not a finding | State the design keeps hidden (an enemy's cooldowns, a damage multiplier, an unrevealed roll): **Correctness**: every client can read it. Never Blocker, since a client cannot write it back |
| `SetAsync` on a key | Hot key with concurrent server writers: **Blocker/Correctness** (lost updates) | Per-player key written from one code path: Advisory at most (prefer `UpdateAsync` going forward) |
| Connection created per spawn/event | Cleared in `CharacterRemoving`/`PlayerRemoving`/a bag: fine | Owner outlives the object with no teardown anywhere: **Blocker** if unbounded per join |
| Deprecated API in touched code | On the path this task modifies: **Correctness**, propose replacement | Untouched legacy far from the change: Advisory mention at most; never refactor unasked |
| Missing validation | Client-reachable remote or teleport data: **Blocker** | Server-to-server bindable or module call: not a finding |
| Loop with `task.wait(N)` | Scheduled periodic work (autosave, AI cadence): fine | Polling a condition a signal already reports (`while not ready do task.wait() end`): **Correctness** |
| `GetAsync` after a write | Reading current state in normal flow: fine, the four-second cache is harmless there | Verifying whether a **failed** write landed, or deciding a refund, without `UseCache = false`: **Correctness** (the cache can confirm a value that never saved) |
| `DragDetector` moving a part | `RunLocally = false`, the default, with the server handling the result: fine | `RunLocally = true` with the resulting position trusted and no validating remote: **Blocker** |
| Client-side interaction instance | `ProximityPrompt` firing a cosmetic or idempotent effect: fine | A prompt or `ClickDetector` granting currency, items, or progress with no server-side distance and state re-check: **Blocker** |
| `if value then` on a number or string | Testing for presence where `0` and `""` are both impossible: fine | Guarding a count, a balance, or user text where zero or empty is a real case: **Correctness** ([luau-language.md](luau-language.md#values-truth-and-coercion)) |
| Table sent through a remote | Plain arrays and string-keyed dictionaries: fine | A mixed table, a `nil` inside one, or an object whose metatable the receiver relies on: **Correctness**, it arrives changed |

## Confidence gate (all four must pass before reporting)

The four-step filter lives in [verification.md](verification.md); do not duplicate it, apply it:

1. Traced **both sides** of any paired logic and found a divergent outcome.
2. Considered that the odd-looking shape is **intentional** (checked usage sites / header contract).
3. Have a **concrete failure scenario** (the inputs or state, and the wrong result), not "could maybe fail".
4. **Verified the API** against the target environment (see [currency/engine-physics-world.md](currency/engine-physics-world.md)), not from memory.

A finding that fails any step is not reported. Blocker-severity items still pass the gate; severity is *how bad*, the gate is *whether it is real*.

## Guardrails by category

### Performance / hot loops: define "hot" first

Non-Negotiable #3 forbids avoidable per-frame garbage. It only bites on a **hot path**. Classify before flagging:

| Hot (allocation/lookup may be a finding) | Not hot (leave it alone) |
|---|---|
| Body of `RunService.Heartbeat`/`PreRender`/`Stepped`/`PostSimulation` | `Touched`, `OnServerEvent`, `GetPropertyChangedSignal`, attribute/tag signals |
| Per-entity work *inside* one of those callbacks | `PlayerAdded`, `CharacterAdded`, per-round, per-purchase setup |
| A tight `while` loop with no `task.wait` between iterations | A timed loop (`while task.wait(N)`) at autosave/AI cadence |
| A `BindToSimulation` callback | Module-load / `Init()` / bootstrap |

Two conditions must **both** hold to flag: (a) the code is on a hot path, **and** (b) the allocation or lookup can actually be hoisted or reused. If the value genuinely differs every iteration and cannot be reused, it is not a violation. Where reuse is possible, suggest `table.clear` on a hoisted table rather than reporting a leak. A single unavoidable allocation per frame (e.g. one payload table for one batched remote per network tick) is not garbage.

Cold paths are exempt entirely: a `GetChildren()` scan, a table build, or a deep Instance lookup inside `PlayerAdded`, a purchase handler, or round setup runs once per event, not per frame. Never flag it.

### Cleanup / leaks: what does NOT leak

Non-Negotiable #2 requires a teardown for everything created. These already have one:

- Connections on an Instance you later `Destroy()`: destroying disconnects them.
- `:Once()` listeners: the connection is dropped *before* the handler runs, so there is nothing left to disconnect and nothing to re-enter.
- Connections made **on the character's own instances**: they die with the character model; only connections held elsewhere that merely *reference* the character need explicit teardown.
- Anything added to a trove/maid/janitor or a connection bag that has a teardown path.
- A `task.delay`/`task.spawn` whose handle is `task.cancel`ed in the owner's teardown.

Flag a leak only when the owner **outlives** the connected object **and** no teardown path exists. A per-player/per-instance table with a matching `PlayerRemoving`/`Destroying` clear is correct, not a leak.

### Security / validation: what is NOT a trust boundary

Non-Negotiable #1 and [security.md](security.md) demand validation of client input. That applies to **client-reachable inputs only**:

- **`BindableEvent`/`BindableFunction` fired on the server are not a trust boundary**: an exploiter cannot fire them; they run server-to-server. Do not demand client-style type/rate/ownership checks on a server-side bindable handler.
- Internal module function calls and server-side custom signals are not client input either.
- Values already validated upstream in the same non-yielding flow do not need re-checking at each callee (re-validation is only required across a **yield**, per Non-Negotiable #7).

Still a trust boundary, always validate: `RemoteEvent`, `RemoteFunction`, `UnreliableRemoteEvent`, teleport data, and anything derived from them. (Client-side bindables *can* be fired by that client's exploiter, but the blast radius is only that client: server decisions remain server-side.)

### Security / validation: a handler can already be complete

A remote handler that type-checks its arguments and **early-returns on bad input is complete**:

- Do not demand it also log every rejection. Silent rejection is often deliberate (an error reply helps fuzzing); logging is Advisory, and only where the team wants telemetry.
- Do not demand a reply: many actions are fire-and-forget by design.
- The skeleton in [patterns/network.md](patterns/network.md#remote-communication) is the *maximum* shape; a handler that needs only type + execute (no rate/ownership because the action is harmless and idempotent) is not missing layers.
- Do not demand `pcall` around calls that cannot yield or throw in practice: attribute reads, pure math, `table` operations. The guard rule scopes to *external/yielding* calls; guarding non-failing code is ceremony.

### Streaming: bare `WaitForChild` is often correct

- `WaitForChild` **without** a timeout on always-replicated containers (`ReplicatedStorage`, `PlayerGui`, the local player's `PlayerScripts`) is fine: those always arrive. Do not flag them.
- Only flag a missing timeout on **workspace descendants under StreamingEnabled**, where the instance may never stream in. See [patterns/network.md](patterns/network.md#streaming-streamingenabled).

### Newer APIs: do not flag what simply postdates your memory

Every engine release creates a fresh crop of "that API does not exist" false positives, and its mirror image, confidently naming members that never shipped. Check [currency/engine-physics-world.md](currency/engine-physics-world.md) before doubting any of these, and the misremembered-API catalog in [style-rules.md](style-rules.md#commonly-misremembered-apis-check-before-writing-before-flagging) before asserting in either direction:

- **`InstanceHandle` attributes**: an attribute *can* hold an Instance reference [GA]. `GetAttribute` returning a handle rather than the Instance is the design, not a bug.
- **CCL instances and properties** (`ControllerManager`, `GroundController`, `AvatarAbilities`, `StarterPlayer.LuaCharacterController`): all real. Equally, a project still using `Humanoid` is correct; `Humanoid` is not deprecated.
- **`Player:GetCameraState()`**, `GroupService:GetRolesInGroupAsync`, `game.ServerRestartScheduled`, DataStore version APIs, `Model.ModelStreamingMode`: all shipped.
- **`vector` library, `buffer.readbits`/`writebits`, `math.map`/`lerp`/`isnan`/`isinf`/`isfinite`**: all shipped Luau.
- **`const` bindings**: a real keyword, **[GA]** in Studio ([currency/luau-runtime-task.md](currency/luau-runtime-task.md)). `const MAX = 100` is not a syntax error and not a typo for `local`. Equally, **do not demand `const`**: a file using `local` throughout is correct, and converting a codebase to `const` is a stylistic sweep only the user can request.
- **`read` / `write` table members** (`{ read x: number }`), **yielding inside a custom iterator**, and **`declare extern type`**: all shipped upstream. Verify the solver before flagging the first, and never "correct" `declare extern type` back to `declare class`, which was removed.
- **The `@deprecated` attribute**: real, with optional `use` and `reason`. A project marking its own function deprecated is doing the right thing, not leaving dead code.
- **UI classes that postdate a lot of training data:** `UIFlexItem` with `FlexMode` (flex lives on `UIListLayout`, and **`UIFlexLayout` is the invented name**, not this one), `UIDragDetector` and 3D `DragDetector`, `CanvasGroup`, `Path2D`, `UIShadow`, and the whole styling system (`StyleSheet`, `StyleRule`, `StyleLink`, `StyleDerive`, `StyleQuery`). `GuiButton.SecondaryActivated` is real too.
- **Cloud members:** `OrderedDataStore:BatchGetAsync` (it throws on a standard `DataStore`), `DataStoreGetOptions.UseCache`, `DataStoreService:GetRequestBudgetForRequestType`, `HttpService:GetSecret` and the `Secret` datatype, `MemoryStoreService:GetHashMap`/`GetSortedMap`/`GetQueue`.
- **`table.clone`, `table.isfrozen`, `debug.dumpcodesize`**: all shipped.
- **`Script` with `RunContext = Client`** living in `ReplicatedStorage` or `ReplicatedFirst` is a supported modern shape, not a LocalScript in the wrong place. Equally, a project built entirely on LocalScripts is correct: `LocalScript` is not deprecated ([style-rules.md](style-rules.md#where-code-lives-and-what-runs-it)).

For style, layout, typing, authority mode, and regression examples, see [false-positives-regression.md](false-positives-regression.md).
