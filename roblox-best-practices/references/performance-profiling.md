# Performance: memory, network, and profiling

Rules for memory retention, network budgets, rendering, and measurement. For CPU, VM optimization, and physics queries, see [performance.md](performance.md).

## Contents

- [Memory](#memory)
- [Network](#network)
- [Instances & Rendering](#instances--rendering)
- [Measurement (never optimize blind)](#measurement-never-optimize-blind)

## Memory

- **Instances:** `Destroy()` everything you spawn when done. Destroying an Instance disconnects its connections and unparents descendants: it is the cheapest cleanup primitive. Never just `.Parent = nil` something you mean to discard.
- **Player & Character Lifecycle:** with `Workspace.PlayerCharacterDestroyBehavior` at `Enabled` (which `Default` is rolling out to, per api-currency), the engine destroys the `Player` a few seconds after `PlayerRemoving` handlers run and the character right after `CharacterRemoving` ([currency/engine-physics-world.md](currency/engine-physics-world.md)). Under `Disabled`, a temporary opt-out, they stay alive while connections reference them; clean up explicitly with `task.defer(character.Destroy, character)`.
- **Server memory warning:** `game.ServerLowMemoryWarning` fires when a live server enters high memory and again every 60 s while it stays high. Log it and shed optional work (caches, pooled effects); it is a signal, not a guard.
- **Server Memory Ceiling:** total server memory is `6.25 GiB + (100 MiB * largest_number_of_connected_players)`. Servers allocate memory when players join but **do not deallocate it when players leave**. Keep total server memory consumption **below 50%** of capacity to prevent server crashes.
- **Connections:** every `:Connect()` whose owner outlives the connected object leaks. Patterns:
  - Per-player tables of connections, disconnected in `PlayerRemoving`.
  - Connections on an Instance you own: let `Destroy()` handle them.
  - One-shot listeners: `:Once()` instead of `:Connect()` + manual disconnect.
- **Drop the reference, not just the parent.** A large table or an unparented instance stays in memory as long as any variable still names it; assigning `nil` to that variable is what lets the collector take it. In a long-lived script, releasing a big intermediate result is the difference between a flat heap and a climbing one.
- **Module-level tables keyed by Player/Instance** are the #1 leak source. Every insertion needs a matching removal path (`PlayerRemoving`, `Destroying`). Do not rely on weak tables (`__mode`) as a cleanup strategy.
- **Object pooling:** for frequently created/destroyed things (projectiles, VFX parts, damage numbers), keep a pool: take, reset properties, use, return. `Destroy`/`Instance.new` churn causes GC pressure and physics re-registration. A pool needs a ceiling and a full reset list to be worth it: [patterns/lifecycle.md](patterns/lifecycle.md#object-pooling) has both, and the reuse-specific failures are in [edge-cases.md](edge-cases.md#pooled-and-reused-objects).
- **Animations:** load each `Animation` once per `Animator` and keep the returned `AnimationTrack`; calling `LoadAnimation` every time something plays piles up tracks on the Animator. Play animations on the side that owns the character so they replicate once rather than being driven per client.
- **Effects and sounds churn like projectiles do.** A `ParticleEmitter` or `Sound` cloned per hit and destroyed afterwards is the same `Instance.new`/`Destroy` pattern pooling exists to fix: prefer `:Emit()` on a persistent emitter and a reused `Sound`, and remember that emitter cost scales with `Rate` × `Lifetime`, not with how visible the effect is.
- **Textures/assets:** reuse asset IDs; identical IDs share memory. Avoid loading giant one-off textures for tiny UI.

## Network

**Work the ladder in order.** Each rung costs more to build than the one above it and returns less, and the usual mistake is starting at the bottom.

1. **Do not send it.** State only one side needs never crosses the boundary. Effects, tweens, and UI reactions are computed where they are seen.
2. **Send it less often.** A value that changes every frame rarely needs to arrive every frame. Fix a send rate and hold to it, independent of framerate.
3. **Send less of it.** Deltas instead of whole states, ids instead of objects, the fields that changed instead of the table that holds them.
4. **Pack it.** `buffer` serialization, or a library that does it for you.

Rungs 1 to 3 are free and are where nearly all of the win is. Rung 4 is the one that gets reached for first ([community-libraries.md](community-libraries.md#networking-packet--bytenet--zap--bridgenet)).

**Three mistakes Roblox names in its own performance guidance:** replicating data every frame that does not need replicating, replicating on user input with nothing throttling it, and dispatching more data than the receiver uses. Each is a rung-1-to-3 failure that no amount of packing repairs.

- **Never tween on the server.** `TweenService` running server-side replicates the tweened property **every frame** for the whole tween, which is both the traffic and the reason it looks jittery to the players watching it. Replicate the intent (the target, the duration, the easing) and let each client run the tween itself.
- **Creating and destroying instances is network traffic.** Every change to the server's data model replicates, so a large hierarchy appearing at once is a spike, and a model cloned on a loop is a sustained cost. Build maps in pieces, and keep purely visual instances client-side where nothing else needs to see them.
- **RemoteEvent hygiene:**
  - Batch: one `UpdateState` remote with a payload table beats ten tiny remotes per frame.
  - Delta, don't dump: send changed fields, not the whole state table.
  - `UnreliableRemoteEvent` for high-frequency loss-tolerant data (cosmetic positions, VFX triggers, voice-adjacent pings). Reliable remotes for anything gameplay-critical.
  - `FireClient` targeted lists instead of `FireAllClients` when only some players care.
- **Prefer replication you get for free:** Attributes, tags, and property replication reach clients without custom remotes and are automatically streamed. Use remotes for *actions*, attributes for *state*.
  - **But an attribute is a broadcast.** Attributes and properties replicate to **every** client, so this rule holds only for state that is genuinely public (a door's locked flag, a match timer, a player's visible level). Per-player state that others should not see (inventory contents, currency, cooldowns, anything an exploiter could read to plan around) goes to its owner through a targeted remote instead. Choosing an attribute for private state is a security decision disguised as a performance one.
  - Writing a property to the value it already holds does not replicate and fires no change signal, so a `if newValue ~= currentValue then` guard around a per-frame write costs almost nothing and removes the traffic entirely.
- **StreamingEnabled awareness:** never assume workspace descendants exist on the client, and plan LoD around mesh streaming (default on modern engine versions). The full streaming pattern (`WaitForChild` timeouts, tag signals, `Model.ModelStreamingMode`, `RequestStreamAroundAsync`) lives in [patterns/network.md](patterns/network.md#streaming-streamingenabled).
- **Payload size:** numbers are cheap, strings and nested tables are not. For bulk data use `buffer` serialization.

## Instances & Rendering

Rendering cost is paid by the **client**; physics simulation of the same parts is paid by the **server**. Both are listed here because one instance choice usually moves both.

- Anchor everything static. Unanchored parts cost physics even when idle.
- Minimize part count: merge static decoration into meshes (prefer one reused mesh to a large union, which adds triangles and its own collision), and set `CollisionFidelity` to `Box`/`Hull` for decoration.
- `CanCollide = false`, `CanQuery = false`, `CanTouch = false` on parts that don't need them: each flag off removes work from physics/raycast broadphase.
- Use `Model.ModelStreamingMode`/persistence deliberately; keep gameplay-critical anchors persistent.
- UI: avoid `UIGradient`/heavy effects on elements updated every frame; prefer native styling (UICorner, UIShadow) over image assets. Reach for `StyleQuery` **[GA]** before writing a Luau branch on screen size, input device, or an accessibility setting ([ui-crossplatform.md](ui-crossplatform.md#the-styling-system)).

## Measurement (never optimize blind)

- **Script Profiler (Studio & In-Game Dev Console):**
  - Run sampling for 10 seconds under realistic entity/player load.
  - Analyze the **Call Tree** and **Flame Graph** views.
  - Sort by **Self Time %** (time spent exclusively in that function, excluding child calls). `Self Time > 5%` or `Total Time > 15%` marks a candidate: a working heuristic of this skill's, not a published figure ([currency/engine-physics-world.md](currency/engine-physics-world.md)); what matters is which function tops the list in a capture that missed its frame target.
  - Inspect **Rate (Hz)** / Call Count: functions running at 60 Hz that could be event-driven or throttled to 5 to 10 Hz should be rescheduled.
- **MicroProfiler.** Studio and desktop client: `Ctrl+F6` (`⌘F6`); in the running client some docs pages give `Ctrl+Alt+F6` (`⌘⌥F6`). `Ctrl+Shift+F6` opens the Server Authority Visualizer instead. `Ctrl+P` pauses a capture and opens detailed mode, `Ctrl+F` searches tasks. On mobile, enable it in the settings menu and read the web UI at the printed `IP:port` (30 frames by default; append `/90` for more). Dumps save as standalone HTML named `microprofile-<date>-<time>.html` under `%LOCALAPPDATA%\Roblox\logs` (Windows) or `~/Library/Logs/Roblox` (macOS). A server capture is limited to 60 frames with at most a 4-second delay before it starts.
  - **Read the bar heights first.** Uniformly tall bars are a sustained frame-time problem; isolated spikes are a different investigation. The frame-time bars to compare against: **33.33 ms** = 30 FPS, **16.67 ms** = 60 FPS, **8.33 ms** = 120 FPS, **4.17 ms** = 240 FPS. Red bars appear when **GPU Wait Time exceeds 2.5 ms**, which points at the GPU rather than at your Luau.
  - **Modes** switch what the capture tells you: **Detailed** (per-task timeline), **Timers** (labels with processing time and call counts), **Counters** (instance counts and memory in bytes; the one mode that keeps whole-runtime data), plus **Groups** and **Threads** in the web UI, and **Hidden** on desktop for saving frames without the bar clutter.
  - **Tag your own code.** `debug.profilebegin("Label")` / `debug.profileend()` around a suspect section makes it a named scope in the capture, which is how you confirm the code you suspect is the code that costs.
  - **The three threads** are Main (CPU rendering), Worker (networking and physics), and Render (GPU communication).
  - Engine tag names and their documented mitigations are in the official tag table; the ones this skill's rules bear on:

  | Engine tag (documented path) | What it covers | Documented mitigation |
  |---|---|---|
  | `Prepare/UpdatePrepare/updateInvalidatedFastClusters` | Geometry prep for humanoids and skinned meshes | Minimize visual model changes; drive procedural animation through `Motor6D.Transform` (or `AnimationConstraint.Transform` on upgraded R15 rigs), and embed a `Humanoid` in moving skinned models |
  | `Simulation/gameStepped/stepHumanoid` | Humanoid state changes and movement | Reduce Humanoid count; disable unused states via `SetStateEnabled`; `AnimationController` for static NPCs |
  | `Simulation/gameStepped/stepAnimation` | Animators stepping playing animations | Lower animator and animated-joint counts; play NPC animations on the client |
  | `Replicator/ProcessPackets`, `Allocate Bandwidth and Run Senders/...` | Inbound packet processing and outbound sends | Replicate fewer objects and events; send incremental updates; reduce streaming radii |
  | `Perform/Scene/computeLightingPerform/ShadowMapSystem`, `.../LightGridCPU` | Shadow maps and voxel lighting | Fewer lights; disable `CastShadow` on less important instances; anchor parts and use lower-resolution geometry |
  | `Simulation/physicsSteppedTotal/physicsStepped` (`worldStep`, `stepContacts`) | Physics simulation, contacts, solver | Fewer simulated bodies; simple collision shapes; fewer simultaneous collisions |
  | `GC` | Luau garbage collection | Pool tables; create fewer temporary objects |
  | `WaitingHybridScriptJob` | Scripts resuming from `WaitForChild`/`wait` | Fewer waiting scripts, less work before the yield |

  **Threshold discipline:** the documentation publishes the frame bars and the 2.5 ms GPU-wait rule, not a per-tag millisecond budget. A tag is a finding when it is a large share of a frame that misses your target, not because it crossed a number someone made up. Compare a tag against its own baseline capture.
- **Network view (inside a MicroProfiler capture).** Network data exists **only in saved frame dumps from Studio or the desktop client**: the live overlay never shows it, so a suspected network problem has to be captured and opened as HTML before it can be read at all. The top row is received traffic, the bottom row is sent; stacked bars are colored **blue for physics, green for data, red for assets**. Verbosity is **High** (item-level batch contents, deserialization tasks, asset ids), **Low** (cheaper, more frames per dump), or **Off**. Right-click opens the Network events window with size, direction, and packet type. This is where a payload problem becomes visible as a specific event rather than a suspicion.
- **Scene Analysis (`Window` > `Performance Summary` > `Scene Analysis`)** compares client and server scenes during a play session as a treemap plus a searchable list, with right-click to jump to the instance in Explorer. Six views:
  - **Unparented Instances**: which scripts or modules still hold references to destroyed instances. The leak view.
  - **Script Memory**: Luau VM memory per Script/LocalScript/ModuleScript (tables and allocations, not asset memory).
  - **Instance Composition**: current instances by category, where an unexpected count (a thousand particle emitters) shows up.
  - **Animation Memory**: animation asset memory; scripts commonly keep animations alive after the parent model is destroyed.
  - **Audio Memory**: memory per audio asset; it unloads when the referencing instances go.
  - **Triangle Composition**: triangles and draw calls split by pass (Shadows, Opaque, Transparent, Terrain, Grass, Particles, Sky, UI).

  `SceneAnalysisService` exposes the same data to code: `GetInstanceCompositionAsync`, `GetScriptMemoryAsync`, `GetUnparentedInstancesAsync`, `GetTriangleCompositionAsync`, `GetAnimationMemoryAsync`, `GetAudioMemoryAsync`.
- **Developer Console (`F9`) & Memory Tags:**
  - Monitor `LuaGarbageCollector` / `LuaHeap` (Luau allocations), `Signals` (active event listeners), `Instances`, and `PhysicsParts`; `PlaceMemory` labels attribute client memory to assets.
  - **Server heartbeat** is the server's frame rate: **Server Jobs > Heartbeat > Steps Per Sec**, capped at 60. Anything below means the server is not keeping up, and it surfaces to players as ping rather than as frame drops.
  - Use `debug.setmemorycategory("SystemName")` at the root of a subsystem to isolate memory growth.
  - **Its Network tab is not remote traffic.** That tab counts **web calls** (`HttpService`, `DataStoreService`, and the rest) with their status codes and durations. Remote and replication bandwidth is not there and never was: read it from `Stats.DataSendKbps`/`DataReceiveKbps`, from Data Ping against Network Ping, or from a MicroProfiler capture's network view.
- **Overlays:** **Performance Stats** (`Ctrl+Alt+F7`) for memory, CPU, GPU, network and ping; **Performance Summary** (`Ctrl+Shift+F5`) for the frame rate against the 60 FPS target; **Debug Stats** (`Shift+Ctrl+F1` summary, `F2` render, `F3` physics and Data Ping, `F5` memory).
- **Network Simulator** (beta, **Test** > **Device Simulator** > **Network**) applies latency, jitter, and packet loss in Studio. Netcode that was only ever tested on localhost has not been tested.
- **Performance Dashboard (Creator Dashboard)** carries live-session client crash rate, client and server memory, frame rate, average session time, and a `PlaceScriptMemory` breakdown, over a date range you choose. **Investigate a client crash rate above 2 to 3%**, the thresholds of the sample alerts in Roblox's docs. This is the only tool that sees real players on real hardware, so it decides what is worth optimizing; the rest only explain it.
- **Analytics > Client CPU Time Breakdown** attributes client frame cost across **Scripts, Networking, Physics, Animation, and Miscellaneous** from live sessions. Use it to decide *where* to optimize before touching code: a physics-bound experience is not fixed by micro-optimizing Luau.
- Structured logging (`LogService:Info`, `Warn`, and `Error`) with contextual data instead of bare `print` spam.

**Measuring afterwards is not optional either.** An optimization is a claim, and an unverified claim costs readability for nothing:

1. **Record the number before you change anything**: frame time, memory, or call count for the specific thing you suspect.
2. **Change one thing.** Two changes at once make an improvement and a regression cancel out invisibly.
3. **Measure again on the target device**, not in Studio. Studio runs client and server in one process and reports memory and frame time that no player will ever see ([device-performance.md](device-performance.md), [verification.md](verification.md)).
4. **Revert what did not move the number.** Complexity kept on faith is complexity a future reader has to justify.
5. **Report the measurement, not the intent.** "Cut the per-frame table allocation; heap growth over five minutes fell from X to Y" is a result. "Optimized the update loop" is not.

