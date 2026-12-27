# Performance: CPU, VM, and physics

Rules for writing lightweight CPU and physics Luau. For memory, network, and profiling, see [performance-profiling.md](performance-profiling.md).

## Contents

- [Start here: find what is actually slow](#start-here-find-what-is-actually-slow)
- [What costs what (relative, not measured)](#what-costs-what-relative-not-measured)
- [What the VM rewards](#what-the-vm-rewards)
- [CPU](#cpu)
- [Physics queries and contact detection](#physics-queries-and-contact-detection)

## Start here: find what is actually slow

**Measure before optimizing, always.** The [Measurement](performance-profiling.md#measurement-never-optimize-blind) section is the entry point to this file, not an appendix. An optimization chosen from a symptom you did not measure is a guess that costs readability and buys nothing.

Match the symptom to where the cost actually lives. Guessing this wrong is why "optimized" code often changes nothing:

| Symptom | Usual cause | Read |
|---|---|---|
| Client FPS low everywhere, even standing still | Rendering and instance count, not Luau | [Instances & Rendering](performance-profiling.md#instances--rendering), [device-performance.md](device-performance.md) |
| Client FPS degrades as players or entities increase | Per-entity Luau, or replication volume | [CPU](performance.md#cpu), [Network](performance-profiling.md#network) |
| Server lag, high ping for everyone at once | Server physics (unanchored parts, Humanoids) or outbound replication | [Physics queries and contact detection](performance.md#physics-queries-and-contact-detection), [Network](performance-profiling.md#network) |
| Memory climbs across a session and never recovers | A leak: connections, or module tables keyed by Player/Instance | [Memory](performance-profiling.md#memory) |
| A spike at one moment (round start, teleport, first hit) | Bulk work in a single frame, or assets loading on demand | [device-performance.md](device-performance.md) time-slicing, plus pooling and preloading |
| Only low-end devices suffer | Memory ceiling or fill rate, not algorithmic cost | [device-performance.md](device-performance.md) |
| Stutter only when a network event fires | Payload size or a burst of remote calls | [Network](performance-profiling.md#network) |
| Ping high for everyone while client FPS looks fine | The **server** is missing its frame: check Server Jobs > Heartbeat > Steps Per Sec (capped at 60) | [Physics queries and contact detection](performance.md#physics-queries-and-contact-detection), [Network](performance-profiling.md#network) |
| Data Ping far above Network Ping | Replication queues are backed up, not the connection | [Network](performance-profiling.md#network), [device-performance.md](device-performance.md#bandwidth-per-player) |
| Crashes on low-end devices, fine elsewhere | Memory, not compute | [device-performance.md](device-performance.md#memory-on-low-end-devices) |
| Slow to get into the game | Join payload and asset loading, not runtime cost | [device-performance.md](device-performance.md#join-time) |

**Know which side pays.** A rule aimed at the wrong side is worse than no rule: rendering and input cost only the client, physics simulation and replication fan-out cost the server, and Luau costs whichever side runs it. Rules below are marked **(client)**, **(server)**, or left unmarked where both pay. Placing a client-only API in a server Script is an error, not an inefficiency.

## What costs what (relative, not measured)

When two correct designs compete, pick by order of magnitude rather than instinct. These are **relative orderings, not measurements**: they say which side of a choice to start on, and the MicroProfiler settles anything close ([Measurement](performance-profiling.md#measurement-never-optimize-blind)).

| Cheaper | Than | Why it matters in practice |
|---|---|---|
| Reading a Luau table field | Reading an Instance property | Property access crosses into the engine; cache what you read repeatedly |
| Reading an Instance property | Writing one that replicates | A write reaches every client that can see the instance, so a per-frame write is network traffic, not just CPU |
| A cached local reference | `FindFirstChild` or a deep `a.b.c.d` path per frame | Resolve once at connection time; the path does not change between frames |
| Reusing a pooled instance | `Instance.new` plus `Destroy` | Churn costs GC pressure and physics re-registration ([patterns/lifecycle.md](patterns/lifecycle.md#object-pooling)) |
| One remote carrying ten fields | Ten remotes carrying one field each | Every call has overhead beyond its payload |
| A distance or magnitude comparison | A raycast or shapecast | Reject the obvious misses with cheap math **before** paying for a cast |
| `table.clear` on a reused table | A fresh table each iteration | Same result, no allocation ([false-positives.md](false-positives.md#performance--hot-loops-define-hot-first) scopes when this is worth doing) |
| `table.concat` | `..` inside a loop | Repeated concatenation allocates a new string every time |

**Order guards cheapest-first.** A handler that raycasts before checking whether the target is even in range has already paid the expensive question to answer the cheap one. This applies to validation too: type check, then ownership, then anything that touches the world.

## What the VM rewards

From Luau's own performance documentation: these are properties of the implementation, not heuristics.

- **Constant field names hit the inline cache.** Luau predicts the hash slot for `t.field` and corrects itself at runtime. `t[key]` with a computed key cannot be predicted, so a hot loop indexing by a variable pays every time where the dotted form does not.
- **`#t` is effectively constant-time**: the length is cached and the element at `#t` is guaranteed to live in the array part. Caching `#t` into a local before a loop is a micro-optimization, not a requirement.
- **`ipairs`, `pairs`, and generalized `for ... in` all have specialized bytecode** with no per-iteration function call. This is the implementation reason the skill never flags `pairs`/`ipairs` ([false-positives.md](false-positives.md)).
- **Preallocate when the size is known:** `table.create(n)` or a literal with every field present beats growing a table field by field.
- **`loadstring`, `getfenv`, and `setfenv` force dynamic deoptimization** for the enclosing script. Their cost is not the call: it is everything around them getting slower.
- Values are 16 bytes (tagged storage, not NaN-boxing), and `vector` is a native 32-bit 3-wide SIMD type rather than a table, which is why `vector` math is cheap and a `{x, y, z}` table is not ([luau-language.md](luau-language.md#standard-library-recent-additions)).

## CPU

- **Hoist out of hot loops.** Anything inside `RunService` callbacks, `while` loops, or per-entity iteration must not: create tables/closures, concatenate strings, call `Instance:FindFirstChild`/`WaitForChild`/`GetChildren`, or index deep Instance paths. Resolve references once in VARIABLES or at connection time. What counts as a *hot* path, and which allocations are genuinely irreducible, is defined in [false-positives.md](false-positives.md#performance--hot-loops-define-hot-first): hoist only what can be hoisted, and reuse with `table.clear` when a per-iteration table is unavoidable.
- **Cache repeated lookups.** `local floor = math.floor` matters only in extreme hot paths; caching *Instance* lookups and *attribute reads* matters everywhere.
- **Put work on the right scheduler phase.** The frame runs `PreAnimation`, `PreSimulation`, physics, `PostSimulation`, `PreRender`/`BindToRenderStep`, and render, in that order, and the phase decides whether your work is seen or overwritten:
  - **`PreSimulation`** for gameplay logic that *feeds* physics (applying a velocity), and for **`Motor6D.Transform` writes**: Animators overwrite transforms written later in the frame.
  - **`PostSimulation`** (`Heartbeat`) for logic that *reacts* to physics results, such as reading a resulting position. This is where general gameplay logic belongs.
  - **`PreRender`/`BindToRenderStep`** only for camera and input-dependent visual work, client-side. It blocks the frame.
  (Naming note: `Heartbeat` = `PostSimulation`, `RenderStepped` = `PreRender`, `Stepped` = `PreSimulation`: either name is acceptable; never flag one as wrong.)
- **`RunService:BindToSimulation(callback, frequency, priority)`** is for *fixed-rate physics/prediction code*: it requires `Workspace.UseFixedSimulation`, `frequency` is an `Enum.StepFrequency` (always pass it: the documented 60 Hz default is still rolling out), and the callback errors if it touches unsynchronized properties/methods. **Whether to use it depends on the place's authority mode:**
  - **Without Server Authority (the default):** do **not** use it for general gameplay logic: accumulate `deltaTime` on `Heartbeat` instead.
  - **Under Server Authority:** it is **required** for custom gameplay logic that must take part in the fixed simulation and client resimulation.

  Establish the mode before recommending or flagging either way ([server-authority.md](server-authority.md)).
- **`RunService:BindToAnimation(...)`** runs *before* Animators update when `Workspace.UseFixedSimulation` is on, the fixed-rate counterpart of `PreAnimation`. Use it to prepare animation parameters, never for joint offsets: the Animator then overwrites every `Transform` written there. Without fixed simulation it runs just before the `BindToSimulation` callbacks, so assume no order against animation. Keep general gameplay on `PostSimulation`. Its maturity and exact signature are in [currency/engine-physics-world.md](currency/engine-physics-world.md): confirm both before writing it, because it is newer than the phase model above.
- **Throttle naturally-slow work.** AI targeting, proximity scans, leaderboard sorts don't need 60 Hz. Accumulate `deltaTime` and run at 5 to 10 Hz, or stagger entities across frames (process `i % N == frame % N`).
- **Use the right primitives:** `vector`/`Vector3` math over per-component arithmetic; `buffer` for binary data and large numeric arrays; `table.create(n)` when the final size is known; `table.clear()` to reuse tables instead of reallocating.
- **`table.freeze` a metatable that is never mutated.** Beyond the immutability it already buys, a frozen metatable makes metamethod *lookup* substantially cheaper, which pays off exactly where metatable OOP is hottest: `__index` on a class table resolved once per method call. Freeze the class table after its methods are defined, not the instances. The same engine work cut general metamethod dispatch cost and made dynamic-key table access (`t[x]`) measurably faster in both directions, so a table keyed by a runtime value is less of a penalty than it used to be. Two consequences worth knowing: `table.create(N)` followed by a non-numeric key assignment no longer discards the pre-allocated array part, so mixed tables keep their reserve; and none of this changes what is correct, only what is cheap, so do not restructure working code for it.
- **String building:** collect into a table and `table.concat`, or use interpolation backticks; never `..` in a loop.
- **Native codegen & compiler optimization:** for genuinely compute-heavy ModuleScripts (procedural generation, pathfinding math, raycast batches), add `--!native` (or the `@native` function attribute for specific hot functions). Don't scatter `--!native` everywhere: native code generation increases code size and memory footprint.
- **FastCluster & Avatar Hierarchy Stability:**
  - For procedural animations, update `Motor6D.Transform` (on `PreSimulation`, or an Animator will overwrite it) instead of `JointInstance.C0` or `JointInstance.C1`, which triggers full FastCluster rebuilds every frame.
  - **R15 characters under the Avatar Joint Upgrade** (forced on for every R15 game, date in [currency/engine-physics-world.md](currency/engine-physics-world.md)) have `AnimationConstraint` joints, not `Motor6D`s. Multiply the offset into `AnimationConstraint.Transform` after the Animator has run: in `RunService.PreSimulation`, or in `RunService:BindToSimulation` when `Workspace.UseFixedSimulation` is on. Skip the frame when `Animator.EvaluationThrottled` is true, or the offset stacks. `Transform` does not persist, so keep procedural state in your own variables, and never animate `Attachment.CFrame` instead. Find joints by class (`IsA("AnimationConstraint")`), never by assuming `Motor6D`. R6 rigs and standalone NPCs keep their `Motor6D`s.
  - Skinned MeshParts in a Model without a Humanoid use spatial FastClusters, which rebuild whenever the parts move; embedding a `Humanoid` overrides this behavior and forces a single, unified FastCluster for the Model.
  - Avoid adding, removing, or re-scaling parts inside avatar hierarchies at runtime during gameplay.
- **Parallel Luau & Actor Model:** reserved for compute-heavy, embarrassingly-parallel workloads (raycast batches, noise generation, procedural terrain/chunk calculations, heavy spatial AI).
  - **Hierarchy prerequisite:** the running script **must be a descendant of an `Actor`** instance (or bind via `Actor:BindToMessageParallel`) for multi-threading to take effect; calling `task.desynchronize()` in a regular script outside an Actor does nothing useful.
  - **Thread-safety split:**
    - **Four documented safety levels, not two.** Every API carries one: **Unsafe** (never in parallel), **Read Parallel** (read-only in parallel), **Local Safe** (read/write within the same actor; other actors may only read), and **Safe** (read/write across actors). The engine's thread-safety reference is the authority for a given member; the shapes below are the common cases.
    - **ReadParallel / Safe:** `workspace:Raycast`, spatial bounds reads, instance property reads, pure math/geometry, `buffer` operations, and `SharedTable` reads/writes are safe to execute concurrently in the parallel phase (`task.desynchronize()`). `SharedTable` is the thread-safe structure for results several actors update, and its updates are atomic.
    - **Unsafe (Serial only):** DataModel mutation (changing `CFrame`, `Parent`, creating/destroying Instances, `workspace:BulkMoveTo`, `Terrain:WriteVoxels`) is unsafe in parallel and throws errors or creates race conditions. **`require()` cannot be called during a parallel phase**: resolve every module in serial before desynchronizing.
    - **Entering parallel:** `task.desynchronize()` from inside an `Actor`, `signal:ConnectParallel(callback)` for a signal handler, or `Actor:BindToMessageParallel(name, callback)` for actor messages. The engine's thread-safety documentation is the authority on whether a specific API is callable in parallel; the split above is the shape, not the whole list.
  - **Execution pattern (compute in parallel, then write in one serial batch):**
    1. Call `task.desynchronize()` to enter parallel execution.
    2. Perform heavy calculations, spatial reads, or raycasts.
    3. Store computed results in a local buffer or `SharedTable`.
    4. Call `task.synchronize()` to return to the serial main thread.
    5. Batch-apply mutations to the DataModel (e.g. `workspace:BulkMoveTo` for moving multiple parts in one go).
  - **Anti-patterns to avoid:**
    - *Chatty sync/desync:* repeatedly switching between parallel and serial phases inside small loops introduces context-switching overhead that negates multi-core gains.
    - *Thread contention:* do not let hundreds of individual entity scripts independently call `task.synchronize()` in the same frame to update their own parts. Instead, aggregate work into a central coordinator or batch mover.
    - *An actor per entity:* more actors is not more speed. Pick a granularity you can still reason about, and never parent an `Actor` under another `Actor`.
    - *A long computation is still long in parallel:* the parallel phase has to finish before the frame does, so slicing across frames still applies ([device-performance.md](device-performance.md#time-slicing-bulk-work)).

## Physics queries and contact detection

Contact detection is where a working feature turns into a lagging server, and the cost is paid by the **server** for anything gameplay-authoritative.

- **`Touched` is a trigger, not a hit test.** It fires from physics contacts, so it misses fast movers that pass through a part between steps, fires repeatedly while two parts rest together, and gets expensive when many parts have handlers. Keep it for coarse triggers where a miss is acceptable (a lava pad, a checkpoint), and debounce per pair. For anything that grants damage, currency, or progress, **query deliberately instead**.
- **Query instead of waiting to be told.** `workspace:Raycast`, the shapecasts (`Blockcast`, `Spherecast`, `Shapecast`), and the bounds queries (`GetPartBoundsInBox`, `GetPartBoundsInRadius`, `GetPartsInPart`) ask the exact question at the exact moment, which is both cheaper and easier to validate server-side. `Region3` is superseded by the bounds queries.
- **Reuse the params object.** `RaycastParams`/`OverlapParams` created inside a per-frame callback is the hoisting rule ([CPU](performance.md#cpu)) in its most common disguise. Build one at connection time and reuse it. Assigning `FilterDescendantsInstances` **copies the table**, so rebuild that list only when the filtered set actually changes, never once per cast.
- **Filter in the query, not in Luau.** A collision group or a filter list applied by the engine skips parts before they cost anything; a loop that discards unwanted results afterwards has already paid for them. Cap bounds queries with `OverlapParams.MaxParts` so a crowded moment cannot return an unbounded list.
- **Take parts out of the broadphase entirely.** `CanQuery = false` and `CanTouch = false` remove a part from raycasts and touch events; `CanCollide = false` removes it from collision resolution. Decoration should have all three off ([Instances & Rendering](performance-profiling.md#instances--rendering)).
- **Keep physics on adaptive stepping.** `Workspace.PhysicsSteppingMethod` defaults to `Adaptive`, which assigns each assembly 240, 120, or 60 Hz by need; `Fixed` runs everything at 240 Hz for maximum stability and maximum cost. It is **not scriptable**: it is set in Studio, so a recommendation here is a Studio change for the user to make, never a line of code. Watch the island distribution across the three rates in the MicroProfiler.
- **Humanoids are not free (server).** Each `Humanoid` runs a state machine, and a server holding many NPC Humanoids pays for all of them continuously. Disable the states an NPC never uses with `Humanoid:SetStateEnabled`, and for simple movers consider no Humanoid at all ([patterns/lifecycle.md](patterns/lifecycle.md#humanoid-vs-the-character-controller-library)).
- **In review, an existing `Touched` trigger is not a finding on its own.** It is the right tool for coarse triggers, and allocations inside its callback are not hot-path findings ([false-positives.md](false-positives.md#performance--hot-loops-define-hot-first)). Report it only where a concrete failure follows: a fast projectile passing through, or a reward granted on an unvalidated contact.
- **A client-side query is a prediction, never a verdict.** Cast on the client for responsiveness if you must, but the server casts again before anything is granted ([security.md](security.md#movement--physics-sanity-checks)).

